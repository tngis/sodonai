"use client";

import {
  use,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  Camera,
  AlertTriangle,
  Check,
  X,
  Loader2,
  Plus,
  Wallet,
  QrCode,
} from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { getPreset, type Category, type Preset } from "@/lib/catalog";
import { banks } from "@/lib/banks";
import { createPaymentIntent, payWithWallet } from "@/app/actions/payment";
import type { PaymentIntentResult } from "@/lib/payments/intent";
import { getWalletBalance } from "@/app/actions/wallet";
import { formatMnt } from "@/lib/wallet";
import { computeShareDiscount } from "@/lib/pricing";
import { notifyGenerationStarted } from "@/lib/generation-events";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryGlyph } from "@/components/category-icon";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { QPayDeepLink } from "@/lib/qpay";
import {
  GROUP_LAYOUT_MAX_PEOPLE,
  isGroupLayoutCategory,
} from "@/lib/group-layout";
import {
  GroupArrangeStage,
  PeopleSlotsPicker,
  makePeople,
  resizePeople,
  resetPositions,
  toGroupSubmission,
  type EditorPerson,
} from "@/components/generate/group-layout";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
const MIN_DIMENSION = 200;

function checkDimensions(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width < MIN_DIMENSION || img.height < MIN_DIMENSION) {
        resolve(
          `"${file.name}" хамгийн багадаа ${MIN_DIMENSION}×${MIN_DIMENSION}px байх ёстой.`,
        );
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

// Parse a ratio label ("4:3", "16:9") to a numeric aspect (width / height).
// Returns null for "Original"/unknown — the caller falls back to the input image's aspect.
function parseRatio(ratio: string): number | null {
  const m = ratio.match(/^(\d+)\s*:\s*(\d+)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  return null;
}

// Example input thumbnail — shows the real preset sample image, falling back
// to the category icon if the src is missing or fails to load.
function ExampleThumb({ src, fallback }: { src: string; fallback: ReactNode }) {
  const [error, setError] = useState(false);
  if (!src || error) {
    return (
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        {fallback}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Жишээ оролт"
      className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-foreground/10"
      onError={() => setError(true)}
    />
  );
}

type StepId = "upload" | "arrange" | "options" | "payment";

type PaymentPhase =
  | { kind: "idle" }
  | { kind: "creating" }
  | {
      kind: "awaiting";
      paymentId: string;
      orderId: string;
      qrImage: string;
      deepLinks: QPayDeepLink[];
    };

const POLL_MS = 2500;

export default function GeneratePage({
  params,
}: {
  params: Promise<{ presetId: string }>;
}) {
  const { presetId } = use(params);
  const { t, lang } = useLang();
  const router = useRouter();

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [category, setCategory] = useState<Category | null>(null);

  const [stepIdx, setStepIdx] = useState(0);
  const [uploads, setUploads] = useState<File[]>([]);
  // Group-photo flow (family presets): people count → one photo per person →
  // drag each person into place. Each person's photo + position share one
  // object keyed by a stable id, so dragging never swaps photos between people.
  const [people, setPeople] = useState<EditorPerson[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [selectedBg, setSelectedBg] = useState("");
  // "Show to others" — off by default (private). This is the ONLY place sharing
  // can be opted into (it earns the preset's discount); there's no re-share
  // later. Sent to the server as the inverse `isPrivate`.
  const [share, setShare] = useState(false);
  const [ratio, setRatio] = useState("");
  // Aspect (width / height) of the first uploaded image — used to render the
  // "Original" preview at the real input proportions.
  const [originalAspect, setOriginalAspect] = useState<number | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [payment, setPayment] = useState<PaymentPhase>({ kind: "idle" });
  // Wallet (default) vs QPay. Balance loads when the user reaches the pay step.
  const [method, setMethod] = useState<"wallet" | "qpay">("wallet");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  // Guards the payment poll so a confirmed payment is handled exactly once.
  const confirmedRef = useRef(false);

  useEffect(() => {
    getPreset(presetId).then((result) => {
      if (!result) {
        router.push("/generate");
        return;
      }
      setPreset(result.preset);
      setCategory(result.category);
      setSelectedBg(result.preset.options?.backgroundPresets?.[0] ?? "");
      setRatio(result.preset.output_ratio);
      const initialPeople = Math.min(
        GROUP_LAYOUT_MAX_PEOPLE,
        Math.max(1, result.preset.required_min ?? 1),
      );
      setPeople(makePeople(initialPeople));
      setCatalogLoading(false);
    });
  }, [presetId, router]);

  // How many images this preset expects (min required + max cap).
  const minUploads = preset?.required_min ?? 1;
  const maxUploads = preset?.required_max ?? 9;
  const isGroup = isGroupLayoutCategory(category?.id);
  const minPeople = Math.min(GROUP_LAYOUT_MAX_PEOPLE, Math.max(1, minUploads));
  const finalFiles = useMemo(
    () =>
      isGroup
        ? people.flatMap((p) => (p.file ? [p.file] : []))
        : uploads,
    [isGroup, people, uploads],
  );
  const canContinue = isGroup
    ? people.length > 0 && people.every((p) => p.file)
    : uploads.length >= minUploads;

  const stepIds: StepId[] = isGroup
    ? ["upload", "arrange", "options", "payment"]
    : ["upload", "options", "payment"];
  const stepId = stepIds[stepIdx] ?? "upload";
  const goNext = () => setStepIdx((i) => Math.min(i + 1, stepIds.length - 1));

  const updatePerson = (id: string, patch: Partial<EditorPerson>) =>
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );

  // The preset's own output_ratio is always the first (leftmost) chip and the
  // default selection; the rest are common photo ratios the user can switch to.
  const RATIO_CHOICES = [
    "1:1",
    "4:3",
    "3:4",
    "16:9",
    "9:16",
    "4:5",
    "3:2",
    "2:3",
  ];
  const ratioOptions = preset
    ? [preset.output_ratio, ...RATIO_CHOICES].filter(
        (v, i, a) => a.indexOf(v) === i,
      )
    : [];

  // Measure the first upload's aspect ratio so "Original" previews at its real shape.
  useEffect(() => {
    const file = finalFiles[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setOriginalAspect(img.width / img.height);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setOriginalAspect(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [finalFiles]);

  // Reset aspect when uploads are cleared (no file to measure).
  const prevUploadsLen = useRef(finalFiles.length);
  useEffect(() => {
    if (prevUploadsLen.current > 0 && finalFiles.length === 0) {
      setOriginalAspect(null);
    }
    prevUploadsLen.current = finalFiles.length;
  }, [finalFiles.length]);

  // Aspect used by the live preview frame: the chosen numeric ratio, else the
  // input image's aspect (for "Original"), else a square fallback.
  const previewAspect = parseRatio(ratio) ?? originalAspect ?? 1;

  // Validate a single image (type, size, min dimensions). Returns error or null.
  const validateFile = useCallback(
    async (file: File): Promise<string | null> => {
      if (!ALLOWED_TYPES.includes(file.type))
        return "Зөвхөн JPEG, PNG, WEBP зураг оруулна уу.";
      if (file.size > MAX_FILE_SIZE) return `"${file.name}" 10MB-аас их байна.`;
      return checkDimensions(file);
    },
    [],
  );

  // Validate and APPEND new files to the existing selection (dedupe, capped).
  const validateAndAddFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || !preset) return;
      const cap = preset.required_max ?? 9;
      const incoming = Array.from(files);
      const valid: File[] = [];
      for (const file of incoming) {
        const err = await validateFile(file);
        if (err) {
          toast.error(err);
          return;
        }
        valid.push(file);
      }
      setUploads((prev) => {
        const merged = [...prev];
        for (const f of valid) {
          if (!merged.some((m) => m.name === f.name && m.size === f.size))
            merged.push(f);
        }
        return merged.slice(0, cap);
      });
    },
    [preset, validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      validateAndAddFiles(e.dataTransfer.files);
    },
    [validateAndAddFiles],
  );

  const pickPersonFile = useCallback(
    async (personId: string, file: File) => {
      const err = await validateFile(file);
      if (err) {
        toast.error(err);
        return;
      }
      setPeople((prev) =>
        prev.map((p) => (p.id === personId ? { ...p, file } : p)),
      );
    },
    [validateFile],
  );

  // Poll for payment confirmation once the invoice is created
  useEffect(() => {
    if (payment.kind !== "awaiting") return;
    const { paymentId } = payment;

    const poll = async () => {
      try {
        const res = await fetch(`/api/payment/${paymentId}`);
        if (!res.ok) return;
        const data: { status: string; generationId?: string } =
          await res.json();
        if (
          data.status === "paid" &&
          data.generationId &&
          !confirmedRef.current
        ) {
          // Payment cleared and the generation is queued. Don't park the user on
          // a loader — tell them it started, then drop them in the gallery where
          // the placeholder card tracks progress. The global notifier fires the
          // "done" toast (with a tap-through) once it finishes.
          confirmedRef.current = true;
          notifyGenerationStarted();
          toast.success(t("genStartedToast"), {
            description: t("genStartedToastDesc"),
          });
          router.push("/gallery");
        }
      } catch {
        // network hiccup — keep polling
      }
    };

    poll();
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, [payment, router, t]);

  // Load the wallet balance once the user reaches the payment step.
  useEffect(() => {
    if (stepId === "payment" && walletBalance === null) {
      getWalletBalance()
        .then(setWalletBalance)
        .catch(() => setWalletBalance(0));
    }
  }, [stepId, walletBalance]);

  const buildFormData = () => {
    const formData = new FormData();
    formData.set("presetId", preset!.id);
    // Server re-prices from the preset; this is only a hint for legacy callers.
    formData.set(
      "amountMnt",
      String(
        computeShareDiscount(
          preset!.price_mnt,
          preset!.public_discount_pct,
          share,
        ).paid,
      ),
    );
    formData.set("ratio", ratio);
    formData.set("background", selectedBg);
    formData.set("isPrivate", String(!share));
    if (isGroup) {
      // Files and layout come from the same list: file_i ↔ layout upload i.
      const { files, layout } = toGroupSubmission(people);
      files.forEach((file, i) => formData.set(`file_${i}`, file));
      formData.set("layout", JSON.stringify(layout));
    } else {
      finalFiles.forEach((file, i) => formData.set(`file_${i}`, file));
    }
    return formData;
  };

  // QPay: create an invoice, then poll for confirmation (existing flow).
  const handleQpayPay = async () => {
    confirmedRef.current = false;
    setPayment({ kind: "creating" });
    try {
      const result: PaymentIntentResult =
        await createPaymentIntent(buildFormData());
      setPayment({
        kind: "awaiting",
        paymentId: result.paymentId,
        orderId: result.orderId,
        qrImage: result.qrImage,
        deepLinks: result.deepLinks,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Алдаа гарлаа. Дахин оролдоно уу.",
      );
      setPayment({ kind: "idle" });
    }
  };

  // Wallet: the debit settles synchronously and generation starts immediately —
  // no QR/polling, so drop the user straight into the gallery.
  const handleWalletPay = async () => {
    setPayment({ kind: "creating" });
    try {
      await payWithWallet(buildFormData());
      notifyGenerationStarted();
      toast.success(t("genStartedToast"), {
        description: t("genStartedToastDesc"),
      });
      router.push("/gallery");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Алдаа гарлаа. Дахин оролдоно уу.",
      );
      setPayment({ kind: "idle" });
      // Balance may have changed (or the debit raced) — refresh it.
      getWalletBalance()
        .then(setWalletBalance)
        .catch(() => {});
    }
  };

  const handlePay = () => {
    if (!termsAccepted) {
      toast.error("Нөхцлийг зөвшөөрнө үү.");
      return;
    }
    if (method === "wallet") return handleWalletPay();
    return handleQpayPay();
  };

  const stepLabelKey = {
    upload: "uploadStep",
    arrange: "arrangeStep",
    options: "optionsStep",
    payment: "paymentStep",
  } as const;
  const stepLabels = stepIds.map((id) => t(stepLabelKey[id]));

  if (catalogLoading || !preset || !category) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    );
  }

  // Sharing to the public feed earns the preset's discount; the price reflects
  // the current toggle. The server re-prices authoritatively from the preset.
  const pricing = computeShareDiscount(
    preset.price_mnt,
    preset.public_discount_pct,
    share,
  );
  const price = pricing.paid;
  const hasShareDiscount = preset.public_discount_pct > 0;
  // The sharing discount as a whole percent — surfaced live next to the toggle.
  const discountPct = preset.public_discount_pct;
  const insufficient = walletBalance !== null && walletBalance < price;

  return (
    <div className="px-4 py-6 md:px-6 md:py-10">
      <div className="mx-auto max-w-2xl">
        {/* Back */}
        <button
          onClick={() =>
            stepIdx > 0 ? setStepIdx((i) => i - 1) : router.back()
          }
          className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> {t("back")}
        </button>

        {/* Preset info */}
        <div className="mb-6 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-muted-foreground">
              {lang === "mn" ? category.name_mn : category.name_en}
            </p>
            <p className="truncate font-bold">
              {lang === "mn" ? preset.name_mn : preset.name_en}
            </p>
          </div>
          <span className="text-lg font-black text-primary">
            ₮{preset.price_mnt.toLocaleString()}
          </span>
        </div>

        {/* Step indicators */}
        <div className="mb-8 flex items-center">
          {stepLabels.map((label, i) => {
            const n = i + 1;
            const done = i < stepIdx;
            const active = i === stepIdx;
            return (
              <div key={i} className="flex items-center">
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ scale: active ? 1.1 : 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all",
                      done
                        ? "bg-primary text-primary-foreground shadow-(--shadow-key-sm) glow-brand-sm"
                        : active
                          ? "bg-background text-primary shadow-(--shadow-floating) glow-brand-sm"
                          : "bg-background text-muted-foreground shadow-(--shadow-card)",
                    )}
                  >
                    {done ? <Check size={12} /> : n}
                  </motion.div>
                  <span
                    className={cn(
                      "hidden text-xs font-medium sm:block",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </div>
                {i < stepLabels.length - 1 && (
                  <div className="mx-2 h-0.5 w-8 overflow-hidden rounded-full bg-border sm:w-12">
                    <motion.div
                      className="h-full bg-primary"
                      initial={false}
                      animate={{ width: done ? "100%" : "0%" }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ─── STEP 1: UPLOAD ─── */}
        {stepId === "upload" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-bold">{t("uploadImages")}</h2>

            {preset.warnings_mn.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-xl border border-yellow-500/30 bg-yellow-50/50 p-3 dark:bg-yellow-900/10">
                {preset.warnings_mn.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-sm text-yellow-800 dark:text-yellow-300"
                  >
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {isGroup ? (
              <PeopleSlotsPicker
                minPeople={minPeople}
                people={people}
                onCountChange={(n) => setPeople((prev) => resizePeople(prev, n))}
                onPick={pickPersonFile}
                onRemove={(id) => updatePerson(id, { file: null })}
              />
            ) : (
            /* ── Single multi-file dropzone; thumbnails live inside it ── */
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                "rounded-2xl border-2 border-dashed p-4 transition-all",
                dragOver ? "border-primary bg-primary/10" : "border-border",
              )}
            >
              {uploads.length === 0 ? (
                /* Empty state — whole area is the clickable input */
                <label
                  className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl p-4 text-center transition-colors hover:bg-muted/40 focus-within:ring-2 focus-within:ring-primary"
                  aria-label={t("uploadDesc")}
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      validateAndAddFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <motion.div
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-muted"
                    animate={dragOver ? { scale: 1.1 } : { scale: 1 }}
                  >
                    <Upload size={20} className="text-muted-foreground" />
                  </motion.div>
                  <div>
                    <p className="font-semibold">{t("uploadDesc")}</p>
                    <p className="text-sm text-muted-foreground">
                      {minUploads === maxUploads
                        ? `${maxUploads} зураг`
                        : `${minUploads}–${maxUploads} зураг`}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-1 text-xs"
                  >
                    <Camera size={11} /> {t("cameraCapture")}
                  </Badge>
                </label>
              ) : (
                /* Thumbnails inside the input + an "add more" tile */
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  <AnimatePresence mode="popLayout">
                    {uploads.map((file, idx) => (
                      <motion.div
                        key={file.name + file.size}
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 28,
                        }}
                        className="group relative aspect-square overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="h-full w-full object-cover"
                        />
                        <button
                          onClick={() =>
                            setUploads((u) => u.filter((_, j) => j !== idx))
                          }
                          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                          aria-label="Устгах"
                        >
                          <X size={10} />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {uploads.length < maxUploads && (
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/40 focus-within:ring-2 focus-within:ring-primary">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={(e) => {
                          validateAndAddFiles(e.target.files);
                          e.target.value = "";
                        }}
                      />
                      <Plus size={20} />
                      <span className="text-[10px] font-medium">Нэмэх</span>
                    </label>
                  )}
                </div>
              )}
            </div>
            )}

            {/* Example inputs */}
            <div>
              <p className="mb-2 text-sm font-semibold text-muted-foreground">
                {t("exampleInputs")}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {preset.example_inputs.map((src, idx) => (
                  <ExampleThumb
                    key={idx}
                    src={src}
                    fallback={
                      <CategoryGlyph category={category} className="size-8" />
                    }
                  />
                ))}
              </div>
            </div>

            <Button
              onClick={goNext}
              disabled={!canContinue}
              className="w-full rounded-full font-bold bg-primary text-primary-foreground"
              size="lg"
              variant="shadow"
            >
              {t("continueBtn")} <ArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        )}

        {/* ─── GROUP: ARRANGE PEOPLE ─── */}
        {stepId === "arrange" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-bold">{t("arrangeTitle")}</h2>
            <GroupArrangeStage
              people={people}
              onMove={(id, pos) => updatePerson(id, pos)}
              onReset={() => setPeople(resetPositions)}
              aspect={parseRatio(preset.output_ratio) ?? 4 / 3}
            />
            <Button
              onClick={goNext}
              className="w-full rounded-full font-bold bg-primary text-primary-foreground"
              variant="shadow"
              size="lg"
            >
              {t("continueBtn")} <ArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        )}

        {/* ─── OPTIONS ─── */}
        {stepId === "options" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-bold">{t("optionsStep")}</h2>

            {/* Output ratio + live preview frame */}
            <div className="flex flex-col gap-3">
              <Label className="font-semibold">{t("outputRatio")}</Label>
              <div className="flex items-center gap-4">
                <div className="flex flex-1 flex-wrap gap-2">
                  {ratioOptions.map((r) => (
                    <motion.button
                      key={r}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setRatio(r)}
                      className={cn(
                        "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                        ratio === r
                          ? "border-primary bg-primary text-primary-foreground glow-brand-sm"
                          : "border-border hover:border-primary/50",
                      )}
                    >
                      {r}
                    </motion.button>
                  ))}
                </div>
                {/* Live preview frame */}
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl bg-muted/50 ring-1 ring-foreground/10">
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 300, damping: 26 }}
                    className="flex max-h-16 max-w-16 items-center justify-center rounded-md bg-linear-to-br from-primary/30 to-primary/10 ring-1 ring-primary/40"
                    style={{
                      aspectRatio: String(previewAspect),
                      width: previewAspect >= 1 ? "3.5rem" : "auto",
                      height: previewAspect >= 1 ? "auto" : "3.5rem",
                    }}
                  >
                    <span className="text-[9px] font-bold text-primary">
                      {ratio}
                    </span>
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Share-to-showcase toggle — off by default (private). When the
                preset offers a sharing discount, show the price impact. */}
            <div className="flex flex-col gap-3 rounded-xl p-4 shadow-(--shadow-card)">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">{t("shareToggle")}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {hasShareDiscount
                      ? t("shareToggleHelpDiscount")
                      : t("shareToggleHelp")}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={share}
                  aria-label={t("shareToggle")}
                  onClick={() => setShare(!share)}
                  className={cn(
                    "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                    share
                      ? "bg-primary"
                      : "bg-muted shadow-[inset_2px_2px_4px_var(--neu-dark),inset_-2px_-2px_4px_var(--neu-light)]",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-background shadow-[2px_2px_4px_var(--neu-dark),-2px_-2px_4px_var(--neu-light)] transition-transform",
                      share ? "translate-x-6" : "translate-x-1",
                    )}
                  />
                </button>
              </div>

              {hasShareDiscount && (
                <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm shadow-(--shadow-recessed)">
                  {share ? (
                    /* Toggle ON — discounted price + how much % is off */
                    <>
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span className="line-through">
                          {formatMnt(pricing.full)}
                        </span>
                        <Badge variant="secondary" className="text-primary">
                          −{discountPct}%
                        </Badge>
                      </span>
                      <span className="font-black text-primary">
                        {formatMnt(pricing.paid)}
                      </span>
                    </>
                  ) : (
                    /* Toggle OFF — full price, with the % nudge of what sharing saves */
                    <>
                      <span className="flex items-center gap-2 text-muted-foreground">
                        {t("regularPriceLabel")}
                        <Badge variant="secondary" className="text-primary">
                          −{discountPct}%
                        </Badge>
                      </span>
                      <span className="font-black text-foreground">
                        {formatMnt(pricing.full)}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <Button
              onClick={goNext}
              className="w-full rounded-full font-bold bg-primary text-primary-foreground"
              variant="shadow"
              size="lg"
            >
              {t("continueBtn")} <ArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        )}

        {/* ─── STEP 3: PAYMENT ─── */}
        {stepId === "payment" && (
          <div className="flex flex-col gap-6">
            {/* ── Waiting for payment (QR shown) ─────────────────── */}
            {payment.kind === "awaiting" && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">{t("qpayTitle")}</h2>
                  <button
                    onClick={() => setPayment({ kind: "idle" })}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    {t("cancelPayment")}
                  </button>
                </div>

                {/* Receipt */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {t("presetName")}
                      </span>
                      <span className="font-semibold">
                        {lang === "mn" ? preset.name_mn : preset.name_en}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-muted-foreground">
                        {t("receiptOrderId")}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {payment.orderId.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    {pricing.discount > 0 && (
                      <div className="mt-1 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {t("discountLabel")}
                        </span>
                        <span className="font-semibold text-primary">
                          −{formatMnt(pricing.discount)}
                        </span>
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                      <span className="font-bold">{t("totalPrice")}</span>
                      <span className="text-xl font-black text-primary">
                        {formatMnt(price)}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* QPay QR */}
                <div className="flex flex-col items-center gap-3 rounded-2xl bg-muted p-6 shadow-(--shadow-recessed)">
                  <p className="text-sm font-semibold text-muted-foreground">
                    {t("qpayDesc")}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {/* QR keeps a white quiet-zone so it stays scannable on the dark chassis. */}
                  <img
                    src={payment.qrImage}
                    alt="QPay QR code"
                    className="h-48 w-48 rounded-xl bg-white p-2"
                  />
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 size={12} className="animate-spin" />
                    <span>{t("paymentWaiting")}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground/70">
                    {t("paymentAwaitDesc")}
                  </p>
                </div>

                {/* Bank deep links from QPay */}
                <div>
                  <p className="mb-3 text-sm font-semibold">{t("bankApps")}</p>
                  <div className="flex flex-wrap gap-2">
                    {payment.deepLinks.map((dl) => {
                      const bank = banks.find((b) => b.nameMn === dl.name);
                      return (
                        <a
                          key={dl.name}
                          href={dl.link}
                          className="flex h-12 items-center gap-2 rounded-xl px-3 text-sm font-medium shadow-(--shadow-card) transition-all hover:text-primary active:translate-y-px active:shadow-(--shadow-pressed)"
                        >
                          <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                            style={{ background: bank?.color ?? "#666" }}
                          >
                            {dl.name.slice(0, 1)}
                          </div>
                          <span className="whitespace-nowrap">{dl.name}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ── Idle: show summary + method + terms + pay button ── */}
            {(payment.kind === "idle" || payment.kind === "creating") && (
              <>
                <h2 className="text-xl font-bold">{t("paymentStep")}</h2>

                {/* Order summary */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {t("presetName")}
                      </span>
                      <span className="font-semibold">
                        {lang === "mn" ? preset.name_mn : preset.name_en}
                      </span>
                    </div>
                    {pricing.discount > 0 && (
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {t("regularPriceLabel")}
                        </span>
                        <span className="text-muted-foreground line-through">
                          {formatMnt(pricing.full)}
                        </span>
                      </div>
                    )}
                    {pricing.discount > 0 && (
                      <div className="mt-1 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {t("discountLabel")}
                        </span>
                        <span className="font-semibold text-primary">
                          −{formatMnt(pricing.discount)}
                        </span>
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                      <span className="font-bold">{t("totalPrice")}</span>
                      <span className="text-xl font-black text-primary">
                        {formatMnt(price)}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Payment method */}
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold">{t("paymentMethod")}</p>

                  {/* Wallet (default) */}
                  <button
                    type="button"
                    onClick={() => setMethod("wallet")}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-4 text-left transition-colors",
                      method === "wallet"
                        ? "border-primary bg-primary/5 glow-brand-sm"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Wallet size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t("payWithWallet")}</p>
                      {walletBalance === null ? (
                        <p className="text-xs text-muted-foreground">…</p>
                      ) : insufficient ? (
                        <p className="text-xs text-destructive">
                          {t("insufficientBalance")} ·{" "}
                          {formatMnt(price - walletBalance)} {t("shortBy")}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          {t("walletBalance")}: {formatMnt(walletBalance)}
                        </p>
                      )}
                    </div>
                    {method === "wallet" && (
                      <Check size={18} className="shrink-0 text-primary" />
                    )}
                  </button>

                  {/* QPay */}
                  <button
                    type="button"
                    onClick={() => setMethod("qpay")}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-4 text-left transition-colors",
                      method === "qpay"
                        ? "border-primary bg-primary/5 glow-brand-sm"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <QrCode size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t("qpayTitle")}</p>
                      <p className="text-xs text-muted-foreground">
                        {t("qpayDesc")}
                      </p>
                    </div>
                    {method === "qpay" && (
                      <Check size={18} className="shrink-0 text-primary" />
                    )}
                  </button>
                </div>

                {/* Terms checkbox */}
                <div className="flex items-start gap-3 rounded-xl p-4 shadow-(--shadow-recessed)">
                  <Checkbox
                    id="terms"
                    checked={termsAccepted}
                    onCheckedChange={(v) => setTermsAccepted(!!v)}
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="terms"
                    className="cursor-pointer text-sm leading-relaxed text-muted-foreground"
                  >
                    {t("termsCheckbox")}
                  </Label>
                </div>

                {/* When the wallet can't cover it, nudge to top up instead of paying. */}
                {method === "wallet" && insufficient ? (
                  <Button
                    onClick={() => router.push("/wallet")}
                    className="w-full rounded-full font-bold bg-primary text-primary-foreground"
                    size="lg"
                    variant="shadow"
                  >
                    <Plus size={16} className="mr-1.5" /> {t("topUp")}
                  </Button>
                ) : (
                  <Button
                    onClick={handlePay}
                    disabled={
                      !termsAccepted ||
                      payment.kind === "creating" ||
                      (method === "wallet" && walletBalance === null)
                    }
                    className="w-full rounded-full font-bold bg-primary text-primary-foreground"
                    size="lg"
                    variant="shadow"
                  >
                    {payment.kind === "creating" ? (
                      <>
                        <Loader2 size={16} className="mr-2 animate-spin" />{" "}
                        {t("processing")}
                      </>
                    ) : method === "wallet" ? (
                      t("payWithWalletPay")
                    ) : (
                      t("payGenerate")
                    )}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

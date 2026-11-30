"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Plus, RotateCcw, X } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import {
  GROUP_BACK_ROW_MAX_Y,
  GROUP_LAYOUT_MAX_PEOPLE,
  defaultGroupPositions,
  type GroupLayout,
} from "@/lib/group-layout";
import { cn } from "@/lib/utils";

/**
 * A person in the editor. The photo and the position live on the same object,
 * keyed by a stable `id` — dragging only ever changes this person's x/y, so a
 * photo can never be re-bound to someone else.
 */
export interface EditorPerson {
  id: string;
  file: File | null;
  x: number;
  y: number;
}

let personSeq = 0;
const newPersonId = () => `p${Date.now().toString(36)}${(personSeq++).toString(36)}`;

export function makePeople(count: number): EditorPerson[] {
  return defaultGroupPositions(count).map((pos) => ({
    id: newPersonId(),
    file: null,
    ...pos,
  }));
}

/** Resize to `count`, keeping existing people (and their photos), then re-spread. */
export function resizePeople(prev: EditorPerson[], count: number): EditorPerson[] {
  const kept = prev.slice(0, count);
  const added = makePeople(count - kept.length);
  const positions = defaultGroupPositions(count);
  return [...kept, ...added].map((p, i) => ({ ...p, ...positions[i] }));
}

export function resetPositions(people: EditorPerson[]): EditorPerson[] {
  const positions = defaultGroupPositions(people.length);
  return people.map((p, i) => ({ ...p, ...positions[i] }));
}

/**
 * Upload files + layout from the same list: file_i is people[i]'s photo and the
 * layout entry for that person carries `upload: i` alongside its id.
 */
export function toGroupSubmission(people: EditorPerson[]): {
  files: File[];
  layout: GroupLayout;
} {
  const files: File[] = [];
  const layout: GroupLayout = { people: [] };
  for (const p of people) {
    if (!p.file) throw new Error("Хүн бүрт зураг оруулна уу.");
    layout.people.push({ id: p.id, upload: files.length, x: p.x, y: p.y });
    files.push(p.file);
  }
  return { files, layout };
}

// One object URL per File, shared by the picker and the arrange stage. Not
// revoked in an effect cleanup: StrictMode's mount→cleanup→mount would revoke
// URLs still in use (broken images). A handful of blob URLs per page visit is
// negligible and they die with the document.
const objectUrlCache = new WeakMap<File, string>();
function objectUrlFor(file: File): string {
  let url = objectUrlCache.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    objectUrlCache.set(file, url);
  }
  return url;
}

// ─── Step 1: people count + one photo per person ───────────────────────────

export function PeopleSlotsPicker({
  minPeople,
  people,
  onCountChange,
  onPick,
  onRemove,
}: {
  minPeople: number;
  people: EditorPerson[];
  onCountChange: (n: number) => void;
  onPick: (personId: string, file: File) => void;
  onRemove: (personId: string) => void;
}) {
  const { t } = useLang();
  const choices = Array.from(
    { length: GROUP_LAYOUT_MAX_PEOPLE - minPeople + 1 },
    (_, i) => minPeople + i,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="font-semibold">{t("peopleCount")}</p>
        <div className="flex flex-wrap gap-2">
          {choices.map((n) => (
            <motion.button
              key={n}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onCountChange(n)}
              aria-pressed={people.length === n}
              className={cn(
                "h-11 min-w-11 rounded-full border px-4 text-sm font-bold transition-colors",
                people.length === n
                  ? "border-primary bg-primary text-primary-foreground glow-brand-sm"
                  : "border-border hover:border-primary/50",
              )}
            >
              {n}
            </motion.button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t("peopleCountHint")}</p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {people.map((person, idx) => (
          <div key={person.id} className="flex flex-col items-center gap-1.5">
            {person.file ? (
              <div className="group relative aspect-square w-full overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={objectUrlFor(person.file)}
                  alt={`${t("personLabel")} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onRemove(person.id)}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
                  aria-label="Устгах"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/40 focus-within:ring-2 focus-within:ring-primary">
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPick(person.id, f);
                    e.target.value = "";
                  }}
                />
                <Plus size={20} />
              </label>
            )}
            <span className="text-xs font-medium text-muted-foreground">
              {t("personLabel")} {idx + 1}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Step 2: drag each person to their spot ────────────────────────────────

const EDGE = 0.06; // keep avatars fully inside the stage
const clampPos = (n: number) => Math.min(1 - EDGE, Math.max(EDGE, n));

export function GroupArrangeStage({
  people,
  onMove,
  onReset,
  aspect,
}: {
  people: EditorPerson[];
  onMove: (personId: string, pos: { x: number; y: number }) => void;
  onReset: () => void;
  /** Stage width / height — the preset's output ratio. */
  aspect: number;
}) {
  const { t } = useLang();
  const stageRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const moveTo = (personId: string, clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    onMove(personId, {
      x: clampPos((clientX - rect.left) / rect.width),
      y: clampPos((clientY - rect.top) / rect.height),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={stageRef}
        className="relative w-full touch-none select-none overflow-hidden rounded-2xl bg-linear-to-b from-muted/40 to-muted ring-1 ring-foreground/10"
        style={{ aspectRatio: String(aspect) }}
      >
        {/* Row divider + labels */}
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/20"
          style={{ top: `${GROUP_BACK_ROW_MAX_Y * 100}%` }}
        />
        <span className="pointer-events-none absolute left-3 top-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {t("backRow")}
        </span>
        <span
          className="pointer-events-none absolute left-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          style={{ top: `calc(${GROUP_BACK_ROW_MAX_Y * 100}% + 0.5rem)` }}
        >
          {t("frontRow")}
        </span>

        {/* Sofa silhouette for orientation */}
        <div className="pointer-events-none absolute inset-x-[8%] bottom-[6%] h-[30%] rounded-t-xl rounded-b-md bg-foreground/5 ring-1 ring-foreground/10" />

        {people.map((person, idx) => {
          const dragging = draggingId === person.id;
          return (
            <button
              key={person.id}
              type="button"
              aria-label={`${t("personLabel")} ${idx + 1}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingId(person.id);
              }}
              onPointerMove={(e) => {
                if (dragging) moveTo(person.id, e.clientX, e.clientY);
              }}
              onPointerUp={() => setDraggingId(null)}
              onPointerCancel={() => setDraggingId(null)}
              onKeyDown={(e) => {
                const step = 0.04;
                const d: Record<string, [number, number]> = {
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, -step],
                  ArrowDown: [0, step],
                };
                const delta = d[e.key];
                if (delta) {
                  e.preventDefault();
                  onMove(person.id, {
                    x: clampPos(person.x + delta[0]),
                    y: clampPos(person.y + delta[1]),
                  });
                }
              }}
              className={cn(
                "absolute flex -translate-x-1/2 -translate-y-1/2 cursor-grab flex-col items-center gap-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary",
                dragging && "z-10 cursor-grabbing",
              )}
              style={{ left: `${person.x * 100}%`, top: `${person.y * 100}%` }}
            >
              <span
                className={cn(
                  "relative block size-14 overflow-hidden rounded-full bg-muted ring-2 ring-background shadow-(--shadow-card) transition-transform sm:size-16",
                  dragging && "scale-110 ring-primary",
                )}
              >
                {person.file && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={objectUrlFor(person.file)}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="rounded-full bg-primary px-2 text-[10px] font-bold text-primary-foreground">
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-muted-foreground">{t("arrangeHint")}</p>
        <button
          type="button"
          onClick={onReset}
          className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw size={12} /> {t("resetLayout")}
        </button>
      </div>
    </div>
  );
}

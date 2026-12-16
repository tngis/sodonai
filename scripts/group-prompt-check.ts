// Group-layout prompt checks and previews — no provider call, no DB writes.
// The repo has no test runner; run with tsx:
//
//   NODE_OPTIONS=--conditions=react-server npx -y tsx --tsconfig tsconfig.json \
//     scripts/group-prompt-check.ts                       # semantic checks (v4)
//   … scripts/group-prompt-check.ts --preview presets.json [fam-013 …]
//
// presets.json: an array of preset rows (id, internal_prompt, group_seat,
// group_wardrobe), e.g. exported from the presets table. Previews use the
// docs/family-presets-fix-v2.md §34 layout: two seated, three standing.
import { readFileSync } from "node:fs";
import { buildGroupGeneration, groupPromptVersion } from "@/lib/group-layout-prompt";
import type { GroupLayout, GroupScene } from "@/lib/group-layout";
import { normalizeGroupWardrobe, parseGroupWardrobe, type GroupWardrobe } from "@/lib/group-wardrobe";

const urls = (n: number) => Array.from({ length: n }, (_, i) => `https://example.test/upload-${i}.jpg`);
const person = (id: string, upload: number, x: number, y: number) => ({ id, upload, x, y });
const SEATED = 0.75;
const STANDING = 0.25;

function build(people: GroupLayout["people"], scene?: GroupScene | null, scenePrompt = "SCENE TEXT.") {
  return buildGroupGeneration(
    { layout: { people }, uploadUrls: urls(Math.max(0, ...people.map((p) => p.upload + 1))), scenePrompt, groupScene: scene },
    "v4",
  );
}

// ─── Assertions ──────────────────────────────────────────────

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}
const has = (name: string, text: string, ...needles: (string | RegExp)[]) =>
  needles.forEach((n) =>
    check(`${name}: has ${n}`, typeof n === "string" ? text.includes(n) : n.test(text)),
  );
const lacks = (name: string, text: string, ...needles: (string | RegExp)[]) =>
  needles.forEach((n) =>
    check(`${name}: lacks ${n}`, typeof n === "string" ? !text.includes(n) : !n.test(text)),
  );
function throws(name: string, fn: () => unknown, pattern: RegExp) {
  try {
    fn();
    check(name, false, "did not throw");
  } catch (e) {
    check(name, pattern.test(String((e as Error).message)), String((e as Error).message));
  }
}
// §31.6: no accidental fragments, in any prompt this script builds.
const JUNK = [/undefined/, /\[object Object\]/, /\bnull\b/, /,\s*,/, /Exclude \./, /Image 0\b/, /\.\./, /Dress code: \./];
function clean(name: string, prompt: string) {
  lacks(name, prompt, ...JUNK);
  return prompt;
}

const studio: GroupWardrobe = {
  mode: "replace",
  dressCode: "Refined semi-formal clothing for a professionally styled white studio family portrait.",
  direction: "Balance light and darker garments across both rows.",
  palette: ["soft ivory", "deep navy", "pale gray"],
  exclude: ["baseball caps", "backpack straps", "hoodies"],
};
const bench = (wardrobe?: GroupWardrobe | null): GroupScene => ({ seat: "white upholstered bench", wardrobe });

const fiveMixed = [
  person("a", 0, 0.32, SEATED),
  person("b", 1, 0.68, SEATED),
  person("c", 2, 0.25, STANDING),
  person("d", 3, 0.5, STANDING),
  person("e", 4, 0.75, STANDING),
];

// §31.1 Attachments
{
  const shuffled = [person("a", 2, 0.7, SEATED), person("b", 0, 0.3, SEATED), person("c", 1, 0.5, STANDING)];
  const r = build(shuffled, bench(studio));
  check("attachments follow layout order", JSON.stringify(r.imageUrls) === JSON.stringify([2, 0, 1].map((i) => urls(3)[i])));
  has("visual order keeps numbering", r.prompt, "- Left: Image 2.", "- Right: Image 1.", "- Image 3 stands behind the gap between Image 2 and Image 1.");
  throws("empty layout", () => build([]), /Хамгийн багадаа/);
  throws("missing upload", () => buildGroupGeneration({ layout: { people: [person("a", 3, 0.5, SEATED)] }, uploadUrls: urls(2), scenePrompt: "", groupScene: null }, "v4"), /олдсонгүй/);
  throws("invalid upload index", () => build([person("a", -1, 0.5, SEATED)]), /индекс/);
  throws("duplicate person id", () => build([person("a", 0, 0.3, SEATED), person("a", 1, 0.6, SEATED)]), /давхардсан/);
  throws("invalid coordinates", () => build([person("a", 0, Number.NaN, SEATED)]), /координат/);
  throws("same photo twice", () => build([person("a", 0, 0.3, SEATED), person("b", 0, 0.6, SEATED)]), /Нэг зургийг/);
}

// §31.2 Layouts
{
  const L = (name: string, people: GroupLayout["people"], scene: GroupScene | null = bench(studio)) =>
    clean(name, build(people, scene).prompt);
  has("one seated", L("one seated", [person("a", 0, 0.5, SEATED)]), "Image 1 is seated naturally on the white upholstered bench, near the center");
  has("one standing", L("one standing", [person("a", 0, 0.2, STANDING)]), "Image 1 is standing behind the white upholstered bench, toward the left");
  const twoSeated = L("two seated", [person("a", 0, 0.7, SEATED), person("b", 1, 0.3, SEATED)]);
  has("two seated", twoSeated, "- Left: Image 2.", "- Right: Image 1.");
  lacks("two seated", twoSeated, /standing/i);
  const twoStanding = L("two standing", [person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)]);
  has("two standing", twoStanding, "Standing arrangement behind the white upholstered bench");
  lacks("two standing", twoStanding, /seated (row|subject)/i, "Front row");
  has("one seated + one standing (direct)", L("1+1", [person("a", 0, 0.5, SEATED), person("b", 1, 0.52, STANDING)]), "- Image 2 stands naturally behind Image 1, with their face unobstructed.");
  has("one seated + one standing (offset)", L("1+1o", [person("a", 0, 0.5, SEATED), person("b", 1, 0.3, STANDING)]), "- Image 2 stands behind and to the left of Image 1.");
  has("two seated + one between", L("2+1", [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.5, STANDING)]), "- Image 3 stands behind the gap between Image 1 and Image 2.");
  has("two seated + one left (asymmetric)", L("2+1l", [person("a", 0, 0.4, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.15, STANDING)]), "- Image 3 stands behind and to the left of Image 1.");
  const oneTwo = L("1+2", [person("a", 0, 0.5, SEATED), person("b", 1, 0.3, STANDING), person("c", 2, 0.7, STANDING)]);
  has("one seated + two standing", oneTwo, "- Image 2 stands behind and to the left of Image 1.", "- Image 3 stands behind and to the right of Image 1.");
  const twoTwo = L("2+2", [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.31, STANDING), person("d", 3, 0.69, STANDING)]);
  has("two seated + two standing", twoTwo, "- Image 3 stands naturally behind Image 1", "- Image 4 stands naturally behind Image 2");
  const twoThree = L("2+3", fiveMixed);
  has("two seated + three standing", twoThree, "Front row — seated side by side on the same white upholstered bench", "- Image 3 stands naturally behind Image 1, with their face unobstructed.", "- Image 4 stands behind the gap between Image 1 and Image 2.", "- Image 5 stands naturally behind Image 2, with their face unobstructed.");
  const threeTwo = L("3+2", [person("a", 0, 0.2, SEATED), person("b", 1, 0.5, SEATED), person("c", 2, 0.8, SEATED), person("d", 3, 0.35, STANDING), person("e", 4, 0.65, STANDING)]);
  has("three seated + two standing", threeTwo, "- Image 4 stands behind the gap between Image 1 and Image 2.", "- Image 5 stands behind the gap between Image 2 and Image 3.");
  const five = L("five seated", [0.9, 0.1, 0.5, 0.3, 0.7].map((x, i) => person(`p${i}`, i, x, SEATED)));
  has("five seated", five, "- Far left: Image 2.", "- Left: Image 4.", "- Center: Image 3.", "- Right: Image 5.", "- Far right: Image 1.");
  const standNull = L("all standing, seat null", [person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)], { seat: null, wardrobe: studio });
  lacks("all standing, seat null", standNull, /sofa|bench|seated/i);
  const seatNull = L("all seated, seat null", [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED)], { seat: null, wardrobe: studio });
  lacks("all seated, seat null", seatNull, /sofa|bench/i);
  has("legacy missing scene → sofa", L("legacy", [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED)], null), "on the same sofa");
  const dup = L("duplicate anchors", [person("a", 0, 0.5, SEATED), person("b", 1, 0.47, STANDING), person("c", 2, 0.53, STANDING)]);
  check("duplicate anchors: one direct only", (dup.match(/stands naturally behind Image 1/g) ?? []).length === 1, dup);
}

// §31.3 Wardrobe modes
{
  const replace = clean("replace", build(fiveMixed, bench(studio)).prompt);
  has("replace", replace,
    "The reference images establish personal identity, not wardrobe.",
    "Replace the original clothing of every reference person.",
    "Dress code: Refined semi-formal clothing for a professionally styled white studio family portrait.",
    "Balance light and darker garments across both rows.",
    "balanced selection of soft ivory, deep navy, and pale gray.",
    "Exclude baseball caps, backpack straps, and hoodies.",
    "Preserve recognizable facial geometry");
  lacks("replace", replace, /retain reference garments/i, /if it suits/i, /when it suits/i, /Preserve the original clothing/);

  const adaptive = clean("adaptive", build(fiveMixed, bench({ mode: "adaptive", dressCode: "Smart casual." })).prompt);
  has("adaptive", adaptive, "Retain reference garments only when they already satisfy the intended dress code", "Replace unsuitable or incomplete outfits.", "Dress code: Smart casual.", "Reference clothing is secondary");
  lacks("adaptive", adaptive, "Replace the original clothing of every", "palette, season");

  const preserve = clean("preserve", build(fiveMixed, bench({ ...studio, mode: "preserve" })).prompt);
  has("preserve", preserve, "Preserve the original clothing, colors, and visible garment details");
  lacks("preserve", preserve, /Replace/, "Exclude", "Remove incidental", "Dress code", "not wardrobe", "soft ivory");

  const missing = clean("missing config", build(fiveMixed, bench(undefined)).prompt);
  has("missing config → adaptive fallback", missing, "Retain reference garments only when", "Dress code: Polished, age-appropriate clothing");
  const nullCfg = clean("null config", build(fiveMixed, bench(null)).prompt);
  check("null config = missing config", nullCfg === missing);

  // Invalid stored values never reach the prompt.
  for (const bad of [
    "replace",
    [],
    { mode: "nope" },
    { mode: "replace", palette: "navy" },
    { mode: "replace", exclude: [1, 2] },
    { mode: "replace", dressCode: { x: 1 } },
    { mode: "replace", direction: "x".repeat(2001) },
  ]) {
    const r = parseGroupWardrobe(bad);
    check(`invalid ${JSON.stringify(bad).slice(0, 40)} → null + warning`, r.wardrobe === null && !!r.warning);
  }
  const norm = normalizeGroupWardrobe({ mode: "replace", dressCode: "  a  b ", palette: ["navy", " Navy ", "", "ivory"], exclude: [] });
  check("normalize trims, dedupes, drops empties", JSON.stringify(norm) === JSON.stringify({ mode: "replace", dressCode: "a b", palette: ["navy", "ivory"] }), JSON.stringify(norm));
  check("normalize null → null", normalizeGroupWardrobe(null) === null);
  const solo = clean("solo replace", build([person("a", 0, 0.5, SEATED)], bench({ ...studio, dressCode: "Smart casual." })).prompt);
  has("solo replace", solo, "Replace the original reference outfit");
  lacks("solo replace", solo, "every reference person", "Give each person", "family", /\bgroup\b/);
  // The builder must not mutate or share the configuration it was given.
  const frozen = Object.freeze({ ...studio, palette: Object.freeze([...studio.palette!]) as string[] });
  build(fiveMixed, bench(frozen));
  check("config not mutated", frozen.palette!.length === 3);
}

// §31.4 Anatomy / framing
{
  const mixed = build(fiveMixed, bench(studio)).prompt;
  has("mixed rows", mixed,
    "upright posture and realistic body depth",
    "full natural torso length",
    "without shortening or flattening the underlying standing bodies",
    "head heights and shoulder lines to vary naturally",
    "move the camera farther back rather than compressing bodies",
    "comfortable headroom above the tallest standing subject",
    "rather than bending forward");
  const seated = build([person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED)], bench(studio)).prompt;
  lacks("all seated", seated, /standing/i);
  const standing = build([person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)], bench(studio)).prompt;
  lacks("all standing", standing, /seated/i, /\blaps?\b/);
}

// §31.5 Scene
{
  const scene = "Photograph with a 85mm lens. Warm library light.";
  const p = build(fiveMixed, bench(studio), scene).prompt;
  check("scene included once", p.split(scene).length === 2);
  lacks("no builder lens", p.replace(scene, ""), /\d+\s?mm/);
  has("empty scene fallback", build(fiveMixed, bench(studio), "  ").prompt, "Use a level camera and a natural portrait perspective.");
  lacks("no example identities", p, /grandfather|grandmother|year-old|entirely original/i);
  has("section order", p.replace(/\n/g, " "), /Reference identity:.*Subject placement:.*Anatomical scale and body proportions:.*Wardrobe and styling:.*Pose and expression:.*Camera, environment and lighting:.*Camera framing:.*Photographic realism:/);
}

// Dispatcher
{
  const saved = process.env.GROUP_PROMPT_VERSION;
  const cases: [string | undefined, string][] = [[undefined, "v5"], ["v4", "v4"], ["v3", "v3"], [" V2 ", "v2"], ["v1", "v1"], ["v9", "v5"]];
  for (const [env, want] of cases) {
    if (env === undefined) delete process.env.GROUP_PROMPT_VERSION;
    else process.env.GROUP_PROMPT_VERSION = env;
    check(`GROUP_PROMPT_VERSION=${env} → ${want}`, groupPromptVersion() === want);
  }
  if (saved === undefined) delete process.env.GROUP_PROMPT_VERSION;
  else process.env.GROUP_PROMPT_VERSION = saved;
  const layout = { people: fiveMixed };
  const v2 = buildGroupGeneration({ layout, uploadUrls: urls(5), scenePrompt: "S.", groupScene: bench(studio) }, "v2").prompt;
  lacks("v2 ignores wardrobe config", v2, "soft ivory");
}

// Head-to-body proportion (docs/family-presets-fix-v3.md §14)
{
  const sectionOf = (prompt: string, title: string) => {
    const m = prompt.match(new RegExp(`(^|\\n\\n)${title}:\\n([\\s\\S]*?)(?=\\n\\n[A-Z][^\\n]*:\\n|$)`));
    return m ? m[2] : "";
  };
  const mixed = build(fiveMixed, bench(studio)).prompt;
  const id = sectionOf(mixed, "Reference identity");
  has("14.1 identity/scale", id,
    "Preserve recognizable facial geometry",
    "Preserve internal facial geometry and recognizable facial shape independently of the overall physical scale of the head.",
    "not absolute head size or facial prominence",
    "crop, magnification, selfie perspective, and head-to-frame occupancy");
  check("14.1 source perspective said once", (mixed.match(/perspective distortion|selfie perspective/g) ?? []).length === 1);
  const an = sectionOf(mixed, "Anatomical scale and body proportions");
  has("14.2 body-relative head", an, "neck, collarbones, shoulder structure, ribcage, chest, and torso", "without an oversized-head or undersized-torso appearance", "Preserve individual facial shape and recognizable body build");
  has("14.3 mixed rows", mixed, "full natural torso length", "Apply natural physical occlusion", "perspective scaling to each subject's entire body", "head, shoulders, and torso at the same physical scale");
  lacks("14.3 no head-only reduction", mixed, /smaller (head|face)/i, /reduce (the |every |all )?(head|face)/i);
  const seated = build([person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED)], bench(studio)).prompt;
  has("14.4 all seated keeps scale", seated, "Scale each head naturally", "one consistent camera projection");
  lacks("14.4 all seated", seated, /standing/i, "entire body");
  const standing = build([person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)], bench(studio)).prompt;
  has("14.5 all standing keeps scale", standing, "Scale each head naturally");
  lacks("14.5 all standing", standing, /seated/i);
  has("14.6 children", mixed, "naturally different proportions of children");
  lacks("14.9 prohibited", mixed, /\d+\s?%/, /heads? tall/i, /head widths?/i, /same (head )?size/i, /wider shoulders/i, /slim(mer)? (the )?(face|cheeks)/i, /narrow(er)? (the )?face/i, /Image \d+'s head (size|smaller)/i);
  const solo = build([person("a", 0, 0.5, SEATED)], bench(studio)).prompt;
  has("solo scale", solo, "Scale the head naturally in relation to the person's own neck", "Use the reference to establish identity");
  lacks("solo scale", solo, "references", "each head", "across individuals");

  // 14.7/14.8: everything outside identity/anatomy/realism is v3's, verbatim —
  // framing, wardrobe, placement, pose, scene — across layouts and modes.
  const layouts = [fiveMixed, [person("a", 0, 0.5, SEATED)], [person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)], [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.5, STANDING)]];
  const scenes: GroupScene[] = [bench(studio), bench(null), { seat: null, wardrobe: { ...studio, mode: "preserve" } }, bench({ mode: "adaptive" })];
  for (const [li, people] of layouts.entries()) for (const [si, sc] of scenes.entries()) {
    const input = { layout: { people }, uploadUrls: urls(people.length), scenePrompt: "SCENE.", groupScene: sc };
    const v3 = buildGroupGeneration(input, "v3"), v4 = buildGroupGeneration(input, "v4");
    check(`attachments unchanged ${li}/${si}`, JSON.stringify(v3.imageUrls) === JSON.stringify(v4.imageUrls));
    for (const t of ["Subject placement", "Wardrobe and styling", "Wardrobe", "Pose and expression", "Camera, environment and lighting", "Camera framing"]) {
      check(`v3 = v4 "${t}" ${li}/${si}`, sectionOf(v3.prompt, t) === sectionOf(v4.prompt, t));
    }
    check(`v3 = v4 task ${li}/${si}`, v3.prompt.split("\n\n")[0] === v4.prompt.split("\n\n")[0]);
  }
  const fam13 = sectionOf(mixed, "Wardrobe and styling");
  has("14.7 fam-013-style wardrobe intact", fam13, "Replace the original clothing of every reference person.", "Dress code: Refined semi-formal", "soft ivory, deep navy, and pale gray", "Exclude baseball caps");
}

// ─── Previews ────────────────────────────────────────────────

const args = process.argv.slice(2);
if (args[0] === "--preview") {
  type Row = { id: string; internal_prompt: string; group_seat: string | null; group_wardrobe?: unknown };
  const rows = JSON.parse(readFileSync(args[1], "utf8")) as Row[];
  const ids = args.slice(2);
  for (const row of rows.filter((r) => !ids.length || ids.includes(r.id))) {
    const { wardrobe, warning } = parseGroupWardrobe(row.group_wardrobe ?? null);
    const { prompt } = build(fiveMixed, { seat: row.group_seat, wardrobe }, row.internal_prompt);
    clean(`preview ${row.id}`, prompt);
    const words = prompt.split(/\s+/).filter(Boolean).length;
    console.log(`\n===== ${row.id} · ${wardrobe?.mode ?? "no config (adaptive fallback)"}${warning ? ` · INVALID: ${warning}` : ""} · ${prompt.length} chars, ${words} words =====\n`);
    console.log(prompt);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;

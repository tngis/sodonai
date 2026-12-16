// Family presets v5 checks (docs/family-presets-v5.md) — no provider call,
// no network, no DB. The repo has no test runner; run with tsx:
//
//   NODE_OPTIONS=--conditions=react-server npx -y tsx --tsconfig tsconfig.json \
//     scripts/family-presets-v5-check.ts [--base presets-export.json] [--examples DIR]
//
// Reads the generator output docs/family-presets-v5/family-presets-v5.json
// (node scripts/generate-family-presets-v5.mjs). --base compares it with a DB
// export; --examples writes the review prompts of docs/family-presets-v5.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildGroupGeneration, promptOutputRatio } from "@/lib/group-layout-prompt";
import { buildGroupGeneration as buildV5 } from "@/lib/group-layout-prompt-v5";
import type { GroupLayout, GroupPerson, GroupScene } from "@/lib/group-layout";
import { DEFAULT_WARDROBE, normalizeGroupWardrobe, type GroupWardrobe } from "@/lib/group-wardrobe";

const PRESETS_FILE = "docs/family-presets-v5/family-presets-v5.json";
const SEATED = 0.75;
const STANDING = 0.25;

type Preset = {
  id: string;
  category_id: string;
  internal_prompt: string;
  group_seat: string | null;
  group_wardrobe: GroupWardrobe;
  example_output_prompt: string;
  output_ratio: string;
  is_active: boolean;
  [key: string]: unknown;
};

// ─── Harness ─────────────────────────────────────────────────

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}
const has = (name: string, text: string, ...needles: (string | RegExp)[]) =>
  needles.forEach((n) => check(`${name}: has ${n}`, typeof n === "string" ? text.includes(n) : n.test(text)));
const lacks = (name: string, text: string, ...needles: (string | RegExp)[]) =>
  needles.forEach((n) => check(`${name}: lacks ${n}`, typeof n === "string" ? !text.includes(n) : !n.test(text)));
function throws(name: string, fn: () => unknown, pattern: RegExp) {
  try {
    fn();
    check(name, false, "did not throw");
  } catch (e) {
    check(name, pattern.test((e as Error).message), (e as Error).message);
  }
}
const count = (text: string, needle: string) => text.split(needle).length - 1;

const person = (id: string, upload: number, x: number, y: number): GroupPerson => ({ id, upload, x, y });
const urls = (n: number) => Array.from({ length: n }, (_, i) => `https://example.test/ref-${i}.png`);
const JUNK = [/undefined/, /\[object Object\]/, /\bnull\b/, /\bfalse\b/, /,\s*,/, /Exclude \./, /Image 0\b/, /\.\./, /:\s*\./];

function v5(people: GroupPerson[], scene?: GroupScene | null, scenePrompt = "SCENE.", outputRatio: string | null = "4:3") {
  const n = Math.max(0, ...people.map((p) => p.upload + 1));
  return buildV5({ layout: { people }, uploadUrls: urls(n), scenePrompt, groupScene: scene, outputRatio });
}
function clean(name: string, prompt: string) {
  lacks(name, prompt, ...JUNK);
  return prompt;
}

const SECTIONS = [
  "Identity preservation",
  "Subject placement",
  "Body proportions and scale",
  "Pose and expression",
  /Wardrobe( and styling)?/,
  "Camera, setting and lighting",
  "Composition and focus",
  "Photographic finish",
];

const studio: GroupWardrobe = {
  mode: "replace",
  dressCode: "Refined semi-formal studio clothing.",
  direction: "Use tailored shirts and fine knitwear.",
  palette: ["soft ivory", "deep navy"],
  exclude: ["baseball caps", "hoodies"],
};
const bench = (wardrobe?: GroupWardrobe | null): GroupScene => ({ seat: "white upholstered bench", wardrobe });

// ─── 21.1 Subject count ──────────────────────────────────────

const WORDS = ["", "one", "two", "three", "four", "five"];
for (let n = 1; n <= 5; n++) {
  const people = Array.from({ length: n }, (_, i) => person(`p${i}`, i, (i + 1) / (n + 1), SEATED));
  const r = v5(people, bench(studio));
  check(`21.1 ${n} attachments`, r.imageUrls.length === n);
  if (n === 1) has("21.1 solo task", r.prompt, "portrait of the person in Image 1, with no other people");
  else has(`21.1 ${n} people`, r.prompt, `exactly ${WORDS[n]} people`);
  clean(`21.1 ${n}`, r.prompt);
}

// ─── 21.2 Attachment ordering ────────────────────────────────

{
  const layout = [person("A", 2, 0.8, SEATED), person("B", 0, 0.2, SEATED), person("C", 1, 0.5, SEATED)];
  const frozen = Object.freeze(layout.map((p) => Object.freeze({ ...p })));
  const u = Object.freeze(urls(3));
  const r = buildV5({ layout: { people: frozen as GroupPerson[] }, uploadUrls: u as string[], scenePrompt: "S.", groupScene: bench(studio) });
  check("21.2 attachments follow layout order", JSON.stringify(r.imageUrls) === JSON.stringify([u[2], u[0], u[1]]));
  has("21.2 visual order keeps numbering", r.prompt, "- Left: Image 2.", "- Center: Image 3.", "- Right: Image 1.");
  check("21.2 inputs not mutated", frozen[0].upload === 2 && u.length === 3);
}

// ─── 21.3 Layouts + v4 spatial equivalence ───────────────────

// Reduce a prompt's placement lines to a version-neutral form, so v4's and
// v5's different wording can be compared: "Image 3|direct|Image 1".
function spatial(prompt: string): string[] {
  return prompt
    .split("\n")
    .filter((l) => l.startsWith("- "))
    .map((l) => {
      const m = l.match(/^- (Image \d+):? (?:stands )?(.*)\.$/);
      if (!m) return l; // "- Left: Image 2." seated / standing-only rows
      const [, who, where] = m;
      const refs = where.match(/Image \d+/g)?.join(",");
      const kind = /gap between/.test(where) ? "between" : /to the (left|right)/.test(where) ? `offset-${RegExp.$1}` : /behind/.test(where) ? "direct" : where;
      return `${who}|${kind}|${refs}`;
    });
}
{
  const L: Record<string, GroupPerson[]> = {
    "solo seated": [person("a", 0, 0.5, SEATED)],
    "solo standing": [person("a", 0, 0.2, STANDING)],
    "two seated": [person("a", 0, 0.7, SEATED), person("b", 1, 0.3, SEATED)],
    "two standing": [person("a", 0, 0.3, STANDING), person("b", 1, 0.7, STANDING)],
    "three seated": [person("a", 0, 0.2, SEATED), person("b", 1, 0.5, SEATED), person("c", 2, 0.8, SEATED)],
    "five standing": [0.1, 0.3, 0.5, 0.7, 0.9].map((x, i) => person(`p${i}`, i, x, STANDING)),
    "2 seated + 3 standing": [person("a", 0, 0.32, SEATED), person("b", 1, 0.68, SEATED), person("c", 2, 0.2, STANDING), person("d", 3, 0.5, STANDING), person("e", 4, 0.8, STANDING)],
    "1 seated + 4 standing": [person("a", 0, 0.5, SEATED), person("b", 1, 0.15, STANDING), person("c", 2, 0.35, STANDING), person("d", 3, 0.65, STANDING), person("e", 4, 0.85, STANDING)],
    "4 seated + 1 standing": [person("a", 0, 0.2, SEATED), person("b", 1, 0.4, SEATED), person("c", 2, 0.6, SEATED), person("d", 3, 0.8, SEATED), person("e", 4, 0.5, STANDING)],
    direct: [person("a", 0, 0.5, SEATED), person("b", 1, 0.52, STANDING)],
    between: [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.5, STANDING)],
    "left offset": [person("a", 0, 0.5, SEATED), person("b", 1, 0.3, STANDING)],
    "right offset": [person("a", 0, 0.5, SEATED), person("b", 1, 0.7, STANDING)],
    "duplicate direct claims": [person("a", 0, 0.5, SEATED), person("b", 1, 0.47, STANDING), person("c", 2, 0.53, STANDING)],
    asymmetry: [person("a", 0, 0.4, SEATED), person("b", 1, 0.7, SEATED), person("c", 2, 0.15, STANDING)],
  };
  const expect: Record<string, string[]> = {
    direct: ["Image 2|direct|Image 1"],
    between: ["Image 3|between|Image 1,Image 2"],
    "left offset": ["Image 2|offset-left|Image 1"],
    "right offset": ["Image 2|offset-right|Image 1"],
    asymmetry: ["Image 3|offset-left|Image 1"],
  };
  for (const [name, people] of Object.entries(L)) {
    for (const scene of [bench(studio), { seat: null, wardrobe: studio }, null] as (GroupScene | null)[]) {
      const input = { layout: { people }, uploadUrls: urls(people.length), scenePrompt: "S.", groupScene: scene };
      const p5 = clean(`21.3 ${name}`, buildV5({ ...input, outputRatio: "4:3" }).prompt);
      const p4 = buildGroupGeneration(input, "v4").prompt;
      check(`21.3 ${name} matches v4 placement (seat ${scene?.seat ?? scene})`, JSON.stringify(spatial(p5)) === JSON.stringify(spatial(p4)), `${spatial(p5)} vs ${spatial(p4)}`);
      const allSeated = people.every((p) => p.y >= 0.5);
      const allStanding = people.every((p) => p.y < 0.5);
      if (allSeated) lacks(`21.3 ${name} all seated`, p5, /standing/i);
      if (allStanding) lacks(`21.3 ${name} all standing`, p5, /seated/i, /\blaps?\b/);
      if (scene && scene.seat === null) lacks(`21.3 ${name} null furniture`, p5, /sofa|bench/);
      if (scene === null && !allStanding) has(`21.3 ${name} legacy sofa`, p5, "sofa");
    }
    const exp = expect[name];
    if (exp) {
      const got = spatial(v5(people, bench(studio)).prompt).filter((l) => l.includes("|"));
      check(`21.3 ${name} kinds`, JSON.stringify(got) === JSON.stringify(exp), JSON.stringify(got));
    }
  }
  const dup = spatial(v5(L["duplicate direct claims"], bench(studio)).prompt).filter((l) => l.includes("|direct|"));
  check("21.3 one direct owner per seat", dup.length === 1, JSON.stringify(dup));
}

// ─── 21.4 Wardrobe ───────────────────────────────────────────

{
  const five = [person("a", 0, 0.32, SEATED), person("b", 1, 0.68, SEATED), person("c", 2, 0.25, STANDING), person("d", 3, 0.5, STANDING), person("e", 4, 0.75, STANDING)];
  const W = (w: GroupWardrobe | null | undefined) => clean("21.4", v5(five, bench(w)).prompt);
  const replace = W(studio);
  has("21.4 replace", replace, "Replace every person's original clothing", "Dress code: Refined semi-formal studio clothing.", "Use tailored shirts and fine knitwear.", "soft ivory, deep navy", "Exclude baseball caps and hoodies.", "Omit incidental accessories", "must not change anyone's identity");
  lacks("21.4 replace", replace, /Retain reference clothing/, /Preserve each person's original clothing/);
  check("21.4 replace instruction once", count(replace, "Replace every person's original clothing") === 1);
  const adaptive = W({ mode: "adaptive", dressCode: "Smart casual." });
  has("21.4 adaptive", adaptive, "Retain reference clothing only when it satisfies", "Replace unsuitable or incomplete outfits.", "Dress code: Smart casual.");
  const preserve = W({ ...studio, mode: "preserve" });
  has("21.4 preserve", preserve, "Preserve each person's original clothing");
  lacks("21.4 preserve", preserve, /Replace/, "Dress code", "palette", "Exclude", "Omit incidental", "Coordinate the outfits", "soft ivory");
  has("21.4 preserve keeps own logos", preserve, "No added text, logos");
  const fallback = W(undefined);
  check("21.4 DEFAULT_WARDROBE = missing", fallback === W(null) && fallback === W(DEFAULT_WARDROBE));
  has("21.4 DEFAULT_WARDROBE", fallback, "Retain reference clothing only when", "Dress code: Polished, age-appropriate clothing");
  for (const [name, w] of [
    ["missing palette", { mode: "replace" as const, dressCode: "X." }],
    ["empty palette", { mode: "replace" as const, palette: [] }],
    ["missing exclusions", { mode: "replace" as const, palette: ["navy"] }],
    ["empty exclusions", { mode: "replace" as const, exclude: [] }],
  ] as [string, GroupWardrobe][]) {
    const p = W(w);
    lacks(`21.4 ${name}`, p, "palette: .", "Exclude .", /palette:\s*$/m);
  }
  const deel = W({ mode: "replace", dressCode: "Authentic Mongolian deels.", direction: "Dress each person in an authentic Mongolian deel with a structured high standing collar." });
  has("21.4 deel", deel, "authentic Mongolian deel with a structured high standing collar");
}

// ─── 21.5 Aspect ratios ──────────────────────────────────────

{
  const two = [person("a", 0, 0.3, SEATED), person("b", 1, 0.7, SEATED)];
  const R = (r: string | null) => v5(two, bench(studio), "S.", r).prompt;
  has("21.5 4:3", R("4:3"), "Horizontal landscape composition, 4:3 aspect ratio.");
  has("21.5 3:4", R("3:4"), "Vertical portrait composition, 3:4 aspect ratio.");
  has("21.5 1:1", R("1:1"), "Square composition, 1:1 aspect ratio.");
  has("21.5 16:9", R("16:9"), "Horizontal landscape composition, 16:9 aspect ratio.");
  has("21.5 9:16", R("9:16"), "Vertical portrait composition, 9:16 aspect ratio.");
  has("21.5 whitespace", R("  4 : 3 "), "4:3 aspect ratio.");
  for (const r of [null, ""]) lacks(`21.5 ${JSON.stringify(r)}`, R(r), "aspect ratio");
  for (const bad of ["0:3", "4:0", "-1:2", "abc", "4:", ":3", "Original"]) {
    throws(`21.5 builder rejects ${bad}`, () => R(bad), /харьцаа/);
    check(`21.5 pipeline drops ${bad}`, promptOutputRatio(bad) === null);
  }
  check("21.5 pipeline keeps 4:3", promptOutputRatio(" 4 : 3 ") === "4:3");
  const viaPipeline = buildGroupGeneration({ layout: { people: two }, uploadUrls: urls(2), scenePrompt: "S.", groupScene: bench(studio), outputRatio: "Original" }, "v5").prompt;
  lacks("21.5 pipeline 'Original' → no ratio line", viaPipeline, "aspect ratio");
}

// ─── 21.6 Validation ─────────────────────────────────────────

{
  const P = (people: GroupPerson[], u = urls(3)) => () => buildV5({ layout: { people }, uploadUrls: u, scenePrompt: "S." });
  throws("21.6 empty layout", P([]), /Хамгийн багадаа/);
  throws("21.6 duplicate ids", P([person("a", 0, 0.3, SEATED), person("a", 1, 0.6, SEATED)]), /давхардсан/);
  throws("21.6 duplicate uploads", P([person("a", 0, 0.3, SEATED), person("b", 0, 0.6, SEATED)]), /Нэг зургийг/);
  throws("21.6 missing url", P([person("a", 5, 0.3, SEATED)]), /олдсонгүй/);
  throws("21.6 empty url", P([person("a", 0, 0.3, SEATED)], ["  "]), /олдсонгүй/);
  throws("21.6 invalid coordinates", P([person("a", 0, Number.NaN, SEATED)]), /координат/);
  throws("21.6 negative upload", P([person("a", -1, 0.3, SEATED)]), /индекс/);
  throws("21.6 non-integer upload", P([person("a", 0.5, 0.3, SEATED)]), /индекс/);
}

// ─── 21.7 Prompt architecture ────────────────────────────────

function architecture(name: string, prompt: string, scene: string) {
  let at = -1;
  for (const s of SECTIONS) {
    const re = new RegExp(`(^|\\n)${typeof s === "string" ? s : s.source}:\\n`, "g");
    const hits = [...prompt.matchAll(re)];
    check(`21.7 ${name}: "${s}" once`, hits.length === 1, String(hits.length));
    const i = hits[0]?.index ?? -1;
    check(`21.7 ${name}: "${s}" in order`, i > at);
    at = i;
  }
  check(`21.7 ${name}: scene once`, count(prompt, scene) === 1);
  lacks(`21.7 ${name}: no lens outside scene`, prompt.replace(scene, ""), /\d+\s?mm/);
  lacks(`21.7 ${name}: no example people`, prompt, /grandfather|grandmother|grandson|granddaughter|year-old|Generate original|Mongolian family members/i);
}

// ─── 21.8 Preset data ────────────────────────────────────────

const presets = JSON.parse(readFileSync(PRESETS_FILE, "utf8")) as Preset[];
const IDS = Array.from({ length: 21 }, (_, i) => `fam-${String(i + 1).padStart(3, "0")}`);
const EXAMPLE_COUNTS: Record<string, number> = {
  "fam-001": 4, "fam-002": 5, "fam-003": 3, "fam-004": 4, "fam-005": 5, "fam-006": 4, "fam-007": 5,
  "fam-008": 3, "fam-009": 4, "fam-010": 5, "fam-011": 3, "fam-012": 4, "fam-013": 5, "fam-014": 4,
  "fam-015": 3, "fam-016": 5, "fam-017": 4, "fam-018": 5, "fam-019": 3, "fam-020": 5, "fam-021": 4,
};
const DEEL = new Set(["fam-006", "fam-009", "fam-010", "fam-011", "fam-012"]);
const REQUIRED = ["id", "category_id", "name_mn", "name_en", "output_ratio", "internal_prompt", "group_seat", "group_wardrobe", "example_output_prompt", "warnings_mn", "description_mn", "description_en", "example_output", "is_active", "ai_model", "required_min", "required_max"];
check("21.8 21 records", presets.length === 21);
check("21.8 ids", JSON.stringify(presets.map((p) => p.id).sort()) === JSON.stringify(IDS));
check("21.8 unique", new Set(presets.map((p) => p.id)).size === presets.length);
check("21.8 active = fam-001/002/013/016", JSON.stringify(presets.filter((p) => p.is_active).map((p) => p.id).sort()) === JSON.stringify(["fam-001", "fam-002", "fam-013", "fam-016"]));
for (const p of presets) {
  check(`21.8 ${p.id} cat-family`, p.category_id === "cat-family");
  check(`21.8 ${p.id} 4:3`, p.output_ratio === "4:3");
  for (const k of REQUIRED) check(`21.8 ${p.id} has ${k}`, p[k] !== undefined && p[k] !== "");
  let w: GroupWardrobe | null = null;
  try {
    w = normalizeGroupWardrobe(p.group_wardrobe);
  } catch (e) {
    check(`21.8 ${p.id} wardrobe valid`, false, (e as Error).message);
  }
  check(`21.8 ${p.id} wardrobe unchanged by normalization`, JSON.stringify(w && { ...w }) === JSON.stringify({ mode: p.group_wardrobe.mode, dressCode: p.group_wardrobe.dressCode, direction: p.group_wardrobe.direction, palette: p.group_wardrobe.palette, exclude: p.group_wardrobe.exclude }));
  check(`21.8 ${p.id} replace`, p.group_wardrobe.mode === "replace");
  const ex = p.example_output_prompt;
  check(`21.8 ${p.id} example has scene`, ex.includes(p.internal_prompt));
  check(`21.8 ${p.id} example scene once`, count(ex, p.internal_prompt) === 1);
  has(`21.8 ${p.id} example count`, ex, `exactly ${WORDS[EXAMPLE_COUNTS[p.id]]} Mongolian family members`);
  check(`21.8 ${p.id} example people listed`, ex.split("\n").filter((l) => /^- /.test(l)).length === EXAMPLE_COUNTS[p.id]);
  has(`21.8 ${p.id} example 4:3`, ex, "Horizontal landscape composition, 4:3 aspect ratio.");
  has(`21.8 ${p.id} example furniture`, ex, p.group_seat ?? "");
  lacks(`21.8 ${p.id} example junk`, ex, ...JUNK.filter((r) => r.source !== ":\\s*\\."));
  if (DEEL.has(p.id)) {
    has(`21.8 ${p.id} deel wardrobe`, p.group_wardrobe.direction ?? "", /Mongolian deel/, /high standing collar/, /asymmetrical overlapping front/, /fastenings/, /long sleeves/);
    has(`21.8 ${p.id} deel example`, ex, "Traditional clothing construction:", "Mongolian deel");
  } else {
    lacks(`21.8 ${p.id} no deel`, ex + p.group_wardrobe.direction, /\bdeel\b/i);
  }
  lacks(`21.8 ${p.id} scene has no people/layout`, p.internal_prompt, /\bimage\s+\d+/i, /year-old/i, /grand(father|mother|son|daughter)/i, /\bexactly\b/i, /front row|back row/i, /4:3|aspect ratio/i, /identity/i);
  has(`21.8 ${p.id} scene has a lens`, p.internal_prompt, /\d+mm/);
}

// --base: everything outside the seven refactored fields equals the DB export.
const baseArg = process.argv.indexOf("--base");
if (baseArg !== -1) {
  const basePath = process.argv[baseArg + 1];
  if (!basePath) throw new Error("--base needs a file path.");
  const base = new Map((JSON.parse(readFileSync(basePath, "utf8")) as Preset[]).map((r) => [r.id, r]));
  const REFACTORED = new Set(["internal_prompt", "group_wardrobe", "group_seat", "example_output_prompt", "warnings_mn", "description_mn", "description_en"]);
  for (const p of presets) {
    const live = base.get(p.id);
    check(`21.8 ${p.id} in base`, !!live);
    if (!live) continue;
    for (const k of Object.keys(p)) {
      if (!REFACTORED.has(k)) check(`21.8 ${p.id}.${k} preserved`, JSON.stringify(p[k]) === JSON.stringify(live[k]));
    }
  }
}

// ─── 21.9 Integration matrix: 21 presets × 5 layouts ─────────

const MATRIX: Record<string, GroupPerson[]> = {
  "A 2 seated": [person("a", 0, 0.35, SEATED), person("b", 1, 0.65, SEATED)],
  "B 2+1": [person("a", 0, 0.35, SEATED), person("b", 1, 0.65, SEATED), person("c", 2, 0.5, STANDING)],
  "C 2+2": [person("a", 0, 0.35, SEATED), person("b", 1, 0.65, SEATED), person("c", 2, 0.25, STANDING), person("d", 3, 0.75, STANDING)],
  "D 2+3": [person("a", 0, 0.32, SEATED), person("b", 1, 0.68, SEATED), person("c", 2, 0.25, STANDING), person("d", 3, 0.5, STANDING), person("e", 4, 0.75, STANDING)],
  "E 5 standing": [0.1, 0.3, 0.5, 0.7, 0.9].map((x, i) => person(`p${i}`, i, x, STANDING)),
};
let combos = 0;
for (const p of presets) {
  for (const [name, people] of Object.entries(MATRIX)) {
    const label = `21.9 ${p.id} ${name}`;
    let r: { imageUrls: string[]; prompt: string };
    try {
      r = buildGroupGeneration({ layout: { people } as GroupLayout, uploadUrls: urls(people.length), scenePrompt: p.internal_prompt, groupScene: { seat: p.group_seat, wardrobe: normalizeGroupWardrobe(p.group_wardrobe) }, outputRatio: p.output_ratio }, "v5");
    } catch (e) {
      check(label, false, (e as Error).message);
      continue;
    }
    combos++;
    check(`${label} attachments`, r.imageUrls.length === people.length);
    const refs = new Set(r.prompt.match(/Image \d+/g));
    check(`${label} image refs`, refs.size === people.length && [...refs].every((x) => Number(x.slice(6)) <= people.length));
    architecture(label, r.prompt, p.internal_prompt);
    has(`${label} wardrobe`, r.prompt, `Dress code: ${p.group_wardrobe.dressCode}`);
    if (p.group_seat) has(`${label} furniture`, r.prompt, p.group_seat);
    has(`${label} ratio`, r.prompt, "Horizontal landscape composition, 4:3 aspect ratio.");
    clean(label, r.prompt);
  }
}
check("21.9 105 combinations built", combos === 105, String(combos));

// ─── Review prompts (--examples DIR) ─────────────────────────

const exArg = process.argv.indexOf("--examples");
if (exArg !== -1) {
  const dir = process.argv[exArg + 1];
  if (!dir) throw new Error("--examples needs a directory.");
  mkdirSync(dir, { recursive: true });
  const byId = new Map(presets.map((p) => [p.id, p]));
  const four = [person("a", 0, 0.35, SEATED), person("b", 1, 0.65, SEATED), person("c", 2, 0.25, STANDING), person("d", 3, 0.75, STANDING)];
  const cases: [string, GroupPerson[], string][] = [
    ["fam-002", MATRIX["D 2+3"], "five people — two seated, three standing — 4:3"],
    ["fam-006", four, "four people — two seated, two standing — traditional Mongolian deels"],
    ["fam-013", MATRIX["D 2+3"], "five people — two seated, three standing — white studio"],
    ["fam-016", MATRIX["D 2+3"], "five people — two seated, three standing — pastel studio"],
    ["fam-018", MATRIX["D 2+3"], "five people — two seated, three standing — winter clothing"],
  ];
  for (const [id, people, title] of cases) {
    const p = byId.get(id)!;
    const { prompt } = buildGroupGeneration({ layout: { people }, uploadUrls: urls(people.length), scenePrompt: p.internal_prompt, groupScene: { seat: p.group_seat, wardrobe: normalizeGroupWardrobe(p.group_wardrobe) }, outputRatio: p.output_ratio }, "v5");
    const words = prompt.split(/\s+/).length;
    writeFileSync(
      join(dir, `${id}.md`),
      `# ${id} — ${title}\n\nCustomer-generation prompt (v5) built by scripts/family-presets-v5-check.ts with mock references; Image N = the N-th attachment. ${prompt.length} characters, ${words} words.\n\n\`\`\`text\n${prompt}\n\`\`\`\n`,
    );
  }
  console.log(`review prompts → ${dir}`);
}

console.log(`\n${passed} passed, ${failed} failed (${combos} preset×layout combinations)`);
if (failed) process.exitCode = 1;

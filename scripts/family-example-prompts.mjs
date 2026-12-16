// SUPERSEDED by scripts/generate-family-presets-v5.mjs (docs/family-presets-v5.md),
// which now owns example_output_prompt together with the other v5 preset
// fields. Kept for reference only — running it with a write option would
// overwrite the v5 example prompts with the older format.
//
// Build example_output_prompt for every family (cat-family) preset: a
// reference-free prompt that generates the preset's catalog example image —
// an original Mongolian multigenerational family (grandparents seated in
// front, 1–3 people standing behind) in the preset's scene.
//
// It mirrors the structure of the production group-layout prompt
// v1 (src/lib/group-layout-prompt-v1.ts): same row/seat wording, same relations,
// same "framing after the scene's camera sentence" — but each "Image N" is
// replaced by a written description of a person. The preset's internal_prompt
// is used unchanged as the scene.
//
// Spec: docs/family-presets-example-image-builder.md
// Scenes: docs/family-presets1.md (fam-002 … fam-021) + fam-001 below.
//
//   node scripts/family-example-prompts.mjs            # print a summary
//   node scripts/family-example-prompts.mjs --out DIR  # DIR/<id>.txt + prompts.json
//   node scripts/family-example-prompts.mjs --sql FILE # migration with UPDATEs
//   node scripts/family-example-prompts.mjs --md FILE  # all prompts in one markdown file
//   node --env-file=.env scripts/family-example-prompts.mjs --apply
//                                                      # write to presets.example_output_prompt
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PRESETS_MD = join(ROOT, "docs", "family-presets1.md");

// fam-001 predates the markdown collection; same values as the DB row.
const FAM_001 = {
  id: "fam-001",
  name_mn: "Гэр бүл",
  name_en: "Family at Home",
  group_seat: "sofa",
  sort_order: 1,
  internal_prompt:
    "Photograph the sofa straight on with a level camera. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.",
};

function readPresets() {
  const md = readFileSync(PRESETS_MD, "utf8");
  const fromMd = [...md.matchAll(/^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)]
    .map((m) => JSON.parse(m[1]))
    .filter((p) => /^fam-\d{3}$/.test(p.id) && p.id !== FAM_001.id);
  return [FAM_001, ...fromMd].sort((a, b) => a.sort_order - b.sort_order);
}

// ------------------------------------------------------------
// Who is in each example. The grandparents always sit in front (grandfather
// left, grandmother right); `back` lists the standing row left → right.
// ages / wardrobe: [grandfather, grandmother, ...back].
// ------------------------------------------------------------

const BACK_ROWS = {
  daughter: ["daughter"],
  son: ["son"],
  siblings: ["son", "daughter"],
  sonFamilyBoy: ["son", "grandson", "daughterInLaw"],
  sonFamilyGirl: ["son", "granddaughter", "daughterInLaw"],
  daughterFamilyGirl: ["daughter", "granddaughter", "sonInLaw"],
};

const ROLES = {
  grandfather: { title: "grandfather", he: true, look: "short silver-gray hair, a naturally aged face, visible age lines, and a calm, dignified expression" },
  grandmother: { title: "grandmother", he: false, look: "neatly gathered gray hair, natural facial wrinkles, and a gentle, welcoming expression" },
  son: { title: "adult son", he: true, look: "short naturally styled black hair and a relaxed, friendly expression" },
  daughter: { title: "adult daughter", he: false, look: "naturally styled dark hair and a warm, relaxed expression" },
  daughterInLaw: { title: "daughter-in-law", he: false, look: "naturally styled dark hair and an approachable, gentle expression" },
  sonInLaw: { title: "son-in-law", he: true, look: "short black hair and a natural, friendly expression" },
  grandson: { title: "grandson", he: true, child: true, look: "neatly combed black hair, youthful facial features, and a natural cheerful expression" },
  granddaughter: { title: "granddaughter", he: false, child: true, look: "naturally styled dark hair, youthful facial features, and a gentle cheerful expression" },
};

const EXAMPLES = {
  "fam-001": { family: "siblings", ages: [70, 67, 41, 36], wardrobe: [
    "a soft navy-blue knitted cardigan over a light blue collared shirt",
    "a cream-colored knitted cardigan over a warm ivory blouse",
    "a light beige casual button-up shirt",
    "a muted sage-green knitted sweater",
  ] },
  "fam-002": { family: "sonFamilyBoy", ages: [72, 68, 42, 12, 39], wardrobe: [
    "a light oatmeal knitted sweater over a crisp white shirt",
    "an elegant ivory cardigan over a pale beige blouse",
    "a modern white linen button-up shirt",
    "a soft beige crew-neck sweater",
    "a cream-colored minimalist blouse with a natural linen texture",
  ] },
  "fam-003": { family: "daughter", ages: [71, 68, 38], wardrobe: [
    "a warm chocolate-brown knitted cardigan over a light beige shirt",
    "a soft camel-colored cashmere sweater",
    "a relaxed cream linen blouse with understated tailoring",
  ] },
  "fam-004": { family: "siblings", ages: [73, 69, 43, 37], wardrobe: [
    "a tailored charcoal-gray suit with a clean white dress shirt",
    "an elegant champagne-colored formal dress with understated pearl earrings",
    "a modern navy-blue suit with a pale dress shirt",
    "a refined ivory formal dress with minimal jewelry",
  ] },
  "fam-005": { family: "daughterFamilyGirl", ages: [69, 66, 38, 11, 40], wardrobe: [
    "a light beige linen jacket over an ivory shirt",
    "a soft lavender summer dress with a lightweight cream cardigan",
    "a flowing pale blush-pink summer dress",
    "an age-appropriate pastel yellow cotton summer dress",
    "a light blue linen button-up shirt",
  ] },
  "fam-006": { family: "siblings", ages: [74, 70, 45, 39], wardrobe: [
    "an authentic dark blue Mongolian deel with a traditional muted yellow sash",
    "a traditional deep burgundy Mongolian deel with delicate woven trim",
    "a simple forest-green Mongolian deel with a dark sash",
    "an elegant sky-blue Mongolian deel with understated silver trim",
  ] },
  "fam-007": { family: "sonFamilyBoy", ages: [70, 67, 41, 13, 38], wardrobe: [
    "a dark olive-green outdoor jacket over a warm beige sweater",
    "a soft cream knitted cardigan with a muted earthy scarf",
    "a natural brown casual outdoor jacket over a light shirt",
    "a muted blue casual sweatshirt appropriate for a mountain outing",
    "a light beige outdoor jacket over a natural cotton top",
  ] },
  "fam-008": { family: "son", ages: [68, 65, 37], wardrobe: [
    "a pale blue summer button-up shirt with a lightweight navy cardigan",
    "a relaxed white summer blouse with a soft turquoise cardigan",
    "a light cream linen shirt with an open collar",
  ] },
  "fam-009": { family: "siblings", ages: [72, 69, 43, 38], wardrobe: [
    "a traditional deep brown Mongolian deel with a warm golden sash",
    "a muted terracotta Mongolian deel with delicate traditional trim",
    "a refined sand-colored Mongolian deel with a dark brown sash",
    "an elegant ivory Mongolian deel with subtle copper-colored embroidery",
  ] },
  "fam-010": { family: "sonFamilyBoy", ages: [72, 68, 42, 12, 39], wardrobe: [
    "a traditional deep navy-blue Mongolian deel with subtle woven patterns and a muted golden sash",
    "an elegant burgundy Mongolian deel with restrained traditional gold trim",
    "a refined dark teal traditional Mongolian deel with a simple sash",
    "a light blue traditional Mongolian deel",
    "an elegant soft golden-beige traditional Mongolian deel",
  ] },
  "fam-011": { family: "daughter", ages: [70, 66, 36], wardrobe: [
    "a light gray traditional Mongolian deel with a muted blue sash",
    "an ivory Mongolian deel with subtle pale golden detailing",
    "a modern cream-colored Mongolian deel with delicate minimalist embroidery",
  ] },
  "fam-012": { family: "siblings", ages: [74, 71, 45, 40], wardrobe: [
    "a premium deep royal-blue silk Mongolian deel with a traditional golden sash and restrained woven motifs",
    "a luxurious dark burgundy silk Mongolian deel with elegant traditional gold embroidery",
    "a refined dark emerald-green Mongolian deel with a matching sash",
    "an elegant deep teal silk Mongolian deel with restrained traditional decorative trim",
  ] },
  "fam-013": { family: "daughterFamilyGirl", ages: [69, 66, 37, 11, 40], wardrobe: [
    "a light blue collared shirt with a pale gray knitted cardigan",
    "a clean white blouse with a light cream cardigan",
    "a minimalist white studio portrait dress",
    "an age-appropriate pale blue cotton dress",
    "a crisp white button-up shirt with subtle tailoring",
  ] },
  "fam-014": { family: "siblings", ages: [73, 69, 44, 39], wardrobe: [
    "a classic charcoal tailored suit with a white shirt and a restrained dark tie",
    "an elegant deep burgundy velvet formal dress with small pearl earrings",
    "a dark navy tailored suit with a white dress shirt",
    "a refined dark emerald-green formal dress with minimal jewelry",
  ] },
  "fam-015": { family: "daughter", ages: [71, 67, 38], wardrobe: [
    "a warm taupe blazer over a light cream shirt",
    "a soft caramel-colored cashmere cardigan over an ivory blouse",
    "a minimalist champagne-beige dress with a natural fabric texture",
  ] },
  "fam-016": { family: "sonFamilyGirl", ages: [68, 65, 39, 10, 36], wardrobe: [
    "a light gray blazer over a white cotton shirt",
    "a soft dusty-rose blouse with elegant understated tailoring",
    "a pale blue casual shirt",
    "an age-appropriate cream and pastel pink cotton dress",
    "a refined muted sage-green dress",
  ] },
  "fam-017": { family: "siblings", ages: [72, 68, 41, 37], wardrobe: [
    "a classic dark brown wool jacket over a warm knitted sweater",
    "a camel-colored autumn coat with a muted burgundy scarf",
    "a navy-blue wool jacket over a cream sweater",
    "a warm rust-colored autumn coat with a light beige scarf",
  ] },
  "fam-018": { family: "sonFamilyBoy", ages: [70, 67, 40, 12, 38], wardrobe: [
    "a dark navy winter coat with a warm charcoal scarf",
    "a cream-colored insulated winter coat with a soft beige wool scarf",
    "a dark olive winter parka with subtle detailing",
    "a warm muted red winter jacket and a knitted scarf",
    "a light camel-colored winter coat with a cream scarf",
  ] },
  "fam-019": { family: "daughter", ages: [69, 66, 37], wardrobe: [
    "a light beige spring blazer over a pale blue shirt",
    "a soft blush-pink cardigan over a cream dress",
    "a flowing pastel lavender spring dress with natural fabric folds",
  ] },
  // New Year (Шинэ жил) — not Christmas.
  "fam-020": { family: "daughterFamilyGirl", ages: [72, 69, 39, 12, 42], wardrobe: [
    "a dark forest-green knitted sweater over a white collared shirt",
    "a rich burgundy knitted cardigan over a soft cream blouse",
    "an elegant deep red festive dress",
    "an age-appropriate festive cream and red winter dress",
    "a dark navy knitted sweater over a pale collared shirt",
  ] },
  "fam-021": { family: "siblings", ages: [74, 70, 44, 40], wardrobe: [
    "a distinguished dark brown tweed blazer over a white dress shirt",
    "an elegant dark olive formal dress with understated pearl jewelry",
    "a refined charcoal tailored blazer over a light cream shirt",
    "a sophisticated dark navy formal dress with minimal jewelry",
  ] },
};

// Presets whose wardrobe is the Mongolian deel.
const DEEL_PRESETS = new Set(["fam-006", "fam-009", "fam-010", "fam-011", "fam-012"]);

// ------------------------------------------------------------
// Prompt
// ------------------------------------------------------------

const NUMBER_WORDS = { 3: "three", 4: "four", 5: "five" };
// Same names as group-layout-prompt-v1.ts uses for these standing positions.
const BACK_SPOTS = { 1: ["Back center"], 2: ["Back left", "Back right"], 3: ["Back left", "Back center", "Back right"] };

function describe(role, age, clothing) {
  const r = ROLES[role];
  const who = role.startsWith("grand") && !r.child ? `A ${age}-year-old` : `Their ${age}-year-old`;
  return `${who} Mongolian ${r.title} with ${r.look}. ${r.he ? "He" : "She"} wears ${clothing}.`;
}

// Group-layout framing for seated + standing (framingFor in the builder).
function framing(standing) {
  const heads =
    standing === 1 ? "the standing person's head" : standing === 2 ? "both standing people's heads" : "all standing people's heads";
  return `Include the seated people's laps and leave space above ${heads}.`;
}

function composition(back) {
  const titles = back.map((r) => ROLES[r].title);
  const list = titles.length <= 2 ? titles.join(" and ") : `${titles.slice(0, -1).join(", ")}, and ${titles.at(-1)}`;
  return `one elderly grandfather, one elderly grandmother, and their ${list}`;
}

export function buildExamplePrompt(preset) {
  const ex = EXAMPLES[preset.id];
  if (!ex) throw new Error(`No example config: ${preset.id}`);
  const back = BACK_ROWS[ex.family];
  if (!back) throw new Error(`Unknown family type ${ex.family}: ${preset.id}`);
  const total = back.length + 2;
  if (ex.ages.length !== total || ex.wardrobe.length !== total) throw new Error(`ages/wardrobe ≠ ${total} people: ${preset.id}`);
  if (ex.ages[0] < 68 || ex.ages[0] > 74 || ex.ages[1] < 65 || ex.ages[1] > 71) {
    throw new Error(`Grandparents out of age range (68–74 / 65–71): ${preset.id}`);
  }
  const seat = preset.group_seat;
  if (!seat) throw new Error(`No group_seat: ${preset.id}`);

  const n = NUMBER_WORDS[total];
  const hasChild = back.some((r) => ROLES[r].child);
  const title = (r) => ROLES[r].title;

  // Relations — same sentences the production builder writes.
  const relations = [`Both grandparents are seated ${seat === "sofa" ? "on the same cushion line" : "at the same height"}.`];
  const spots = BACK_SPOTS[back.length];
  back.forEach((r, i) => {
    const his = ROLES[r].he ? "his" : "her";
    if (spots[i] === "Back center") {
      relations.push(`The ${title(r)} stands behind and between the grandfather and the grandmother, with ${his} face visible above the gap between their heads.`);
    } else {
      const f = spots[i] === "Back left" ? "grandfather" : "grandmother";
      relations.push(`The ${title(r)} stands behind the ${f}, with ${his} face visible above the ${f}'s head.`);
    }
  });

  // Scene: the preset's own internal_prompt, framing after its camera sentence.
  const scene = preset.internal_prompt.trim();
  const m = scene.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  const sceneWithFraming = m ? `${m[1]} ${framing(back.length)} ${m[2]}` : `${scene} ${framing(back.length)}`;

  const paragraphs = [
    `Create one photorealistic family portrait of exactly ${n} Mongolian family members from Mongolia. Generate entirely original, realistic individuals. The family consists of ${composition(back)}. Left and right are from the viewer's perspective.`,

    [
      `Front row — seated side by side on the same ${seat}, from left to right:`,
      `- Left seat: ${describe("grandfather", ex.ages[0], ex.wardrobe[0])}`,
      `- Right seat: ${describe("grandmother", ex.ages[1], ex.wardrobe[1])}`,
    ].join("\n"),

    [
      `Back row — standing behind the ${seat}:`,
      ...back.map((r, i) => `- ${spots[i]}: ${describe(r, ex.ages[i + 2], ex.wardrobe[i + 2])}`),
    ].join("\n"),

    `${relations.join(" ")} Keep these exact positions. Include exactly ${n} people, with no additional people or duplicated individuals. Every face must remain fully visible.`,

    `All ${n} people are Mongolian individuals from Mongolia. Give each person distinct and individually recognizable facial characteristics, natural variations in complexion, realistic facial anatomy, and age-appropriate skin texture. The grandparents must look genuinely elderly, with natural wrinkles, gray hair, and age-appropriate facial features; do not artificially rejuvenate them or remove their natural signs of aging. Create a believable family resemblance where appropriate without making different people look identical. Light everyone with the same light described in the scene, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.`,

    "Everyone looks toward the camera with relaxed, natural expressions and subtle, genuine smiles. Convey the warmth of a real multigenerational family portrait without exaggerated posing. Keep shoulders relaxed, posture natural, and visible hands comfortably positioned.",

    [
      "Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group. Respect age-appropriate differences in height, shoulder width, and head-to-body ratio.",
      hasChild ? "The child keeps realistic proportions for their age; do not enlarge the child to adult size." : "",
    ].filter(Boolean).join(" "),

    "Keep every person's face and eyes clearly in focus, with enough depth of field for both the seated and standing rows. Only the distant background and nonessential decorative elements may fall softly out of focus.",

    DEEL_PRESETS.has(preset.id)
      ? "The traditional clothing must be recognizable as authentic Mongolian deels: high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves, and realistic fabric construction. Use elegant traditional tailoring rather than theatrical costumes, keep decorative patterns restrained, give each person a different but harmonious color, and keep every face and hairstyle visible without oversized ceremonial headwear."
      : "",

    sceneWithFraming,

    `The result must look like one photograph captured by a professional photographer with a single camera at a single moment, with coherent lighting direction, realistic contact shadows, consistent color temperature, and natural photographic detail across all ${n} people. Preserve realistic skin texture, fine wrinkles, individual hair strands, and authentic fabric textures. Keep visible hands and arms anatomically correct and connected to their own person. Avoid beauty retouching, artificial skin smoothing, plastic-looking faces, duplicated features, and pasted-on appearances. Create a polished but believable professional family photograph suitable for printing and framing.`,

    `Horizontal landscape composition, ${preset.output_ratio ?? "4:3"} aspect ratio. No text, no logos, no watermark, no border, and no collage.`,
  ];

  return paragraphs.filter(Boolean).join("\n\n");
}

function buildAll() {
  const presets = readPresets();
  const missing = Object.keys(EXAMPLES).filter((id) => !presets.some((p) => p.id === id));
  if (missing.length) throw new Error(`Example config without preset: ${missing.join(", ")}`);
  return presets.map((p) => {
    const prompt = buildExamplePrompt(p);
    if (/\bImage\s+\d+\b/.test(prompt)) throw new Error(`Reference image left in prompt: ${p.id}`);
    return { id: p.id, name_mn: p.name_mn, name_en: p.name_en, people: BACK_ROWS[EXAMPLES[p.id].family].length + 2, example_output_prompt: prompt };
  });
}

// ------------------------------------------------------------
// CLI
// ------------------------------------------------------------

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? null : (args[i + 1] ?? "");
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = buildAll();
  console.table(results.map(({ id, name_mn, people, example_output_prompt }) => ({ id, name_mn, people, chars: example_output_prompt.length })));

  const out = flag("--out");
  if (out) {
    mkdirSync(out, { recursive: true });
    for (const r of results) writeFileSync(join(out, `${r.id}.txt`), r.example_output_prompt);
    writeFileSync(join(out, "prompts.json"), JSON.stringify(results.map(({ id, example_output_prompt }) => ({ id, example_output_prompt })), null, 2));
    console.log(`Wrote ${results.length} prompts to ${out}/`);
  }

  const md = flag("--md");
  if (md) {
    const parts = [
      "# Family presets — example output prompts",
      "",
      "Reference-free prompts for generating each family preset's catalog example image.",
      "Paste one prompt at a time into the image platform (4:3, landscape).",
      "",
      "GENERATED by `scripts/family-example-prompts.mjs` — edit the script, then run",
      "`node scripts/family-example-prompts.mjs --md docs/family-example-prompts.md`.",
      "Same text as `presets.example_output_prompt` in the DB.",
      "",
      "| ID | Нэр | Name | People |",
      "|---|---|---|---:|",
      ...results.map((r) => `| ${r.id} | ${r.name_mn} | ${r.name_en} | ${r.people} |`),
    ];
    for (const r of results) {
      parts.push("", "---", "", `## ${r.id} — ${r.name_mn} (${r.name_en})`, "", `${r.people} people`, "", "```text", r.example_output_prompt, "```");
    }
    writeFileSync(md, parts.join("\n") + "\n");
    console.log(`Wrote ${md}`);
  }

  const sql = flag("--sql");
  if (sql) {
    const body = results
      .map((r) => {
        if (r.example_output_prompt.includes("$ep$")) throw new Error(`Prompt contains $ep$: ${r.id}`);
        return `update public.presets set example_output_prompt = $ep$${r.example_output_prompt}$ep$\nwhere id = '${r.id}';`;
      })
      .join("\n\n");
    writeFileSync(
      sql,
      `-- ============================================================
-- 0032_family_example_prompts
-- example_output_prompt for every family preset (fam-001 … fam-021): a
-- reference-free prompt that generates the preset's catalog example — an
-- original Mongolian multigenerational family in the preset's scene.
--
-- GENERATED by scripts/family-example-prompts.mjs (spec:
-- docs/family-presets-example-image-builder.md). Change the script, then
-- regenerate:  node scripts/family-example-prompts.mjs --sql <this file>
--
-- Apply after 0031 (it inserts fam-002 … fam-021; an UPDATE of a missing row
-- is a silent no-op). Re-running is a no-op.
--
-- Rollback:
--   update public.presets set example_output_prompt = null
--   where id in (${results.map((r) => `'${r.id}'`).join(", ")});
-- ============================================================

${body}
`,
    );
    console.log(`Wrote ${sql}`);
  }

  if (args.includes("--apply")) {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    const sb = createClient(url, key, { auth: { persistSession: false } });
    for (const r of results) {
      const { data, error } = await sb
        .from("presets")
        .update({ example_output_prompt: r.example_output_prompt })
        .eq("id", r.id)
        .select("id");
      if (error) throw new Error(`${r.id}: ${error.message}`);
      console.log(data?.length ? `✓ ${r.id}` : `– ${r.id} (not in DB yet — apply 0031 first)`);
    }
  }
}

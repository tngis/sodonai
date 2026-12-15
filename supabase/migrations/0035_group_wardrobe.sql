-- ============================================================
-- 0035_group_wardrobe
-- Group-layout (family) wardrobe policy, docs/family-presets-fix-v2.md §7–§11.
-- Read server-side only: src/lib/presets-server.ts → parseGroupWardrobe →
-- GroupScene.wardrobe → src/lib/group-layout-prompt-v3.ts. Not exposed via
-- presets_public (that view lists its columns explicitly).
--
--   group_wardrobe — { "mode": "replace" | "adaptive" | "preserve",
--                      "dressCode"?: text, "direction"?: text,
--                      "palette"?: text[], "exclude"?: text[] }
--                    NULL = adaptive fallback (keep reference clothing only
--                    when it suits the scene).
--
-- Additive and nullable: the app reads presets with select("*") and the admin
-- form only writes the column once it exists, so this can be applied before
-- or after the deploy. Re-running is a no-op: the backfill only fills NULLs,
-- so later admin edits are kept.
--
-- NOTE: applied to production on 2026-12-15.
--
-- Rollback (application): GROUP_PROMPT_VERSION=v2 — the column stays.
-- Rollback (schema, destroys the configurations — export them first):
--   alter table public.presets drop constraint presets_group_wardrobe_valid;
--   alter table public.presets drop column group_wardrobe;
-- ============================================================

alter table public.presets
  add column if not exists group_wardrobe jsonb;

comment on column public.presets.group_wardrobe is
  'Server-side wardrobe policy for group portrait generation. Defines mode, dress code, styling direction, color palette and excluded garments.';

alter table public.presets
  drop constraint if exists presets_group_wardrobe_valid;
alter table public.presets
  add constraint presets_group_wardrobe_valid check (
    group_wardrobe is null
    or (
      jsonb_typeof(group_wardrobe) = 'object'
      and jsonb_typeof(group_wardrobe -> 'mode') = 'string'
      and group_wardrobe ->> 'mode' in ('replace', 'adaptive', 'preserve')
      and (not group_wardrobe ? 'dressCode' or jsonb_typeof(group_wardrobe -> 'dressCode') = 'string')
      and (not group_wardrobe ? 'direction' or jsonb_typeof(group_wardrobe -> 'direction') = 'string')
      and (not group_wardrobe ? 'palette'   or jsonb_typeof(group_wardrobe -> 'palette') = 'array')
      and (not group_wardrobe ? 'exclude'   or jsonb_typeof(group_wardrobe -> 'exclude') = 'array')
    )
  );

-- The 21 family presets (inactive ones included), all "replace": the
-- references are identity references, not wardrobe references. Only
-- group_wardrobe is written; is_active and every other column are untouched.
with wardrobe_data(id, config) as (
  values
  ('fam-001', $wd${
  "mode": "replace",
  "dressCode": "Polished smart-casual clothing for a warm, professionally photographed family portrait at home.",
  "direction": "Choose comfortable, well-fitted cotton shirts, soft collared shirts, understated cardigans, fine knitted sweaters, elegant casual blouses and relaxed tailored trousers. Use natural fabrics and soft textures. The family should look thoughtfully dressed for a meaningful photograph at home rather than dressed for a business meeting. Give children comfortable, neatly coordinated age-appropriate outfits.",
  "palette": [
    "ivory",
    "warm cream",
    "soft navy",
    "light blue",
    "muted sage green",
    "warm beige"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "outdoor jackets",
    "sportswear",
    "sleepwear",
    "graphic T-shirts",
    "visible logos",
    "printed slogans",
    "neon colors"
  ]
}$wd$::jsonb),
  ('fam-002', $wd${
  "mode": "replace",
  "dressCode": "Clean Scandinavian-inspired elevated casual clothing with a light, minimalist aesthetic.",
  "direction": "Style each person in understated linen shirts, fine cotton blouses, soft knitwear, lightweight cardigans or minimalist dresses. Favor clean silhouettes and natural matte fabrics. Create gentle variation in tone and texture to separate individuals from the bright interior and ivory sofa. Avoid making everyone wear identical white clothing.",
  "palette": [
    "soft ivory",
    "oatmeal",
    "warm white",
    "sand beige",
    "pale gray",
    "dusty blue",
    "muted sage"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "outdoor equipment",
    "heavy jackets",
    "sportswear",
    "graphic T-shirts",
    "busy patterns",
    "large logos",
    "neon colors"
  ]
}$wd$::jsonb),
  ('fam-003', $wd${
  "mode": "replace",
  "dressCode": "Warm, understated Japandi-inspired family clothing with relaxed elegance.",
  "direction": "Choose soft cashmere-style knitwear, textured cardigans, relaxed linen shirts, natural cotton blouses and softly tailored separates. Use warm earthy tones with subtle variations in fabric texture. The styling should feel intimate, comfortable and refined without appearing overly formal. Maintain enough contrast against the oatmeal sofa and wooden interior.",
  "palette": [
    "warm cream",
    "camel",
    "oatmeal",
    "chocolate brown",
    "mushroom taupe",
    "muted olive",
    "soft beige"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "technical jackets",
    "athletic clothing",
    "graphic T-shirts",
    "shiny synthetic fabrics",
    "large logos",
    "high-contrast patterns"
  ]
}$wd$::jsonb),
  ('fam-004', $wd${
  "mode": "replace",
  "dressCode": "Refined formal occasion clothing for a premium luxury family portrait.",
  "direction": "Select sophisticated tailored suits, well-structured blazers, crisp dress shirts, elegant formal dresses, refined blouses and carefully tailored separates. Use premium-looking wool, silk, crepe and restrained satin textures. Add subtle, tasteful accessories only where appropriate. Keep the styling luxurious and individually composed rather than matching business uniforms. Children wear age-appropriate formal occasion clothing.",
  "palette": [
    "deep navy",
    "charcoal gray",
    "champagne",
    "ivory",
    "warm taupe",
    "soft cream",
    "muted gold"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "casual T-shirts",
    "hoodies",
    "sportswear",
    "windbreakers",
    "distressed denim",
    "large logos",
    "excessive jewelry",
    "wedding gowns"
  ]
}$wd$::jsonb),
  ('fam-005', $wd${
  "mode": "replace",
  "dressCode": "Light, elegant summer countryside clothing for a romantic wildflower family portrait.",
  "direction": "Choose breathable linen shirts, lightweight cotton blouses, softly flowing summer dresses, relaxed tailored trousers and lightweight cardigans. Use soft natural fabrics with believable summer drape. Coordinate delicate colors with the meadow without dressing everyone in identical floral patterns. Keep the wardrobe timeless, light and comfortable. Children wear natural, comfortable summer clothing.",
  "palette": [
    "warm ivory",
    "light beige",
    "pale lavender",
    "muted blush pink",
    "soft butter yellow",
    "dusty blue",
    "light sage green"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "hiking equipment",
    "heavy outerwear",
    "winter clothing",
    "sportswear",
    "large logos",
    "graphic T-shirts",
    "neon colors",
    "busy floral prints"
  ]
}$wd$::jsonb),
  ('fam-006', $wd${
  "mode": "replace",
  "dressCode": "Authentic traditional Mongolian deels appropriate for a dignified summer family portrait on the Mongolian steppe.",
  "direction": "Dress every person in a recognizable traditional Mongolian deel with a properly constructed high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and realistic fabric construction. Use naturally fitted traditional sashes where appropriate and restrained woven decorative trim. Select breathable summer-weight fabrics and give each person a different but harmonious color. Preserve the authentic Mongolian garment silhouette and age-appropriate tailoring. Avoid theatrical costume styling and keep faces unobstructed.",
  "palette": [
    "deep traditional blue",
    "burgundy",
    "forest green",
    "sky blue",
    "muted gold",
    "warm ivory"
  ],
  "exclude": [
    "Western business suits",
    "Western casual T-shirts",
    "hoodies",
    "baseball caps",
    "backpacks",
    "sportswear",
    "oversized ceremonial headwear",
    "fantasy costumes",
    "incorrect non-Mongolian garment silhouettes",
    "excessive metallic decoration"
  ]
}$wd$::jsonb),
  ('fam-007', $wd${
  "mode": "replace",
  "dressCode": "Refined outdoor smart-casual clothing for a comfortable summer mountain family portrait.",
  "direction": "Choose lightweight outdoor jackets, natural cotton overshirts, soft knitted layers, casual collared shirts and understated cardigans appropriate for a cool mountain meadow. Use practical but polished silhouettes and natural earthy fabrics. The family should look prepared for a pleasant countryside outing rather than an expedition. Children may wear neatly coordinated lightweight jackets or comfortable plain sweaters.",
  "palette": [
    "dark olive",
    "natural brown",
    "warm beige",
    "soft cream",
    "muted blue",
    "forest green",
    "stone gray"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "hiking harnesses",
    "visible equipment straps",
    "high-visibility workwear",
    "bulky expedition clothing",
    "winter parkas",
    "large logos",
    "neon sportswear"
  ]
}$wd$::jsonb),
  ('fam-008', $wd${
  "mode": "replace",
  "dressCode": "Fresh, relaxed and polished lakeside summer family clothing.",
  "direction": "Use breathable linen button-up shirts, lightweight cotton blouses, natural summer dresses, relaxed trousers and soft lightweight cardigans appropriate for a cool lakeside breeze. Create an elegant travel-portrait aesthetic with subtle marine-inspired colors. Keep the styling understated and comfortable rather than nautical costume styling or beachwear.",
  "palette": [
    "pale blue",
    "warm white",
    "soft turquoise",
    "light cream",
    "muted navy",
    "sand beige",
    "soft gray"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "life jackets",
    "swimwear",
    "heavy winter clothing",
    "athletic uniforms",
    "graphic T-shirts",
    "large logos",
    "novelty nautical costumes"
  ]
}$wd$::jsonb),
  ('fam-009', $wd${
  "mode": "replace",
  "dressCode": "Elegant authentic Mongolian deels in warm earth tones for a cinematic Gobi sunset portrait.",
  "direction": "Dress every person in an authentic Mongolian deel with a high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and naturally fitted traditional sashes where appropriate. Use realistic woven fabrics, restrained decorative borders and subtle embroidery. Coordinate warm desert-inspired colors while retaining enough contrast against the golden sand dunes. Use distinct harmonious outfits and age-appropriate traditional tailoring. Keep the styling dignified and culturally authentic rather than theatrical.",
  "palette": [
    "deep brown",
    "muted terracotta",
    "warm ivory",
    "sand beige",
    "burnt copper",
    "muted gold",
    "dark chocolate"
  ],
  "exclude": [
    "Western casual clothing",
    "Western business suits",
    "baseball caps",
    "backpacks",
    "sportswear",
    "oversized ceremonial headwear",
    "fantasy desert costumes",
    "excessive gold decoration",
    "unrelated ethnic costume elements",
    "neon colors"
  ]
}$wd$::jsonb),
  ('fam-010', $wd${
  "mode": "replace",
  "dressCode": "Traditional Mongolian family celebration clothing appropriate for a portrait in the khoimor of a ger.",
  "direction": "Dress every person in an authentic, carefully tailored Mongolian deel with a high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and traditional sashes where appropriate. Use elegant woven fabrics, restrained decorative borders and subtle traditional patterns. Coordinate deeper jewel tones with lighter accents while maintaining separation from the orange-red painted furniture. Children wear properly scaled, age-appropriate traditional Mongolian deels. Keep faces and distinctive personal features unobstructed.",
  "palette": [
    "deep navy",
    "rich burgundy",
    "dark teal",
    "soft sky blue",
    "golden beige",
    "muted traditional gold",
    "warm ivory"
  ],
  "exclude": [
    "Western casual clothing",
    "business suits",
    "baseball caps",
    "backpacks",
    "sportswear",
    "oversized ceremonial headwear",
    "fantasy costumes",
    "excessively ornate theatrical garments",
    "unrelated non-Mongolian garments"
  ]
}$wd$::jsonb),
  ('fam-011', $wd${
  "mode": "replace",
  "dressCode": "Light, understated and elegant contemporary Mongolian deels for a bright white felt ger portrait.",
  "direction": "Dress each person in an authentic Mongolian deel with a recognizable high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and refined tailoring. Use light natural fabrics, minimalist embroidery and subtle decorative trim. Maintain individual tonal variation against the white felt interior through soft grays, muted colors and restrained sashes. Avoid dressing the entire family in identical ivory fabric. Preserve the traditional Mongolian construction while keeping the styling clean and contemporary.",
  "palette": [
    "light stone gray",
    "warm ivory",
    "soft cream",
    "pale champagne",
    "muted blue",
    "warm taupe",
    "subtle pale gold"
  ],
  "exclude": [
    "Western casual clothing",
    "Western suits",
    "baseball caps",
    "backpacks",
    "sportswear",
    "oversized ceremonial headwear",
    "heavy theatrical embroidery",
    "bright neon colors",
    "fantasy costumes"
  ]
}$wd$::jsonb),
  ('fam-012', $wd${
  "mode": "replace",
  "dressCode": "Premium traditional Mongolian silk deels for a distinguished heritage family portrait.",
  "direction": "Dress every person in a refined authentic Mongolian deel made from realistic premium silk or restrained woven brocade. Maintain a properly constructed high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and traditional sashes where appropriate. Incorporate elegant traditional motifs and controlled gold embroidery without overwhelming the portrait. Use rich, distinct jewel tones that remain visually separated from the vermilion furniture and gold interior details. Maintain authentic garment construction, dignified silhouettes and age-appropriate tailoring.",
  "palette": [
    "royal blue",
    "dark burgundy",
    "deep emerald",
    "rich teal",
    "dark sapphire",
    "restrained antique gold",
    "warm champagne"
  ],
  "exclude": [
    "Western casual clothing",
    "Western business suits",
    "baseball caps",
    "backpacks",
    "sportswear",
    "oversized ceremonial headwear",
    "fantasy royalty costumes",
    "excessive metallic decoration",
    "exaggerated jewelry",
    "theatrical fabric construction"
  ]
}$wd$::jsonb),
  ('fam-013', $wd${
  "mode": "replace",
  "dressCode": "Refined semi-formal clothing for a professionally styled white studio family portrait.",
  "direction": "Create a polished, contemporary and timeless family wardrobe. Replace every original outfit with deliberately selected studio portrait clothing. For adult men, choose crisp collared Oxford shirts, tailored button-up shirts, fine-gauge knitwear layered over shirts, tailored trousers or understated unstructured blazers. For adult women, choose elegant blouses, refined knitwear, softly tailored dresses or polished separates. Give children comfortable, age-appropriate smart outfits. Balance light and darker garments across both rows to maintain visual separation from the white background and white upholstered bench. Keep the level of formality between smart casual and formal occasion wear. The family should look intentionally dressed for a professional studio appointment without appearing corporate, excessively formal or identically dressed.",
  "palette": [
    "soft ivory",
    "warm beige",
    "light taupe",
    "muted powder blue",
    "deep navy",
    "soft charcoal",
    "pale gray"
  ],
  "exclude": [
    "baseball caps",
    "casual sports hats",
    "backpacks",
    "backpack straps",
    "shoulder bags",
    "outdoor jackets",
    "windbreakers",
    "sportswear",
    "athletic jerseys",
    "casual crew-neck T-shirts",
    "hoodies",
    "graphic clothing",
    "visible brand logos",
    "printed text",
    "busy high-contrast patterns",
    "neon colors",
    "black-tie clothing",
    "wedding gowns"
  ]
}$wd$::jsonb),
  ('fam-014', $wd${
  "mode": "replace",
  "dressCode": "Timeless classic formal clothing for a distinguished fine-art studio family portrait.",
  "direction": "Select impeccably tailored dark suits, crisp dress shirts, restrained ties where appropriate, elegant formal dresses, sophisticated blouses and structured formal separates. Use fine wool, matte silk, velvet and subtle textured fabrics. Maintain enough tonal separation between the dark garments, charcoal backdrop and upholstered bench. Use restrained jewelry and timeless silhouettes appropriate for a formal family heirloom photograph. Dress children in comfortable age-appropriate formal attire.",
  "palette": [
    "charcoal gray",
    "deep navy",
    "dark burgundy",
    "deep emerald green",
    "soft ivory",
    "classic white",
    "midnight blue"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "outdoor clothing",
    "casual T-shirts",
    "hoodies",
    "athletic wear",
    "distressed denim",
    "large logos",
    "bright novelty clothing",
    "excessive jewelry",
    "theatrical costumes"
  ]
}$wd$::jsonb),
  ('fam-015', $wd${
  "mode": "replace",
  "dressCode": "Softly tailored, warm neutral semi-formal clothing for a premium beige studio portrait.",
  "direction": "Choose understated blazers, elegant collared shirts, cashmere-style cardigans, refined blouses, softly structured dresses and tailored trousers. Favor natural matte fabrics with subtle texture. Coordinate warm neutral colors with meaningful light-to-dark variation so individual bodies remain distinct from the taupe background and beige upholstered bench. Create quiet luxury through fit and material rather than visible branding.",
  "palette": [
    "warm taupe",
    "light cream",
    "caramel",
    "champagne beige",
    "soft ivory",
    "mushroom brown",
    "deep cocoa"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "windbreakers",
    "sportswear",
    "casual T-shirts",
    "hoodies",
    "large logos",
    "graphic prints",
    "neon colors",
    "overly shiny synthetic clothing"
  ]
}$wd$::jsonb),
  ('fam-016', $wd${
  "mode": "replace",
  "dressCode": "Contemporary, polished editorial family clothing with coordinated muted pastel colors.",
  "direction": "Select modern softly tailored blazers, clean cotton shirts, elegant minimalist blouses, refined pastel dresses, tailored trousers and lightweight knitwear. Keep silhouettes contemporary, polished and individually styled. Introduce soft color accents without making everyone wear matching pastel uniforms. Maintain separation from the sage-green backdrop and cream architectural shapes. Children wear comfortable, age-appropriate cotton dresses, shirts or coordinated smart separates.",
  "palette": [
    "soft ivory",
    "dusty rose",
    "pale blue",
    "light gray",
    "muted sage green",
    "soft cream",
    "warm taupe",
    "subtle lavender"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "technical jackets",
    "sportswear",
    "casual graphic T-shirts",
    "hoodies",
    "large logos",
    "printed text",
    "neon colors",
    "busy patterns",
    "exaggerated fashion costumes"
  ]
}$wd$::jsonb),
  ('fam-017', $wd${
  "mode": "replace",
  "dressCode": "Coordinated autumn smart-casual layers for a refined outdoor family portrait.",
  "direction": "Choose well-fitted wool jackets, elegant autumn coats, textured knitted sweaters, warm cardigans and softly wrapped scarves. Use realistic seasonal layering suitable for a cool autumn afternoon. Coordinate warm earthy colors with deeper contrasting tones that separate the family from golden leaves. Keep scarves below the chin and avoid excessive bulk around the neck and shoulders.",
  "palette": [
    "camel",
    "rust brown",
    "dark chocolate",
    "muted burgundy",
    "deep navy",
    "warm cream",
    "soft beige",
    "dark olive"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "summer beachwear",
    "sleeveless summer outfits",
    "graphic T-shirts",
    "bulky ski clothing",
    "technical expedition gear",
    "large logos",
    "neon sportswear"
  ]
}$wd$::jsonb),
  ('fam-018', $wd${
  "mode": "replace",
  "dressCode": "Elegant, practical and realistically warm winter outerwear for a snowy outdoor family portrait.",
  "direction": "Dress every person in seasonally appropriate insulated winter coats, refined wool coats or understated winter parkas with naturally layered sweaters and soft knitted scarves. Maintain realistic cold-weather coverage and believable garment thickness without distorting shoulders or body proportions. Children wear warm, properly fitted insulated clothing. Coordinate darker and warmer colors against the snow. Keep scarves, collars and hoods positioned away from facial features.",
  "palette": [
    "dark navy",
    "charcoal",
    "warm cream",
    "dark olive",
    "muted red",
    "camel",
    "soft beige",
    "forest green"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "summer clothing",
    "short sleeves",
    "lightweight summer dresses",
    "uncovered summer outfits",
    "ski goggles",
    "face-covering scarves",
    "oversized hoods",
    "large logos",
    "neon ski clothing"
  ]
}$wd$::jsonb),
  ('fam-019', $wd${
  "mode": "replace",
  "dressCode": "Elegant, softly coordinated spring clothing for a bright blossom garden portrait.",
  "direction": "Choose lightweight spring blazers, relaxed collared shirts, pastel cardigans, elegant cotton blouses, softly flowing dresses and tailored trousers. Use natural fabrics with gentle movement and realistic spring layering. Keep the clothing complementary to the blossoms without excessive floral patterns or uniformly pink outfits. Maintain clear subject separation against the pale flowers and white garden bench.",
  "palette": [
    "light beige",
    "pale blue",
    "blush pink",
    "soft cream",
    "pastel lavender",
    "muted sage",
    "warm ivory"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "heavy winter coats",
    "sportswear",
    "graphic T-shirts",
    "large logos",
    "busy floral patterns",
    "neon colors",
    "wedding gowns"
  ]
}$wd$::jsonb),
  ('fam-020', $wd${
  "mode": "replace",
  "dressCode": "Elegant festive semi-formal indoor clothing for a warm family New Year portrait.",
  "direction": "Choose refined knitted sweaters over collared shirts, elegant cardigans, festive dresses, softly tailored separates and understated occasion clothing. Coordinate deep festive colors with warm neutrals and subtle textile richness. Keep the wardrobe sophisticated and celebratory without novelty costumes or matching holiday uniforms. Children wear age-appropriate festive dresses, sweaters or smart separates. Maintain visual distinction from the decorated evergreen tree and red ornaments.",
  "palette": [
    "forest green",
    "rich burgundy",
    "deep red",
    "warm cream",
    "dark navy",
    "champagne",
    "soft ivory"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "outdoor winter coats",
    "sportswear",
    "graphic T-shirts",
    "novelty holiday sweaters",
    "Santa costumes",
    "novelty hats",
    "large logos",
    "printed slogans",
    "excessive glitter"
  ]
}$wd$::jsonb),
  ('fam-021', $wd${
  "mode": "replace",
  "dressCode": "Distinguished heritage-inspired formal and smart-tailored clothing for a classic private library portrait.",
  "direction": "Choose refined tweed blazers, tailored wool jackets, crisp dress shirts, understated waistcoats, elegant formal dresses, sophisticated blouses and classic tailored separates. Use textured natural fabrics and restrained accessories. Coordinate rich, sophisticated colors with lighter accents to separate each person from the dark walnut shelves and cognac leather sofa. Create a dignified, timeless family heirloom appearance without theatrical academic costumes.",
  "palette": [
    "dark brown",
    "dark olive",
    "charcoal",
    "deep navy",
    "warm ivory",
    "cream",
    "muted burgundy",
    "classic white"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "sportswear",
    "casual T-shirts",
    "hoodies",
    "outdoor windbreakers",
    "distressed denim",
    "large logos",
    "bright novelty clothing",
    "academic costumes",
    "excessive jewelry"
  ]
}$wd$::jsonb)
)
update public.presets as p
set group_wardrobe = w.config
from wardrobe_data as w
where p.id = w.id
  and p.category_id = 'cat-family'
  and p.group_wardrobe is null;

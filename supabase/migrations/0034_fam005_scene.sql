-- ============================================================
-- 0034_fam005_scene
-- fam-005 (Цэцэгт хөндий): the improved scene from docs/family-presets-fix.md
-- §5 — portrait-safe composition, foreground flowers kept below the faces,
-- controlled rim light, depth of field for every face. group_seat follows the
-- scene ("weathered wooden bench"), and example_output_prompt is regenerated
-- from it (scripts/family-example-prompts.mjs, docs/family-presets1.md).
--
-- fam-005 is inactive (no example image yet), so no live orders are affected.
--
-- NOTE: applied to production on 2026-12-15. Re-running is a no-op.
--
-- Rollback: run the commented-out statement at the end of this file (the
-- previous values, verbatim), then put the old scene back in
-- docs/family-presets1.md.
-- ============================================================

update public.presets
set internal_prompt = $p$Photograph the portrait straight on with a level camera and a natural 65mm portrait perspective, maintaining realistic facial proportions and gentle background compression. Set the scene in a spacious summer valley surrounded by gently rolling green hills and distant blue mountains softened by subtle atmospheric haze. Fill the meadow with delicate wildflowers in soft pink, ivory white, butter yellow, and pale lavender. Place a simple, weathered wooden bench with understated natural wood grain in the meadow. Let it feel naturally settled into the landscape rather than staged as a decorative prop. Concentrate the densest wildflowers along the outer edges and lower foreground, creating soft layers of depth while keeping the central portrait area open and visually uncluttered. Keep foreground flowers below the main portrait area so they do not obscure faces or bodies. Use warm late-afternoon sunlight coming from behind and slightly to camera right. Balance it with soft, broad open-sky illumination across the faces, preserving natural skin tones, clear eyes, and gentle facial shadows. Create subtle golden rim light along hair and shoulders with controlled highlights, without harsh glare or distracting lens flare. Keep the subjects clearly defined against a gently softened background. Use sufficient depth of field for every face to remain sharp while allowing the flowers, hills, and distant mountains to soften progressively with distance. Render natural greens, delicate pastel flowers, warm sunlight, and realistic skin colors with restrained contrast and smooth highlight transitions. The atmosphere is fresh, peaceful, sunlit, and softly romantic, with the understated elegance of professional outdoor family photography.$p$,
    group_seat = $p$weathered wooden bench$p$,
    example_output_prompt = $p$Create one photorealistic family portrait of exactly five Mongolian family members from Mongolia. Generate entirely original, realistic individuals. The family consists of one elderly grandfather, one elderly grandmother, and their adult daughter, granddaughter, and son-in-law. Left and right are from the viewer's perspective.

Front row — seated side by side on the same weathered wooden bench, from left to right:
- Left seat: A 69-year-old Mongolian grandfather with short silver-gray hair, a naturally aged face, visible age lines, and a calm, dignified expression. He wears a light beige linen jacket over an ivory shirt.
- Right seat: A 66-year-old Mongolian grandmother with neatly gathered gray hair, natural facial wrinkles, and a gentle, welcoming expression. She wears a soft lavender summer dress with a lightweight cream cardigan.

Back row — standing behind the weathered wooden bench:
- Back left: Their 38-year-old Mongolian adult daughter with naturally styled dark hair and a warm, relaxed expression. She wears a flowing pale blush-pink summer dress.
- Back center: Their 11-year-old Mongolian granddaughter with naturally styled dark hair, youthful facial features, and a gentle cheerful expression. She wears an age-appropriate pastel yellow cotton summer dress.
- Back right: Their 40-year-old Mongolian son-in-law with short black hair and a natural, friendly expression. He wears a light blue linen button-up shirt.

Both grandparents are seated at the same height. The adult daughter stands behind the grandfather, with her face visible above the grandfather's head. The granddaughter stands behind and between the grandfather and the grandmother, with her face visible above the gap between their heads. The son-in-law stands behind the grandmother, with his face visible above the grandmother's head. Keep these exact positions. Include exactly five people, with no additional people or duplicated individuals. Every face must remain fully visible.

All five people are Mongolian individuals from Mongolia. Give each person distinct and individually recognizable facial characteristics, natural variations in complexion, realistic facial anatomy, and age-appropriate skin texture. The grandparents must look genuinely elderly, with natural wrinkles, gray hair, and age-appropriate facial features; do not artificially rejuvenate them or remove their natural signs of aging. Create a believable family resemblance where appropriate without making different people look identical. Light everyone with the same light described in the scene, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Everyone looks toward the camera with relaxed, natural expressions and subtle, genuine smiles. Convey the warmth of a real multigenerational family portrait without exaggerated posing. Keep shoulders relaxed, posture natural, and visible hands comfortably positioned.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group. Respect age-appropriate differences in height, shoulder width, and head-to-body ratio. The child keeps realistic proportions for their age; do not enlarge the child to adult size.

Keep every person's face and eyes clearly in focus, with enough depth of field for both the seated and standing rows. Only the distant background and nonessential decorative elements may fall softly out of focus.

Photograph the portrait straight on with a level camera and a natural 65mm portrait perspective, maintaining realistic facial proportions and gentle background compression. Include the seated people's laps and leave space above all standing people's heads. Set the scene in a spacious summer valley surrounded by gently rolling green hills and distant blue mountains softened by subtle atmospheric haze. Fill the meadow with delicate wildflowers in soft pink, ivory white, butter yellow, and pale lavender. Place a simple, weathered wooden bench with understated natural wood grain in the meadow. Let it feel naturally settled into the landscape rather than staged as a decorative prop. Concentrate the densest wildflowers along the outer edges and lower foreground, creating soft layers of depth while keeping the central portrait area open and visually uncluttered. Keep foreground flowers below the main portrait area so they do not obscure faces or bodies. Use warm late-afternoon sunlight coming from behind and slightly to camera right. Balance it with soft, broad open-sky illumination across the faces, preserving natural skin tones, clear eyes, and gentle facial shadows. Create subtle golden rim light along hair and shoulders with controlled highlights, without harsh glare or distracting lens flare. Keep the subjects clearly defined against a gently softened background. Use sufficient depth of field for every face to remain sharp while allowing the flowers, hills, and distant mountains to soften progressively with distance. Render natural greens, delicate pastel flowers, warm sunlight, and realistic skin colors with restrained contrast and smooth highlight transitions. The atmosphere is fresh, peaceful, sunlit, and softly romantic, with the understated elegance of professional outdoor family photography.

The result must look like one photograph captured by a professional photographer with a single camera at a single moment, with coherent lighting direction, realistic contact shadows, consistent color temperature, and natural photographic detail across all five people. Preserve realistic skin texture, fine wrinkles, individual hair strands, and authentic fabric textures. Keep visible hands and arms anatomically correct and connected to their own person. Avoid beauty retouching, artificial skin smoothing, plastic-looking faces, duplicated features, and pasted-on appearances. Create a polished but believable professional family photograph suitable for printing and framing.

Horizontal landscape composition, 4:3 aspect ratio. No text, no logos, no watermark, no border, and no collage.$p$
where id = 'fam-005';

/* Rollback — previous values:
update public.presets
set internal_prompt = $p$Photograph the scene straight on with a level camera and a natural 65mm portrait perspective. Set the portrait in a wide summer valley filled with delicate wildflowers in soft pink, white, yellow, and lavender tones. Use a simple weathered wooden bench that blends naturally into the landscape. Place the densest flowers toward the sides and lower foreground, leaving the central portrait area visually open. Include gently rolling green hills and distant blue mountains softened by atmospheric haze. Use warm late-afternoon sunlight from behind and to camera right with soft open-sky illumination across the faces. Create delicate highlights along hair and shoulders without excessive lens flare. Keep the flowers softly layered, the colors realistic, and the overall atmosphere fresh and romantic.$p$,
    group_seat = $p$rustic wooden bench$p$,
    example_output_prompt = $p$Create one photorealistic family portrait of exactly five Mongolian family members from Mongolia. Generate entirely original, realistic individuals. The family consists of one elderly grandfather, one elderly grandmother, and their adult daughter, granddaughter, and son-in-law. Left and right are from the viewer's perspective.

Front row — seated side by side on the same rustic wooden bench, from left to right:
- Left seat: A 69-year-old Mongolian grandfather with short silver-gray hair, a naturally aged face, visible age lines, and a calm, dignified expression. He wears a light beige linen jacket over an ivory shirt.
- Right seat: A 66-year-old Mongolian grandmother with neatly gathered gray hair, natural facial wrinkles, and a gentle, welcoming expression. She wears a soft lavender summer dress with a lightweight cream cardigan.

Back row — standing behind the rustic wooden bench:
- Back left: Their 38-year-old Mongolian adult daughter with naturally styled dark hair and a warm, relaxed expression. She wears a flowing pale blush-pink summer dress.
- Back center: Their 11-year-old Mongolian granddaughter with naturally styled dark hair, youthful facial features, and a gentle cheerful expression. She wears an age-appropriate pastel yellow cotton summer dress.
- Back right: Their 40-year-old Mongolian son-in-law with short black hair and a natural, friendly expression. He wears a light blue linen button-up shirt.

Both grandparents are seated at the same height. The adult daughter stands behind the grandfather, with her face visible above the grandfather's head. The granddaughter stands behind and between the grandfather and the grandmother, with her face visible above the gap between their heads. The son-in-law stands behind the grandmother, with his face visible above the grandmother's head. Keep these exact positions. Include exactly five people, with no additional people or duplicated individuals. Every face must remain fully visible.

All five people are Mongolian individuals from Mongolia. Give each person distinct and individually recognizable facial characteristics, natural variations in complexion, realistic facial anatomy, and age-appropriate skin texture. The grandparents must look genuinely elderly, with natural wrinkles, gray hair, and age-appropriate facial features; do not artificially rejuvenate them or remove their natural signs of aging. Create a believable family resemblance where appropriate without making different people look identical. Light everyone with the same light described in the scene, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Everyone looks toward the camera with relaxed, natural expressions and subtle, genuine smiles. Convey the warmth of a real multigenerational family portrait without exaggerated posing. Keep shoulders relaxed, posture natural, and visible hands comfortably positioned.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group. Respect age-appropriate differences in height, shoulder width, and head-to-body ratio. The child keeps realistic proportions for their age; do not enlarge the child to adult size.

Keep every person's face and eyes clearly in focus, with enough depth of field for both the seated and standing rows. Only the distant background and nonessential decorative elements may fall softly out of focus.

Photograph the scene straight on with a level camera and a natural 65mm portrait perspective. Include the seated people's laps and leave space above all standing people's heads. Set the portrait in a wide summer valley filled with delicate wildflowers in soft pink, white, yellow, and lavender tones. Use a simple weathered wooden bench that blends naturally into the landscape. Place the densest flowers toward the sides and lower foreground, leaving the central portrait area visually open. Include gently rolling green hills and distant blue mountains softened by atmospheric haze. Use warm late-afternoon sunlight from behind and to camera right with soft open-sky illumination across the faces. Create delicate highlights along hair and shoulders without excessive lens flare. Keep the flowers softly layered, the colors realistic, and the overall atmosphere fresh and romantic.

The result must look like one photograph captured by a professional photographer with a single camera at a single moment, with coherent lighting direction, realistic contact shadows, consistent color temperature, and natural photographic detail across all five people. Preserve realistic skin texture, fine wrinkles, individual hair strands, and authentic fabric textures. Keep visible hands and arms anatomically correct and connected to their own person. Avoid beauty retouching, artificial skin smoothing, plastic-looking faces, duplicated features, and pasted-on appearances. Create a polished but believable professional family photograph suitable for printing and framing.

Horizontal landscape composition, 4:3 aspect ratio. No text, no logos, no watermark, no border, and no collage.$p$
where id = 'fam-005';
*/

#!/usr/bin/env node
//
// Upload a preset's catalog example image and point presets.example_output at
// it — the same processing as the admin upload (uploadExampleImage in
// src/app/actions/admin.ts): max 1200px, WebP q85, <uuid>.webp in the PUBLIC
// examples bucket.
//
// With --activate the preset is also switched on (is_active = true). Family
// (cat-family) presets additionally take fam-001's ai_model, so every family
// preset runs on the same model as the live one; migration 0029 later moves
// them all together.
//
// Usage (from the project root):
//   node --env-file=.env scripts/upload-preset-example.mjs <presetId> <image> [--activate]
//   node --env-file=.env scripts/upload-preset-example.mjs fam-002 ~/Downloads/fam-02.png --activate

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const [presetId, file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const activate = process.argv.includes("--activate");
if (!presetId || !file) {
  console.error("Usage: upload-preset-example.mjs <presetId> <image> [--activate]");
  process.exit(1);
}

const env = (k) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env ${k}`);
  return v;
};

const sb = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});

const { data: preset, error: readErr } = await sb
  .from("presets")
  .select("id, category_id, example_output")
  .eq("id", presetId)
  .maybeSingle();
if (readErr) throw new Error(readErr.message);
if (!preset) throw new Error(`Preset not found: ${presetId}`);

const body = await sharp(readFileSync(file), { failOn: "none" })
  .rotate()
  .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 85 })
  .toBuffer();

const key = `${randomUUID()}.webp`;
const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
});
await r2.send(
  new PutObjectCommand({
    Bucket: process.env.R2_EXAMPLES_BUCKET ?? "examples",
    Key: key,
    Body: body,
    ContentType: "image/webp",
    CacheControl: "public, max-age=31536000, immutable",
  }),
);
const url = `${env("NEXT_PUBLIC_R2_PUBLIC_BASE_URL").replace(/\/$/, "")}/${key}`;

const res = await fetch(url, { method: "HEAD" });
if (!res.ok) throw new Error(`Uploaded, but ${url} is not publicly readable (${res.status}).`);

const update = { example_output: url };
if (activate) {
  update.is_active = true;
  if (preset.category_id === "cat-family" && presetId !== "fam-001") {
    const { data: ref, error } = await sb.from("presets").select("ai_model").eq("id", "fam-001").single();
    if (error) throw new Error(error.message);
    update.ai_model = ref.ai_model;
  }
}

const { error: writeErr } = await sb.from("presets").update(update).eq("id", presetId);
if (writeErr) throw new Error(writeErr.message);

console.log(`✓ ${presetId}: ${url} (${Math.round(body.length / 1024)} KB)`);
if (preset.example_output) console.log(`  previous example_output: ${preset.example_output}`);
if (activate) console.log(`  active${update.ai_model ? `, ai_model = ${update.ai_model}` : ""}`);

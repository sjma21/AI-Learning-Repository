import crypto from "crypto";

export function normalizePrompt(
  prompt
) {

  return prompt
    .trim()
    .toLowerCase();
}

export function hashPrompt(
  prompt
) {

  return crypto
    .createHash("sha256")
    .update(prompt)
    .digest("hex");
}
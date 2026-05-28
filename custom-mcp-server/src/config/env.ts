import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const envSchema = z.object({
  GITHUB_TOKEN: z.string().min(1),
});

export const env = envSchema.parse(process.env);
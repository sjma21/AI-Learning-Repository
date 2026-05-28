import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getReadmeSchema = z.object({
  owner: z.string(),
  repo: z.string(),
});

export async function getReadme(input: z.infer<typeof getReadmeSchema>) {
  const { owner, repo } = input;
  const { data } = await github.repos.getReadme({ owner, repo });
  const content = Buffer.from(data.content, "base64").toString("utf-8");
  return { content };
}

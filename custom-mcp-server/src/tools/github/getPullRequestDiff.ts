import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getPullRequestDiffSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  pull_number: z.number(),
});

export async function getPullRequestDiff(input: z.infer<typeof getPullRequestDiffSchema>) {
  const { owner, repo, pull_number } = input;
  const { data } = await github.pulls.get({
    owner,
    repo,
    pull_number,
    mediaType: { format: "diff" },
  });
  return { diff: data as unknown as string };
}

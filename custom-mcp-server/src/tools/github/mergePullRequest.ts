import { z } from "zod";
import { github } from "../../services/github.service.js";

export const mergePullRequestSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  pull_number: z.number(),
  commit_message: z.string().optional(),
  merge_method: z.enum(["merge", "squash", "rebase"]).default("merge"),
});

export async function mergePullRequest(input: z.infer<typeof mergePullRequestSchema>) {
  const { owner, repo, pull_number, commit_message, merge_method } = input;
  const { data } = await github.pulls.merge({ owner, repo, pull_number, commit_message, merge_method });
  return {
    merged: data.merged,
    message: data.message,
    sha: data.sha,
  };
}

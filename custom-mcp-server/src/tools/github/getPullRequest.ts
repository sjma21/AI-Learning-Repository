import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getPullRequestSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  pull_number: z.number(),
});

export async function getPullRequest(input: z.infer<typeof getPullRequestSchema>) {
  const { owner, repo, pull_number } = input;

  const [{ data: pr }, { data: files }] = await Promise.all([
    github.pulls.get({ owner, repo, pull_number }),
    github.pulls.listFiles({ owner, repo, pull_number }),
  ]);

  return {
    number: pr.number,
    title: pr.title,
    body: pr.body,
    state: pr.state,
    author: pr.user?.login,
    url: pr.html_url,
    mergeable_state: pr.mergeable_state,
    changed_files: files.map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
    })),
  };
}

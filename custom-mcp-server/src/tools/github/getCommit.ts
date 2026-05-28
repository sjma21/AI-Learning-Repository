import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getCommitSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  ref: z.string(),
});

export async function getCommit(input: z.infer<typeof getCommitSchema>) {
  const { owner, repo, ref } = input;
  const { data: c } = await github.repos.getCommit({ owner, repo, ref });
  return {
    sha: c.sha,
    message: c.commit.message,
    author: c.commit.author?.name,
    date: c.commit.author?.date,
    url: c.html_url,
    files: c.files?.map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      patch: f.patch,
    })),
  };
}

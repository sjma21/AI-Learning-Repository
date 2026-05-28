import { z } from "zod";
import { github } from "../../services/github.service.js";

export const listCommitsSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  branch: z.string().optional(),
  per_page: z.number().optional().default(20),
});

export async function listCommits(input: z.infer<typeof listCommitsSchema>) {
  const { owner, repo, branch, per_page } = input;
  const { data } = await github.repos.listCommits({ owner, repo, sha: branch, per_page });
  return data.map((c) => ({
    sha: c.sha,
    message: c.commit.message,
    author: c.commit.author?.name,
    date: c.commit.author?.date,
    url: c.html_url,
  }));
}

import { z } from "zod";
import { github } from "../../services/github.service.js";

export const listPullRequestsSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  state: z.enum(["open", "closed", "all"]).optional().default("open"),
});

export async function listPullRequests(input: z.infer<typeof listPullRequestsSchema>) {
  const { owner, repo, state } = input;
  const { data } = await github.pulls.list({ owner, repo, state });
  return data.map((pr) => ({
    number: pr.number,
    title: pr.title,
    state: pr.state,
    author: pr.user?.login,
    url: pr.html_url,
    created_at: pr.created_at,
  }));
}

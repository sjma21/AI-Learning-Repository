import { z } from "zod";
import { github } from "../../services/github.service.js";

export const reviewPullRequestSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  pull_number: z.number(),
  body: z.string(),
  event: z.enum(["APPROVE", "REQUEST_CHANGES", "COMMENT"]).default("COMMENT"),
});

export async function reviewPullRequest(input: z.infer<typeof reviewPullRequestSchema>) {
  const { owner, repo, pull_number, body, event } = input;
  const { data } = await github.pulls.createReview({ owner, repo, pull_number, body, event });
  return {
    id: data.id,
    state: data.state,
    url: data.html_url,
  };
}

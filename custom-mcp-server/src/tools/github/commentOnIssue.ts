import { z } from "zod";
import { github } from "../../services/github.service.js";

export const commentOnIssueSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  issue_number: z.number(),
  body: z.string(),
});

export async function commentOnIssue(input: z.infer<typeof commentOnIssueSchema>) {
  const { owner, repo, issue_number, body } = input;
  const { data } = await github.issues.createComment({ owner, repo, issue_number, body });
  return {
    id: data.id,
    url: data.html_url,
  };
}

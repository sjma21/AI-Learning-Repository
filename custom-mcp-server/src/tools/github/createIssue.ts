import { z } from "zod";
import { github } from "../../services/github.service.js";

export const createIssueSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  title: z.string(),
  body: z.string().optional(),
  labels: z.array(z.string()).optional(),
  assignees: z.array(z.string()).optional(),
});

export async function createIssue(input: z.infer<typeof createIssueSchema>) {
  const { owner, repo, title, body, labels, assignees } = input;
  const { data: issue } = await github.issues.create({ owner, repo, title, body, labels, assignees });
  return {
    number: issue.number,
    title: issue.title,
    url: issue.html_url,
  };
}

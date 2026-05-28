import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getIssueDetailsSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  issue_number: z.number(),
});

export async function getIssueDetails(input: z.infer<typeof getIssueDetailsSchema>) {
  const { owner, repo, issue_number } = input;

  const [{ data: issue }, { data: comments }] = await Promise.all([
    github.issues.get({ owner, repo, issue_number }),
    github.issues.listComments({ owner, repo, issue_number }),
  ]);

  return {
    number: issue.number,
    title: issue.title,
    body: issue.body,
    state: issue.state,
    labels: issue.labels.map((l) => (typeof l === "string" ? l : l.name)),
    assignees: issue.assignees?.map((a) => a.login) ?? [],
    url: issue.html_url,
    comments: comments.map((c) => ({
      author: c.user?.login,
      body: c.body,
      created_at: c.created_at,
    })),
  };
}

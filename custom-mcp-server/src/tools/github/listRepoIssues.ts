import { z } from "zod";
import { github } from "../../services/github.service.js";

export const listRepoIssuesSchema = z.object({
  owner: z.string(),
  repo: z.string(),
});

export async function listRepoIssues(
  input: z.infer<typeof listRepoIssuesSchema>
) {
  const { owner, repo } = input;

  const response = await github.issues.listForRepo({
    owner,
    repo,
  });

  return response.data.map((issue) => ({
    id: issue.id,
    title: issue.title,
    state: issue.state,
    url: issue.html_url,
  }));
}
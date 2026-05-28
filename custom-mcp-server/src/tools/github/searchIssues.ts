import { z } from "zod";
import { github } from "../../services/github.service.js";

export const searchIssuesSchema = z.object({
  query: z.string(),
  per_page: z.number().optional().default(10),
});

export async function searchIssues(input: z.infer<typeof searchIssuesSchema>) {
  const { query, per_page } = input;
  const { data } = await github.search.issuesAndPullRequests({ q: query, per_page });
  return data.items.map((issue) => ({
    number: issue.number,
    title: issue.title,
    state: issue.state,
    repository: issue.repository_url.split("/").slice(-2).join("/"),
    url: issue.html_url,
  }));
}

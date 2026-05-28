import { z } from "zod";
import { github } from "../../services/github.service.js";

export const searchRepositoriesSchema = z.object({
  query: z.string(),
  per_page: z.number().optional().default(10),
});

export async function searchRepositories(input: z.infer<typeof searchRepositoriesSchema>) {
  const { query, per_page } = input;
  const { data } = await github.search.repos({ q: query, per_page });
  return data.items.map((r) => ({
    name: r.full_name,
    description: r.description,
    stars: r.stargazers_count,
    language: r.language,
    url: r.html_url,
  }));
}

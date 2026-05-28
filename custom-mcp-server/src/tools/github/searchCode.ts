import { z } from "zod";
import { github } from "../../services/github.service.js";

export const searchCodeSchema = z.object({
  query: z.string(),
  per_page: z.number().optional().default(10),
});

export async function searchCode(input: z.infer<typeof searchCodeSchema>) {
  const { query, per_page } = input;
  const { data } = await github.search.code({ q: query, per_page });
  return data.items.map((item) => ({
    name: item.name,
    path: item.path,
    repository: item.repository.full_name,
    url: item.html_url,
  }));
}

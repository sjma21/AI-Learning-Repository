import { z } from "zod";
import { github } from "../../services/github.service.js";

export const getRepoInfoSchema = z.object({
  owner: z.string(),
  repo: z.string(),
});

export async function getRepoInfo(input: z.infer<typeof getRepoInfoSchema>) {
  const { owner, repo } = input;
  const { data: r } = await github.repos.get({ owner, repo });
  return {
    name: r.name,
    description: r.description,
    stars: r.stargazers_count,
    forks: r.forks_count,
    language: r.language,
    visibility: r.visibility,
    url: r.html_url,
  };
}

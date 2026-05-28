import { z } from "zod";
import { github } from "../../services/github.service.js";

export const listRepoBranchesSchema = z.object({
  owner: z.string(),
  repo: z.string(),
});

export async function listRepoBranches(input: z.infer<typeof listRepoBranchesSchema>) {
  const { owner, repo } = input;
  const { data } = await github.repos.listBranches({ owner, repo });
  return data.map((branch) => ({
    name: branch.name,
    protected: branch.protected,
    sha: branch.commit.sha,
  }));
}

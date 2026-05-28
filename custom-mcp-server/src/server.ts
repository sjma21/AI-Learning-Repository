import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { openPage, openPageSchema } from "./tools/browser/openPage.js";
import { extractText, extractTextSchema } from "./tools/browser/extractText.js";
import { takeScreenshot, takeScreenshotSchema } from "./tools/browser/takeScreenshot.js";
import { clickElement, clickElementSchema } from "./tools/browser/clickElement.js";
import { fillInput, fillInputSchema } from "./tools/browser/fillInput.js";

import { listRepoIssues, listRepoIssuesSchema } from "./tools/github/listRepoIssues.js";
import { getRepoInfo, getRepoInfoSchema } from "./tools/github/getRepoInfo.js";
import { listRepoBranches, listRepoBranchesSchema } from "./tools/github/listRepoBranches.js";
import { getReadme, getReadmeSchema } from "./tools/github/getReadme.js";
import { getIssueDetails, getIssueDetailsSchema } from "./tools/github/getIssueDetails.js";
import { createIssue, createIssueSchema } from "./tools/github/createIssue.js";
import { commentOnIssue, commentOnIssueSchema } from "./tools/github/commentOnIssue.js";
import { listPullRequests, listPullRequestsSchema } from "./tools/github/listPullRequests.js";
import { getPullRequest, getPullRequestSchema } from "./tools/github/getPullRequest.js";
import { getPullRequestDiff, getPullRequestDiffSchema } from "./tools/github/getPullRequestDiff.js";
import { reviewPullRequest, reviewPullRequestSchema } from "./tools/github/reviewPullRequest.js";
import { mergePullRequest, mergePullRequestSchema } from "./tools/github/mergePullRequest.js";
import { listCommits, listCommitsSchema } from "./tools/github/listCommits.js";
import { getCommit, getCommitSchema } from "./tools/github/getCommit.js";
import { searchRepositories, searchRepositoriesSchema } from "./tools/github/searchRepositories.js";
import { searchCode, searchCodeSchema } from "./tools/github/searchCode.js";
import { searchIssues, searchIssuesSchema } from "./tools/github/searchIssues.js";

export const server = new McpServer(
  { name: "custom-mcp-server", version: "1.0.0" },
  { capabilities: { tools: {}, resources: {} } }
);

// ── Browser tools ─────────────────────────────────────────────────────────────

server.registerTool(
  "open_page",
  {
    description: "Navigate to a URL in the browser",
    inputSchema: openPageSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await openPage(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "extract_text",
  {
    description: "Extract visible text from the current page",
    inputSchema: extractTextSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await extractText(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "take_screenshot",
  {
    description: "Take a screenshot of the current page",
    inputSchema: takeScreenshotSchema.shape,
  },
  async (args) => {
    const result = await takeScreenshot(args);
    return {
      content: [
        {
          type: "image",
          data: result.data,
          mimeType: result.mimeType,
        },
      ],
    };
  }
);

server.registerTool(
  "click_element",
  {
    description: "Click a button or link by CSS selector",
    inputSchema: clickElementSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await clickElement(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "fill_input",
  {
    description: "Fill a form input by CSS selector, optionally submit with Enter",
    inputSchema: fillInputSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await fillInput(args), null, 2),
      },
    ],
  })
);

// ── Repo tools ────────────────────────────────────────────────────────────────

server.registerTool(
  "list_repo_issues",
  {
    description: "List GitHub repository issues",
    inputSchema: listRepoIssuesSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await listRepoIssues(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "get_repo_info",
  {
    description: "Get repository info: stars, forks, language, description, visibility",
    inputSchema: getRepoInfoSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getRepoInfo(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "list_repo_branches",
  {
    description: "List all branches in a repository",
    inputSchema: listRepoBranchesSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await listRepoBranches(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "get_readme",
  {
    description: "Fetch the README content of a repository",
    inputSchema: getReadmeSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getReadme(args), null, 2),
      },
    ],
  })
);

// ── Issue tools ───────────────────────────────────────────────────────────────

server.registerTool(
  "get_issue_details",
  {
    description: "Get issue details including body, labels, comments, and assignees",
    inputSchema: getIssueDetailsSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getIssueDetails(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "create_issue",
  {
    description: "Create a new issue in a repository",
    inputSchema: createIssueSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await createIssue(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "comment_on_issue",
  {
    description: "Add a comment to an existing issue",
    inputSchema: commentOnIssueSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await commentOnIssue(args), null, 2),
      },
    ],
  })
);

// ── Pull Request tools ────────────────────────────────────────────────────────

server.registerTool(
  "list_pull_requests",
  {
    description: "List pull requests in a repository",
    inputSchema: listPullRequestsSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await listPullRequests(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "get_pull_request",
  {
    description: "Get PR details including title, body, changed files, and review state",
    inputSchema: getPullRequestSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getPullRequest(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "get_pull_request_diff",
  {
    description: "Get the full diff of a pull request for code review and analysis",
    inputSchema: getPullRequestDiffSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getPullRequestDiff(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "review_pull_request",
  {
    description: "Submit a review on a pull request (APPROVE, REQUEST_CHANGES, or COMMENT)",
    inputSchema: reviewPullRequestSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await reviewPullRequest(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "merge_pull_request",
  {
    description: "Merge a pull request — requires explicit human approval before use",
    inputSchema: mergePullRequestSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await mergePullRequest(args), null, 2),
      },
    ],
  })
);

// ── Commit tools ──────────────────────────────────────────────────────────────

server.registerTool(
  "list_commits",
  {
    description: "List commits in a repository or branch",
    inputSchema: listCommitsSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await listCommits(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "get_commit",
  {
    description: "Get commit details including message, author, diff, and files changed",
    inputSchema: getCommitSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await getCommit(args), null, 2),
      },
    ],
  })
);

// ── Search tools ──────────────────────────────────────────────────────────────

server.registerTool(
  "search_repositories",
  {
    description: "Search GitHub repositories by keyword",
    inputSchema: searchRepositoriesSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await searchRepositories(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "search_code",
  {
    description: "Search code across GitHub repositories",
    inputSchema: searchCodeSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await searchCode(args), null, 2),
      },
    ],
  })
);

server.registerTool(
  "search_issues",
  {
    description: "Search issues and pull requests across GitHub",
    inputSchema: searchIssuesSchema.shape,
  },
  async (args) => ({
    content: [
      {
        type: "text",
        text: JSON.stringify(await searchIssues(args), null, 2),
      },
    ],
  })
);

// ─────────────────────────────────────────────────────────────────────────────

export async function startServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write("MCP Server running...\n");
}

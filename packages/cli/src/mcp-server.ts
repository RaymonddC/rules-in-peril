import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ExplainMonsterInputSchema, RunLabInputSchema } from "./mcp-schemas";
import { handleExplainMonster, handleRunLab } from "./mcp-tools";

export function createRipMcpServer(workspaceRoot = process.cwd()): McpServer {
  const server = new McpServer(
    { name: "rip-policy-arena", version: "1.0.0" },
    {
      instructions: "Run only RIP's synthetic deterministic policy arenas. Never translate a monster into real-system evasion guidance.",
    },
  );

  server.registerTool(
    "run_lab",
    {
      title: "Run RIP Night Watch",
      description: "Run a deterministic synthetic policy arena from a workspace rule pack and seed.",
      inputSchema: RunLabInputSchema,
    },
    async (input) => handleRunLab(input, workspaceRoot),
  );

  server.registerTool(
    "explain_monster",
    {
      title: "Explain RIP monster",
      description: "Rerun exact inputs and explain the smallest found by the search for one walking synthetic monster.",
      inputSchema: ExplainMonsterInputSchema,
    },
    async (input) => handleExplainMonster(input, workspaceRoot),
  );

  return server;
}

/** Serve RIP over stdio. Protocol goes to stdout; diagnostics go to stderr. */
export async function startRipMcpServer(workspaceRoot = process.cwd()): Promise<void> {
  const server = createRipMcpServer(workspaceRoot);
  await server.connect(new StdioServerTransport());
}

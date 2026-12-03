import { startRipMcpServer } from "./mcp-server";

startRipMcpServer().catch((error: unknown) => {
  console.error(`RIP MCP server failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

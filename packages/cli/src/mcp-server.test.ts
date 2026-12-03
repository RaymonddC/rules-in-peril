import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createRipMcpServer } from "./mcp-server";

describe("RIP MCP server", () => {
  it("exposes exactly two working local tools", async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createRipMcpServer(process.cwd());
    const client = new Client({ name: "rip-test-client", version: "1.0.0" });
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name).sort()).toEqual([
      "explain_monster",
      "run_lab",
    ]);

    const run = await client.callTool({
      name: "run_lab",
      arguments: {
        worldId: "stitch-lab",
        rulesPath: "rules/starter-fintech.json",
        seed: 1818,
      },
    });
    expect(run.isError).not.toBe(true);

    const explain = await client.callTool({
      name: "explain_monster",
      arguments: {
        worldId: "stitch-lab",
        rulesPath: "rules/starter-fintech.json",
        seed: 1818,
        monsterId: "m17",
      },
    });
    expect(explain.isError).not.toBe(true);
    expect(JSON.stringify(explain.content)).toContain("smallest found by the search");

    await client.close();
    await server.close();
  });
});

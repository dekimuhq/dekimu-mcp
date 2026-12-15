import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

// What a host sees over the wire: tools/list metadata and the server's reported version.
describe("server over stdio (host-visible metadata)", () => {
  let client: Client;

  beforeAll(async () => {
    execFileSync(process.execPath, ["node_modules/typescript/bin/tsc"], { stdio: "inherit" });
    client = new Client({ name: "server-test", version: "0.0.0" });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: ["dist/server.js"] }));
  }, 60_000);

  afterAll(async () => {
    await client.close();
  });

  it("reports the package.json version, not a hardcoded one", () => {
    expect(client.getServerVersion()?.version).toBe(pkg.version);
  });

  it("gives every tool a title and annotations", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "autonomy_policy_query",
      "ecosystem_digest_latest",
      "gdpr_obligation_check",
      "mint_action_receipt",
      "operate_capability",
      "verify_receipt",
    ]);
    for (const t of tools) {
      expect(t.title, `${t.name} title`).toBeTruthy();
      expect(t.annotations, `${t.name} annotations`).toBeDefined();
    }
  });

  it("marks read-only tools read-only and the acting tool as not", async () => {
    const { tools } = await client.listTools();
    const by = Object.fromEntries(tools.map((t) => [t.name, t.annotations]));
    for (const name of ["verify_receipt", "gdpr_obligation_check", "autonomy_policy_query", "ecosystem_digest_latest"]) {
      expect(by[name]?.readOnlyHint, name).toBe(true);
    }
    expect(by.mint_action_receipt?.readOnlyHint).toBe(false);
    // The door can run destructive capabilities: a host must not auto-approve it.
    expect(by.operate_capability?.readOnlyHint).toBe(false);
    expect(by.operate_capability?.destructiveHint).toBe(true);
    expect(by.operate_capability?.openWorldHint).toBe(true);
  });
});

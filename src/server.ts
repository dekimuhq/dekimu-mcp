#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readFileSync } from "node:fs";
import { mintInputSchema, mintDispatch } from "./tools/mint-action-receipt.js";
import { verifyInputSchema, verifyHandler } from "./tools/verify-receipt.js";
import { gdprInputSchema, gdprHandler } from "./tools/gdpr-obligation-check.js";
import { operateInputSchema, operateHandler } from "./tools/operate-capability.js";
import { policyQueryInputSchema, policyQueryHandler } from "./tools/autonomy-policy-query.js";
import { digestLatestInputSchema, digestLatestHandler } from "./tools/ecosystem-digest-latest.js";

// One source of truth for the version: package.json (ships next to dist/ in the npm tarball).
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

const server = new McpServer({ name: "dekimu-mcp", version });

// MCP tool annotations (spec 2025-03-26+): hints that let a host decide what to auto-approve.
// Local read-only tools never touch the network; operate_capability acts on the live door.
const LOCAL_READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

server.registerTool(
  "mint_action_receipt",
  {
    title: "Mint action receipt",
    // Writes a local keypair on first use and signs a new receipt each call; never destructive.
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    description:
      "Mint a tamper-evident, offline-verifiable receipt of an agent action, self-signed by a local key. " +
      "OFF-by-default anchored mode (DEKIMU_RECEIPT_MODE=anchored|both with DEKIMU_ANCHORED_ISSUER_MODULE) instead/also mints a registered ar.action.v1 (AActR), optionally wrapped as a W3C VC.",
    inputSchema: mintInputSchema,
  },
  async (args) => mintDispatch(args, Date.now()),
);

server.registerTool(
  "verify_receipt",
  {
    title: "Verify receipt",
    annotations: LOCAL_READ,
    description:
      "Verify a Dekimu/anchors receipt offline: structure + signature. Returns a result, never throws.",
    inputSchema: verifyInputSchema,
  },
  async (args) => verifyHandler(args),
);

server.registerTool(
  "gdpr_obligation_check",
  {
    title: "GDPR obligation check",
    annotations: LOCAL_READ,
    description:
      "Run a reproducible GDPR obligation check on a described processing activity (bundled snapshot, not legal advice).",
    inputSchema: gdprInputSchema,
  },
  async (args) => gdprHandler(args),
);

server.registerTool(
  "operate_capability",
  {
    title: "Operate Dekimu capability",
    // Calls the live gated door; some capabilities (e.g. erasure.execute) are destructive and
    // idempotent only when the caller reuses idempotencyKey, so claim neither.
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
    description:
      "Act in the Dekimu ecosystem via the gated capability door (online): signs a Proof-of-Possession with the configured agent credential and invokes a capability (e.g. ropa.compile). Requires DEKIMU_AGENT_CREDENTIAL + DEKIMU_AGENT_TERMINAL_KEY; returns the door verdict (ok/checkpoint/denied) and any receipt id. Fail-closed when the door is disabled.",
    inputSchema: operateInputSchema,
  },
  async (args) => operateHandler(args),
);

server.registerTool(
  "autonomy_policy_query",
  {
    title: "Autonomy policy query",
    annotations: LOCAL_READ,
    description: "Query the autonomy policy tier for a company domain (read-only)",
    inputSchema: policyQueryInputSchema,
  },
  async (args) => policyQueryHandler(args),
);

server.registerTool(
  "ecosystem_digest_latest",
  {
    title: "Latest ecosystem digest",
    annotations: LOCAL_READ,
    description: "Return the latest ecosystem digest JSON (read-only)",
    inputSchema: digestLatestInputSchema,
  },
  async () => digestLatestHandler(),
);

await server.connect(new StdioServerTransport());

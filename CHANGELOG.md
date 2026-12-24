# Changelog

## 0.3.1 — 2026-12-24

**The README states that money movement is not available to agents.** Money movement (payments, transfers, refunds) is pending and not yet available to agents. The sentence now sits at the top of the README, which is the npm page. No code changed.

## 0.3.0 — 2026-12-15

**Every tool now carries a title and MCP annotations.** `verify_receipt`, `gdpr_obligation_check`, `autonomy_policy_query` and `ecosystem_digest_latest` are marked read-only and closed-world, so a host can auto-approve them. `mint_action_receipt` is marked as a write that is not destructive. `operate_capability` is marked destructive and open-world (the door can run capabilities such as `erasure.execute`), so a host should always ask. No input or output shape changed.

**The server reports the package version.** `McpServer` read a hardcoded `0.2.0`; it now reads `package.json`, so the version a host sees cannot drift from the published one. A new stdio test covers the version and the annotations.

**Node 22 is the minimum.** `engines` was `>=20`; Node 20 is end-of-life and CI already tested only 22 and 26. `@modelcontextprotocol/sdk` lockfile moved to 1.32.2 (range unchanged).

**`operate_capability` accepts the door's compliance write verbs.** Added `workspace.controller.set` (names the controller on the workspace business profile) and `purpose.record` (records a processing purpose with its Art. 6 basis and mints its purpose receipt). Both mint the standard action receipt, so re-verification needs no new family.

**`operate_capability` re-verifies each capability's own receipt family.** `ropa.compile` mints a provenance receipt (`ar.provenance.v1`, body kind `ropa.register.v1`), not an action receipt, and every correct RoPA receipt was reported `match: false`. Provenance receipts record what was produced, not who asked, so the result now carries `actionBound: false` and omits the capability and credential checks instead of failing them. New informational fields: `workspaceKeyMatches`, `issuerKid` and `receiptBodyKind`.

**`operate_capability` accepts every door capability.** Added `compliance.audit.run`, `legal.privacy.generate`, `legal.dpa.generate` and `memory.retrieve`: they were live on the door and grantable, but the tool's input enum refused them.

## 0.2.0 — 2026-10-19

**Breaking — `gdpr_obligation_check` output ids.** Obligation ids are now the ecosystem's canonical ids, identical to the public Regulation-as-Code GDPR profile (manifest `gdpr` 1.2.0) and Dekimu Hub:

| 0.1.0 id | 0.2.0 id |
|---|---|
| `lawful-basis` | `gdpr.lawful-basis` |
| `purpose` | `gdpr.purpose-limitation` |
| `retention` | `gdpr.retention` |
| `data-minimisation` | **removed** — the canonical profile has no data-minimisation obligation (Art. 5(1)(c)) and none of its eight obligations evidences "data categories declared"; mapping it to any of them would misreport the article. `dataCategories` is still accepted as input. |

The check logic is unchanged. `manifestVersion` is now `gdpr-1.2.0-snapshot-2026-10-19`.

**Docs.** All six registered tools are documented (the three ecosystem tools — `operate_capability`, `autonomy_policy_query`, `ecosystem_digest_latest` — in their own section). The public verifier's behaviour for self-signed receipts is stated as it is: they verify offline; verify.dekimu.com reports them as self-signed / unknown-key, never as Dekimu-trusted.

**Tests.** The documented `LIVE_VERIFIER=1` gate now exists: it asks the public verifier about the recorded fixture and asserts it is not anchored.

## 0.1.0 — 2026-10-19

First public release on registry.npmjs.org.

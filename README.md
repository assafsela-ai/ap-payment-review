# AP Payment Review

One supplier invoice. Two exceptions. A review record that shows what AP still needs before approval.

AP Payment Review is an open-source training demo for accounts payable teams. The browser and command line use the same checks. Three portable Agent Skills let Codex and Claude Code run those checks or apply the same review workflow to supplied documents.

[Open the live demo](https://assafsela-ai.github.io/ap-payment-review/). It runs in your browser without an account or installation.

![Demo showing the fictional invoice and two open findings](docs/demo.png)

## Run the demo

Use Node.js 22 or newer. From the repository root:

```sh
npm start
```

Open [the local demo](http://127.0.0.1:4173/). It runs without an account, API key, or external service. The UI is in English.

1. Start **Guided tour**. The invoice bills 100 units at $48 each, while the first goods receipt covers 80. The $960 shown is the value of the 20 units without coverage.
2. Open the **Vendor record**. The account on the invoice differs from the verified account on file.
3. Add the fictional late receipt and callback record, one at a time. Each record clears its own check. Once both checks clear, the case is ready for a human AP approver.
4. Choose **Export evidence pack** to download the decision, findings, next steps, and cited records as Markdown.

The browser runs rule-based checks on the [fictional case file](samples/invoice-case.json). The Skills are the AI entry point. The browser demo is a read-only training workspace and keeps the case state in memory.

## Run the checks from a terminal

```sh
node scripts/review.mjs
node scripts/review.mjs --receipt --format json
node scripts/review.mjs --receipt --confirmation
```

Pass `--case path/to/case.json` to review another sample with the same shape. The demo schema covers one item, USD in integer cents, one matching purchase order, receipt records, a vendor record, and two optional follow-up records. Use masked account references in case files. Use `--receipt` or `--confirmation` to include the corresponding record in the review. The IDs in the report refer to records in the case file.

## Use the Agent Skills

Open the repository root as a project in Codex or Claude Code. The project includes both install layouts. Try one of the following commands in your agent:

| Workflow | Codex | Claude Code |
| --- | --- | --- |
| Compare invoice, order, and receipts | `$review-invoice-exception` | `/review-invoice-exception` |
| Check a change to the vendor account | `$review-vendor-change` | `/review-vendor-change` |
| Prepare a review with source IDs and next steps | `$assemble-payment-evidence` | `/assemble-payment-evidence` |

For example, invoke **assemble-payment-evidence** and ask it to review the default case. Then ask it to include only the late receipt. The quantity check should clear while vendor verification stays open.

The [source Skills](skills/) are mirrored to [Codex](.agents/skills/) and [Claude Code](.claude/skills/). After editing the source copies, run `npm run sync:skills`. To reuse a Skill with the sample and CLI in another checkout, keep the same project-relative layout.

## Verify and build

```sh
npm test
npm run build
npm start -- --dist
```

The static bundle lives in `dist/` and can be served from a site root or a subdirectory. The tests check both control paths, receipt identity, account verification, report contents, and the installed Skill copies. GitHub Actions runs the tests and publishes the demo from `main`.

[MIT license](LICENSE).

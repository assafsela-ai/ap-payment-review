---
name: assemble-payment-evidence
description: Build an accounts payable evidence pack from an invoice, purchase order, goods receipts, and vendor verification. Use when asked for the payment decision and its supporting records.
---

# Assemble a payment evidence pack

- For the sample, run `node scripts/review.mjs` from the project root. Add `--case path/to/case.json` for a compatible case. Include `--receipt` and `--confirmation` only when the user selects those records for the review.
- Summarize the invoice total, review decision, and each open or cleared control. Include the action owner, next step, and document IDs for the order and receipt match and the vendor bank verification.
- If any required control is open, report **Payment on hold**. When both checks clear, report **Ready for AP approval**. If evidence is absent, state which document is missing and leave the affected control open.
- Use the CLI's Markdown as the evidence pack for a compatible case. For other source formats, draft the same sections from the supplied evidence and mask account references. If the user asks to save the pack locally, use the destination they give.

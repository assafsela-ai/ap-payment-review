---
name: review-invoice-exception
description: Compare a supplier invoice against its purchase order and goods receipts. Use for billed quantity, unit price, or missing receipt exceptions in an AP review.
---

# Review an invoice exception

- For the repository sample, run `node scripts/review.mjs --format json` from the project root. For a compatible case file, add `--case path/to/case.json`. Use `--receipt` only when the user wants the supplied follow-up receipt included.
- For other source formats, read the supplied records. Confirm that the PO identifier and item match, then count each matching receipt once. Compare the billed quantity against the lower of ordered and received quantities. Compare the invoice and PO unit prices separately.
- Return billed, ordered, and received quantities, the uncovered quantity and its value, and the relevant document IDs. Label missing evidence as missing. A late receipt can clear the quantity check when it covers the same PO and item.
- State the owner and the next action. The amount linked to uncovered units is part of the invoice under review.

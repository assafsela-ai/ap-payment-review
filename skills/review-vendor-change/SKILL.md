---
name: review-vendor-change
description: Compare an invoice's payment account with the approved vendor record and review evidence for a bank detail change. Use for supplier payment detail exceptions in accounts payable.
---

# Review a vendor bank detail change

- For the sample, run `node scripts/review.mjs --format json` and read the bank finding. Add `--confirmation` only when the user wants the sample callback included. For a compatible case file, add `--case path/to/case.json`.
- Compare the requested account reference with the approved record for the same vendor. Show masked references in the response. Use callback evidence tied to the same vendor and requested account. Look for an independent contact channel, a recorded approver, and a verification outcome.
- If the account changed and verification is missing or incomplete, route the exception to Vendor Operations and state the missing item. Keep reported evidence distinct from reviewer judgment. Provide the source IDs.
- Produce a review finding. Bank record changes and payment approvals belong to the authorized AP workflow.

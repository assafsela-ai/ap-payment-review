import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { evidenceReport, reviewCase } from '../src/review.mjs';

const root = new URL('../', import.meta.url);
const example = JSON.parse(await readFile(new URL('samples/invoice-case.json', root), 'utf8'));

test('the initial invoice is held by two independent checks', () => {
  const result = reviewCase(example);
  assert.equal(result.totalCents, 480_000);
  assert.equal(result.uncoveredCents, 96_000);
  assert.equal(result.received, 80);
  assert.equal(result.openCount, 2);
  assert.equal(result.decision, 'Payment on hold');
});

test('each follow-up clears only its own check', () => {
  for (const [flags, expected] of [
    [{ receipt: true }, ['cleared', 'open']],
    [{ confirmation: true }, ['open', 'cleared']]
  ]) {
    const result = reviewCase(example, flags);
    assert.deepEqual(result.findings.map(finding => finding.status), expected);
    assert.equal(result.decision, 'Payment on hold');
  }
  const result = reviewCase(example, { receipt: true, confirmation: true });
  assert.equal(result.decision, 'Ready for AP approval');
  assert.equal(result.openCount, 0);
});

test('a confirmation for another account or vendor cannot clear the changed account', () => {
  for (const overrides of [{ account: 'SIM-9999' }, { vendorId: 'V-9999' }, { approvedBy: '' }, { verified: false }]) {
    const data = structuredClone(example);
    Object.assign(data.followUp.confirmation, overrides);
    assert.equal(reviewCase(data, { confirmation: true }).findings[1].status, 'open');
  }
});

test('only receipts for the correct item and order count, and duplicate records fail review', () => {
  const data = structuredClone(example);
  data.followUp.receipt.sku = 'OTHER';
  assert.equal(reviewCase(data, { receipt: true }).received, 80);
  data.followUp.receipt = { ...data.receipts[0] };
  assert.throws(() => reviewCase(data, { receipt: true }), /Duplicate receipt/);
});

test('the exported evidence contains only the selected records', () => {
  const initial = evidenceReport(example, reviewCase(example));
  assert.match(initial, /\$960\.00/);
  assert.doesNotMatch(initial, /GR-0817|VC-0142/);
  const final = evidenceReport(example, reviewCase(example, { receipt: true, confirmation: true }));
  assert.match(final, /Ready for AP approval/);
  assert.match(final, /GR-0817/);
  assert.match(final, /VC-0142/);
});

test('the three Skills are identical in the two project install locations', async () => {
  const names = ['review-invoice-exception', 'review-vendor-change', 'assemble-payment-evidence'];
  for (const name of names) {
    const file = `skills/${name}/SKILL.md`;
    const source = await readFile(new URL(file, root), 'utf8');
    for (const prefix of ['.agents/', '.claude/']) {
      assert.equal(await readFile(new URL(prefix + file, root), 'utf8'), source);
    }
  }
});

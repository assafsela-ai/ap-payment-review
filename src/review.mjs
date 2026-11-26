export function money(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export function reviewCase(data, { receipt = false, confirmation = false } = {}) {
  const { invoice, order, vendor, followUp, receipts } = data;
  const item = invoice.item;
  if (data.schemaVersion !== 1 || invoice.currency !== 'USD') {
    throw new Error('Expected a version 1 case in USD.');
  }
  if (order.id !== invoice.poId || order.sku !== item.sku || vendor.id !== invoice.vendorId) {
    throw new Error('Invoice identifiers do not match the supplied order and vendor record.');
  }
  const evidenceReceipts = receipt ? [...receipts, followUp.receipt] : receipts;
  const matchingReceipts = evidenceReceipts.filter(
    record => record.poId === order.id && record.sku === item.sku
  );
  if (new Set(matchingReceipts.map(record => record.id)).size !== matchingReceipts.length) {
    throw new Error('Duplicate receipt identifiers. Review the case before continuing.');
  }
  const amounts = [item.quantity, item.unitCents, order.quantity, order.unitCents,
    ...matchingReceipts.map(record => record.quantity)];
  if (amounts.some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new Error('Quantities and prices must be non-negative safe integers.');
  }
  if (!invoice.account || !vendor.verifiedAccount) {
    throw new Error('Both account references are required for review.');
  }
  const received = matchingReceipts.reduce((sum, record) => sum + record.quantity, 0);
  const covered = Math.min(order.quantity, received);
  const unitsOver = Math.max(0, item.quantity - covered);
  const totalCents = item.quantity * item.unitCents;
  const uncoveredCents = unitsOver * item.unitCents;
  if (![received, totalCents].every(Number.isSafeInteger)) {
    throw new Error('Case totals exceed the supported integer range.');
  }
  const priceMismatch = item.unitCents !== order.unitCents;
  const matchOpen = unitsOver > 0 || priceMismatch;
  const bank = confirmation ? followUp.confirmation : null;
  const bankVerified = Boolean(bank?.verified === true && bank.vendorId === vendor.id &&
    bank.account === invoice.account && bank.channel === 'Independent callback' && bank.approvedBy);
  const accountChanged = vendor.verifiedAccount !== invoice.account;
  const bankOpen = accountChanged && !bankVerified;
  const findings = [
    {
      id: 'quantity',
      title: unitsOver ? 'Invoice exceeds covered quantity' : 'Invoice unit price differs from order',
      label: 'Order and receipt match',
      status: matchOpen ? 'open' : 'cleared',
      owner: 'Receiving',
      summary: unitsOver > 0
        ? `${item.quantity} billed, ${received} received. ${unitsOver} billed units lack matching order or receipt coverage.`
        : 'Received and ordered quantities cover the invoice.',
      priceNote: priceMismatch ? 'The billed unit price also differs from the order.' : '',
      action: matchOpen
        ? 'Ask Receiving for the missing receipt or request a corrected invoice.'
        : 'Quantity and unit price checks are complete.',
      sourceIds: [invoice.id, order.id, ...matchingReceipts.map(record => record.id)]
    },
    {
      id: 'bank',
      title: 'New bank details need verification',
      label: 'Vendor bank verification',
      status: bankOpen ? 'open' : 'cleared',
      owner: vendor.apOwner,
      summary: accountChanged
        ? `The invoice requests ${invoice.account}. The account on file is ${vendor.verifiedAccount}.`
        : 'The invoice account matches the verified vendor record.',
      action: bankOpen
        ? 'Route to Vendor Operations for an independent callback and recorded approval.'
        : 'The account has verification evidence for this review.',
      sourceIds: [invoice.id, vendor.id, ...(bank ? [bank.id] : [])]
    }
  ];
  const openCount = findings.filter(finding => finding.status === 'open').length;
  return {
    invoiceId: invoice.id, currency: invoice.currency, received, unitsOver, totalCents,
    uncoveredCents, priceMismatch, openCount, findings,
    decision: openCount ? 'Payment on hold' : 'Ready for AP approval',
    evidence: { receipts: matchingReceipts, confirmation: bank }
  };
}

export function evidenceReport(data, review) {
  const { invoice, order, vendor } = data;
  return [
    `# Payment review · ${invoice.id}`,
    '',
    data.fictional ? 'Fictional training case.' : 'Review record.',
    '',
    `**Decision:** ${review.decision}`,
    `**Invoice:** ${money(review.totalCents, review.currency)} · ${invoice.vendor}`,
    `**Open exceptions:** ${review.openCount}`,
    '',
    ...review.findings.flatMap(finding => [
      `## ${finding.label} · ${finding.status}`,
      '',
      finding.summary,
      ...(finding.priceNote ? [finding.priceNote] : []),
      ...(finding.id === 'quantity' && review.unitsOver
        ? [`Value of units without coverage: ${money(review.uncoveredCents, review.currency)}.`] : []),
      '',
      `- Owner: ${finding.owner}`,
      `- Next step: ${finding.action}`,
      `- Sources: ${finding.sourceIds.join(', ')}`,
      ''
    ]),
    '## Evidence snapshot',
    '',
    `- ${invoice.id} · ${invoice.issued} · ${invoice.item.quantity} units × ${money(invoice.item.unitCents)} · account ${invoice.account}`,
    `- ${order.id} · ${order.date} · ${order.quantity} units × ${money(order.unitCents)}`,
    ...review.evidence.receipts.map(record => `- ${record.id} · ${record.date} · ${record.quantity} units received`),
    `- ${vendor.id} · account on file ${vendor.verifiedAccount}`,
    ...(review.evidence.confirmation ? [
      `- ${review.evidence.confirmation.id} · ${review.evidence.confirmation.date} · ${review.evidence.confirmation.channel} · ${review.evidence.confirmation.account} · reviewer ${review.evidence.confirmation.approvedBy || 'missing'}`
    ] : []),
    '',
    'This review records evidence and review status. A human AP approver makes the payment decision.',
    ''
  ].join('\n');
}

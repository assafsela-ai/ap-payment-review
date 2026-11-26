import { evidenceReport, money, reviewCase } from './review.mjs';

const byId = id => document.getElementById(id);
const textNode = (tag, content, className) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
};

function button(label, action, className, pressed) {
  const element = textNode('button', label, className);
  element.type = 'button';
  element.dataset.action = action;
  if (pressed !== undefined) element.setAttribute('aria-pressed', String(pressed));
  return element;
}

const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const humanDate = value => date.format(new Date(value));
const tour = [
  { title: 'Start with the invoice', copy: 'Greyhaven billed 100 seal kits and supplied a new account reference.', finding: 'quantity', doc: 'invoice' },
  { title: 'Check what arrived', copy: 'The goods receipt covers 80 units. The remaining 20 units account for $960 of the invoice.', finding: 'quantity', doc: 'receipts' },
  { title: 'Compare the bank details', copy: 'The vendor record shows the account already verified by AP. The new reference needs an independent callback.', finding: 'bank', doc: 'vendor' },
  { title: 'Resolve both exceptions', copy: 'Apply the late goods receipt and the completed callback. Then export the review evidence.', finding: 'bank', doc: 'invoice' }
];

let review;
let data;
let state = initialState();

function initialState() {
  return { receipt: false, confirmation: false, doc: 'invoice', finding: 'quantity', tour: -1 };
}

function setMetrics() {
  const metrics = [
    ['Invoice total', money(review.totalCents), 'USD'],
    ['Units without coverage', money(review.uncoveredCents), `${review.unitsOver} units`],
    ['Open exceptions', String(review.openCount).padStart(2, '0'), 'of 2 checks']
  ];
  byId('metrics').replaceChildren(...metrics.map(([name, value, note]) => {
    const item = textNode('div', undefined, 'metric');
    const amount = textNode('dd', value);
    amount.append(textNode('span', note, 'metric-note'));
    item.append(textNode('dt', name), amount);
    return item;
  }));
  const decision = byId('decision');
  decision.classList.toggle('ready', !review.openCount);
  decision.replaceChildren(
    textNode('span', '', 'status-dot'),
    textNode('div', review.decision),
    textNode('small', review.openCount ? 'Resolve all open exceptions' : 'Send to a human approver')
  );
  decision.hidden = false;
}

function documents() {
  return [
    ['invoice', 'Supplier invoice', data.invoice.id],
    ['order', 'Purchase order', data.order.id],
    ['receipts', 'Goods receipts', review.evidence.receipts.map(record => record.id).join(' · ')],
    ['vendor', 'Vendor record', data.vendor.id],
    ...(review.evidence.confirmation ? [['confirmation', 'Callback record', review.evidence.confirmation.id]] : [])
  ];
}

function setSources() {
  byId('sources').replaceChildren(...documents().map(([id, title, reference]) => {
    const link = button('', `doc:${id}`, 'source-button', state.doc === id);
    link.append(textNode('span', '', 'file-icon'), textNode('span', title), textNode('small', reference));
    return link;
  }));
}

function table(captionText, headings, rows) {
  const wrapper = textNode('div', undefined, 'table-wrap');
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-labelledby', 'data-caption');
  const table = document.createElement('table');
  const caption = textNode('caption', captionText, 'sr-only');
  caption.id = 'data-caption';
  const head = table.createTHead().insertRow();
  for (const heading of headings) {
    const cell = textNode('th', heading);
    cell.scope = 'col';
    head.append(cell);
  }
  for (const cells of rows) {
    const row = table.tBodies[0]?.insertRow() ?? table.createTBody().insertRow();
    cells.forEach((value, index) => {
      const cell = index ? row.insertCell() : textNode('th');
      if (!index) {
        cell.scope = 'row';
        row.append(cell);
      }
      cell.append(value);
    });
  }
  table.prepend(caption);
  wrapper.append(table);
  return wrapper;
}

function fields(rows) {
  const list = textNode('dl', undefined, 'doc-fields');
  for (const [label, value] of rows) {
    const pair = textNode('div');
    const definition = textNode('dd');
    definition.append(value);
    pair.append(textNode('dt', label), definition);
    list.append(pair);
  }
  return list;
}

function marker(content, id) {
  const marker = button(content, `finding:${id}`, 'evidence-marker', state.finding === id);
  marker.setAttribute('aria-label', `${content} · inspect ${id === 'quantity' ? 'quantity match' : 'bank details'}`);
  return marker;
}

function setDocument() {
  const { invoice, order, vendor } = data;
  const selected = documents().find(([id]) => id === state.doc);
  const [, title, id] = selected;
  const sectionTitle = textNode('div', title, 'doc-cap');
  sectionTitle.append(textNode('span', id, 'doc-id'));
  const sheet = textNode('article', undefined, 'sheet');
  const heading = textNode('h2', state.doc === 'invoice' ? 'Invoice' : title, 'sheet-title');
  heading.id = 'document-title';
  heading.tabIndex = -1;
  sheet.append(heading);
  if (state.doc === 'invoice') {
    sheet.append(textNode('p', invoice.vendor, 'issuer'));
    sheet.append(fields([
      ['Bill to', invoice.buyer], ['Issued', humanDate(invoice.issued)],
      ['Purchase order', invoice.poId], ['Due date', humanDate(invoice.due)]
    ]));
    sheet.append(table('Invoiced line items', ['Description', 'Qty', 'Unit price', 'Amount'], [[
      invoice.item.name, marker(String(invoice.item.quantity), 'quantity'),
      money(invoice.item.unitCents), money(review.totalCents)
    ]]));
    const total = textNode('div', 'Total due', 'invoice-total');
    total.append(textNode('strong', money(review.totalCents)));
    sheet.append(total, fields([['Requested account', marker(invoice.account, 'bank')]]));
  } else if (state.doc === 'order') {
    sheet.append(textNode('p', invoice.buyer, 'issuer'));
    sheet.append(fields([['Order date', humanDate(order.date)], ['Supplier', invoice.vendor]]));
    sheet.append(table('Purchase order lines', ['SKU', 'Ordered', 'Unit price'], [[
      order.sku, String(order.quantity), money(order.unitCents)
    ]]));
  } else if (state.doc === 'receipts') {
    sheet.append(textNode('p', invoice.buyer, 'issuer'));
    sheet.append(fields([['Purchase order', order.id], ['Received to date', `${review.received} units`]]));
    sheet.append(table('Goods receipts', ['Receipt', 'Recorded', 'SKU', 'Units'], review.evidence.receipts.map(record =>
      [record.id, humanDate(record.date), record.sku, String(record.quantity)])));
  } else if (state.doc === 'vendor') {
    sheet.append(textNode('p', vendor.name, 'issuer'));
    sheet.append(fields([
      ['Vendor reference', vendor.id], ['Record date', humanDate(vendor.date)],
      ['Verified account on file', vendor.verifiedAccount], ['Responsible team', vendor.apOwner]
    ]));
  } else {
    const record = review.evidence.confirmation;
    sheet.append(textNode('p', vendor.name, 'issuer'));
    sheet.append(fields([
      ['Recorded', humanDate(record.date)], ['Confirmed account', record.account],
      ['Method', record.channel], ['Reviewed by', record.approvedBy]
    ]));
  }
  const content = textNode('div', undefined, 'doc-stage');
  content.append(sheet);
  byId('document').replaceChildren(sectionTitle, content);
}

function setFindings() {
  byId('finding-count').textContent = `${review.openCount} open`;
  byId('findings').replaceChildren(...review.findings.map((finding, index) => {
    const selected = state.finding === finding.id;
    const title = finding.status === 'cleared' ? finding.label : finding.title;
    const article = textNode('article', undefined, `finding ${selected ? 'selected' : ''} ${finding.status}`);
    const heading = button('', `finding:${finding.id}`, 'finding-heading');
    heading.setAttribute('aria-expanded', String(selected));
    heading.setAttribute('aria-controls', `finding-${finding.id}`);
    heading.append(textNode('span', finding.status === 'open' ? `0${index + 1}` : '✓', 'finding-icon'));
    const label = textNode('span', title, 'finding-name');
    label.append(textNode('small', finding.status === 'open' ? `Open · ${finding.owner}` : 'Check complete'));
    heading.append(label, textNode('span', selected ? '−' : '+', 'expand-mark'));
    heading.lastChild.setAttribute('aria-hidden', 'true');
    article.append(heading);
    const detail = textNode('div', undefined, 'finding-detail');
    detail.id = `finding-${finding.id}`;
    detail.hidden = !selected;
    if (selected) {
      detail.append(textNode('p', finding.summary));
      if (finding.priceNote) detail.append(textNode('p', finding.priceNote));
      detail.append(textNode('p', finding.action, 'next-step'));
      const links = textNode('div', undefined, 'evidence-links');
      const keys = finding.id === 'quantity' ? ['order', 'receipts'] : ['vendor', 'confirmation'];
      for (const [id, name] of documents().filter(([id]) => keys.includes(id))) {
        links.append(button(name, `inspect:${id}`, 'evidence-link'));
      }
      detail.append(links);
    }
    article.append(detail);
    return article;
  }));
}

function setControls() {
  byId('controls').replaceChildren(...[
    ['receipt', 'Add the late goods receipt'],
    ['confirmation', 'Add the vendor callback record']
  ].map(([id, label]) => {
    const row = textNode('label', undefined, 'control');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = state[id];
    input.dataset.control = id;
    row.append(input, textNode('span', label));
    return row;
  }));
}

function setTour() {
  const panel = byId('tour');
  panel.hidden = state.tour < 0;
  if (panel.hidden) {
    panel.replaceChildren();
    return;
  }
  const step = tour[state.tour];
  const count = textNode('p', `GUIDED TOUR · ${state.tour + 1} OF ${tour.length}`, 'eyebrow');
  const heading = textNode('h2', step.title);
  heading.id = 'tour-heading';
  heading.tabIndex = -1;
  const caption = textNode('div');
  caption.append(count, heading, textNode('p', step.copy));
  const actions = textNode('div', undefined, 'tour-actions');
  if (state.tour > 0) actions.append(button('Back', 'tour-back', 'button secondary'));
  actions.append(button(state.tour === tour.length - 1 ? 'Finish' : 'Next step',
    state.tour === tour.length - 1 ? 'tour-end' : 'tour-next', 'button export'));
  panel.replaceChildren(caption, actions);
}

function render() {
  review = reviewCase(data, state);
  setMetrics();
  setSources();
  setDocument();
  setFindings();
  setControls();
  setTour();
}

function announce(message) {
  byId('announcement').textContent = message;
}

function saveEvidence() {
  const url = URL.createObjectURL(new Blob([evidenceReport(data, review)], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.invoice.id}-evidence.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('Evidence pack downloaded.');
}

function goToTourStep(step) {
  state.tour = step;
  state.finding = tour[step].finding;
  state.doc = tour[step].doc;
  render();
  byId('tour-heading').focus();
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || !data) return;
  const [action, id] = target.dataset.action.split(':');
  if (action === 'export') return saveEvidence();
  if (action === 'tour-start') return goToTourStep(0);
  if (action === 'tour-next') return goToTourStep(state.tour + 1);
  if (action === 'tour-back') return goToTourStep(state.tour - 1);
  if (action === 'tour-end') {
    state.tour = -1;
    setTour();
    document.querySelector('[data-control="receipt"]').focus();
    return;
  }
  if (action === 'reset') {
    state = initialState();
    render();
    announce('Case reset. Two exceptions are open.');
    return;
  }
  if (action === 'doc' || action === 'inspect') state.doc = id;
  if (action === 'finding') {
    state.finding = state.finding === id && target.classList.contains('finding-heading') ? null : id;
  }
  const focusTarget = target.classList.contains('finding-heading') ? '#findings' : target.closest('#document')
    ? '#document' : '#sources';
  render();
  if (action === 'inspect') {
    byId('document-title').focus({ preventScroll: true });
    byId('document').scrollIntoView({ block: 'nearest' });
  } else if (action === 'finding' && target.classList.contains('evidence-marker')) {
    document.querySelector(`#findings [data-action="finding:${id}"]`).focus();
  } else {
    document.querySelector(`${focusTarget} [data-action="${target.dataset.action}"]`)?.focus({ preventScroll: true });
  }
});

document.addEventListener('change', event => {
  const control = event.target.dataset.control;
  if (!control) return;
  state[control] = event.target.checked;
  if (!state.confirmation && state.doc === 'confirmation') state.doc = 'vendor';
  render();
  document.querySelector(`[data-control="${control}"]`).focus({ preventScroll: true });
  announce(`${review.decision}. ${review.openCount} open exceptions.`);
});

try {
  const response = await fetch(new URL('../samples/invoice-case.json', import.meta.url));
  if (!response.ok) throw new Error('The sample file could not be loaded.');
  data = await response.json();
  byId('case-subhead').textContent = `${data.invoice.id} · ${data.invoice.vendor} · ${humanDate(data.invoice.issued)}`;
  render();
  byId('workspace').hidden = false;
} catch (error) {
  byId('case-subhead').textContent = 'Unable to load the sample invoice.';
  byId('error').textContent = error.message;
  byId('error').hidden = false;
}

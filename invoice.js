'use strict';

// 01. State and formatting helpers
const $ = (id) => document.getElementById(id);
const statuses = ['paid', 'pending', 'overdue'];
const storageKey = 'invoice-dashboard-demo-v1';
const money = (cents) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD'
}).format(cents / 100);
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const formatDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric'
});
const cloneSeed = () => JSON.parse(JSON.stringify(seedInvoices));
let invoices = cloneSeed();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) invoices = saved;
} catch { /* Storage is optional. */ }
let selectedId = invoices[0]?.id;
let noticeTimer;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(invoices));
  } catch { /* Continue in memory if storage is unavailable. */ }
}

function notify(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 4500);
}

// 02. Reusable presentation components
function icon(name) {
  return `<span class="material-symbols-outlined" aria-hidden="true">${name}</span>`;
}

function badge(status) {
  const symbols = { paid: 'check_circle', pending: 'schedule', overdue: 'error_outline' };
  return `<span class="status-badge status-${status}">${icon(symbols[status])}${escapeHTML(status)}</span>`;
}

function actionButton(action, label, symbol, primary = false, disabled = false) {
  return `<button type="button" class="btn ${primary ? 'btn-primary' : 'btn-secondary'}" data-action="${action}" ${disabled ? 'disabled' : ''}>${icon(symbol)}${label}</button>`;
}

function metricCard(label, amount, subtitle, symbol, tone = '') {
  return `
    <article class="metric-card ${tone}">
      <div class="metric-heading">
        <span class="metric-label">${label}</span>
        ${icon(symbol)}
      </div>
      <p class="metric-value">${money(amount)}</p>
      <p class="muted">${subtitle}</p>
    </article>`;
}

function invoiceCard(invoice) {
  return `
    <button type="button" class="invoice-item" data-invoice="${escapeHTML(invoice.id)}" aria-pressed="${invoice.id === selectedId}">
      <div class="invoice-meta">
        <div class="invoice-header">${icon('receipt_long')}${escapeHTML(invoice.id)}</div>
        <p class="invoice-client">${escapeHTML(invoice.client)}</p>
        <div class="invoice-dates">
          <span>${icon('calendar_today')}${formatDate(invoice.issue)}</span>
          <span>${icon('event') } Due: ${formatDate(invoice.due)}</span>
        </div>
      </div>
      <div class="invoice-right">
        ${badge(invoice.status)}
        <span class="invoice-amount">${money(invoice.amount)}</span>
      </div>
    </button>`;
}

function detailRow(label, value) {
  return `<div class="detail-row"><span class="detail-label">${label}</span><span class="detail-value">${escapeHTML(value)}</span></div>`;
}

// 03. Search, filter, sort and aggregate calculations
const checkboxes = [...document.querySelectorAll('[name="status"]')];
function filteredInvoices() {
  const query = $('search').value.trim().toLowerCase();
  const active = checkboxes.filter((box) => box.checked).map((box) => box.value);
  const limit = Number($('amount').value) * 100;
  const result = invoices.filter((invoice) => {
    const text = `${invoice.id} ${invoice.client} ${invoice.amount / 100} ${money(invoice.amount)} ${invoice.email || ''}`.toLowerCase();
    return active.includes(invoice.status) && invoice.amount <= limit && text.includes(query);
  });
  const comparisons = {
    recent: (a, b) => b.issue.localeCompare(a.issue),
    due: (a, b) => a.due.localeCompare(b.due),
    high: (a, b) => b.amount - a.amount,
    low: (a, b) => a.amount - b.amount,
    client: (a, b) => a.client.localeCompare(b.client)
  };
  return comparisons[$('sort').value] ? result.sort(comparisons[$('sort').value]) : result;
}

function syncRange(expand = false) {
  const range = $('amount');
  const previousMax = Number(range.max);
  const maximum = Math.max(50000, ...invoices.map((i) => Math.ceil(i.amount / 100)));
  const wasAtMax = Number(range.value) === previousMax;
  range.max = maximum;
  if (expand || wasAtMax) range.value = maximum;
  $('range-max').textContent = money(maximum * 100);
  $('amount-value').textContent = money(Number(range.value) * 100);
}

function renderMetrics() {
  const sum = (rows) => rows.reduce((total, i) => total + i.amount, 0);
  const group = (status) => invoices.filter((i) => i.status === status);
  const paid = group('paid');
  const pending = group('pending');
  const overdue = group('overdue');
  $('metrics').innerHTML = [
    metricCard('Total invoiced', sum(invoices), `${invoices.length} loaded invoices`, 'account_balance_wallet'),
    metricCard('Total paid', sum(paid), `${paid.length} paid invoices`, 'check_circle', 'success'),
    metricCard('Pending invoices', sum(pending), `${pending.length} awaiting payment`, 'schedule', 'warning'),
    metricCard('Overdue invoices', sum(overdue), `${overdue.length} overdue invoices`, 'error_outline', 'danger')
  ].join('');
}

// 04. Selected invoice details and source-data reconciliation
function renderDetail(invoice) {
  const panel = $('detail');
  if (!invoice) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }
  panel.hidden = false;
  const items = invoice.items || [];
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit, 0);
  const tax = Math.round(subtotal * (invoice.taxRate || 0) / 100);
  const calculated = subtotal + tax;
  const conflict = items.length && calculated !== invoice.amount;
  panel.innerHTML = `
    <div class="section-heading">
      <h2 id="detail-title" tabindex="-1">Invoice details — ${escapeHTML(invoice.id)}</h2>
      ${badge(invoice.status)}
    </div>
    <div class="detail-header">
      <div>
        ${detailRow('Invoice number', invoice.id)}
        ${detailRow('Client', invoice.client)}
        ${detailRow('Email', invoice.email || 'Not supplied')}
      </div>
      <div>
        ${detailRow('Issue date', formatDate(invoice.issue))}
        ${detailRow('Due date', formatDate(invoice.due))}
        ${detailRow('Status', invoice.status)}
      </div>
    </div>
    <h3>Invoice items</h3>
    ${items.length ? `
      <div class="table-wrapper" tabindex="0" aria-label="Scrollable invoice items">
        <table>
          <thead><tr><th scope="col">Description</th><th scope="col">Quantity</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead>
          <tbody>${items.map((item) => `<tr><td>${escapeHTML(item.description)}</td><td>${item.quantity}</td><td>${money(item.unit)}</td><td>${money(item.quantity * item.unit)}</td></tr>`).join('')}</tbody>
        </table>
      </div>` : '<p class="muted">Detailed line items were not supplied for this invoice.</p>'}
    <div class="totals">
      ${items.length ? detailRow('Subtotal', money(subtotal)) + detailRow(`Tax (${invoice.taxRate}%)`, money(tax)) + detailRow('Calculated total', money(calculated)) : ''}
      ${detailRow('Recorded invoice amount', money(invoice.amount))}
    </div>
    ${conflict ? '<p class="warning-note">The supplied invoice amount differs from the calculated total. Verify the source before issuing a final invoice. Dashboard metrics use the recorded amount.</p>' : ''}
    <div class="action-buttons">
      ${actionButton('print', 'Print / Save PDF', 'picture_as_pdf', true)}
      ${actionButton('remind', 'Send reminder', 'mail', true, invoice.status === 'paid')}
      ${actionButton('edit', 'Edit invoice', 'edit')}
      ${actionButton('paid', 'Mark paid', 'check_circle', false, invoice.status === 'paid')}
      ${actionButton('delete', 'Delete', 'delete')}
    </div>`;
}

function render() {
  syncRange();
  const visible = filteredInvoices();
  if (!visible.some((i) => i.id === selectedId)) selectedId = visible[0]?.id;
  $('all').checked = checkboxes.every((box) => box.checked);
  $('all').indeterminate = checkboxes.some((box) => box.checked) && !$('all').checked;
  $('count').textContent = `Showing ${visible.length} of ${invoices.length} invoices · ${money(visible.reduce((sum, i) => sum + i.amount, 0))}`;
  $('invoice-list').innerHTML = visible.length ? visible.map(invoiceCard).join('') : '<p class="empty">No matching invoices. Try changing your filters or create an invoice.</p>';
  renderMetrics();
  renderDetail(visible.find((i) => i.id === selectedId));
}

function resetFilters() {
  checkboxes.forEach((box) => { box.checked = true; });
  $('search').value = '';
  $('sort').value = 'original';
  syncRange(true);
  render();
}

// 05. Native dialogs and invoice forms
function openDialog(title, body) {
  $('dialog-title').textContent = title;
  $('dialog-body').innerHTML = body;
  $('dialog').showModal();
}

function field(label, name, type, value = '', attributes = '') {
  return `<label class="form-field">${label}<input name="${name}" type="${type}" value="${escapeHTML(value)}" ${attributes} /></label>`;
}

function invoiceForm(invoice) {
  const editing = Boolean(invoice);
  const today = new Date().toISOString().slice(0, 10);
  openDialog(editing ? 'Edit invoice' : 'New invoice', `
    <form id="invoice-form">
      <div class="form-grid">
        ${field('Client name', 'client', 'text', invoice?.client, 'required maxlength="100"')}
        ${field('Email (optional)', 'email', 'email', invoice?.email, 'maxlength="150"')}
        ${field('Issue date', 'issue', 'date', invoice?.issue || today, 'required')}
        ${field('Due date', 'due', 'date', invoice?.due || today, 'required')}
        ${field('Recorded amount ($)', 'amount', 'number', editing ? invoice.amount / 100 : '', 'required min="0.01" max="10000000" step="0.01"')}
        <label class="form-field">Status<select name="status">${statuses.map((s) => `<option value="${s}" ${s === (invoice?.status || 'pending') ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      </div>
      <p class="muted overview-note">${editing && invoice.items?.length ? 'Existing line items and tax remain unchanged; recorded amount is edited separately.' : 'This demo records invoice totals without generating unsupported line items.'}</p>
      <div class="action-buttons"><button type="submit" class="btn btn-primary">${icon('save')} Save invoice</button>${actionButton('close', 'Cancel', 'close')}</div>
    </form>`);
  $('invoice-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!String(data.get('client')).trim()) {
      event.currentTarget.elements.client.setCustomValidity('Enter a client name.');
      event.currentTarget.elements.client.reportValidity();
      return;
    }
    if (data.get('due') < data.get('issue')) {
      event.currentTarget.elements.due.setCustomValidity('Due date cannot precede issue date.');
      event.currentTarget.elements.due.reportValidity();
      return;
    }
    const record = {
      ...invoice,
      id: invoice?.id || `INV-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      client: String(data.get('client')).trim(),
      email: String(data.get('email')).trim(),
      issue: data.get('issue'), due: data.get('due'),
      amount: Math.round(Number(data.get('amount')) * 100), status: data.get('status')
    };
    invoices = editing ? invoices.map((i) => i.id === record.id ? record : i) : [...invoices, record];
    selectedId = record.id;
    save();
    $('dialog').close();
    resetFilters();
    notify(editing ? 'Invoice updated.' : 'Demo invoice created.');
  });
  $('invoice-form').addEventListener('input', (event) => event.target.setCustomValidity?.(''));
}

function confirmAction(title, message, callback) {
  openDialog(title, `<p>${escapeHTML(message)}</p><div class="action-buttons"><button id="confirm" class="btn btn-primary">Confirm</button>${actionButton('close', 'Cancel', 'close')}</div>`);
  $('confirm').addEventListener('click', () => {
    $('dialog').close();
    callback();
  }, { once: true });
}

// 06. CSV export (filtered records)
function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
  const rows = filteredInvoices();
  if (!rows.length) return notify('No invoices to export.');
  const records = [['Invoice ID', 'Client', 'Email', 'Issue date', 'Due date', 'Status', 'Amount USD'], ...rows.map((i) => [i.id, i.client, i.email || '', i.issue, i.due, i.status, (i.amount / 100).toFixed(2)])];
  const blob = new Blob([records.map((row) => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'invoices.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 07. Event delegation and startup
$('all').addEventListener('change', (event) => {
  checkboxes.forEach((box) => { box.checked = event.target.checked; });
  render();
});
checkboxes.forEach((box) => box.addEventListener('change', render));
$('search').addEventListener('input', render);
$('amount').addEventListener('input', render);
$('sort').addEventListener('change', render);

document.addEventListener('click', (event) => {
  const card = event.target.closest('[data-invoice]');
  if (card) {
    selectedId = card.dataset.invoice;
    render();
    $('detail-title')?.focus({ preventScroll: true });
    $('detail').scrollIntoView({ block: 'start' });
    return;
  }
  const action = event.target.closest('[data-action]')?.dataset.action;
  const invoice = invoices.find((i) => i.id === selectedId);
  switch (action) {
    case 'new': invoiceForm(); break;
    case 'edit': if (invoice) invoiceForm(invoice); break;
    case 'close': $('dialog').close(); break;
    case 'reset': resetFilters(); break;
    case 'export': exportCSV(); break;
    case 'print': if (invoice) window.print(); break;
    case 'remind':
      if (invoice && invoice.status !== 'paid') confirmAction('Simulate reminder', `Record a demo reminder for ${invoice.client}? No email will be sent.`, () => {
        invoice.lastReminder = new Date().toISOString();
        save();
        notify('Demo reminder recorded. No email was sent.');
      });
      break;
    case 'paid':
      if (invoice) confirmAction('Mark invoice paid', 'Update this demo record to paid? No payment will be processed.', () => {
        invoice.status = 'paid';
        save();
        resetFilters();
        notify('Invoice marked paid.');
      });
      break;
    case 'delete':
      if (invoice) confirmAction('Delete invoice', `Remove ${invoice.id} from this demo?`, () => {
        invoices = invoices.filter((i) => i.id !== invoice.id);
        save();
        render();
        notify('Invoice deleted.');
      });
      break;
  }
});
render();

/**
 * Hidden Statement & Account Editor (#/editor)
 * Not shown on the front banking screens; accessible via Menu -> Studio,
 * double-tapping the KOTAK811 header tag, or the desktop side panel.
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { escapeHtml, formatINR, showToast } from '../ui.js';

export function createEditorScreen(ctx) {
  let activeTab = 'account'; // 'account' | 'statements'
  let editingTxId = null;

  function renderAccountTab(state) {
    const u = state.user;
    const acc = state.accounts[0];
    const cc = state.cards[0] || {};
    const dc = state.cards[1] || {};
    return `
      <div class="card">
        <div style="font-size:13px; font-weight:700; margin-bottom:12px;">Account Holder &amp; Bank Details</div>
        <div class="field-group"><label class="field-label">Account Holder Name</label><input class="input" id="ed-name" value="${escapeHtml(u.name)}" /></div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="field-group"><label class="field-label">Account Number</label><input class="input" id="ed-acc" value="${escapeHtml(acc.number)}" /></div>
          <div class="field-group"><label class="field-label">CRN Number</label><input class="input" id="ed-crn" value="${escapeHtml(u.crn)}" /></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="field-group"><label class="field-label">IFSC Code</label><input class="input" id="ed-ifsc" value="${escapeHtml(acc.ifsc)}" /></div>
          <div class="field-group"><label class="field-label">Balance (₹)</label><input class="input" id="ed-bal" type="number" step="0.01" value="${acc.balance}" /></div>
        </div>
        <div class="field-group"><label class="field-label">Home Branch</label><input class="input" id="ed-branch" value="${escapeHtml(acc.branch)}" /></div>
        <div class="field-group"><label class="field-label">Primary UPI ID</label><input class="input" id="ed-upi" value="${escapeHtml(u.primaryUpi)}" /></div>
        <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:10px;">
          <div class="field-group"><label class="field-label">Credit Card Number</label><input class="input" id="ed-cc-num" value="${escapeHtml(cc.fullNumber || '')}" /></div>
          <div class="field-group"><label class="field-label">Card Due (₹)</label><input class="input" id="ed-cc-due" type="number" value="${cc.outstanding || 0}" /></div>
        </div>
        <div class="field-group"><label class="field-label">Debit Card Number</label><input class="input" id="ed-dc-num" value="${escapeHtml(dc.fullNumber || '')}" /></div>
        <button class="btn btn-primary btn-block" id="ed-save-acc-btn">Save Account Changes</button>
      </div>
    `;
  }

  function renderStatementsTab(state) {
    const editing = editingTxId ? state.transactions.find((t) => t.id === editingTxId) : null;
    return `
      <div class="card">
        <div class="flex-between mb-12">
          <div style="font-size:13.5px; font-weight:700;">${editing ? 'Edit Statement Entry' : 'Add New Statement Entry'}</div>
          ${editing ? `<button class="link-btn" id="ed-cancel-tx" style="font-size:12px;">+ New Entry</button>` : ''}
        </div>
        <div class="field-group"><label class="field-label">Title / Party Name</label><input class="input" id="ed-tx-title" placeholder="e.g. Interest or Priya Nair" value="${escapeHtml(editing?.title || '')}" /></div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
          <div class="field-group">
            <label class="field-label">Type</label>
            <select class="input" id="ed-tx-type">
              <option value="credit" ${(editing?.type || 'credit') === 'credit' ? 'selected' : ''}>Credit (+)</option>
              <option value="debit" ${editing?.type === 'debit' ? 'selected' : ''}>Debit (-)</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label">Category</label>
            <select class="input" id="ed-tx-cat">
              ${['Received', 'Sent', 'Bills'].map((c) => `<option ${editing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field-group"><label class="field-label">Amount (₹)</label><input class="input" id="ed-tx-amt" type="number" step="0.01" placeholder="500" value="${editing?.amount ?? ''}" /></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="field-group"><label class="field-label">Date Group / Month</label><input class="input" id="ed-tx-group" placeholder="Today or OCTOBER, 2026" value="${escapeHtml(editing?.dateGroup || 'Today')}" /></div>
          <div class="field-group"><label class="field-label">Display Time</label><input class="input" id="ed-tx-time" placeholder="01 Oct 2026, 03:06 am" value="${escapeHtml(editing?.time || 'Today, 05:30 PM')}" /></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="field-group"><label class="field-label">Txn ID / UTR</label><input class="input" id="ed-tx-utr" placeholder="Auto if empty" value="${escapeHtml(editing?.utr || '')}" /></div>
          <div class="field-group"><label class="field-label">UPI / Mode</label><input class="input" id="ed-tx-upi" placeholder="Savings / UPI" value="${escapeHtml(editing?.upi || 'Savings')}" /></div>
        </div>
        <div class="field-group"><label class="field-label">Transaction Details / Note</label><input class="input" id="ed-tx-note" placeholder="Int.Pd:... or UPI ref" value="${escapeHtml(editing?.note || '')}" /></div>
        ${!editing ? `
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-secondary); margin-bottom:12px; cursor:pointer;">
            <input type="checkbox" id="ed-tx-adj" checked /> Update account balance automatically
          </label>
        ` : ''}
        <button class="btn btn-primary btn-block" id="ed-save-tx-btn">${editing ? 'Update Statement Entry' : 'Add to Statement'}</button>
      </div>

      <div class="section-kicker" style="margin-left:2px;">EXISTING ENTRIES (${state.transactions.length})</div>
      <div class="card" style="padding:4px 14px;">
        ${state.transactions.map((tx) => `
          <div class="tx-item" style="cursor:default;">
            <div class="tx-meta">
              <div class="tx-title">${escapeHtml(tx.title)}</div>
              <div class="tx-sub">${escapeHtml(tx.time)} &bull; ${tx.type === 'credit' ? '+' : '-'}${formatINR(tx.amount)}</div>
            </div>
            <div class="flex-gap-8">
              <button class="btn btn-outline btn-sm" data-ed-tx="${tx.id}" style="min-height:34px; padding:4px 10px; font-size:12px;">Edit</button>
              <button class="btn btn-soft btn-sm" data-del-tx="${tx.id}" style="min-height:34px; padding:4px 10px; font-size:12px; color:var(--color-danger);">Del</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderEditor(host) {
    const state = ctx.state;
    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="ed-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Statement &amp; Account Studio</h2>
        <div style="width:40px;"></div>
      </div>
      <div class="px">
        <div class="seg-tabs mb-12">
          <button class="seg-tab ${activeTab === 'account' ? 'active' : ''}" id="ed-tab-acc">Account &amp; Name</button>
          <button class="seg-tab ${activeTab === 'statements' ? 'active' : ''}" id="ed-tab-stmt">Statements (${state.transactions.length})</button>
        </div>
        ${activeTab === 'account' ? renderAccountTab(state) : renderStatementsTab(state)}
      </div>
    `;

    document.getElementById('ed-back-btn').onclick = ctx.router.goBack;
    document.getElementById('ed-tab-acc').onclick = () => { activeTab = 'account'; ctx.router.renderCurrent(); };
    document.getElementById('ed-tab-stmt').onclick = () => { activeTab = 'statements'; ctx.router.renderCurrent(); };

    if (activeTab === 'account') {
      document.getElementById('ed-save-acc-btn').onclick = async () => {
        try {
          const res = await api.saveAccountDetails({
            name: document.getElementById('ed-name').value,
            accountNumber: document.getElementById('ed-acc').value,
            crn: document.getElementById('ed-crn').value,
            ifsc: document.getElementById('ed-ifsc').value,
            balance: document.getElementById('ed-bal').value,
            branch: document.getElementById('ed-branch').value,
            upi: document.getElementById('ed-upi').value,
            cardNumber: document.getElementById('ed-cc-num').value,
            cardOutstanding: document.getElementById('ed-cc-due').value,
            debitCardNumber: document.getElementById('ed-dc-num').value,
          });
          ctx.hydrateState(res.state);
          showToast('Account details saved', 'success');
          ctx.router.renderCurrent();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    } else {
      const cancelBtn = document.getElementById('ed-cancel-tx');
      if (cancelBtn) cancelBtn.onclick = () => { editingTxId = null; ctx.router.renderCurrent(); };

      document.getElementById('ed-save-tx-btn').onclick = async () => {
        try {
          const adjEl = document.getElementById('ed-tx-adj');
          const res = await api.saveTransaction({
            id: editingTxId,
            title: document.getElementById('ed-tx-title').value,
            type: document.getElementById('ed-tx-type').value,
            category: document.getElementById('ed-tx-cat').value,
            amount: document.getElementById('ed-tx-amt').value,
            dateGroup: document.getElementById('ed-tx-group').value,
            time: document.getElementById('ed-tx-time').value,
            utr: document.getElementById('ed-tx-utr').value,
            upi: document.getElementById('ed-tx-upi').value,
            note: document.getElementById('ed-tx-note').value,
            adjustBalance: adjEl ? adjEl.checked : false,
          });
          ctx.hydrateState(res.state);
          editingTxId = null;
          showToast('Statement updated', 'success');
          ctx.router.renderCurrent();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };

      host.querySelectorAll('[data-ed-tx]').forEach((b) => {
        b.onclick = () => { editingTxId = b.dataset.edTx; ctx.router.renderCurrent(); };
      });
      host.querySelectorAll('[data-del-tx]').forEach((b) => {
        b.onclick = async () => {
          const res = await api.deleteTransaction(b.dataset.delTx);
          ctx.hydrateState(res.state);
          if (editingTxId === b.dataset.delTx) editingTxId = null;
          showToast('Statement entry removed', 'info');
          ctx.router.renderCurrent();
        };
      });
    }
  }

  return { renderEditor };
}

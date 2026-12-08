/**
 * Screen 7: Transaction History + Details & Raise Dispute
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, escapeHtml, formatINR, getAccount, getInitials, openSheet, showToast } from '../ui.js';

export function createHistoryScreen(ctx) {
  function renderTxRowHtml(tx) {
    const isCredit = tx.type === 'credit';
    return `
      <div class="tx-item" data-tx-id="${tx.id}">
        <div class="tx-icon" style="background:${isCredit ? 'var(--color-credit-bg)' : 'var(--kotak-blue-soft)'}; color:${isCredit ? 'var(--color-credit)' : 'var(--kotak-blue)'};">
          ${isCredit ? '↙' : getInitials(tx.title)}
        </div>
        <div class="tx-meta">
          <div class="tx-title">${escapeHtml(tx.title)} ${tx.disputed ? '<span style="font-size:10px;color:var(--color-warning);">(Disputed)</span>' : ''}</div>
          <div class="tx-sub">${escapeHtml(tx.time)} &bull; ${escapeHtml(tx.category)}</div>
        </div>
        <div class="tx-amt ${isCredit ? 'amt-credit' : 'amt-debit'}">
          ${isCredit ? '+' : '-'}${formatINR(tx.amount)}
        </div>
      </div>
    `;
  }

  function openTxDetails(id) {
    const tx = ctx.state.transactions.find((x) => x.id === id);
    if (!tx) return;
    const acc = getAccount(ctx.state, tx.accountId);
    openSheet(`
      <div style="text-align:center; padding-bottom:12px; border-bottom:1px solid var(--divider);">
        <div style="font-size:13px; color:var(--text-muted);">${tx.type === 'credit' ? 'Received from' : 'Paid to'}</div>
        <h3 style="margin:4px 0;">${escapeHtml(tx.title)}</h3>
        <div style="font-family:var(--font-display); font-size:28px; font-weight:700;" class="${tx.type === 'credit' ? 'amt-credit' : 'amt-debit'}">
          ${tx.type === 'credit' ? '+' : '-'}${formatINR(tx.amount)}
        </div>
        <div style="font-size:12px; color:var(--color-credit); font-weight:600; margin-top:4px;">&#10003; ${tx.status}</div>
      </div>
      <div style="font-size:13px; margin:12px 0;">
        <div class="flex-between" style="padding:6px 0;"><span style="color:var(--text-muted);">UPI / Mode</span><strong>${escapeHtml(tx.upi)}</strong></div>
        <div class="flex-between" style="padding:6px 0;"><span style="color:var(--text-muted);">UTR / Ref</span><strong>${tx.utr}</strong></div>
        <div class="flex-between" style="padding:6px 0;"><span style="color:var(--text-muted);">Time</span><strong>${escapeHtml(tx.time)}</strong></div>
        <div class="flex-between" style="padding:6px 0;"><span style="color:var(--text-muted);">Account</span><strong>${escapeHtml(acc.masked)}</strong></div>
        <div class="flex-between" style="padding:6px 0;"><span style="color:var(--text-muted);">Note</span><strong>${escapeHtml(tx.note || '—')}</strong></div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:14px;">
        <button class="btn btn-outline btn-sm" id="raise-dispute-btn" ${tx.disputed ? 'disabled' : ''}>
          ${tx.disputed ? 'Dispute Raised' : 'Raise a Dispute'}
        </button>
        <button class="btn btn-primary btn-sm" id="close-tx-sheet">Close</button>
      </div>
    `);
    document.getElementById('close-tx-sheet').onclick = closeSheet;
    document.getElementById('raise-dispute-btn').onclick = async () => {
      const res = await api.disputeTx(tx.id);
      ctx.hydrateState(res.state);
      closeSheet();
      showToast('Dispute ticket #KMB' + tx.utr.slice(-4) + ' raised', 'success');
      ctx.router.renderCurrent();
    };
  }

  function bindTxClicks(container) {
    container.querySelectorAll('[data-tx-id]').forEach((el) => {
      el.onclick = () => openTxDetails(el.dataset.txId);
    });
  }

  function renderGroupsHtml() {
    const activeFilter = ctx.state.flow.txFilter;
    const search = ctx.state.flow.txSearch;
    const filtered = ctx.state.transactions.filter((tx) => {
      const matchFilter = activeFilter === 'All' || tx.category === activeFilter;
      const matchSearch = !search ||
        tx.title.toLowerCase().includes(search.toLowerCase()) ||
        tx.utr.includes(search) ||
        (tx.note || '').toLowerCase().includes(search.toLowerCase());
      return matchFilter && matchSearch;
    });
    const groups = {};
    filtered.forEach((tx) => {
      groups[tx.dateGroup] = groups[tx.dateGroup] || [];
      groups[tx.dateGroup].push(tx);
    });
    const keys = Object.keys(groups);
    if (!keys.length) {
      return `<div class="card empty-state">${iconSvg('search', 44)}<h4>No transactions match</h4><p>Try clearing filters or search keywords</p></div>`;
    }
    return keys.map((date) => `
      <div style="font-size:12px; font-weight:700; color:var(--text-muted); margin:12px 2px 6px; text-transform:uppercase;">${escapeHtml(date)}</div>
      <div class="card" style="padding:4px 16px;">${groups[date].map(renderTxRowHtml).join('')}</div>
    `).join('');
  }

  function renderHistory(host) {
    const filters = ['All', 'Sent', 'Received', 'Bills'];
    const activeFilter = ctx.state.flow.txFilter;

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="hist-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Transaction History</h2>
        <div style="width:44px;"></div>
      </div>
      <div class="px">
        <input class="input" id="hist-search-inp" placeholder="Search payee, UTR, or note..." value="${escapeHtml(ctx.state.flow.txSearch)}" />
      </div>
      <div class="chip-row mt-8">
        ${filters.map((f) => `<button class="chip ${f === activeFilter ? 'active' : ''}" data-tx-filter="${f}">${f}</button>`).join('')}
      </div>
      <div class="px mt-12" id="history-list-container">${renderGroupsHtml()}</div>
    `;

    document.getElementById('hist-back-btn').onclick = ctx.router.goBack;
    document.getElementById('hist-search-inp').oninput = (e) => {
      ctx.state.flow.txSearch = e.target.value;
      const box = document.getElementById('history-list-container');
      box.innerHTML = renderGroupsHtml();
      bindTxClicks(box);
    };
    host.querySelectorAll('[data-tx-filter]').forEach((btn) => {
      btn.onclick = () => { ctx.state.flow.txFilter = btn.dataset.txFilter; ctx.router.renderCurrent(); };
    });
    bindTxClicks(host);
  }

  return { renderHistory, renderTxRowHtml, bindTxClicks };
}

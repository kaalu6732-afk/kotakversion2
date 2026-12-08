/**
 * Screen 7: Transactions List + Video-matched Detail Bottom Sheet + Statement Download Flow
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, copyText, escapeHtml, formatINR, getInitials, openSheet, showToast } from '../ui.js';

export function createHistoryScreen(ctx) {
  let stmtType = 'Savings account';
  let stmtRange = 'Current month';
  let stmtFormat = 'PDF';
  let stmtMode = 'Download';

  function renderTxRowHtml(tx) {
    const isCredit = tx.type === 'credit';
    return `
      <div class="tx-item" data-tx-id="${tx.id}">
        <div class="tx-icon">${tx.title.toLowerCase().includes('interest') ? '%' : getInitials(tx.title)}</div>
        <div class="tx-meta">
          <div class="tx-title">${escapeHtml(tx.title)} ${tx.disputed ? '<span style="font-size:10px;color:var(--color-warning);">(Disputed)</span>' : ''}</div>
          <div class="tx-sub">${escapeHtml(tx.category === 'Bills' ? 'Bills' : 'Savings')} &bull; ${escapeHtml(tx.time)}</div>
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
    const isCredit = tx.type === 'credit';
    openSheet(`
      <div class="flex-between" style="align-items:flex-start;">
        <div>
          <div style="font-family:var(--font-display); font-size:26px; font-weight:700;">
            ${isCredit ? '+' : '-'}${formatINR(tx.amount)}
          </div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${escapeHtml(tx.time)}</div>
        </div>
        <span style="font-size:12px; font-weight:600; color:var(--color-credit); background:var(--color-credit-bg); padding:4px 10px; border-radius:999px;">
          Successful
        </span>
      </div>

      <div style="background:var(--bg-app); border-radius:14px; padding:14px; margin-top:16px;">
        <div style="font-size:11.5px; color:var(--text-muted);">Transaction type</div>
        <div style="font-size:14px; font-weight:600; margin:2px 0 12px;">${tx.category === 'Bills' ? 'Bill Payment' : 'Savings'}</div>

        <div style="font-size:11.5px; color:var(--text-muted);">Kotak txn ID</div>
        <button class="detail-copy-btn" id="tx-copy-utr" style="padding:2px 0 12px; font-size:14px;">
          ${escapeHtml(tx.utr)} ${iconSvg('copy', 15)}
        </button>

        <div style="font-size:11.5px; color:var(--text-muted);">Transaction details</div>
        <div style="font-size:13.5px; font-weight:500; margin-top:2px;">${escapeHtml(tx.title)} &bull; ${escapeHtml(tx.note || tx.upi)}</div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:14px;">
        <button class="btn btn-outline btn-sm" id="tx-report-btn" ${tx.disputed ? 'disabled' : ''}>
          ${iconSvg('alert', 16)} ${tx.disputed ? 'Issue Reported' : 'Report issue'}
        </button>
        <button class="btn btn-outline btn-sm" id="tx-share-btn">
          ${iconSvg('share', 16)} Share details
        </button>
      </div>

      <div style="background:var(--bg-app); border-radius:14px; padding:12px 14px; margin-top:16px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div style="font-size:12px; color:var(--text-secondary); line-height:1.35;">
          Grow your earned interest with an FD and earn up to <strong>7.40% p.a</strong>
        </div>
        <button class="btn btn-primary btn-sm" id="tx-book-fd" style="flex-shrink:0;">Book FD</button>
      </div>
    `);

    document.getElementById('tx-copy-utr').onclick = () => copyText(tx.utr, 'Txn ID copied');
    document.getElementById('tx-share-btn').onclick = () => copyText(`${tx.title} ${formatINR(tx.amount)} (ID: ${tx.utr})`, 'Receipt copied');
    document.getElementById('tx-book-fd').onclick = () => { closeSheet(); ctx.router.navigate('fdrd'); };
    document.getElementById('tx-report-btn').onclick = async () => {
      const res = await api.disputeTx(tx.id);
      ctx.hydrateState(res.state);
      closeSheet();
      showToast('Issue reported (#KMB' + tx.utr.slice(-4) + ')', 'success');
      ctx.router.renderCurrent();
    };
  }

  function bindTxClicks(container) {
    container.querySelectorAll('[data-tx-id]').forEach((el) => {
      el.onclick = () => openTxDetails(el.dataset.txId);
    });
  }

  function openStatementTypeSheet() {
    openSheet(`
      <div style="font-size:11px; font-weight:700; letter-spacing:0.7px; color:var(--text-muted); margin-bottom:10px;">SELECT TYPE OF STATEMENT</div>
      <div class="activity-row" id="stmt-type-sav" style="padding:14px 4px;">
        <div style="flex:1;">
          <div style="font-size:15px; font-weight:600;">Savings account</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">For transactions related to savings account</div>
        </div>
        <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
      </div>
      <div class="activity-row" id="stmt-type-cons" style="padding:14px 4px; border-bottom:none;">
        <div style="flex:1;">
          <div style="font-size:15px; font-weight:600;">Consolidated</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">For comprehensive account overview including FD, RD &amp; more</div>
        </div>
        <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
      </div>
    `);
    document.getElementById('stmt-type-sav').onclick = () => { stmtType = 'Savings account'; closeSheet(); ctx.router.navigate('statement'); };
    document.getElementById('stmt-type-cons').onclick = () => { stmtType = 'Consolidated'; closeSheet(); ctx.router.navigate('statement'); };
  }

  function renderStatement(host) {
    const ranges = [
      { label: 'Current month', sub: '01 Dec - 08 Dec 2026' },
      { label: 'Last 3 months', sub: '1 Sep - 30 Nov 2026' },
      { label: 'Last financial year', sub: 'Apr 2025 - Mar 2026' },
      { label: 'Custom', sub: 'Select a custom date range' }
    ];

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="stmt-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Download statement</h2>
        <span style="font-size:11px; color:var(--text-muted);">${escapeHtml(stmtType)}</span>
      </div>
      <div class="px" style="display:flex; flex-direction:column; min-height:calc(100% - 64px); justify-content:space-between;">
        <div>
          <div style="font-size:11px; font-weight:700; letter-spacing:0.7px; color:var(--text-muted); margin:8px 0;">SELECT DATE RANGE</div>
          <div class="card" style="padding:4px 16px;">
            ${ranges.map((r) => `
              <div class="radio-row" data-stmt-range="${r.label}">
                <div>
                  <div style="font-size:14px; font-weight:600;">${r.label}</div>
                  <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${r.sub}</div>
                </div>
                <div class="radio-circle ${stmtRange === r.label ? 'checked' : ''}">
                  ${stmtRange === r.label ? '<span style="font-size:11px;">✓</span>' : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div style="font-size:11px; font-weight:700; letter-spacing:0.7px; color:var(--text-muted); margin:18px 0 8px;">SELECT TYPE</div>
          <div class="flex-gap-12">
            <button class="toggle-pill ${stmtFormat === 'PDF' ? 'active' : ''}" data-stmt-fmt="PDF">${iconSvg('bill', 16)} PDF</button>
            <button class="toggle-pill ${stmtFormat === 'CSV' ? 'active' : ''}" data-stmt-fmt="CSV">${iconSvg('bill', 16)} CSV</button>
          </div>

          <div style="font-size:11px; font-weight:700; letter-spacing:0.7px; color:var(--text-muted); margin:18px 0 8px;">SELECT MODE</div>
          <div class="flex-gap-12">
            <button class="toggle-pill ${stmtMode === 'Download' ? 'active' : ''}" data-stmt-mode="Download">${iconSvg('download', 16)} Download</button>
            <button class="toggle-pill ${stmtMode === 'Email' ? 'active' : ''}" data-stmt-mode="Email">${iconSvg('mail', 16)} Email</button>
          </div>
        </div>

        <button class="btn btn-primary btn-block mt-20" id="stmt-confirm-btn">Confirm</button>
      </div>
    `;

    document.getElementById('stmt-back-btn').onclick = ctx.router.goBack;
    host.querySelectorAll('[data-stmt-range]').forEach((row) => {
      row.onclick = () => { stmtRange = row.dataset.stmtRange; ctx.router.renderCurrent(); };
    });
    host.querySelectorAll('[data-stmt-fmt]').forEach((btn) => {
      btn.onclick = () => { stmtFormat = btn.dataset.stmtFmt; ctx.router.renderCurrent(); };
    });
    host.querySelectorAll('[data-stmt-mode]').forEach((btn) => {
      btn.onclick = () => { stmtMode = btn.dataset.stmtMode; ctx.router.renderCurrent(); };
    });
    document.getElementById('stmt-confirm-btn').onclick = () => {
      showToast(`${stmtType} (${stmtRange}) ${stmtFormat} ${stmtMode === 'Email' ? 'sent to email' : 'downloaded'}!`, 'success');
      ctx.router.goBack();
    };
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
      <div style="font-size:11px; font-weight:700; color:var(--text-muted); margin:14px 2px 6px; letter-spacing:0.6px; text-transform:uppercase;">${escapeHtml(date)}</div>
      <div class="card" style="padding:4px 16px;">${groups[date].map(renderTxRowHtml).join('')}</div>
    `).join('');
  }

  function renderHistory(host) {
    const filters = ['All', 'Sent', 'Received', 'Bills'];
    const activeFilter = ctx.state.flow.txFilter;

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="hist-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Transactions</h2>
        <button class="icon-btn" id="hist-filter-btn" aria-label="Filter">${iconSvg('filter', 18)}</button>
      </div>
      <div class="px">
        <input class="input" id="hist-search-inp" style="border-radius:999px;" placeholder="Search for name, amount, note..." value="${escapeHtml(ctx.state.flow.txSearch)}" />
      </div>
      <div class="chip-row mt-8">
        ${filters.map((f) => `<button class="chip ${f === activeFilter ? 'active' : ''}" data-tx-filter="${f}">${f}</button>`).join('')}
      </div>
      <div class="px mt-8" id="history-list-container">${renderGroupsHtml()}</div>
      <div class="floating-stmt-cta">
        <button class="btn btn-primary" id="hist-dl-stmt" style="border-radius:999px; padding:12px 24px; box-shadow:0 8px 22px rgba(21,101,216,0.32);">
          ${iconSvg('download', 17)} Download statement
        </button>
      </div>
    `;

    document.getElementById('hist-back-btn').onclick = ctx.router.goBack;
    document.getElementById('hist-filter-btn').onclick = () => {
      const next = filters[(filters.indexOf(activeFilter) + 1) % filters.length];
      ctx.state.flow.txFilter = next;
      ctx.router.renderCurrent();
    };
    document.getElementById('hist-dl-stmt').onclick = openStatementTypeSheet;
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

  return { renderHistory, renderStatement, openStatementTypeSheet, renderTxRowHtml, bindTxClicks };
}

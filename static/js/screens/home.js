/**
 * Screen 2: Kotak811 Home Dashboard + Account Overview Red-Gradient Screen (from video)
 */
import { api } from '../api.js';
import { iconSvg, render811Mark } from '../icons.js';
import { closeSheet, copyText, escapeHtml, formatINR, openSheet, showToast } from '../ui.js';

export function createHomeScreen(ctx, renderTxRowHtml, bindTxClicks, openStatementTypeSheet) {
  let activeHomeCat = 'Bank';
  let revealCrn = false;
  let revealAcc = false;
  let revealUpi = false;

  function openAddMoneySheet() {
    openSheet(`
      <h3 style="margin:0 0 8px;">Add Money to Kotak811</h3>
      <p style="margin:0 0 14px; font-size:13px; color:var(--text-secondary);">Load funds instantly via UPI or Debit Card (Demo).</p>
      <div class="field-group">
        <label class="field-label">Amount (₹)</label>
        <input class="input" id="add-money-amt" type="number" value="2000" />
      </div>
      <button class="btn btn-primary btn-block" id="confirm-add-money">Add Money Now</button>
    `);
    document.getElementById('confirm-add-money').onclick = async () => {
      const amt = parseFloat(document.getElementById('add-money-amt').value);
      if (isNaN(amt) || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
      ctx.state.accounts[0].balance = +(ctx.state.accounts[0].balance + amt).toFixed(2);
      ctx.state.transactions.unshift({
        id: 'tx_' + Date.now(), title: 'Add Money (UPI)', upi: ctx.state.user.primaryUpi, type: 'credit',
        category: 'Received', amount: amt, dateGroup: 'Today',
        time: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        utr: 'S' + Math.floor(10000000 + Math.random() * 89999999), accountId: 'acc_sav',
        note: 'Self Account Load', status: 'SUCCESS', disputed: false,
      });
      closeSheet();
      showToast(`${formatINR(amt)} added to Kotak811!`, 'success');
      ctx.router.renderCurrent();
    };
  }

  function renderOverview(host) {
    const state = ctx.state;
    const acc = state.accounts[0];
    const u = state.user;
    const crnDisplay = revealCrn ? u.crn : '•••••' + u.crn.slice(-4);
    const accDisplay = revealAcc ? acc.number : '••••' + acc.number.slice(-4);
    const upiDisplay = revealUpi ? u.primaryUpi : '••••' + u.primaryUpi.slice(-14);

    host.innerHTML = `
      <div class="overview-hero">
        <div class="flex-between">
          <button class="icon-btn" id="ov-close-btn" style="color:#fff;" aria-label="Close">${iconSvg('down', 22)}</button>
          <span style="width:40px;"></span>
        </div>
        <div id="ov-secret-title" style="font-size:11px; letter-spacing:1px; font-weight:700; opacity:0.9; margin-top:6px;">KOTAK811 ACCOUNT</div>
        <h2 style="margin:6px 0 0; font-family:var(--font-display); font-size:22px; font-weight:700;">${escapeHtml(u.name)}</h2>
      </div>

      <div class="overview-card-wrap">
        <div class="card">
          <div class="flex-between mb-12" style="padding-bottom:8px; border-bottom:1px solid var(--divider);">
            <span style="font-size:11px; font-weight:700; letter-spacing:0.7px; color:var(--text-muted);">ACCOUNT DETAILS</span>
            <button class="btn btn-outline btn-sm" id="ov-view-qr" style="min-height:34px; padding:4px 10px; font-size:12px;">
              ${iconSvg('qr', 15)} View QR
            </button>
          </div>

          <div class="detail-row">
            <span style="color:var(--text-secondary);">CRN</span>
            <button class="detail-copy-btn" id="ov-crn-btn">${escapeHtml(crnDisplay)} ${iconSvg('copy', 15)}</button>
          </div>
          <div class="detail-row">
            <span style="color:var(--text-secondary);">Account No.</span>
            <button class="detail-copy-btn" id="ov-acc-btn">${escapeHtml(accDisplay)} ${iconSvg('copy', 15)}</button>
          </div>
          <div class="detail-row">
            <span style="color:var(--text-secondary);">IFSC Code</span>
            <button class="detail-copy-btn" id="ov-ifsc-btn">${escapeHtml(acc.ifsc)} ${iconSvg('copy', 15)}</button>
          </div>
          <div class="detail-row">
            <span style="color:var(--text-secondary);">Home branch</span>
            <strong style="font-size:13px;">${escapeHtml(acc.branch.split(',')[1]?.trim() || acc.branch)}</strong>
          </div>
          <div class="detail-row">
            <span style="color:var(--text-secondary);">UPI ID</span>
            <button class="detail-copy-btn" id="ov-upi-btn">${escapeHtml(upiDisplay)} ${iconSvg('copy', 15)}</button>
          </div>
        </div>

        <button class="btn btn-primary btn-block mt-20" id="ov-share-btn">Share details</button>
      </div>
    `;

    document.getElementById('ov-close-btn').onclick = ctx.router.goBack;
    let ovTaps = 0; let ovTimer = null;
    document.getElementById('ov-secret-title').onclick = () => {
      ovTaps += 1; clearTimeout(ovTimer);
      ovTimer = setTimeout(() => { ovTaps = 0; }, 700);
      if (ovTaps >= 3) { ovTaps = 0; ctx.router.navigate('editor'); }
    };
    document.getElementById('ov-view-qr').onclick = () => { state.flow.scanTab = 'myqr'; ctx.router.navigate('scan'); };
    document.getElementById('ov-crn-btn').onclick = () => {
      if (!revealCrn) { revealCrn = true; ctx.router.renderCurrent(); }
      else copyText(u.crn, 'CRN copied');
    };
    document.getElementById('ov-acc-btn').onclick = () => {
      if (!revealAcc) { revealAcc = true; ctx.router.renderCurrent(); }
      else copyText(acc.number, 'Account No. copied');
    };
    document.getElementById('ov-ifsc-btn').onclick = () => copyText(acc.ifsc, 'IFSC copied');
    document.getElementById('ov-upi-btn').onclick = () => {
      if (!revealUpi) { revealUpi = true; ctx.router.renderCurrent(); }
      else copyText(u.primaryUpi, 'UPI ID copied');
    };
    document.getElementById('ov-share-btn').onclick = () => copyText(`${u.name} | A/c: ${acc.number} | IFSC: ${acc.ifsc} | UPI: ${u.primaryUpi}`, 'Account details ready to share');
  }

  function renderHome(host) {
    const state = ctx.state;
    const acc = state.accounts[0];
    const recentTxs = state.transactions.slice(0, 2);

    host.innerHTML = `
      <div class="k811-top-header">
        <div class="flex-between">
          <button class="k811-app-badge" id="home-811-badge" aria-label="Account Overview">${render811Mark(20)}</button>
          <div class="flex-gap-8">
            <button class="icon-btn" id="home-search-btn" aria-label="Search">${iconSvg('search', 20)}</button>
          </div>
        </div>
      </div>

      <div class="k811-cat-tabs">
        ${['Bank', 'Credit Card', 'Loans', 'Insurance', 'Other'].map((cat) => `
          <button class="k811-cat-tab ${cat === activeHomeCat ? 'active' : ''}" data-home-cat="${cat}">${cat}</button>
        `).join('')}
      </div>

      ${activeHomeCat === 'Bank' ? `
        <div class="k811-balance-hero">
          <div class="k811-acc-tag" id="home-acc-tag">${escapeHtml(acc.shortCode || ('KOTAK811 X' + acc.number.slice(-4)))}</div>
          <div class="k811-balance-num" id="home-bal-toggle">
            ${state.balanceVisible ? formatINR(acc.balance, false) : '₹ ••••'}
          </div>
          ${state.balanceVisible ? `<button class="link-btn" id="view-breakup-btn" style="font-size:12.5px;">View breakup</button>` : ''}

          <div class="k811-hero-actions">
            <button class="k811-hero-btn" id="home-add-money">
              <span style="display:inline-flex; color:var(--text-primary);">${iconSvg('plusCircle', 20)}</span>
              Add money
            </button>
            <button class="k811-hero-btn" id="home-overview-btn">
              <span style="display:inline-flex; color:var(--text-primary);">${iconSvg('pie', 20)}</span>
              Overview
            </button>
          </div>
        </div>

        <div class="px">
          <div class="k811-offer-strip" id="home-offer-strip">
            <div class="flex-gap-8">
              <span style="width:28px;height:28px;border-radius:50%;background:rgba(236,72,153,0.22);color:#F472B6;display:inline-flex;align-items:center;justify-content:center;font-size:13px;">%</span>
              <span style="font-size:13px; font-weight:600;">Check out exciting offers for you</span>
            </div>
            <span>${iconSvg('chevron', 18)}</span>
          </div>

          <!-- Debit Cards Card -->
          <div class="card mt-12 flex-between" id="home-debit-card-btn" style="cursor:pointer; padding:14px 16px;">
            <div class="flex-gap-12">
              <div style="width:46px; height:30px; border-radius:6px; background:linear-gradient(135deg,#191E28,#ED1C24); display:flex; align-items:flex-end; padding:4px;">
                <span style="width:10px; height:7px; border-radius:2px; background:#FBBF24;"></span>
              </div>
              <strong style="font-size:15px;">Debit Cards</strong>
            </div>
            <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
          </div>

          <!-- Quick Actions 2x3 Grid -->
          <div class="k811-action-grid mt-12">
            <button class="k811-action-item" id="qa-bank-transfer">
              <div class="k811-circle-icon">${iconSvg('bank', 22)}</div>
              <span>Bank transfer</span>
            </button>
            <button class="k811-action-item" id="qa-scan-pay">
              <div class="k811-circle-icon">${iconSvg('scanBox', 22)}</div>
              <span>Scan &amp; Pay</span>
            </button>
            <button class="k811-action-item" id="qa-bills">
              <span class="k811-badge-pill">Get ₹100</span>
              <div class="k811-circle-icon">${iconSvg('rupee', 22)}</div>
              <span>Recharge/Bills</span>
            </button>
            <button class="k811-action-item" id="qa-upi">
              <div class="k811-circle-icon light">
                <svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 5l10 7-10 7V5z" fill="#0F9D58"/><path d="M11 5l9 7-9 7V5z" fill="#F59E0B" opacity="0.88"/></svg>
              </div>
              <span>UPI</span>
            </button>
            <button class="k811-action-item" id="qa-pay-anyone">
              <div class="k811-circle-icon dark">${iconSvg('user', 22)}</div>
              <span>Pay anyone</span>
            </button>
            <button class="k811-action-item" id="qa-cashback">
              <div class="k811-circle-icon silver">${iconSvg('rupee', 20)}</div>
              <span>Cashback</span>
            </button>
          </div>
        </div>

        <div class="section-kicker">TRANSACTIONS</div>
        <div class="px">
          <div class="card" style="padding:4px 16px;">
            ${recentTxs.map(renderTxRowHtml).join('')}
          </div>
          <button class="link-btn mt-8" id="home-view-more-tx">View more</button>
        </div>

        <div class="section-kicker">ACTIVITY CENTRE</div>
        <div class="px">
          <div class="card" style="padding:0; overflow:hidden;">
            <div class="activity-row" id="act-statement">
              <div class="activity-icon-box">${iconSvg('bill', 18)}</div>
              <span style="flex:1; font-size:14px; font-weight:600;">Account statement</span>
              <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
            </div>
            <div class="activity-row" id="act-chequebook">
              <div class="activity-icon-box">${iconSvg('checkbook', 18)}</div>
              <span style="flex:1; font-size:14px; font-weight:600;">Chequebook</span>
              <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
            </div>
            <div class="activity-row" id="act-passbook">
              <div class="activity-icon-box">${iconSvg('book', 18)}</div>
              <span style="flex:1; font-size:14px; font-weight:600;">Passbook</span>
              <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
            </div>
          </div>
          <button class="link-btn mt-8" id="act-view-all">View all</button>
        </div>

        <div class="section-kicker">SUGGESTIONS FOR YOU</div>
        <div class="px">
          <div class="card" id="home-sugg-card" style="cursor:pointer; background:linear-gradient(135deg,#003874,#1565D8); color:#fff;">
            <div style="font-size:15px; font-weight:700;">Earn up to 7.40% p.a. with Kotak FD</div>
            <div style="font-size:12px; opacity:0.88; margin-top:4px;">Instant booking • Zero penalty options</div>
          </div>
        </div>
      ` : ''}

      ${activeHomeCat === 'Credit Card' ? `
        <div class="px mt-16">
          <div class="bank-card-visual bank-card-credit">
            <div class="flex-between"><strong>${escapeHtml(state.cards[0].name)}</strong><strong>${state.cards[0].network}</strong></div>
            <div style="font-family:var(--font-display); font-size:18px; letter-spacing:1.4px;">${state.cards[0].masked}</div>
            <div class="flex-between" style="font-size:12px;">
              <span>Outstanding: <strong>${formatINR(state.cards[0].outstanding)}</strong></span>
              <span>Due ${state.cards[0].dueDate}</span>
            </div>
          </div>
          <button class="btn btn-primary btn-block mt-16" id="home-open-cards">Manage Cards &amp; Pay Bill</button>
        </div>
      ` : ''}

      ${activeHomeCat === 'Loans' ? `
        <div class="px mt-16">
          <div class="card">
            <div style="font-weight:700; font-size:15px;">Personal Loan</div>
            <div style="font-size:13px; color:var(--text-secondary); margin:4px 0 12px;">Outstanding: ${formatINR(state.loans[0].outstanding, false)} &bull; EMI ${formatINR(state.loans[0].emi, false)}/mo</div>
            <button class="btn btn-primary btn-block" id="home-open-emi">Open EMI Calculator</button>
          </div>
        </div>
      ` : ''}

      ${activeHomeCat === 'Insurance' || activeHomeCat === 'Other' ? `
        <div class="px mt-16">
          <div class="card">
            <div style="font-weight:700; font-size:15px;">${activeHomeCat} Services</div>
            <p style="font-size:13px; color:var(--text-secondary); margin:6px 0 14px;">Explore Kotak Life Term Cover, Mutual Funds, Request Money &amp; Settings.</p>
            <button class="btn btn-primary btn-block" id="home-open-menu">Explore All Services</button>
          </div>
        </div>
      ` : ''}
    `;

    host.querySelectorAll('[data-home-cat]').forEach((b) => {
      b.onclick = () => { activeHomeCat = b.dataset.homeCat; ctx.router.renderCurrent(); };
    });

    document.getElementById('home-811-badge').onclick = () => ctx.router.navigate('overview');
    document.getElementById('home-search-btn').onclick = () => ctx.router.navigate('history');

    if (activeHomeCat === 'Bank') {
      let accTaps = 0; let accTimer = null;
      document.getElementById('home-acc-tag').onclick = () => {
        accTaps += 1; clearTimeout(accTimer);
        accTimer = setTimeout(() => { accTaps = 0; }, 700);
        if (accTaps >= 3) { accTaps = 0; ctx.router.navigate('editor'); }
      };
      document.getElementById('home-bal-toggle').onclick = () => { state.balanceVisible = !state.balanceVisible; ctx.router.renderCurrent(); };
      const brk = document.getElementById('view-breakup-btn');
      if (brk) brk.onclick = () => ctx.router.navigate('overview');
      document.getElementById('home-add-money').onclick = openAddMoneySheet;
      document.getElementById('home-overview-btn').onclick = () => ctx.router.navigate('overview');
      document.getElementById('home-offer-strip').onclick = () => showToast('₹100 cashback active on Recharge & Bills!', 'info');
      document.getElementById('home-debit-card-btn').onclick = () => { state.flow.selectedCardIdx = 1; ctx.router.navigate('cards'); };
      document.getElementById('qa-bank-transfer').onclick = () => { state.flow.payMode = 'bank'; ctx.router.navigate('pay'); };
      document.getElementById('qa-scan-pay').onclick = () => ctx.router.navigate('scan');
      document.getElementById('qa-bills').onclick = () => { state.flow.billCategory = 'Mobile'; ctx.router.navigate('bills'); };
      document.getElementById('qa-upi').onclick = () => { state.flow.payMode = 'upi'; ctx.router.navigate('pay'); };
      document.getElementById('qa-pay-anyone').onclick = () => { state.flow.payMode = 'contact'; ctx.router.navigate('pay'); };
      document.getElementById('qa-cashback').onclick = () => ctx.router.navigate('cards');
      document.getElementById('home-view-more-tx').onclick = () => ctx.router.navigate('history');
      document.getElementById('act-statement').onclick = openStatementTypeSheet;
      document.getElementById('act-chequebook').onclick = () => showToast('Chequebook request option opened (Demo)', 'info');
      document.getElementById('act-passbook').onclick = () => ctx.router.navigate('history');
      document.getElementById('act-view-all').onclick = () => ctx.router.navigate('menu');
      document.getElementById('home-sugg-card').onclick = () => ctx.router.navigate('fdrd');
      bindTxClicks(host);
    } else if (activeHomeCat === 'Credit Card') {
      document.getElementById('home-open-cards').onclick = () => { state.flow.selectedCardIdx = 0; ctx.router.navigate('cards'); };
    } else if (activeHomeCat === 'Loans') {
      document.getElementById('home-open-emi').onclick = () => ctx.router.navigate('invest');
    } else {
      document.getElementById('home-open-menu').onclick = () => ctx.router.navigate('menu');
    }
  }

  return { renderHome, renderOverview };
}

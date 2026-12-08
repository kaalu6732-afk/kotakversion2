/**
 * Screens 3, 4 & 5: Scan & Pay, Send Money, Amount, UPI PIN, Processing, Result & Request Money
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, escapeHtml, formatINR, getAccount, getInitials, openSheet, showToast, validateIFSC, validateUpiId } from '../ui.js';

function generateMockQrSvg() {
  let cells = '';
  const size = 15;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTL = r < 4 && c < 4;
      const inTR = r < 4 && c >= size - 4;
      const inBL = r >= size - 4 && c < 4;
      const fill = (inTL || inTR || inBL)
        ? ((r === 0 || r === 3 || c === 0 || c === 3 || r === size - 1 || r === size - 4 || c === size - 1 || c === size - 4 || (r % 3 === 1 && c % 3 === 1)) ? '#111827' : '')
        : (((r * 7 + c * 13) % 3 === 0 || (r + c) % 5 === 0) ? '#111827' : '');
      if (fill) cells += `<rect x="${c * 10 + 10}" y="${r * 10 + 10}" width="8.5" height="8.5" rx="1.5" fill="#111827"/>`;
    }
  }
  return `<svg width="170" height="170" viewBox="0 0 170 170" style="background:#fff; border-radius:12px; padding:6px;">${cells}</svg>`;
}

export function createPayScreens(ctx) {
  let paySearchQuery = '';
  let enteredUpiPin = '';

  function simulateQrScan(name, upi) {
    showToast('QR Detected: ' + name, 'success');
    ctx.state.flow.payee = { name, upi, subtitle: upi, isBank: false };
    ctx.state.flow.amount = '';
    ctx.state.flow.note = '';
    ctx.router.navigate('amount');
  }

  function renderScan(host) {
    const state = ctx.state;
    const isScan = state.flow.scanTab === 'scan';
    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="scan-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Scan &amp; Pay</h2>
        <div style="width:44px;"></div>
      </div>
      <div class="px">
        <div class="seg-tabs mb-12">
          <button class="seg-tab ${isScan ? 'active' : ''}" id="tab-scan-qr">Scan Any QR</button>
          <button class="seg-tab ${!isScan ? 'active' : ''}" id="tab-my-qr">My QR Code</button>
        </div>

        ${isScan ? `
          <div class="scanner-box ${state.flow.torchOn ? 'torch-on' : ''}">
            <div class="scan-frame">
              <div class="scan-corner sc-tl"></div><div class="scan-corner sc-tr"></div>
              <div class="scan-corner sc-bl"></div><div class="scan-corner sc-br"></div>
              <div class="scan-laser"></div>
            </div>
            <div style="position:absolute; bottom:14px; color:#E2E8F0; font-size:12px; font-weight:500;">
              Align BharatQR / UPI QR inside frame
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;" class="mt-16">
            <button class="btn btn-outline" id="torch-toggle-btn">${state.flow.torchOn ? 'Flashlight: ON' : 'Flashlight: OFF'}</button>
            <button class="btn btn-outline" id="gallery-qr-btn">Upload QR from Gallery</button>
          </div>
          <div class="card mt-16">
            <div style="font-size:13px; font-weight:700; color:var(--kotak-blue); margin-bottom:8px;">Quick Demo QR Targets</div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              <button class="btn btn-primary" id="demo-qr-merchant">Simulate Merchant QR Scan</button>
              <button class="btn btn-soft" id="demo-qr-friend">Simulate Friend QR Scan</button>
            </div>
          </div>
        ` : `
          <div class="card" style="text-align:center; padding:24px 18px;">
            <div style="font-weight:700; font-size:16px; color:var(--kotak-blue);">${escapeHtml(state.user.name)}</div>
            <div style="font-size:12.5px; color:var(--text-secondary); margin:4px 0 16px;">${escapeHtml(state.user.primaryUpi)}</div>
            <div style="display:inline-block; padding:12px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:16px; box-shadow:var(--shadow-card);">
              ${generateMockQrSvg()}
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:12px;">
              Linked to ${escapeHtml(state.accounts[0].name)} (${state.accounts[0].masked})
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:16px;">
              <button class="btn btn-outline" id="copy-my-upi">Copy UPI ID</button>
              <button class="btn btn-primary" id="share-my-qr">Share My QR</button>
            </div>
          </div>
        `}
      </div>
    `;

    document.getElementById('scan-back-btn').onclick = ctx.router.goBack;
    document.getElementById('tab-scan-qr').onclick = () => { state.flow.scanTab = 'scan'; ctx.router.renderCurrent(); };
    document.getElementById('tab-my-qr').onclick = () => { state.flow.scanTab = 'myqr'; ctx.router.renderCurrent(); };
    if (isScan) {
      document.getElementById('torch-toggle-btn').onclick = () => { state.flow.torchOn = !state.flow.torchOn; ctx.router.renderCurrent(); };
      document.getElementById('gallery-qr-btn').onclick = () => simulateQrScan('Starbucks Coffee India', 'starbucks@hdfcbank');
      document.getElementById('demo-qr-merchant').onclick = () => simulateQrScan('Blue Tokai Roasters', 'bluetokai@kotak');
      document.getElementById('demo-qr-friend').onclick = () => simulateQrScan('Priya Nair', 'priya.nair@kotak');
    } else {
      document.getElementById('copy-my-upi').onclick = () => showToast('UPI ID copied: ' + state.user.primaryUpi, 'success');
      document.getElementById('share-my-qr').onclick = () => showToast('QR code ready to share', 'info');
    }
  }

  function renderContactListHtml(list) {
    if (!list.length) {
      return `<div class="empty-state">${iconSvg('search', 40)}<h4>No contacts found</h4><p>Try another name or switch to UPI ID</p></div>`;
    }
    return list.map((c) => `
      <div class="tx-item" data-pay-contact="${c.id}">
        <div class="avatar" style="background:${c.color};">${getInitials(c.name)}</div>
        <div class="tx-meta">
          <div class="tx-title">${escapeHtml(c.name)}</div>
          <div class="tx-sub">${escapeHtml(c.phone)} &bull; ${escapeHtml(c.upi)}</div>
        </div>
        <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
      </div>
    `).join('');
  }

  function bindContactClicks(container) {
    container.querySelectorAll('[data-pay-contact]').forEach((el) => {
      el.onclick = () => {
        const c = ctx.state.contacts.find((x) => x.id === el.dataset.payContact);
        if (!c) return;
        ctx.state.flow.payee = { name: c.name, upi: c.upi, subtitle: `${c.phone} • ${c.upi}`, isBank: false };
        ctx.state.flow.amount = '';
        ctx.state.flow.note = '';
        ctx.router.navigate('amount');
      };
    });
  }

  function renderPay(host) {
    const state = ctx.state;
    const mode = state.flow.payMode;
    const filtered = state.contacts.filter((c) =>
      c.name.toLowerCase().includes(paySearchQuery.toLowerCase()) ||
      c.phone.includes(paySearchQuery) ||
      c.upi.toLowerCase().includes(paySearchQuery.toLowerCase())
    );

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="pay-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Send Money</h2>
        <button class="icon-btn" id="pay-scan-btn" aria-label="Scan QR">${iconSvg('qr', 18)}</button>
      </div>
      <div class="px">
        <div class="seg-tabs mb-12">
          <button class="seg-tab ${mode === 'contact' ? 'active' : ''}" data-pay-mode="contact">Contact</button>
          <button class="seg-tab ${mode === 'upi' ? 'active' : ''}" data-pay-mode="upi">UPI ID</button>
          <button class="seg-tab ${mode === 'bank' ? 'active' : ''}" data-pay-mode="bank">Bank A/c</button>
        </div>

        ${mode === 'contact' ? `
          <div class="field-group"><input class="input" id="contact-search-inp" placeholder="Search name, phone or UPI ID..." value="${escapeHtml(paySearchQuery)}" /></div>
          <div class="card" style="padding:6px 14px;" id="pay-contact-list">${renderContactListHtml(filtered)}</div>
        ` : ''}

        ${mode === 'upi' ? `
          <div class="card">
            <div class="field-group">
              <label class="field-label">Enter Recipient UPI ID</label>
              <input class="input" id="upi-id-inp" placeholder="e.g. rohan.mehta@okicici" />
              <div id="upi-verify-status"></div>
            </div>
            <div style="display:flex; gap:10px;">
              <button class="btn btn-outline" style="flex:1;" id="verify-upi-btn">Verify Name</button>
              <button class="btn btn-primary" style="flex:1;" id="proceed-upi-btn">Proceed</button>
            </div>
          </div>
        ` : ''}

        ${mode === 'bank' ? `
          <div class="card">
            <div class="field-group"><label class="field-label">Account Number</label><input class="input" id="bank-acc-inp" inputmode="numeric" placeholder="Enter 9–18 digit account number" /></div>
            <div class="field-group"><label class="field-label">IFSC Code</label><input class="input" id="bank-ifsc-inp" placeholder="e.g. KKBK0000958" style="text-transform:uppercase;" /></div>
            <div class="field-group"><label class="field-label">Beneficiary Name</label><input class="input" id="bank-name-inp" placeholder="Account holder name" /></div>
            <div id="bank-form-err"></div>
            <button class="btn btn-primary btn-block" id="proceed-bank-btn">Continue to Pay</button>
          </div>
        ` : ''}

        <div class="card mt-16 flex-between" id="go-req-money-card" style="cursor:pointer;">
          <div>
            <div style="font-size:14px; font-weight:700; color:var(--kotak-blue);">Request Money via UPI</div>
            <div style="font-size:12px; color:var(--text-muted);">Create or approve pending collect requests</div>
          </div>
          <span style="color:var(--kotak-red);">${iconSvg('chevron', 20)}</span>
        </div>
      </div>
    `;

    document.getElementById('pay-back-btn').onclick = ctx.router.goBack;
    document.getElementById('pay-scan-btn').onclick = () => ctx.router.navigate('scan');
    document.getElementById('go-req-money-card').onclick = () => ctx.router.navigate('request');
    host.querySelectorAll('[data-pay-mode]').forEach((btn) => {
      btn.onclick = () => { state.flow.payMode = btn.dataset.payMode; ctx.router.renderCurrent(); };
    });

    if (mode === 'contact') {
      bindContactClicks(host);
      document.getElementById('contact-search-inp').oninput = (e) => {
        paySearchQuery = e.target.value;
        const listEl = document.getElementById('pay-contact-list');
        const next = state.contacts.filter((c) =>
          c.name.toLowerCase().includes(paySearchQuery.toLowerCase()) ||
          c.phone.includes(paySearchQuery) ||
          c.upi.toLowerCase().includes(paySearchQuery.toLowerCase())
        );
        listEl.innerHTML = renderContactListHtml(next);
        bindContactClicks(listEl);
      };
    }

    const verifyUpi = () => {
      const inp = document.getElementById('upi-id-inp');
      const status = document.getElementById('upi-verify-status');
      const upi = (inp.value || '').trim();
      if (!validateUpiId(upi)) {
        inp.classList.add('input-error');
        status.innerHTML = `<div class="error-text">Invalid UPI ID format (expected name@handle)</div>`;
        return null;
      }
      inp.classList.remove('input-error');
      const known = state.contacts.find((c) => c.upi.toLowerCase() === upi.toLowerCase());
      const name = known ? known.name : upi.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
      status.innerHTML = `<div class="verified-pill">&#10003; Verified: ${escapeHtml(name)}</div>`;
      return { upi, name };
    };

    if (mode === 'upi') {
      document.getElementById('verify-upi-btn').onclick = verifyUpi;
      document.getElementById('proceed-upi-btn').onclick = () => {
        const res = verifyUpi();
        if (!res) return;
        state.flow.payee = { name: res.name, upi: res.upi, subtitle: res.upi, isBank: false };
        state.flow.amount = '';
        state.flow.note = '';
        ctx.router.navigate('amount');
      };
    }

    if (mode === 'bank') {
      document.getElementById('proceed-bank-btn').onclick = () => {
        const acc = (document.getElementById('bank-acc-inp').value || '').trim();
        const ifsc = (document.getElementById('bank-ifsc-inp').value || '').trim().toUpperCase();
        const name = (document.getElementById('bank-name-inp').value || '').trim();
        const errEl = document.getElementById('bank-form-err');
        if (!/^\d{9,18}$/.test(acc)) { errEl.innerHTML = `<div class="error-text mb-12">Enter a valid 9–18 digit account number</div>`; return; }
        if (!validateIFSC(ifsc)) { errEl.innerHTML = `<div class="error-text mb-12">Invalid IFSC code (e.g. KKBK0000958)</div>`; return; }
        if (name.length < 2) { errEl.innerHTML = `<div class="error-text mb-12">Enter beneficiary full name</div>`; return; }
        state.flow.payee = { name, upi: 'A/c ••••' + acc.slice(-4) + ' (' + ifsc + ')', subtitle: 'IMPS Transfer • ' + ifsc, isBank: true };
        state.flow.amount = '';
        state.flow.note = '';
        ctx.router.navigate('amount');
      };
    }
  }

  function validateAmountLive() {
    const inp = document.getElementById('pay-amount-inp');
    const msg = document.getElementById('amount-validation-msg');
    const val = parseFloat(inp.value);
    const acc = getAccount(ctx.state, ctx.state.flow.selectedAccountId);
    if (!inp.value) { msg.textContent = ''; return false; }
    if (isNaN(val) || val <= 0) { msg.textContent = 'Enter an amount greater than ₹0'; return false; }
    if (val > acc.balance) { msg.textContent = `Insufficient balance in ${acc.name} (${formatINR(acc.balance)})`; return false; }
    if (ctx.state.spentToday + val > ctx.state.dailyLimit) { msg.textContent = `Daily transaction limit (${formatINR(ctx.state.dailyLimit, false)}) exceeded`; return false; }
    msg.textContent = '';
    return true;
  }

  function renderAmount(host) {
    const state = ctx.state;
    const payee = state.flow.payee || { name: 'Priya Nair', upi: 'priya.nair@kotak', subtitle: 'priya.nair@kotak' };
    const selectedAcc = getAccount(state, state.flow.selectedAccountId);

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="amt-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Enter Amount</h2>
        <div style="width:44px;"></div>
      </div>
      <div class="px">
        <div class="card" style="display:flex; align-items:center; gap:12px;">
          <div class="avatar" style="background:var(--kotak-blue);">${getInitials(payee.name)}</div>
          <div style="min-width:0; flex:1;">
            <div style="font-size:15px; font-weight:700;">Paying ${escapeHtml(payee.name)}</div>
            <div style="font-size:12px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(payee.subtitle || payee.upi)}</div>
          </div>
        </div>

        <div class="amount-hero">
          <div style="font-size:12px; font-weight:600; color:var(--text-secondary);">AMOUNT</div>
          <div class="amount-input-row">
            <span class="rupee-prefix">₹</span>
            <input id="pay-amount-inp" class="amount-big-input" type="number" inputmode="decimal" placeholder="0" value="${escapeHtml(state.flow.amount)}" />
          </div>
          <div id="amount-validation-msg" style="min-height:18px; font-size:12.5px; font-weight:600; color:var(--color-debit);"></div>
          <div class="flex-center" style="gap:8px; margin-top:8px;">
            ${[500, 1000, 2500, 5000].map((q) => `<button class="chip" data-quick-amt="${q}">+₹${q}</button>`).join('')}
          </div>
        </div>

        <div class="card">
          <div class="field-group">
            <label class="field-label">Add a Note (Optional)</label>
            <input class="input" id="pay-note-inp" maxlength="40" placeholder="e.g. Dinner, Rent, Cab..." value="${escapeHtml(state.flow.note)}" />
          </div>
          <div class="field-group" style="margin-bottom:0;">
            <label class="field-label">Pay From Account</label>
            <button class="input flex-between" id="open-acc-selector" style="cursor:pointer; text-align:left;">
              <span>
                <strong>${escapeHtml(selectedAcc.name)}</strong><br/>
                <span style="font-size:12px; color:var(--text-muted);">${selectedAcc.masked} &bull; Bal: ${formatINR(selectedAcc.balance)}</span>
              </span>
              <span>${iconSvg('chevron', 18)}</span>
            </button>
          </div>
        </div>

        <div class="mt-16" style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--text-muted); padding:0 4px;">
          <span>Remaining daily UPI limit: ${formatINR(Math.max(0, state.dailyLimit - state.spentToday), false)}</span>
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
            <input type="checkbox" id="sim-fail-chk" ${state.flow.simulateFailure ? 'checked' : ''} /> Simulate Fail
          </label>
        </div>
        <div class="mt-16"><button class="btn btn-primary btn-block" id="submit-amt-btn">Pay Safely</button></div>
      </div>
    `;

    document.getElementById('amt-back-btn').onclick = ctx.router.goBack;
    document.getElementById('pay-amount-inp').oninput = validateAmountLive;
    document.getElementById('sim-fail-chk').onchange = (e) => { state.flow.simulateFailure = e.target.checked; };
    host.querySelectorAll('[data-quick-amt]').forEach((b) => {
      b.onclick = () => {
        const inp = document.getElementById('pay-amount-inp');
        inp.value = (parseFloat(inp.value) || 0) + Number(b.dataset.quickAmt);
        validateAmountLive();
      };
    });
    document.getElementById('open-acc-selector').onclick = () => {
      openSheet(`
        <h3 style="margin:0 0 12px; color:var(--kotak-blue);">Select Bank Account</h3>
        ${state.accounts.map((a) => `
          <div class="card mb-12" data-pick-acc="${a.id}" style="padding:14px; cursor:pointer; border-color:${a.id === state.flow.selectedAccountId ? 'var(--kotak-red)' : 'var(--border-color)'};">
            <div class="flex-between">
              <div><div style="font-weight:700; font-size:14px;">${escapeHtml(a.name)}</div><div style="font-size:12px; color:var(--text-muted);">${a.masked}</div></div>
              <div style="font-weight:700; color:var(--kotak-blue);">${formatINR(a.balance)}</div>
            </div>
          </div>
        `).join('')}
      `);
      document.querySelectorAll('[data-pick-acc]').forEach((el) => {
        el.onclick = () => { state.flow.selectedAccountId = el.dataset.pickAcc; closeSheet(); ctx.router.renderCurrent(); };
      });
    };
    document.getElementById('submit-amt-btn').onclick = () => {
      const inp = document.getElementById('pay-amount-inp');
      const val = parseFloat(inp.value);
      if (!inp.value || isNaN(val) || val <= 0) {
        document.getElementById('amount-validation-msg').textContent = 'Please enter a valid amount';
        return;
      }
      if (!validateAmountLive()) return;
      state.flow.amount = String(val);
      state.flow.note = (document.getElementById('pay-note-inp').value || '').trim();
      enteredUpiPin = '';
      ctx.router.navigate('pin');
    };
  }

  function pressUpiPin(val) {
    if (val === 'del') enteredUpiPin = enteredUpiPin.slice(0, -1);
    else if (enteredUpiPin.length < 6) enteredUpiPin += val;
    document.querySelectorAll('#upi-pin-dots .pin-dot').forEach((d, idx) => d.classList.toggle('filled', idx < enteredUpiPin.length));
  }

  function submitUpiPin() {
    if (enteredUpiPin.length < 4) { showToast('Enter at least 4 digits for UPI PIN', 'error'); return; }
    enteredUpiPin = '';
    ctx.router.navigate('processing');
  }

  function renderPin(host) {
    const payee = ctx.state.flow.payee || { name: 'Recipient' };
    const acc = getAccount(ctx.state, ctx.state.flow.selectedAccountId);
    host.innerHTML = `
      <div style="background:var(--kotak-blue); color:#fff; padding:14px 16px; display:flex; align-items:center; justify-content:space-between;">
        <button class="icon-btn ghost" id="pin-back-btn" style="color:#fff;">${iconSvg('back', 20)}</button>
        <div style="text-align:center;">
          <div style="font-size:12px; opacity:0.85;">${escapeHtml(acc.name)}</div>
          <div style="font-size:13px; font-weight:700;">${acc.masked}</div>
        </div>
        <div style="background:#fff; color:var(--kotak-blue); font-size:11px; font-weight:800; padding:4px 8px; border-radius:6px;">UPI</div>
      </div>
      <div class="px mt-12">
        <div class="card flex-between" style="padding:12px 14px;">
          <span style="font-size:13px; color:var(--text-secondary);">Paying <strong>${escapeHtml(payee.name)}</strong></span>
          <span style="font-size:16px; font-weight:700; color:var(--kotak-blue);">${formatINR(ctx.state.flow.amount)}</span>
        </div>
        <div style="text-align:center; margin-top:26px;">
          <div style="font-size:14px; font-weight:700;">ENTER 4–6 DIGIT UPI PIN</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Demo accepts any 4–6 digits (press ✓ to pay)</div>
          <div class="pin-dots" id="upi-pin-dots">
            ${[0, 1, 2, 3, 4, 5].map((i) => `<div class="pin-dot ${i < enteredUpiPin.length ? 'filled' : ''}"></div>`).join('')}
          </div>
        </div>
        <div class="keypad-minimal">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="key-clean" data-upipin="${n}">${n}</button>`).join('')}
          <button class="key-clean key-sm" data-upipin="del">⌫</button>
          <button class="key-clean" data-upipin="0">0</button>
          <button class="key-clean key-ok" id="submit-upi-pin-btn">✓</button>
        </div>
      </div>
    `;
    document.getElementById('pin-back-btn').onclick = ctx.router.goBack;
    host.querySelectorAll('[data-upipin]').forEach((b) => { b.onclick = () => pressUpiPin(b.dataset.upipin); });
    document.getElementById('submit-upi-pin-btn').onclick = submitUpiPin;
  }

  function renderProcessing(host) {
    host.innerHTML = `
      <div style="height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center;">
        <div class="spinner"></div>
        <h3 style="margin:0 0 6px; font-family:var(--font-display); color:var(--kotak-blue);">Processing Payment...</h3>
        <p style="margin:0; font-size:13px; color:var(--text-secondary);">Persisting transaction via Python + SQLite</p>
      </div>
    `;
    setTimeout(async () => {
      if (ctx.state.activeRoute !== 'processing') return;
      try {
        const res = await api.pay({
          amount: parseFloat(ctx.state.flow.amount) || 0,
          payee: ctx.state.flow.payee || { name: 'Recipient', upi: 'payee@upi' },
          accountId: ctx.state.flow.selectedAccountId,
          note: ctx.state.flow.note,
          simulateFailure: ctx.state.flow.simulateFailure,
        });
        ctx.state.flow.simulateFailure = false;
        ctx.hydrateState(res.state);
        ctx.state.flow.lastResult = res.result;
      } catch (err) {
        ctx.state.flow.simulateFailure = false;
        ctx.state.flow.lastResult = {
          success: false,
          amount: parseFloat(ctx.state.flow.amount) || 0,
          payee: ctx.state.flow.payee || { name: 'Recipient', upi: 'payee@upi' },
          utr: 'ERR',
          time: 'Just now',
          reason: err.message,
        };
      }
      ctx.router.navigate('result', true);
    }, 850);
  }

  function renderResult(host) {
    const res = ctx.state.flow.lastResult;
    if (!res) { ctx.router.navigate('home', true); return; }

    host.innerHTML = `
      <div style="padding:36px 20px 24px; text-align:center;">
        ${res.success ? `
          <div class="status-circle success">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <path class="check-path" d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <h2 style="margin:0; font-family:var(--font-display); color:var(--color-credit);">Payment Successful</h2>
        ` : `
          <div class="status-circle failure">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
              <line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>
            </svg>
          </div>
          <h2 style="margin:0; font-family:var(--font-display); color:var(--color-debit);">Payment Failed</h2>
        `}
        <div style="font-family:var(--font-display); font-size:34px; font-weight:700; margin:12px 0 4px;">${formatINR(res.amount)}</div>
        <div style="font-size:14px; color:var(--text-secondary);">${res.success ? 'Paid to' : 'Attempted to'} <strong>${escapeHtml(res.payee.name)}</strong></div>
        ${!res.success ? `<div class="card mt-16" style="background:var(--color-debit-bg); color:var(--color-debit); font-size:13px; text-align:left;">${escapeHtml(res.reason)}</div>` : ''}
        <div class="card mt-20" style="text-align:left; font-size:13px;">
          <div class="flex-between" style="padding:8px 0; border-bottom:1px solid var(--divider);"><span style="color:var(--text-muted);">Payee ID</span><strong>${escapeHtml(res.payee.upi)}</strong></div>
          <div class="flex-between" style="padding:8px 0; border-bottom:1px solid var(--divider);"><span style="color:var(--text-muted);">UTR / Ref No.</span><strong>${res.utr}</strong></div>
          <div class="flex-between" style="padding:8px 0;"><span style="color:var(--text-muted);">Date &amp; Time</span><strong>${res.time}</strong></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:22px;">
          ${res.success ? `
            <button class="btn btn-outline" id="res-share-btn">Share Receipt</button>
            <button class="btn btn-primary" id="res-hist-btn">View History</button>
          ` : `
            <button class="btn btn-outline" id="res-home-btn">Home</button>
            <button class="btn btn-primary" id="res-retry-btn">Retry Payment</button>
          `}
        </div>
        <button class="link-btn mt-12" id="res-done-btn">Done &bull; Back to Home</button>
      </div>
    `;
    if (res.success) {
      document.getElementById('res-share-btn').onclick = () => showToast('Receipt shared (UTR: ' + res.utr + ')', 'success');
      document.getElementById('res-hist-btn').onclick = () => { ctx.state.historyStack = []; ctx.router.navigate('history', true); };
    } else {
      document.getElementById('res-home-btn').onclick = () => { ctx.state.historyStack = []; ctx.router.navigate('home', true); };
      document.getElementById('res-retry-btn').onclick = () => ctx.router.navigate('pin');
    }
    document.getElementById('res-done-btn').onclick = () => { ctx.state.historyStack = []; ctx.router.navigate('home', true); };
  }

  function renderRequest(host) {
    const state = ctx.state;
    const incoming = state.requests.filter((r) => r.direction === 'incoming' && r.status === 'PENDING');
    const allOther = state.requests.filter((r) => !(r.direction === 'incoming' && r.status === 'PENDING'));
    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="req-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Request Money</h2>
        <div style="width:44px;"></div>
      </div>
      <div class="px">
        <div class="card">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:10px;">Create Collect Request</div>
          <div class="field-group"><label class="field-label">Payer UPI ID</label><input class="input" id="req-upi-inp" placeholder="e.g. rohan.mehta@okicici" /></div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="field-group"><label class="field-label">Amount (₹)</label><input class="input" id="req-amt-inp" type="number" placeholder="500" /></div>
            <div class="field-group"><label class="field-label">Note</label><input class="input" id="req-note-inp" placeholder="Lunch split" /></div>
          </div>
          <button class="btn btn-primary btn-block" id="create-req-btn">Send Request</button>
        </div>

        <div class="section-title-row" style="margin-left:0; margin-right:0;"><h3 class="section-title">Pending Requests (${incoming.length})</h3></div>
        ${incoming.length ? incoming.map((r) => `
          <div class="card mb-12">
            <div class="flex-between">
              <div class="flex-gap-12">
                <div class="avatar avatar-sm" style="background:var(--kotak-blue);">${getInitials(r.fromName)}</div>
                <div><div style="font-weight:700; font-size:14px;">${escapeHtml(r.fromName)}</div><div style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.upi)} &bull; ${r.time}</div></div>
              </div>
              <div style="font-weight:700; font-size:16px; color:var(--kotak-blue);">${formatINR(r.amount)}</div>
            </div>
            <div style="font-size:12.5px; color:var(--text-secondary); margin:8px 0 12px;">Note: ${escapeHtml(r.note)}</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <button class="btn btn-outline btn-sm" data-dec-req="${r.id}">Decline</button>
              <button class="btn btn-primary btn-sm" data-app-req="${r.id}">Approve &amp; Pay</button>
            </div>
          </div>
        `).join('') : `<div class="card empty-state" style="padding:22px;"><p>No pending incoming requests</p></div>`}

        ${allOther.length ? `
          <div class="section-title-row" style="margin-left:0; margin-right:0;"><h3 class="section-title">Sent &amp; Settled</h3></div>
          <div class="card" style="padding:6px 14px;">
            ${allOther.map((r) => `
              <div class="tx-item" style="cursor:default;">
                <div class="tx-meta"><div class="tx-title">${escapeHtml(r.fromName)} (${r.direction === 'outgoing' ? 'Requested' : r.status})</div><div class="tx-sub">${escapeHtml(r.note)} &bull; ${r.time}</div></div>
                <div class="tx-amt">${formatINR(r.amount)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
    document.getElementById('req-back-btn').onclick = ctx.router.goBack;
    document.getElementById('create-req-btn').onclick = async () => {
      const upi = (document.getElementById('req-upi-inp').value || '').trim();
      const amt = parseFloat(document.getElementById('req-amt-inp').value);
      const note = (document.getElementById('req-note-inp').value || '').trim() || 'Payment request';
      if (!validateUpiId(upi)) { showToast('Enter a valid UPI ID', 'error'); return; }
      if (isNaN(amt) || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
      const res = await api.createRequest({ upi, amount: amt, note });
      ctx.hydrateState(res.state);
      showToast('Collect request sent to ' + upi, 'success');
      ctx.router.renderCurrent();
    };
    host.querySelectorAll('[data-app-req]').forEach((b) => {
      b.onclick = () => {
        const r = state.requests.find((x) => x.id === b.dataset.appReq);
        if (!r) return;
        state.flow.payee = { name: r.fromName, upi: r.upi, subtitle: 'Collect Request • ' + r.upi, requestId: r.id };
        state.flow.amount = String(r.amount);
        state.flow.note = r.note;
        enteredUpiPin = '';
        ctx.router.navigate('pin');
      };
    });
    host.querySelectorAll('[data-dec-req]').forEach((b) => {
      b.onclick = async () => {
        const res = await api.declineRequest(b.dataset.decReq);
        ctx.hydrateState(res.state);
        showToast('Request declined', 'info');
        ctx.router.renderCurrent();
      };
    });
  }

  return {
    renderScan,
    renderPay,
    renderAmount,
    renderPin,
    renderProcessing,
    renderResult,
    renderRequest,
    pressUpiPin,
    submitUpiPin,
    resetUpiPin: () => { enteredUpiPin = ''; },
  };
}

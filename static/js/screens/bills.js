/**
 * Screen 6: Recharge & Bill Pay
 */
import { iconSvg } from '../icons.js';
import { escapeHtml, formatINR, showToast } from '../ui.js';

export function createBillsScreen(ctx) {
  const categories = ['Mobile', 'DTH', 'Electricity', 'Gas', 'FASTag', 'Broadband', 'Water', 'Credit Card'];

  function renderBills(host) {
    const state = ctx.state;
    const activeCat = state.flow.billCategory;

    host.innerHTML = `
      <div class="top-bar">
        <button class="icon-btn" id="bills-back-btn" aria-label="Back">${iconSvg('back', 20)}</button>
        <h2 class="top-bar-title">Recharge &amp; Bill Pay</h2>
        <div style="width:44px;"></div>
      </div>
      <div class="px">
        <div class="cat-grid">
          ${categories.map((c) => `<button class="cat-tile ${c === activeCat ? 'active' : ''}" data-bill-cat="${c}"><span>${c}</span></button>`).join('')}
        </div>

        ${activeCat === 'Mobile' ? `
          <div class="card mt-16">
            <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:10px;">Prepaid Mobile Recharge</div>
            <div style="display:grid; grid-template-columns:1.3fr 1fr; gap:10px;">
              <div class="field-group" style="margin-bottom:0;">
                <label class="field-label">Mobile Number</label>
                <input class="input" id="mob-num-inp" value="${escapeHtml(state.flow.mobileNumber)}" maxlength="10" />
              </div>
              <div class="field-group" style="margin-bottom:0;">
                <label class="field-label">Operator</label>
                <select class="input" id="mob-op-sel">
                  ${['Jio Prepaid', 'Airtel', 'Vi', 'BSNL'].map((op) => `<option ${op === state.flow.mobileOperator ? 'selected' : ''}>${op}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="section-title-row" style="margin-left:0; margin-right:0;"><h3 class="section-title">Recommended Plans</h3></div>
          ${state.rechargePlans.map((p) => `
            <div class="card mb-12 flex-between" style="cursor:pointer;" data-plan-price="${p.price}" data-plan-val="${p.validity}">
              <div>
                <div class="flex-gap-8">
                  <strong style="font-size:17px; color:var(--kotak-blue);">₹${p.price}</strong>
                  <span style="font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; background:var(--kotak-red-soft); color:var(--kotak-red);">${p.tag}</span>
                </div>
                <div style="font-size:13px; font-weight:600; margin-top:4px;">${p.data} &bull; Validity: ${p.validity}</div>
                <div style="font-size:12px; color:var(--text-muted);">${p.desc}</div>
              </div>
              <button class="btn btn-primary btn-sm">Select</button>
            </div>
          `).join('')}
        ` : `
          <div class="card mt-16">
            <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:8px;">Pay ${activeCat} Bill</div>
            <div class="field-group"><label class="field-label">Consumer / Account ID</label><input class="input" id="custom-biller-id" placeholder="Enter ${activeCat} consumer number" /></div>
            <div class="field-group"><label class="field-label">Bill Amount (₹)</label><input class="input" id="custom-biller-amt" type="number" placeholder="1000" /></div>
            <button class="btn btn-primary btn-block" id="custom-bill-pay-btn">Proceed to Pay</button>
          </div>
        `}

        <div class="section-title-row" style="margin-left:0; margin-right:0;"><h3 class="section-title">Saved Billers &amp; Due Reminders</h3></div>
        ${state.billers.map((b) => `
          <div class="card mb-12 flex-between">
            <div>
              <div style="font-size:14px; font-weight:700;">${escapeHtml(b.name)}</div>
              <div style="font-size:12px; color:var(--text-muted);">${b.category} &bull; ${b.consumerNo}</div>
              <div style="font-size:11.5px; font-weight:600; color:var(--color-warning); margin-top:3px;">Due: ${b.dueDate}</div>
            </div>
            <button class="btn btn-soft btn-sm" data-saved-biller="${b.id}">Pay ${formatINR(b.dueAmt, false)}</button>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('bills-back-btn').onclick = ctx.router.goBack;
    host.querySelectorAll('[data-bill-cat]').forEach((btn) => {
      btn.onclick = () => { state.flow.billCategory = btn.dataset.billCat; ctx.router.renderCurrent(); };
    });

    const mobInp = document.getElementById('mob-num-inp');
    if (mobInp) mobInp.oninput = (e) => { state.flow.mobileNumber = e.target.value; };
    const opSel = document.getElementById('mob-op-sel');
    if (opSel) opSel.onchange = (e) => { state.flow.mobileOperator = e.target.value; };

    host.querySelectorAll('[data-plan-price]').forEach((card) => {
      card.onclick = () => {
        const num = (state.flow.mobileNumber || '').trim();
        if (!/^\d{10}$/.test(num)) { showToast('Enter a valid 10-digit mobile number', 'error'); return; }
        state.flow.payee = {
          name: `${state.flow.mobileOperator} (${num})`,
          upi: 'recharge@bharatbillpay',
          subtitle: `Plan ₹${card.dataset.planPrice} • ${card.dataset.planVal}`,
          billCategory: 'Mobile Recharge'
        };
        state.flow.amount = card.dataset.planPrice;
        state.flow.note = `Mobile recharge ${num}`;
        ctx.resetUpiPin();
        ctx.router.navigate('pin');
      };
    });

    const customBtn = document.getElementById('custom-bill-pay-btn');
    if (customBtn) {
      customBtn.onclick = () => {
        const cid = (document.getElementById('custom-biller-id').value || '').trim();
        const amt = parseFloat(document.getElementById('custom-biller-amt').value);
        if (cid.length < 4) { showToast('Enter a valid consumer ID', 'error'); return; }
        if (isNaN(amt) || amt <= 0) { showToast('Enter a valid bill amount', 'error'); return; }
        state.flow.payee = {
          name: `${activeCat} Biller (${cid})`,
          upi: cid + '@bharatbillpay',
          subtitle: `${activeCat} • ${cid}`,
          billCategory: activeCat
        };
        state.flow.amount = String(amt);
        state.flow.note = `${activeCat} Bill`;
        ctx.resetUpiPin();
        ctx.router.navigate('pin');
      };
    }

    host.querySelectorAll('[data-saved-biller]').forEach((btn) => {
      btn.onclick = () => {
        const b = state.billers.find((x) => x.id === btn.dataset.savedBiller);
        if (!b) return;
        state.flow.payee = {
          name: b.name,
          upi: b.consumerNo + '@bharatbillpay',
          subtitle: `${b.category} • ${b.consumerNo}`,
          billCategory: b.category
        };
        state.flow.amount = String(b.dueAmt);
        state.flow.note = `${b.category} bill`;
        ctx.resetUpiPin();
        ctx.router.navigate('pin');
      };
    });
  }

  return { renderBills };
}

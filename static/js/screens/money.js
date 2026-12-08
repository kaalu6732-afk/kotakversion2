/**
 * Screen 9: Money (Banking Hub, Insights Charts, FD & EMI Calculators)
 */
import { api } from '../api.js';
import { escapeHtml, formatINR, showToast } from '../ui.js';

export function createMoneyScreen(ctx) {
  function renderMoney(host) {
    const state = ctx.state;
    const P = state.flow.fdAmount;
    const nMonths = state.flow.fdMonths;
    const fdMaturity = Math.round(P * Math.pow(1 + 0.074 / 4, 4 * (nMonths / 12)));

    const L = state.flow.emiLoanAmt;
    const mr = (state.flow.emiRate / 12) / 100;
    const emiN = state.flow.emiMonths;
    const emiVal = Math.round((L * mr * Math.pow(1 + mr, emiN)) / (Math.pow(1 + mr, emiN) - 1));

    host.innerHTML = `
      <div class="top-bar">
        <h2 class="top-bar-title">Money &amp; Wealth</h2>
        <span style="font-size:12px; color:var(--text-muted); font-weight:600;">${escapeHtml(state.user.crn)}</span>
      </div>
      <div class="px">
        <div class="card">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:10px;">Accounts Overview</div>
          ${state.accounts.map((a) => `
            <div style="padding:10px 0; border-bottom:1px solid var(--divider);" class="flex-between">
              <div><div style="font-weight:600; font-size:13.5px;">${escapeHtml(a.name)}</div><div style="font-size:11.5px; color:var(--text-muted);">${a.masked} &bull; ${a.ifsc}</div></div>
              <div style="font-weight:700; color:var(--kotak-blue);">${formatINR(a.balance)}</div>
            </div>
          `).join('')}
          <div class="flex-between mt-12" style="font-size:13px;">
            <span style="color:var(--text-secondary);">Total Relationship Value</span>
            <strong style="color:var(--color-credit); font-size:15px;">
              ${formatINR(state.accounts.reduce((s, a) => s + a.balance, 0) + state.fds.reduce((s, f) => s + f.principal, 0))}
            </strong>
          </div>
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:12px;">Spending Insights (This Month)</div>
          <div style="display:flex; align-items:center; gap:16px;">
            <svg width="110" height="110" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--bg-input)" stroke-width="5"/>
              <circle cx="18" cy="18" r="14" fill="none" stroke="#ED1C24" stroke-width="5" stroke-dasharray="42 58" stroke-dashoffset="25"/>
              <circle cx="18" cy="18" r="14" fill="none" stroke="#003874" stroke-width="5" stroke-dasharray="33 67" stroke-dashoffset="-17"/>
              <circle cx="18" cy="18" r="14" fill="none" stroke="#0F9D58" stroke-width="5" stroke-dasharray="25 75" stroke-dashoffset="-50"/>
            </svg>
            <div style="font-size:12.5px; display:flex; flex-direction:column; gap:6px; flex:1;">
              <div class="flex-between"><span><span style="color:#ED1C24;">●</span> Shopping &amp; Food</span><strong>42%</strong></div>
              <div class="flex-between"><span><span style="color:#003874;">●</span> Bills &amp; Utilities</span><strong>33%</strong></div>
              <div class="flex-between"><span><span style="color:#0F9D58;">●</span> Transfers</span><strong>25%</strong></div>
            </div>
          </div>
          <div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--divider);">
            <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">Monthly Spend Trend (₹k)</div>
            <svg width="100%" height="84" viewBox="0 0 280 84">
              ${[{ m: 'Jul', h: 38 }, { m: 'Aug', h: 52 }, { m: 'Sep', h: 44 }, { m: 'Oct', h: 62 }, { m: 'Nov', h: 48 }, { m: 'Dec', h: 32, active: true }]
                .map((b, i) => `<rect x="${i * 46 + 10}" y="${64 - b.h}" width="24" height="${b.h}" rx="5" fill="${b.active ? '#ED1C24' : '#003874'}" opacity="${b.active ? '1' : '0.75'}"/><text x="${i * 46 + 22}" y="79" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.65">${b.m}</text>`).join('')}
            </svg>
          </div>
        </div>

        <div class="card mt-16">
          <div class="flex-between mb-12">
            <div style="font-size:14px; font-weight:700; color:var(--kotak-blue);">Fixed Deposit (7.40% p.a.)</div>
            <span style="font-size:12px; font-weight:700; color:var(--color-credit);">Active FDs: ${state.fds.length}</span>
          </div>
          <div class="flex-between" style="font-size:12.5px;"><span>Deposit Amount</span><strong id="fd-amt-lbl">${formatINR(P, false)}</strong></div>
          <input type="range" class="styled-range" id="fd-amt-rng" min="10000" max="200000" step="5000" value="${P}" />
          <div class="flex-between mt-8" style="font-size:12.5px;"><span>Tenure</span><strong id="fd-mo-lbl">${nMonths} Months</strong></div>
          <input type="range" class="styled-range" id="fd-mo-rng" min="6" max="60" step="3" value="${nMonths}" />
          <div class="flex-between mt-12" style="padding:10px 12px; background:var(--bg-input); border-radius:10px;">
            <span style="font-size:12.5px;">Estimated Maturity</span>
            <strong id="fd-mat-lbl" style="font-size:16px; color:var(--kotak-blue);">${formatINR(fdMaturity, false)}</strong>
          </div>
          <button class="btn btn-primary btn-block mt-12" id="open-fd-btn">Open Instant FD</button>
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:10px;">Loans &amp; EMI Calculator</div>
          <div class="flex-between" style="font-size:12.5px;"><span>Loan Amount</span><strong id="emi-amt-lbl">${formatINR(L, false)}</strong></div>
          <input type="range" class="styled-range" id="emi-amt-rng" min="50000" max="1500000" step="25000" value="${L}" />
          <div class="flex-between mt-8" style="font-size:12.5px;"><span>Tenure</span><strong id="emi-mo-lbl">${emiN} Months @ ${state.flow.emiRate}%</strong></div>
          <input type="range" class="styled-range" id="emi-mo-rng" min="6" max="60" step="6" value="${emiN}" />
          <div class="flex-between mt-12" style="padding:10px 12px; background:var(--kotak-blue-soft); border-radius:10px;">
            <span style="font-size:12.5px;">Monthly EMI</span>
            <strong id="emi-val-lbl" style="font-size:17px; color:var(--kotak-blue);">${formatINR(emiVal, false)}/mo</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;" class="mt-16">
          <div class="card" id="mf-card" style="cursor:pointer;">
            <div style="font-size:11px; font-weight:700; color:var(--color-credit);">MUTUAL FUNDS</div>
            <div style="font-size:14px; font-weight:700; margin:4px 0;">Kotak Flexicap</div>
            <div style="font-size:12px; color:var(--text-muted);">18.4% 3Y CAGR</div>
          </div>
          <div class="card" id="ins-card" style="cursor:pointer;">
            <div style="font-size:11px; font-weight:700; color:var(--kotak-red);">INSURANCE</div>
            <div style="font-size:14px; font-weight:700; margin:4px 0;">₹1 Cr Term Plan</div>
            <div style="font-size:12px; color:var(--text-muted);">From ₹540/month</div>
          </div>
        </div>
      </div>
    `;

    const refreshFd = () => {
      const a = state.flow.fdAmount;
      const m = state.flow.fdMonths;
      const mat = Math.round(a * Math.pow(1 + 0.074 / 4, 4 * (m / 12)));
      document.getElementById('fd-amt-lbl').textContent = formatINR(a, false);
      document.getElementById('fd-mo-lbl').textContent = m + ' Months';
      document.getElementById('fd-mat-lbl').textContent = formatINR(mat, false);
    };
    document.getElementById('fd-amt-rng').oninput = (e) => { state.flow.fdAmount = Number(e.target.value); refreshFd(); };
    document.getElementById('fd-mo-rng').oninput = (e) => { state.flow.fdMonths = Number(e.target.value); refreshFd(); };

    const refreshEmi = () => {
      const a = state.flow.emiLoanAmt;
      const m = state.flow.emiMonths;
      const r = (state.flow.emiRate / 12) / 100;
      const emi = Math.round((a * r * Math.pow(1 + r, m)) / (Math.pow(1 + r, m) - 1));
      document.getElementById('emi-amt-lbl').textContent = formatINR(a, false);
      document.getElementById('emi-mo-lbl').textContent = `${m} Months @ ${state.flow.emiRate}%`;
      document.getElementById('emi-val-lbl').textContent = formatINR(emi, false) + '/mo';
    };
    document.getElementById('emi-amt-rng').oninput = (e) => { state.flow.emiLoanAmt = Number(e.target.value); refreshEmi(); };
    document.getElementById('emi-mo-rng').oninput = (e) => { state.flow.emiMonths = Number(e.target.value); refreshEmi(); };

    document.getElementById('open-fd-btn').onclick = async () => {
      try {
        const res = await api.createFd(state.flow.fdAmount, state.flow.fdMonths);
        ctx.hydrateState(res.state);
        showToast(`FD of ${formatINR(state.flow.fdAmount, false)} opened!`, 'success');
        ctx.router.renderCurrent();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    document.getElementById('mf-card').onclick = () => showToast('Kotak Mutual Funds SIP starts at ₹500/mo', 'info');
    document.getElementById('ins-card').onclick = () => showToast('Kotak Life Term Cover quote ready', 'info');
  }

  return { renderMoney };
}

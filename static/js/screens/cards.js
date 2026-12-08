/**
 * Screen 8: Cards (Credit & Debit visuals, CVV reveal, block toggle, spend limits, rewards, bill pay)
 */
import { api } from '../api.js';
import { closeSheet, escapeHtml, formatINR, openSheet, showToast } from '../ui.js';

export function createCardsScreen(ctx) {
  let showSecrets = false;

  function renderCards(host) {
    const state = ctx.state;
    const idx = state.flow.selectedCardIdx;
    const card = state.cards[idx];

    host.innerHTML = `
      <div class="top-bar">
        <h2 class="top-bar-title">My Cards</h2>
        <button class="link-btn" id="redeem-pts-btn" style="font-size:12.5px; font-weight:700;">
          ${card.rewardPoints.toLocaleString()} pts &bull; Redeem
        </button>
      </div>
      <div class="px">
        <div class="seg-tabs mb-12">
          ${state.cards.map((c, i) => `<button class="seg-tab ${i === idx ? 'active' : ''}" data-card-tab="${i}">${c.kind === 'credit' ? 'Credit Card' : 'Debit Card'}</button>`).join('')}
        </div>

        <div class="bank-card-visual ${card.kind === 'credit' ? 'bank-card-credit' : 'bank-card-debit'} ${card.blocked ? 'blocked' : ''}">
          <div class="flex-between">
            <span style="font-size:13px; font-weight:700; opacity:0.95;">${escapeHtml(card.name)}</span>
            <span style="font-family:var(--font-display); font-weight:800; font-size:16px;">${card.network}</span>
          </div>
          <div style="font-family:var(--font-display); font-size:18px; letter-spacing:1.4px; font-weight:600;">
            ${showSecrets ? card.fullNumber : card.masked}
          </div>
          <div class="flex-between" style="font-size:12px;">
            <div><div style="opacity:0.7; font-size:10px;">CARD HOLDER</div><strong>${escapeHtml(state.user.name.toUpperCase())}</strong></div>
            <div><div style="opacity:0.7; font-size:10px;">VALID THRU</div><strong>${card.expiry}</strong></div>
            <div><div style="opacity:0.7; font-size:10px;">CVV</div><strong>${showSecrets ? card.cvv : '•••'}</strong></div>
            <div><div style="opacity:0.7; font-size:10px;">STATUS</div><strong>${card.blocked ? 'BLOCKED' : 'ACTIVE'}</strong></div>
          </div>
        </div>

        <div class="mt-8" style="text-align:right;">
          <button class="link-btn" id="toggle-secrets-btn" style="font-size:12.5px;">${showSecrets ? 'Hide Card Number & CVV' : 'View Card Number & CVV'}</button>
        </div>

        ${card.kind === 'credit' ? `
          <div class="card mt-8 flex-between">
            <div>
              <div style="font-size:12px; color:var(--text-muted);">Current Bill Outstanding</div>
              <div style="font-size:20px; font-weight:700; color:var(--kotak-blue);">${formatINR(card.outstanding)}</div>
              <div style="font-size:11.5px; color:var(--color-warning); font-weight:600;">Due on ${card.dueDate}</div>
            </div>
            <button class="btn btn-primary btn-sm" id="pay-cc-bill-btn" ${card.outstanding <= 0 ? 'disabled' : ''}>Pay Card Bill</button>
          </div>
        ` : ''}

        <div class="card mt-12">
          <div class="flex-between" style="padding-bottom:12px; border-bottom:1px solid var(--divider);">
            <div><div style="font-weight:700; font-size:14px;">Temporary Block Card</div><div style="font-size:12px; color:var(--text-muted);">Instantly freeze/unfreeze card usage</div></div>
            <button class="switch ${card.blocked ? 'on' : ''}" id="block-card-switch" aria-label="Block card toggle"></button>
          </div>
          <div style="margin-top:14px;">
            <div style="font-weight:700; font-size:14px; margin-bottom:10px;">Manage Card Limits</div>
            ${['online', 'atm', 'contactless'].map((k) => `
              <div style="margin-bottom:10px;">
                <div class="flex-between" style="font-size:12.5px;">
                  <span style="text-transform:capitalize;">${k} Spend Limit</span>
                  <strong id="card-limit-val-${k}">${formatINR(card.limits[k], false)}</strong>
                </div>
                <input type="range" class="styled-range" data-limit-key="${k}" min="1000" max="${k === 'contactless' ? 10000 : 200000}" step="1000" value="${card.limits[k]}" />
              </div>
            `).join('')}
          </div>
        </div>

        <div class="section-title-row" style="margin-left:0; margin-right:0;"><h3 class="section-title">Recent Card Transactions</h3></div>
        <div class="card" style="padding:4px 16px;">
          ${card.txs.map((t) => `
            <div class="tx-item" style="cursor:default;">
              <div class="tx-meta"><div class="tx-title">${escapeHtml(t.title)}</div><div class="tx-sub">${t.time}</div></div>
              <div class="tx-amt amt-debit">-${formatINR(t.amount)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    host.querySelectorAll('[data-card-tab]').forEach((b) => {
      b.onclick = () => { state.flow.selectedCardIdx = Number(b.dataset.cardTab); showSecrets = false; ctx.router.renderCurrent(); };
    });
    document.getElementById('toggle-secrets-btn').onclick = () => { showSecrets = !showSecrets; ctx.router.renderCurrent(); };

    document.getElementById('block-card-switch').onclick = async () => {
      const res = await api.updateCard({ idx, blocked: !card.blocked });
      ctx.hydrateState(res.state);
      showToast(res.state.cards[idx].blocked ? 'Card temporarily blocked' : 'Card unblocked & active', res.state.cards[idx].blocked ? 'error' : 'success');
      ctx.router.renderCurrent();
    };

    host.querySelectorAll('[data-limit-key]').forEach((inp) => {
      inp.oninput = () => {
        const k = inp.dataset.limitKey;
        const val = Number(inp.value);
        card.limits[k] = val;
        document.getElementById('card-limit-val-' + k).textContent = formatINR(val, false);
      };
      inp.onchange = async () => {
        const res = await api.updateCard({ idx, limits: { [inp.dataset.limitKey]: Number(inp.value) } });
        ctx.hydrateState(res.state);
      };
    });

    const payCc = document.getElementById('pay-cc-bill-btn');
    if (payCc) {
      payCc.onclick = () => {
        state.flow.payee = { name: card.name, upi: 'kotakcards@billpay', subtitle: card.masked, creditCardId: card.id, billCategory: 'Credit Card' };
        state.flow.amount = String(card.outstanding);
        state.flow.note = 'Credit card bill payment';
        ctx.router.navigate('amount');
      };
    }

    document.getElementById('redeem-pts-btn').onclick = () => {
      openSheet(`
        <h3 style="margin:0 0 8px; color:var(--kotak-blue);">Redeem Reward Points</h3>
        <p style="margin:0 0 14px; font-size:13px; color:var(--text-secondary);">Available: <strong>${card.rewardPoints.toLocaleString()} points</strong></p>
        <button class="btn btn-primary btn-block" id="confirm-redeem-btn" ${card.rewardPoints < 1000 ? 'disabled' : ''}>
          Redeem 1,000 pts for ₹250 Credit
        </button>
      `);
      document.getElementById('confirm-redeem-btn').onclick = async () => {
        const res = await api.updateCard({ idx, redeemPoints: true });
        ctx.hydrateState(res.state);
        closeSheet();
        showToast('Redeemed 1,000 pts for ₹250 credit!', 'success');
        ctx.router.renderCurrent();
      };
    };
  }

  return { renderCards };
}

/**
 * Screen 2: Home Dashboard
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, escapeHtml, formatINR, getInitials, openSheet, showToast, t } from '../ui.js';

export function createHomeScreen(ctx, renderTxRowHtml, bindTxClicks) {
  function openNotificationsSheet() {
    openSheet(`
      <div class="flex-between mb-12">
        <h3 style="margin:0; color:var(--kotak-blue);">Notifications</h3>
        <button class="link-btn" id="mark-notifs-read">Mark all read</button>
      </div>
      ${ctx.state.notifications.map((n) => `
        <div style="padding:10px 0; border-bottom:1px solid var(--divider); display:flex; gap:10px; align-items:flex-start;">
          <span style="width:8px;height:8px;border-radius:50%;margin-top:6px;background:${n.unread ? 'var(--kotak-red)' : 'var(--border-color)'};flex-shrink:0;"></span>
          <div>
            <div style="font-size:13.5px; font-weight:600;">${escapeHtml(n.title)}</div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${escapeHtml(n.sub)}</div>
          </div>
        </div>
      `).join('')}
    `);
    document.getElementById('mark-notifs-read').onclick = async () => {
      const res = await api.updateProfile({ markNotificationsRead: true });
      ctx.hydrateState(res.state);
      closeSheet();
      showToast('All notifications marked as read', 'info');
      ctx.router.renderCurrent();
    };
  }

  function checkBalanceSkeleton() {
    openSheet(`
      <h3 style="margin:0 0 12px; color:var(--kotak-blue);">Fetching Account Balances...</h3>
      <div class="skeleton" style="height:56px; margin-bottom:10px;"></div>
      <div class="skeleton" style="height:56px;"></div>
    `);
    setTimeout(() => {
      openSheet(`
        <h3 style="margin:0 0 14px; color:var(--kotak-blue);">Available Balances</h3>
        ${ctx.state.accounts.map((a) => `
          <div class="card mb-12" style="padding:14px;">
            <div style="font-size:12px; color:var(--text-secondary);">${escapeHtml(a.name)}</div>
            <div style="font-size:11px; color:var(--text-muted); margin:2px 0 6px;">${a.masked} &bull; ${a.ifsc}</div>
            <div style="font-size:22px; font-weight:700; color:var(--kotak-blue);">${formatINR(a.balance)}</div>
          </div>
        `).join('')}
        <button class="btn btn-primary btn-block" id="close-bal-sheet">Done</button>
      `);
      document.getElementById('close-bal-sheet').onclick = closeSheet;
    }, 420);
  }

  function openMoreActionsSheet() {
    openSheet(`
      <h3 style="margin:0 0 14px; color:var(--kotak-blue);">All Services</h3>
      <div class="quick-grid">
        <button class="quick-tile" data-more-nav="request"><div class="quick-icon">${iconSvg('request', 20)}</div><span>Request Money</span></button>
        <button class="quick-tile" data-more-nav="history"><div class="quick-icon">${iconSvg('bill', 20)}</div><span>History</span></button>
        <button class="quick-tile" data-more-bill="FASTag"><div class="quick-icon">${iconSvg('bank', 20)}</div><span>FASTag</span></button>
        <button class="quick-tile" data-more-nav="money"><div class="quick-icon">${iconSvg('shield', 20)}</div><span>FD / Loans</span></button>
      </div>
    `);
    document.querySelectorAll('[data-more-nav]').forEach((el) => {
      el.onclick = () => { closeSheet(); ctx.router.navigate(el.dataset.moreNav); };
    });
    document.querySelectorAll('[data-more-bill]').forEach((el) => {
      el.onclick = () => {
        closeSheet();
        ctx.state.flow.billCategory = el.dataset.moreBill;
        ctx.router.navigate('bills');
      };
    });
  }

  function renderHome(host) {
    const state = ctx.state;
    const primaryAcc = state.accounts[0];
    const recentTxs = state.transactions.slice(0, 4);
    const hasUnread = state.notifications.some((n) => n.unread);
    const totalPts = state.cards.reduce((sum, c) => sum + c.rewardPoints, 0);

    host.innerHTML = `
      <div class="home-hero">
        <div class="flex-between">
          <div class="flex-gap-12">
            <button id="home-avatar-btn" class="avatar" style="background:var(--kotak-red); border:2px solid rgba(255,255,255,0.45); cursor:pointer;">
              ${state.user.initials}
            </button>
            <div>
              <div style="font-size:12px; opacity:0.82;">${t(state, 'greeting')}</div>
              <div style="font-family:var(--font-display); font-size:16px; font-weight:700;">${escapeHtml(state.user.name)}</div>
            </div>
          </div>
          <div class="flex-gap-8">
            <button class="icon-btn" id="home-theme-btn" style="background:rgba(255,255,255,0.14); color:#fff; box-shadow:none;" aria-label="Toggle theme">
              ${iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 18)}
            </button>
            <button class="icon-btn" id="home-notif-btn" style="background:rgba(255,255,255,0.14); color:#fff; box-shadow:none;" aria-label="Notifications">
              ${iconSvg('bell', 18)}
              ${hasUnread ? '<span class="badge-dot"></span>' : ''}
            </button>
            <button class="icon-btn" id="home-scan-btn" style="background:rgba(255,255,255,0.14); color:#fff; box-shadow:none;" aria-label="Scan QR">
              ${iconSvg('qr', 18)}
            </button>
          </div>
        </div>

        <div class="balance-card" id="home-bal-card" style="cursor:pointer;">
          <div class="flex-between">
            <span style="font-size:12px; opacity:0.86; font-weight:500;">${escapeHtml(primaryAcc.name)} &bull; ${primaryAcc.masked}</span>
            <span style="font-size:11px; background:rgba(255,255,255,0.18); padding:3px 9px; border-radius:999px; font-weight:600;">
              UPI: ${escapeHtml(state.user.primaryUpi)}
            </span>
          </div>
          <div class="balance-amount">${state.balanceVisible ? formatINR(primaryAcc.balance) : '₹ ••••••'}</div>
          <div class="flex-between" style="font-size:12px; opacity:0.9;">
            <span class="flex-gap-8">${iconSvg('eye', 15)} ${state.balanceVisible ? t(state, 'hide_balance') : t(state, 'tap_balance')}</span>
            <span style="font-weight:600; color:#93C5FD;" id="home-all-accounts">All Accounts &rsaquo;</span>
          </div>
        </div>
      </div>

      <div class="section-title-row">
        <h3 class="section-title">${t(state, 'quick_actions')}</h3>
        <button class="link-btn" id="home-req-money">Request Money</button>
      </div>
      <div class="px">
        <div class="card" style="padding:12px 8px;">
          <div class="quick-grid">
            <button class="quick-tile" data-q-nav="scan"><div class="quick-icon red">${iconSvg('qr', 22)}</div><span>Scan &amp; Pay</span></button>
            <button class="quick-tile" data-q-pay="contact"><div class="quick-icon">${iconSvg('user', 22)}</div><span>Pay to Contact</span></button>
            <button class="quick-tile" data-q-pay="upi"><div class="quick-icon">${iconSvg('at', 22)}</div><span>Pay to UPI ID</span></button>
            <button class="quick-tile" data-q-pay="bank"><div class="quick-icon">${iconSvg('bank', 22)}</div><span>Bank Transfer</span></button>
            <button class="quick-tile" data-q-bill="Mobile"><div class="quick-icon">${iconSvg('phone', 22)}</div><span>Mobile Recharge</span></button>
            <button class="quick-tile" data-q-bill="Electricity"><div class="quick-icon">${iconSvg('bill', 22)}</div><span>Bill Pay</span></button>
            <button class="quick-tile" id="home-check-bal"><div class="quick-icon">${iconSvg('eye', 22)}</div><span>Check Balance</span></button>
            <button class="quick-tile" id="home-more-btn"><div class="quick-icon">${iconSvg('more', 22)}</div><span>More</span></button>
          </div>
        </div>
      </div>

      <div class="section-title-row">
        <h3 class="section-title">${t(state, 'people')}</h3>
        <button class="link-btn" id="home-people-all">See All</button>
      </div>
      <div class="people-row">
        ${state.contacts.map((c) => `
          <button class="person-pill" data-person-id="${c.id}">
            <div class="avatar" style="background:${c.color};">${getInitials(c.name)}</div>
            <span>${escapeHtml(c.name.split(' ')[0])}</span>
          </button>
        `).join('')}
      </div>

      <div class="px mt-12">
        <div class="card" id="home-rewards-banner" style="cursor:pointer; background:linear-gradient(120deg, #FFF5F5 0%, #FFE4E6 100%); border-color:#FECDD3; color:#881337; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; color:var(--kotak-red);">Kotak Rewards</div>
            <div style="font-size:14px; font-weight:700; margin-top:2px;">${totalPts.toLocaleString()} Reward Points Available</div>
            <div style="font-size:12px; opacity:0.85;">Redeem for vouchers or statement credit</div>
          </div>
          <button class="btn btn-primary btn-sm" style="flex-shrink:0;">Claim</button>
        </div>
      </div>

      <div class="section-title-row">
        <h3 class="section-title">${t(state, 'recent_tx')}</h3>
        <button class="link-btn" id="home-view-all-tx">${t(state, 'view_all')}</button>
      </div>
      <div class="px">
        <div class="card" style="padding:4px 16px;">
          ${recentTxs.map(renderTxRowHtml).join('')}
        </div>
      </div>

      <div class="section-title-row"><h3 class="section-title">${t(state, 'offers')}</h3></div>
      <div class="carousel">
        ${state.offers.map((o) => `
          <div class="offer-card" style="background:${o.bg};">
            <div style="font-size:15px; font-weight:700;">${escapeHtml(o.title)}</div>
            <div style="font-size:12px; opacity:0.9; margin-top:4px; line-height:1.35;">${escapeHtml(o.sub)}</div>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('home-avatar-btn').onclick = () => ctx.router.navigate('profile');
    document.getElementById('home-theme-btn').onclick = ctx.toggleTheme;
    document.getElementById('home-notif-btn').onclick = openNotificationsSheet;
    document.getElementById('home-scan-btn').onclick = () => ctx.router.navigate('scan');
    document.getElementById('home-bal-card').onclick = () => {
      state.balanceVisible = !state.balanceVisible;
      ctx.router.renderCurrent();
    };
    document.getElementById('home-all-accounts').onclick = (e) => { e.stopPropagation(); ctx.router.navigate('money'); };
    document.getElementById('home-req-money').onclick = () => ctx.router.navigate('request');
    document.getElementById('home-check-bal').onclick = checkBalanceSkeleton;
    document.getElementById('home-more-btn').onclick = openMoreActionsSheet;
    document.getElementById('home-people-all').onclick = () => { state.flow.payMode = 'contact'; ctx.router.navigate('pay'); };
    document.getElementById('home-rewards-banner').onclick = () => ctx.router.navigate('cards');
    document.getElementById('home-view-all-tx').onclick = () => ctx.router.navigate('history');

    host.querySelectorAll('[data-q-nav]').forEach((el) => {
      el.onclick = () => ctx.router.navigate(el.dataset.qNav);
    });
    host.querySelectorAll('[data-q-pay]').forEach((el) => {
      el.onclick = () => { state.flow.payMode = el.dataset.qPay; ctx.router.navigate('pay'); };
    });
    host.querySelectorAll('[data-q-bill]').forEach((el) => {
      el.onclick = () => { state.flow.billCategory = el.dataset.qBill; ctx.router.navigate('bills'); };
    });
    host.querySelectorAll('[data-person-id]').forEach((el) => {
      el.onclick = () => {
        const c = state.contacts.find((x) => x.id === el.dataset.personId);
        if (!c) return;
        state.flow.payee = { name: c.name, upi: c.upi, subtitle: `${c.phone} • ${c.upi}` };
        state.flow.amount = '';
        state.flow.note = '';
        ctx.router.navigate('amount');
      };
    });
    bindTxClicks(host);
  }

  return { renderHome };
}

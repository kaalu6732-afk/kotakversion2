/**
 * Screen 10: Menu & Settings Hub (Quick links to Pay, Request, Cards, History + Preferences)
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, escapeHtml, formatINR, openSheet, showToast, t } from '../ui.js';

export function createProfileScreen(ctx) {
  function openAddUpiSheet() {
    openSheet(`
      <h3 style="margin:0 0 10px;">Create UPI ID</h3>
      <div class="field-group"><label class="field-label">Handle prefix</label><input class="input" id="new-upi-prefix" placeholder="e.g. aarav.pay" /></div>
      <button class="btn btn-primary btn-block" id="save-new-upi-btn">Add @kotakbank UPI ID</button>
    `);
    document.getElementById('save-new-upi-btn').onclick = async () => {
      const prefix = (document.getElementById('new-upi-prefix').value || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,}$/.test(prefix)) { showToast('Use at least 3 alphanumeric characters', 'error'); return; }
      const full = prefix + '@kotakbank';
      const res = await api.updateProfile({ primaryUpi: full });
      ctx.hydrateState(res.state);
      closeSheet();
      showToast('Added ' + full, 'success');
      ctx.router.renderCurrent();
    };
  }

  function openChangeMpinSheet() {
    openSheet(`
      <h3 style="margin:0 0 10px;">Change MPIN</h3>
      <div class="field-group"><label class="field-label">New 6-Digit MPIN</label><input class="input" id="chg-mpin-inp" maxlength="6" inputmode="numeric" placeholder="6 digits" /></div>
      <button class="btn btn-primary btn-block" id="apply-mpin-btn">Save MPIN</button>
    `);
    document.getElementById('apply-mpin-btn').onclick = async () => {
      const val = (document.getElementById('chg-mpin-inp').value || '').trim();
      try {
        await api.changeMpin(val);
        ctx.state.mpin = val;
        closeSheet();
        ctx.syncSideHints();
        showToast('MPIN changed to ' + val, 'success');
        ctx.router.renderCurrent();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  function renderProfile(host) {
    const state = ctx.state;
    const u = state.user;

    host.innerHTML = `
      <div class="top-bar">
        <h2 class="top-bar-title">${t(state, 'settings_title')}</h2>
        <button class="icon-btn" id="prof-theme-btn" aria-label="Toggle theme">${iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 18)}</button>
      </div>
      <div class="px">
        <div class="card flex-gap-12" id="menu-profile-card" style="cursor:pointer;">
          <div class="avatar avatar-lg" style="background:var(--kotak-red);">${u.initials}</div>
          <div style="flex:1; min-width:0;">
            <div style="font-size:16px; font-weight:700;">${escapeHtml(u.name)}</div>
            <div style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(u.phone)} &bull; CRN ${escapeHtml(u.crn)}</div>
            <div style="font-size:12px; color:var(--kotak-blue); font-weight:600; margin-top:2px;">${escapeHtml(u.primaryUpi)}</div>
          </div>
          <span style="color:var(--text-muted);">${iconSvg('chevron', 18)}</span>
        </div>

        <div class="card mt-12" style="padding:0; overflow:hidden;">
          <div class="activity-row" data-menu-nav="pay"><div class="activity-icon-box">${iconSvg('user', 18)}</div><span style="flex:1;font-size:14px;font-weight:600;">Pay Contact / UPI / Bank</span>${iconSvg('chevron', 18)}</div>
          <div class="activity-row" data-menu-nav="request"><div class="activity-icon-box">${iconSvg('request', 18)}</div><span style="flex:1;font-size:14px;font-weight:600;">Request Money</span>${iconSvg('chevron', 18)}</div>
          <div class="activity-row" data-menu-nav="bills"><div class="activity-icon-box">${iconSvg('rupee', 18)}</div><span style="flex:1;font-size:14px;font-weight:600;">Recharge &amp; Bill Pay</span>${iconSvg('chevron', 18)}</div>
          <div class="activity-row" data-menu-nav="cards"><div class="activity-icon-box">${iconSvg('checkbook', 18)}</div><span style="flex:1;font-size:14px;font-weight:600;">Credit &amp; Debit Cards</span>${iconSvg('chevron', 18)}</div>
          <div class="activity-row" data-menu-nav="history"><div class="activity-icon-box">${iconSvg('bill', 18)}</div><span style="flex:1;font-size:14px;font-weight:600;">Transactions &amp; Statements</span>${iconSvg('chevron', 18)}</div>
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; margin-bottom:8px;">Manage UPI IDs</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
            ${u.upiIds.map((id) => `<button class="chip ${id === u.primaryUpi ? 'active' : ''}" data-pick-upi="${escapeHtml(id)}">${escapeHtml(id)} ${id === u.primaryUpi ? '✓' : ''}</button>`).join('')}
          </div>
          <button class="btn btn-outline btn-sm btn-block" id="add-upi-btn">+ Create Custom UPI ID</button>
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; margin-bottom:10px;">Security &amp; Preferences</div>

          <div class="flex-between" id="open-chg-mpin" style="padding:10px 0; border-bottom:1px solid var(--divider); cursor:pointer;">
            <div><div style="font-size:14px; font-weight:600;">Change Login MPIN</div><div style="font-size:12px; color:var(--text-muted);">Current MPIN: ${state.mpin}</div></div>
            ${iconSvg('chevron', 18)}
          </div>

          <div style="padding:12px 0; border-bottom:1px solid var(--divider);">
            <div class="flex-between" style="font-size:14px; font-weight:600;">
              <span>Daily UPI Transaction Limit</span>
              <strong id="daily-limit-lbl" style="color:var(--kotak-blue);">${formatINR(state.dailyLimit, false)}</strong>
            </div>
            <input type="range" class="styled-range mt-8" id="daily-limit-rng" min="5000" max="100000" step="5000" value="${state.dailyLimit}" />
          </div>

          <div class="flex-between" style="padding:10px 0; border-bottom:1px solid var(--divider);">
            <div><div style="font-size:14px; font-weight:600;">Dark Mode</div><div style="font-size:12px; color:var(--text-muted);">Switch light / dark theme</div></div>
            <button class="switch ${state.theme === 'dark' ? 'on' : ''}" id="prof-dark-switch"></button>
          </div>

          <div class="flex-between" style="padding:10px 0; border-bottom:1px solid var(--divider);">
            <div><div style="font-size:14px; font-weight:600;">Language / भाषा</div><div style="font-size:12px; color:var(--text-muted);">English or Hindi UI labels</div></div>
            <div class="seg-tabs" style="width:140px;">
              <button class="seg-tab ${state.language === 'en' ? 'active' : ''}" data-lang="en" style="min-height:34px;font-size:12px;">EN</button>
              <button class="seg-tab ${state.language === 'hi' ? 'active' : ''}" data-lang="hi" style="min-height:34px;font-size:12px;">हिन्दी</button>
            </div>
          </div>

          <div class="flex-between" style="padding:10px 0; border-bottom:1px solid var(--divider);">
            <div><div style="font-size:14px; font-weight:600;">Inactivity Auto-Lock</div><div style="font-size:12px; color:var(--text-muted);">Auto-locks after ${state.autoLockSeconds}s idle</div></div>
            <button class="btn btn-outline btn-sm" id="test-autolock-btn">Lock Now</button>
          </div>

          <div class="flex-between" id="open-studio-row" style="padding:10px 0; cursor:pointer;">
            <div><div style="font-size:14px; font-weight:600;">Statement &amp; Account Studio</div><div style="font-size:12px; color:var(--text-muted);">Customize name, A/c no, balance &amp; statements</div></div>
            ${iconSvg('chevron', 18)}
          </div>
        </div>

        <button class="btn btn-soft btn-block mt-16" id="logout-btn">Logout</button>
        <p style="text-align:center; font-size:11.5px; color:var(--text-muted); margin:16px 0 8px;">${t(state, 'demo_note')}</p>
      </div>
    `;

    document.getElementById('menu-profile-card').onclick = () => ctx.router.navigate('overview');
    host.querySelectorAll('[data-menu-nav]').forEach((r) => { r.onclick = () => ctx.router.navigate(r.dataset.menuNav); });
    document.getElementById('prof-theme-btn').onclick = ctx.toggleTheme;
    document.getElementById('prof-dark-switch').onclick = ctx.toggleTheme;
    document.getElementById('add-upi-btn').onclick = openAddUpiSheet;
    document.getElementById('open-chg-mpin').onclick = openChangeMpinSheet;
    document.getElementById('test-autolock-btn').onclick = () => document.getElementById('autolock-overlay').classList.remove('hidden');
    document.getElementById('open-studio-row').onclick = () => ctx.router.navigate('editor');
    document.getElementById('logout-btn').onclick = ctx.logout;

    host.querySelectorAll('[data-pick-upi]').forEach((b) => {
      b.onclick = async () => {
        const res = await api.updateProfile({ primaryUpi: b.dataset.pickUpi });
        ctx.hydrateState(res.state);
        showToast('Primary UPI updated', 'success');
        ctx.router.renderCurrent();
      };
    });

    const limitRng = document.getElementById('daily-limit-rng');
    limitRng.oninput = () => {
      state.dailyLimit = Number(limitRng.value);
      document.getElementById('daily-limit-lbl').textContent = formatINR(state.dailyLimit, false);
    };
    limitRng.onchange = async () => {
      const res = await api.updateProfile({ dailyLimit: Number(limitRng.value) });
      ctx.hydrateState(res.state);
    };

    host.querySelectorAll('[data-lang]').forEach((b) => {
      b.onclick = async () => {
        const res = await api.updateProfile({ language: b.dataset.lang });
        ctx.hydrateState(res.state);
        ctx.router.renderCurrent();
      };
    });
  }

  return { renderProfile };
}

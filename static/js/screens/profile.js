/**
 * Screen 10: Profile & Settings
 */
import { api } from '../api.js';
import { iconSvg } from '../icons.js';
import { closeSheet, escapeHtml, formatINR, openSheet, showToast, t } from '../ui.js';

export function createProfileScreen(ctx) {
  function openAddUpiSheet() {
    openSheet(`
      <h3 style="margin:0 0 10px; color:var(--kotak-blue);">Create UPI ID</h3>
      <div class="field-group"><label class="field-label">Handle prefix</label><input class="input" id="new-upi-prefix" placeholder="e.g. aarav.pay" /></div>
      <button class="btn btn-primary btn-block" id="save-new-upi-btn">Add @kotak UPI ID</button>
    `);
    document.getElementById('save-new-upi-btn').onclick = async () => {
      const prefix = (document.getElementById('new-upi-prefix').value || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,}$/.test(prefix)) { showToast('Use at least 3 alphanumeric characters', 'error'); return; }
      const full = prefix + '@kotak';
      const res = await api.updateProfile({ primaryUpi: full });
      ctx.hydrateState(res.state);
      closeSheet();
      showToast('Added ' + full, 'success');
      ctx.router.renderCurrent();
    };
  }

  function openChangeMpinSheet() {
    openSheet(`
      <h3 style="margin:0 0 10px; color:var(--kotak-blue);">Change MPIN</h3>
      <div class="field-group"><label class="field-label">New 4-Digit MPIN</label><input class="input" id="chg-mpin-inp" maxlength="4" inputmode="numeric" placeholder="4 digits" /></div>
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
        <div class="card flex-gap-12">
          <div class="avatar avatar-lg" style="background:var(--kotak-red);">${u.initials}</div>
          <div style="flex:1; min-width:0;">
            <div style="font-size:16px; font-weight:700;">${escapeHtml(u.name)}</div>
            <div style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(u.phone)} &bull; ${u.crn}</div>
            <div style="font-size:12px; color:var(--kotak-blue); font-weight:600; margin-top:2px;">${escapeHtml(u.primaryUpi)}</div>
          </div>
        </div>

        <div class="card mt-16">
          <div class="flex-between mb-12">
            <div style="font-size:14px; font-weight:700; color:var(--kotak-blue);">Linked Bank Accounts</div>
            <button class="link-btn" id="sync-acc-btn" style="font-size:12px;">Sync</button>
          </div>
          ${state.accounts.map((a) => `
            <div class="flex-between" style="padding:8px 0; border-bottom:1px solid var(--divider);">
              <div><div style="font-size:13.5px; font-weight:600;">${escapeHtml(a.name)}</div><div style="font-size:11.5px; color:var(--text-muted);">${a.masked} &bull; ${a.ifsc}</div></div>
              ${a.isPrimary ? '<span style="font-size:11px;font-weight:700;color:var(--color-credit);background:var(--color-credit-bg);padding:3px 8px;border-radius:999px;">Primary</span>' : ''}
            </div>
          `).join('')}
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:8px;">Manage UPI IDs</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
            ${u.upiIds.map((id) => `<button class="chip ${id === u.primaryUpi ? 'active' : ''}" data-pick-upi="${escapeHtml(id)}">${escapeHtml(id)} ${id === u.primaryUpi ? '✓' : ''}</button>`).join('')}
          </div>
          <button class="btn btn-outline btn-sm btn-block" id="add-upi-btn">+ Create Custom UPI ID</button>
        </div>

        <div class="card mt-16">
          <div style="font-size:14px; font-weight:700; color:var(--kotak-blue); margin-bottom:10px;">Security &amp; Preferences</div>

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
            <div><div style="font-size:14px; font-weight:600;">UPI &amp; Bill Notifications</div><div style="font-size:12px; color:var(--text-muted);">Instant alerts on credit/debit</div></div>
            <button class="switch ${u.notifPrefs.upiAlerts ? 'on' : ''}" id="prof-notif-switch"></button>
          </div>

          <div class="flex-between" style="padding:10px 0;">
            <div><div style="font-size:14px; font-weight:600;">Inactivity Auto-Lock</div><div style="font-size:12px; color:var(--text-muted);">Auto-locks after ${state.autoLockSeconds}s idle</div></div>
            <button class="btn btn-outline btn-sm" id="test-autolock-btn">Lock Now</button>
          </div>
        </div>

        <button class="btn btn-soft btn-block mt-16" id="logout-btn">Logout</button>
        <p style="text-align:center; font-size:11.5px; color:var(--text-muted); margin:16px 0 8px;">${t(state, 'demo_note')}</p>
      </div>
    `;

    document.getElementById('prof-theme-btn').onclick = ctx.toggleTheme;
    document.getElementById('prof-dark-switch').onclick = ctx.toggleTheme;
    document.getElementById('sync-acc-btn').onclick = () => showToast('All Kotak accounts synced via NPCI', 'info');
    document.getElementById('add-upi-btn').onclick = openAddUpiSheet;
    document.getElementById('open-chg-mpin').onclick = openChangeMpinSheet;
    document.getElementById('test-autolock-btn').onclick = () => document.getElementById('autolock-overlay').classList.remove('hidden');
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

    document.getElementById('prof-notif-switch').onclick = async () => {
      const res = await api.updateProfile({ upiAlerts: !u.notifPrefs.upiAlerts });
      ctx.hydrateState(res.state);
      ctx.router.renderCurrent();
    };
  }

  return { renderProfile };
}

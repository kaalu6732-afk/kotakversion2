/**
 * Screen 1: Login (4-digit MPIN keypad, biometric mock, forgot MPIN).
 */
import { api } from '../api.js';
import { iconSvg, renderWordmark } from '../icons.js';
import { closeSheet, escapeHtml, openSheet, showToast } from '../ui.js';

export function createAuthScreens(ctx) {
  let enteredMpin = '';

  async function pressMpinKey(val) {
    if (val === 'del') {
      enteredMpin = enteredMpin.slice(0, -1);
    } else if (enteredMpin.length < 4) {
      enteredMpin += val;
    }
    const dots = document.querySelectorAll('#login-dots .pin-dot');
    dots.forEach((d, idx) => d.classList.toggle('filled', idx < enteredMpin.length));

    if (enteredMpin.length === 4) {
      try {
        await api.login({ mpin: enteredMpin });
        enteredMpin = '';
        ctx.state.isAuthenticated = true;
        ctx.state.historyStack = [];
        ctx.resetInactivityTimer();
        showToast('Welcome back, ' + ctx.state.user.name.split(' ')[0], 'success');
        ctx.router.navigate('home', true);
      } catch (err) {
        const wrap = document.getElementById('login-dots');
        if (wrap) wrap.classList.add('shake');
        dots.forEach((d) => d.classList.add('error'));
        const errEl = document.getElementById('mpin-error');
        if (errEl) errEl.textContent = err.message;
        setTimeout(() => {
          enteredMpin = '';
          if (wrap) wrap.classList.remove('shake');
          dots.forEach((d) => d.classList.remove('filled', 'error'));
        }, 480);
      }
    }
  }

  function mockBiometricLogin() {
    openSheet(`
      <div style="text-align:center; padding: 12px 6px;">
        <div style="width:68px;height:68px;border-radius:50%;background:var(--kotak-red-soft);color:var(--kotak-red);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
          ${iconSvg('fingerprint', 36)}
        </div>
        <h3 style="margin:0 0 6px; color:var(--kotak-blue);">Biometric Authentication</h3>
        <p style="margin:0 0 18px; font-size:13px; color:var(--text-secondary);">Verifying fingerprint sensor (Demo)...</p>
        <div class="spinner" style="width:34px;height:34px;border-width:3px;"></div>
      </div>
    `);
    setTimeout(async () => {
      await api.login({ biometric: true });
      closeSheet();
      enteredMpin = '';
      ctx.state.isAuthenticated = true;
      ctx.state.historyStack = [];
      ctx.resetInactivityTimer();
      showToast('Authenticated with Biometrics', 'success');
      ctx.router.navigate('home', true);
    }, 800);
  }

  function showForgotMpin() {
    openSheet(`
      <h3 style="margin:0 0 8px; color:var(--kotak-blue);">Reset MPIN (Demo)</h3>
      <p style="margin:0 0 14px; font-size:13px; color:var(--text-secondary);">
        Set a new 4-digit MPIN (persisted in SQLite).
      </p>
      <div class="field-group">
        <label class="field-label">New 4-Digit MPIN</label>
        <input class="input" id="reset-mpin-inp" maxlength="4" inputmode="numeric" placeholder="e.g. 5678" />
      </div>
      <button class="btn btn-primary btn-block" id="confirm-reset-mpin-btn">Set New MPIN</button>
    `);
    document.getElementById('confirm-reset-mpin-btn').onclick = async () => {
      const val = (document.getElementById('reset-mpin-inp').value || '').trim();
      try {
        await api.changeMpin(val);
        ctx.state.mpin = val;
        enteredMpin = '';
        closeSheet();
        ctx.syncSideHints();
        showToast('MPIN updated to ' + val, 'success');
        ctx.router.renderCurrent();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  function renderLogin(host) {
    host.innerHTML = `
      <div style="padding: 28px 20px 20px; display:flex; flex-direction:column; min-height:100%; justify-content:space-between;">
        <div style="text-align:center;">
          <div style="display:flex; justify-content:center; margin-bottom:14px;">${renderWordmark(false)}</div>
          <h2 style="margin:6px 0 4px; font-family:var(--font-display); font-size:20px; color:var(--kotak-blue);">
            Namaste, ${escapeHtml(ctx.state.user.name.split(' ')[0])}
          </h2>
          <p style="margin:0; font-size:13px; color:var(--text-secondary);">Enter your 4-digit MPIN to access banking</p>
          <div style="margin-top:8px; display:inline-block; padding:4px 12px; border-radius:999px; background:var(--kotak-blue-soft); color:var(--kotak-blue); font-size:11.5px; font-weight:600;">
            Demo MPIN: ${escapeHtml(ctx.state.mpin)}
          </div>
          <div class="pin-dots" id="login-dots">
            ${[0, 1, 2, 3].map((i) => `<div class="pin-dot ${i < enteredMpin.length ? 'filled' : ''}"></div>`).join('')}
          </div>
          <div id="mpin-error" style="min-height:18px; font-size:12px; color:var(--color-debit); font-weight:600;"></div>
        </div>

        <div>
          <div class="keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="key-btn" data-mpin="${n}">${n}</button>`).join('')}
            <button class="key-btn key-action" id="forgot-mpin-btn">Forgot?</button>
            <button class="key-btn" data-mpin="0">0</button>
            <button class="key-btn key-action" data-mpin="del">⌫</button>
          </div>

          <div class="mt-16" style="display:flex; flex-direction:column; gap:8px; align-items:center;">
            <button class="btn btn-outline btn-block" style="max-width:300px;" id="bio-login-btn">
              <span style="color:var(--kotak-red); display:inline-flex;">${iconSvg('fingerprint', 20)}</span>
              Use Fingerprint / Biometric
            </button>
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll('[data-mpin]').forEach((btn) => {
      btn.onclick = () => pressMpinKey(btn.dataset.mpin);
    });
    document.getElementById('forgot-mpin-btn').onclick = showForgotMpin;
    document.getElementById('bio-login-btn').onclick = mockBiometricLogin;
  }

  return { renderLogin, pressMpinKey, resetEntered: () => { enteredMpin = ''; } };
}

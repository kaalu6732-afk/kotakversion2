/**
 * Screen 1: Video-matched Enter MPIN screen (6 dots, frameless keypad, Forgot MPIN, Biometric).
 */
import { api } from '../api.js';
import { iconSvg, renderWordmark } from '../icons.js';
import { closeSheet, escapeHtml, openSheet, showToast } from '../ui.js';

export function createAuthScreens(ctx) {
  let enteredMpin = '';

  async function pressMpinKey(val) {
    if (val === 'del') {
      enteredMpin = enteredMpin.slice(0, -1);
    } else if (enteredMpin.length < 6) {
      enteredMpin += val;
    }
    const dots = document.querySelectorAll('#login-dots .pin-dot');
    dots.forEach((d, idx) => d.classList.toggle('filled', idx < enteredMpin.length));

    if (enteredMpin.length === 6) {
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
        <h3 style="margin:0 0 6px;">Face ID / Fingerprint</h3>
        <p style="margin:0 0 18px; font-size:13px; color:var(--text-secondary);">Verifying biometric authentication...</p>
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
    }, 750);
  }

  function showForgotMpin() {
    openSheet(`
      <h3 style="margin:0 0 8px;">Reset MPIN (Demo)</h3>
      <p style="margin:0 0 14px; font-size:13px; color:var(--text-secondary);">Set a new 6-digit numeric MPIN.</p>
      <div class="field-group">
        <label class="field-label">New 6-Digit MPIN</label>
        <input class="input" id="reset-mpin-inp" maxlength="6" inputmode="numeric" placeholder="e.g. 654321" />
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
    const u = ctx.state.user;
    const maskedCrn = '•••••' + (u.crn || '1044').slice(-4);

    host.innerHTML = `
      <div style="background:var(--bg-card); min-height:100%; padding:32px 22px 18px; display:flex; flex-direction:column; justify-content:space-between;">
        <div style="text-align:center;">
          <h2 style="margin:12px 0 6px; font-family:var(--font-sans); font-size:21px; font-weight:700; color:var(--text-primary);">
            Enter MPIN
          </h2>
          <div style="font-size:12px; font-weight:600; letter-spacing:0.6px; color:var(--text-secondary);">
            ${escapeHtml((u.name || '').toUpperCase())}
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
            CRN ${maskedCrn} &bull; Demo: <strong>${escapeHtml(ctx.state.mpin)}</strong>
          </div>

          <div class="pin-dots" id="login-dots">
            ${[0, 1, 2, 3, 4, 5].map((i) => `<div class="pin-dot ${i < enteredMpin.length ? 'filled' : ''}"></div>`).join('')}
          </div>

          <button class="link-btn" id="forgot-mpin-btn" style="font-size:13.5px;">Forgot MPIN</button>
          <div id="mpin-error" style="min-height:18px; font-size:12px; color:var(--color-danger); font-weight:600; margin-top:4px;"></div>
        </div>

        <div>
          <div class="keypad-minimal">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="key-clean" data-mpin="${n}">${n}</button>`).join('')}
            <button class="key-clean key-sm" id="bio-login-btn" title="Biometric">${iconSvg('fingerprint', 24)}</button>
            <button class="key-clean" data-mpin="0">0</button>
            <button class="key-clean key-sm" data-mpin="del" aria-label="Backspace">⌫</button>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:24px; padding-top:8px;">
            ${renderWordmark(true)}
            <span style="font-size:10px; color:var(--text-muted); text-align:right; line-height:1.3; max-width:170px;">
              By proceeding, you agree to all T&amp;C, Privacy policy &amp; Security Tips
            </span>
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

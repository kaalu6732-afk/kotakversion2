/**
 * Application Bootstrap: hydrates state, registers video-matched routes & PWA SW.
 */
import { api } from './api.js';
import { createRouter } from './router.js';
import { closeSheet, showToast } from './ui.js';
import { createAuthScreens } from './screens/auth.js';
import { createHistoryScreen } from './screens/history.js';
import { createHomeScreen } from './screens/home.js';
import { createPayScreens } from './screens/pay.js';
import { createBillsScreen } from './screens/bills.js';
import { createCardsScreen } from './screens/cards.js';
import { createMoneyScreen } from './screens/money.js';
import { createProfileScreen } from './screens/profile.js';
import { createEditorScreen } from './screens/editor.js';

const APP_STATE = {
  isAuthenticated: false,
  balanceVisible: false,
  activeRoute: 'login',
  historyStack: [],
  navDirection: 'forward',
  mpin: '123456',
  language: 'en',
  theme: 'light',
  dailyLimit: 100000,
  spentToday: 6250,
  autoLockSeconds: 90,
  user: { name: 'Aarav Sharma', initials: 'AS', phone: '', email: '', crn: '538471044', primaryUpi: '', upiIds: [], notifPrefs: {} },
  accounts: [],
  contacts: [],
  transactions: [],
  requests: [],
  cards: [],
  billers: [],
  rechargePlans: [],
  fds: [],
  loans: [],
  offers: [],
  notifications: [],
  flow: {
    payMode: 'contact',
    payee: null,
    amount: '',
    note: '',
    selectedAccountId: 'acc_sav',
    simulateFailure: false,
    lastResult: null,
    scanTab: 'scan',
    torchOn: false,
    txFilter: 'All',
    txSearch: '',
    selectedCardIdx: 0,
    billCategory: 'Mobile',
    mobileNumber: '9820455192',
    mobileOperator: 'Jio Prepaid',
    fdAmount: 50000,
    fdMonths: 12,
    emiLoanAmt: 300000,
    emiRate: 10.5,
    emiMonths: 24,
  },
};

function hydrateState(serverState) {
  if (!serverState) return;
  Object.assign(APP_STATE, {
    mpin: serverState.mpin,
    language: serverState.language,
    theme: serverState.theme,
    dailyLimit: serverState.dailyLimit,
    spentToday: serverState.spentToday,
    autoLockSeconds: serverState.autoLockSeconds,
    user: serverState.user,
    accounts: serverState.accounts,
    contacts: serverState.contacts,
    transactions: serverState.transactions,
    requests: serverState.requests,
    cards: serverState.cards,
    billers: serverState.billers,
    rechargePlans: serverState.rechargePlans,
    fds: serverState.fds,
    loans: serverState.loans,
    offers: serverState.offers,
    notifications: serverState.notifications,
  });
  document.documentElement.setAttribute('data-theme', APP_STATE.theme);
  syncSideHints();
}

function syncSideHints() {
  const el = document.getElementById('side-mpin-hint');
  if (el) el.textContent = APP_STATE.mpin;
}

function setAuthenticated(val) {
  APP_STATE.isAuthenticated = !!val;
  try { sessionStorage.setItem('kotak811_session_auth', val ? '1' : '0'); } catch (_) {}
}

let inactivityTimer = null;
function resetInactivityTimer() {
  clearTimeout(inactivityTimer);
  if (!APP_STATE.isAuthenticated) return;
  inactivityTimer = setTimeout(() => {
    if (APP_STATE.isAuthenticated) {
      setAuthenticated(false);
      document.getElementById('autolock-overlay').classList.remove('hidden');
    }
  }, APP_STATE.autoLockSeconds * 1000);
}

const ctx = {
  state: APP_STATE,
  hydrateState,
  syncSideHints,
  setAuthenticated,
  resetInactivityTimer,
  router: null,
  toggleTheme: async () => {
    const next = APP_STATE.theme === 'light' ? 'dark' : 'light';
    APP_STATE.theme = next;
    document.documentElement.setAttribute('data-theme', next);
    try { await api.updateProfile({ theme: next }); } catch (_) {}
    ctx.router.renderCurrent();
  },
  logout: () => {
    setAuthenticated(false);
    APP_STATE.historyStack = [];
    authScreens.resetEntered();
    ctx.router.navigate('login', true);
    showToast('Logged out safely', 'info');
  },
  resetUpiPin: () => payScreens.resetUpiPin(),
};

const authScreens = createAuthScreens(ctx);
const historyScreens = createHistoryScreen(ctx);
const homeScreens = createHomeScreen(ctx, historyScreens.renderTxRowHtml, historyScreens.bindTxClicks, historyScreens.openStatementTypeSheet);
const payScreens = createPayScreens(ctx);
const billsScreens = createBillsScreen(ctx);
const cardsScreens = createCardsScreen(ctx);
const moneyScreens = createMoneyScreen(ctx);
const profileScreens = createProfileScreen(ctx);
const editorScreens = createEditorScreen(ctx);

ctx.router = createRouter(APP_STATE, {
  login: authScreens.renderLogin,
  home: homeScreens.renderHome,
  overview: homeScreens.renderOverview,
  statement: historyScreens.renderStatement,
  editor: editorScreens.renderEditor,
  fdrd: moneyScreens.renderMoney,
  invest: moneyScreens.renderMoney,
  money: moneyScreens.renderMoney,
  scan: payScreens.renderScan,
  pay: payScreens.renderPay,
  amount: payScreens.renderAmount,
  pin: payScreens.renderPin,
  processing: payScreens.renderProcessing,
  result: payScreens.renderResult,
  request: payScreens.renderRequest,
  bills: billsScreens.renderBills,
  history: historyScreens.renderHistory,
  cards: cardsScreens.renderCards,
  menu: profileScreens.renderProfile,
  profile: profileScreens.renderProfile,
});

document.getElementById('sheet-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'sheet-backdrop') closeSheet();
});
document.querySelectorAll('.bottom-tabbar .tab-item').forEach((btn) => {
  btn.onclick = () => ctx.router.navigate(btn.dataset.tab);
});
document.getElementById('unlock-autolock-btn').onclick = () => {
  document.getElementById('autolock-overlay').classList.add('hidden');
  setAuthenticated(false);
  authScreens.resetEntered();
  ctx.router.navigate('login', true);
};
document.getElementById('side-theme-btn').onclick = ctx.toggleTheme;
document.getElementById('side-reset-btn').onclick = async () => {
  const res = await api.resetDemo();
  hydrateState(res.state);
  showToast('Demo data reset', 'info');
  ctx.router.renderCurrent();
};

['click', 'touchstart', 'keydown', 'input'].forEach((evt) => {
  document.addEventListener(evt, resetInactivityTimer, { passive: true });
});

document.addEventListener('keydown', (e) => {
  if (document.getElementById('sheet-backdrop').classList.contains('open')) return;
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (APP_STATE.activeRoute === 'login') {
    if (/^\d$/.test(e.key)) authScreens.pressMpinKey(e.key);
    else if (e.key === 'Backspace') authScreens.pressMpinKey('del');
  } else if (APP_STATE.activeRoute === 'pin') {
    if (/^\d$/.test(e.key)) payScreens.pressUpiPin(e.key);
    else if (e.key === 'Backspace') payScreens.pressUpiPin('del');
    else if (e.key === 'Enter') payScreens.submitUpiPin();
  }
});

function updateClock() {
  const now = new Date();
  const el = document.getElementById('status-clock');
  if (el) el.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

(async function bootstrap() {
  updateClock();
  setInterval(updateClock, 30000);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  try {
    const res = await api.getState();
    hydrateState(res.state);
  } catch (err) {
    showToast('Using offline demo storage', 'info');
  }
  let hasSession = false;
  try { hasSession = sessionStorage.getItem('kotak811_session_auth') === '1'; } catch (_) {}
  APP_STATE.isAuthenticated = hasSession;
  const startRaw = (window.location.hash || '#/login').replace(/^#\/?/, '') || 'home';
  if (startRaw === 'editor') {
    APP_STATE.activeRoute = 'editor';
  } else if (hasSession) {
    APP_STATE.activeRoute = startRaw === 'login' ? 'home' : startRaw;
    resetInactivityTimer();
  } else {
    APP_STATE.activeRoute = 'login';
    window.location.hash = '#/login';
  }
  ctx.router.renderCurrent();
  setTimeout(() => {
    document.getElementById('splash-overlay').classList.add('hidden');
  }, 1100);
})();

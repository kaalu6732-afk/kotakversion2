/**
 * Hash-based router matching Kotak811 5-tab bar (Home, FD/RD, Scan QR, Invest, Menu).
 */
import { t } from './ui.js';

const NO_TABBAR_ROUTES = ['login', 'overview', 'statement', 'editor', 'scan', 'amount', 'pin', 'processing', 'result'];

export function createRouter(state, renderers) {
  function updateChrome(route) {
    const tabbar = document.getElementById('bottom-tabbar');
    const host = document.getElementById('screen-host');
    const statusBar = document.getElementById('status-bar');
    const gestureBar = document.getElementById('gesture-bar');

    const hideTabs = NO_TABBAR_ROUTES.includes(route);
    tabbar.classList.toggle('hidden', hideTabs);
    host.classList.toggle('no-tabbar', hideTabs);
    gestureBar.classList.toggle('no-tabbar', hideTabs);

    statusBar.classList.remove('status-white', 'status-red');
    if (route === 'login') statusBar.classList.add('status-white');
    if (route === 'overview') statusBar.classList.add('status-red');

    document.querySelectorAll('.tab-item').forEach((btn) => {
      const tab = btn.dataset.tab;
      const isActive =
        tab === route ||
        (tab === 'home' && ['history', 'pay', 'request', 'bills', 'cards'].includes(route));
      btn.classList.toggle('active', isActive);
      const span = btn.querySelector('[data-i18n]');
      if (span) span.textContent = t(state, span.dataset.i18n);
    });
  }

  function renderCurrent() {
    const route = state.activeRoute;
    updateChrome(route);
    const host = document.getElementById('screen-host');
    host.classList.remove('anim-forward', 'anim-back', 'anim-fade');
    void host.offsetWidth;
    host.classList.add(state.navDirection === 'back' ? 'anim-back' : 'anim-forward');
    host.scrollTop = 0;

    const fn = renderers[route] || renderers.home;
    fn(host);
  }

  function navigate(route, replace = false) {
    if (!state.isAuthenticated && route !== 'login' && route !== 'editor') {
      route = 'login';
    }
    if (route !== state.activeRoute) {
      if (!replace && state.activeRoute) {
        state.historyStack.push(state.activeRoute);
      }
      state.navDirection = 'forward';
      state.activeRoute = route;
    }
    const targetHash = '#/' + route;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      renderCurrent();
    }
  }

  function goBack() {
    state.navDirection = 'back';
    const prev = state.historyStack.pop();
    const target = prev && prev !== state.activeRoute ? prev : 'home';
    state.activeRoute = target;
    window.location.hash = '#/' + target;
  }

  window.addEventListener('hashchange', () => {
    const raw = (window.location.hash || '#/login').replace(/^#\/?/, '') || 'home';
    state.activeRoute = (state.isAuthenticated || raw === 'editor') ? raw : 'login';
    renderCurrent();
  });

  return { navigate, goBack, renderCurrent };
}

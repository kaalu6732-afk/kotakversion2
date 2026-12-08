/**
 * Shared UI helpers, formatters, validators, i18n, toasts & bottom sheets.
 */

export const I18N = {
  en: {
    tab_home: 'Home', tab_pay: 'Pay', tab_cards: 'Cards', tab_money: 'Money', tab_profile: 'Profile',
    greeting: 'Welcome back,',
    tap_balance: 'Tap to view balance',
    hide_balance: 'Hide balance',
    quick_actions: 'Quick Actions',
    people: 'People',
    recent_tx: 'Recent Transactions',
    view_all: 'View All',
    offers: 'Offers & Cashback',
    settings_title: 'Profile & Settings',
    demo_note: 'Demo only, not affiliated with Kotak Mahindra Bank'
  },
  hi: {
    tab_home: 'होम', tab_pay: 'पे', tab_cards: 'कार्ड्स', tab_money: 'मनी', tab_profile: 'प्रोफ़ाइल',
    greeting: 'नमस्ते,',
    tap_balance: 'बैलेंस देखने के लिए टैप करें',
    hide_balance: 'बैलेंस छुपाएं',
    quick_actions: 'त्वरित सेवाएं',
    people: 'संपर्क',
    recent_tx: 'हाल के लेन-देन',
    view_all: 'सभी देखें',
    offers: 'ऑफ़र और कैशबैक',
    settings_title: 'प्रोफ़ाइल और सेटिंग्स',
    demo_note: 'केवल डेमो, कोटक महिंद्रा बैंक से संबद्ध नहीं'
  }
};

export function t(state, key) {
  return (I18N[state.language] && I18N[state.language][key]) || I18N.en[key] || key;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatINR(num, showDecimals = true) {
  const n = Number(num) || 0;
  return '₹' + n.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? (n % 1 !== 0 ? 2 : 0) : 0,
    maximumFractionDigits: 2
  });
}

export function getInitials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(s => s[0].toUpperCase()).join('');
}

export function getAccount(state, id) {
  return state.accounts.find(a => a.id === id) || state.accounts[0];
}

export function validateUpiId(upi) {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test((upi || '').trim());
}

export function validateIFSC(ifsc) {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test((ifsc || '').trim().toUpperCase());
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

export function openSheet(html) {
  document.getElementById('sheet-content').innerHTML = html;
  document.getElementById('sheet-backdrop').classList.add('open');
}

export function closeSheet() {
  document.getElementById('sheet-backdrop').classList.remove('open');
}

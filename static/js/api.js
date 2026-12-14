/**
 * Dual-mode API client:
 * 1. Uses Python + SQLite REST endpoints (/api/*) when served by server.py.
 * 2. Falls back seamlessly to browser localStorage when hosted statically (e.g. GitHub Pages).
 */

const STORAGE_KEY = 'kotak811_demo_state_v2';

function getDefaultState() {
  return {
    mpin: '123456',
    language: 'en',
    theme: 'light',
    dailyLimit: 100000,
    spentToday: 6250,
    autoLockSeconds: 90,
    user: {
      name: 'Aarav Sharma',
      initials: 'AS',
      phone: '+91 98204 55192',
      email: 'aarav.sharma@example.com',
      crn: '538471044',
      primaryUpi: 'aarav.7950@kotakbank',
      upiIds: ['aarav.7950@kotakbank', '9820455192@kotak811', 'aarav811@okkotak'],
      notifPrefs: { upiAlerts: true, billReminders: true, offers: false, securityAlerts: true },
    },
    accounts: [
      { id: 'acc_sav', name: 'Kotak 811 Edge Savings', shortCode: 'KOTAK811 X4821', masked: 'XXXX XXXX 4821', number: '3846564821', ifsc: 'KKBK0000958', branch: 'Bandra Kurla Complex, Mumbai', balance: 84650.75, isPrimary: true },
      { id: 'acc_salary', name: 'Kotak Privy League Account', shortCode: 'PRIVY X9104', masked: 'XXXX XXXX 9104', number: '7741009104', ifsc: 'KKBK0000631', branch: 'Nariman Point, Mumbai', balance: 215400.00, isPrimary: false },
    ],
    contacts: [
      { id: 'c1', name: 'Priya Nair', phone: '+91 98192 11402', upi: 'priya.nair@kotak', color: '#003874' },
      { id: 'c2', name: 'Rohan Mehta', phone: '+91 99201 77831', upi: 'rohan.mehta@okicici', color: '#ED1C24' },
      { id: 'c3', name: 'Ananya Verma', phone: '+91 97650 33019', upi: 'ananya.v@ybl', color: '#0F9D58' },
      { id: 'c4', name: 'Kabir Malhotra', phone: '+91 98330 90812', upi: 'kabir.m@kotak', color: '#6D28D9' },
      { id: 'c5', name: 'Sneha Kulkarni', phone: '+91 98211 45209', upi: 'sneha.k@oksbi', color: '#D97706' },
      { id: 'c6', name: 'Vikram Joshi', phone: '+91 98922 61044', upi: 'vikramj@kotak', color: '#0284C7' },
    ],
    transactions: [
      { id: 'tx_101', title: 'Swiggy Instamart', upi: 'swiggy@icici', type: 'debit', category: 'Sent', amount: 648.00, dateGroup: 'Today', time: 'Today, 07:42 PM', utr: '434291084712', accountId: 'acc_sav', note: 'Groceries & snacks', status: 'SUCCESS', disputed: false },
      { id: 'tx_102', title: 'Priya Nair', upi: 'priya.nair@kotak', type: 'credit', category: 'Received', amount: 2400.00, dateGroup: 'Today', time: 'Today, 02:15 PM', utr: '434288761209', accountId: 'acc_sav', note: 'Dinner split', status: 'SUCCESS', disputed: false },
      { id: 'tx_103', title: 'Adani Electricity Mumbai', upi: 'adanielec@billpay', type: 'debit', category: 'Bills', amount: 1890.00, dateGroup: 'Yesterday', time: 'Yesterday, 11:10 AM', utr: '434150223411', accountId: 'acc_sav', note: 'Nov Electricity Bill', status: 'SUCCESS', disputed: false },
      { id: 'tx_104', title: 'Rohan Mehta', upi: 'rohan.mehta@okicici', type: 'debit', category: 'Sent', amount: 1500.00, dateGroup: 'Yesterday', time: 'Yesterday, 08:30 AM', utr: '434119002388', accountId: 'acc_sav', note: 'Cab share', status: 'SUCCESS', disputed: false },
      { id: 'tx_105', title: 'TechCorp India Pvt Ltd', upi: 'NEFT Salary Credit', type: 'credit', category: 'Received', amount: 95000.00, dateGroup: '01 Dec 2026', time: '01 Dec, 10:05 AM', utr: 'KKBK000991283', accountId: 'acc_salary', note: 'Monthly Salary', status: 'SUCCESS', disputed: false },
      { id: 'tx_106', title: 'Jio Prepaid Recharge', upi: 'jio@paytm', type: 'debit', category: 'Bills', amount: 299.00, dateGroup: '29 Nov 2026', time: '29 Nov, 06:18 PM', utr: '433918273645', accountId: 'acc_sav', note: '28 days 2GB/day', status: 'SUCCESS', disputed: false },
    ],
    requests: [
      { id: 'req_1', fromName: 'Kabir Malhotra', upi: 'kabir.m@kotak', amount: 850, note: 'Movie tickets', direction: 'incoming', status: 'PENDING', time: '2 hrs ago' },
      { id: 'req_2', fromName: 'Ananya Verma', upi: 'ananya.v@ybl', amount: 1200, note: 'Birthday gift pool', direction: 'incoming', status: 'PENDING', time: 'Yesterday' },
      { id: 'req_3', fromName: 'Vikram Joshi', upi: 'vikramj@kotak', amount: 500, note: 'Coffee & lunch', direction: 'outgoing', status: 'PENDING', time: '2 days ago' },
    ],
    cards: [
      {
        id: 'card_cc', kind: 'credit', name: 'Kotak Zen Signature Credit Card', network: 'VISA', masked: '4381  XXXX  XXXX  9042', fullNumber: '4381  5510  8824  9042', expiry: '09/29', cvv: '842', blocked: false, creditLimit: 250000, outstanding: 18420, dueDate: '15 Dec 2026', rewardPoints: 14280,
        limits: { online: 150000, atm: 50000, contactless: 5000 },
        txs: [{ title: 'Amazon India', time: '05 Dec', amount: 4299 }, { title: 'IndiGo Airlines', time: '02 Dec', amount: 8650 }, { title: 'Blue Tokai Coffee', time: '28 Nov', amount: 680 }],
      },
      {
        id: 'card_dc', kind: 'debit', name: 'Kotak 811 DreamDifferent Debit Card', network: 'RuPay', masked: '6521  XXXX  XXXX  4821', fullNumber: '6521  9004  3312  4821', expiry: '11/30', cvv: '319', blocked: false, creditLimit: 100000, outstanding: 0, dueDate: '', rewardPoints: 2150,
        limits: { online: 75000, atm: 40000, contactless: 5000 },
        txs: [{ title: 'Metro Rail Tap & Pay', time: '04 Dec', amount: 60 }, { title: 'ATM Cash Withdrawal', time: '26 Nov', amount: 3000 }],
      },
    ],
    billers: [
      { id: 'b1', category: 'Electricity', name: 'Adani Electricity Mumbai', consumerNo: 'CA-100928371', dueAmt: 1940, dueDate: '12 Dec 2026' },
      { id: 'b2', category: 'Broadband', name: 'Airtel Xstream Fiber', consumerNo: '022-8841290', dueAmt: 1179, dueDate: '14 Dec 2026' },
      { id: 'b3', category: 'FASTag', name: 'Kotak FASTag MH02', consumerNo: 'MH02FR8821', dueAmt: 500, dueDate: 'Low balance' },
      { id: 'b4', category: 'Gas', name: 'Mahanagar Gas Limited', consumerNo: 'MGL-449012', dueAmt: 620, dueDate: '18 Dec 2026' },
    ],
    rechargePlans: [
      { price: 299, data: '2 GB/day', validity: '28 Days', tag: 'Popular', desc: 'Unlimited Calls + 100 SMS/day' },
      { price: 666, data: '1.5 GB/day', validity: '84 Days', tag: 'Best Value', desc: 'Unlimited Calls + JioTV / Airtel Xstream' },
      { price: 899, data: '2 GB/day + 20GB', validity: '90 Days', tag: '5G Unlimited', desc: 'True 5G Unlimited Data + OTT' },
      { price: 155, data: '2 GB Total', validity: '24 Days', tag: 'Lite', desc: 'Unlimited Voice + 300 SMS' },
    ],
    fds: [{ id: 'fd1', title: 'Regular Fixed Deposit', principal: 100000, rate: 7.4, tenureMonths: 15, maturityDate: 'Mar 2028' }],
    loans: [{ id: 'ln1', title: 'Personal Loan', outstanding: 240000, rate: 10.99, emi: 11240, nextDue: '10 Dec 2026' }],
    offers: [
      { title: 'Flat ₹150 Cashback', sub: 'On your first Kotak FASTag recharge of ₹500+', bg: 'linear-gradient(135deg, #ED1C24, #9E0E14)' },
      { title: 'Zero Fee UPI Lite', sub: 'Instant small-value payments under ₹500', bg: 'linear-gradient(135deg, #003874, #0C5FB8)' },
      { title: '5% Off Movie Tickets', sub: 'Book via Kotak Zen Credit Card this weekend', bg: 'linear-gradient(135deg, #1E293B, #475569)' },
    ],
    notifications: [
      { title: '₹2,400 credited to A/c 4821', sub: 'From Priya Nair via UPI • Today 2:15 PM', unread: true },
      { title: 'Electricity bill due in 5 days', sub: 'Adani Electricity • ₹1,940 due 12 Dec', unread: true },
      { title: 'Credit Card statement generated', sub: 'Kotak Zen • ₹18,420 due by 15 Dec', unread: false },
    ],
  };
}

function readLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const init = getDefaultState();
  writeLocalState(init);
  return init;
}

function writeLocalState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

let useLocalFallback = false;

async function callServer(url, options = {}) {
  if (useLocalFallback) throw new Error('FALLBACK');
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const contentType = res.headers.get('content-type') || '';
  if (res.status === 404 || !contentType.includes('application/json')) {
    useLocalFallback = true;
    throw new Error('FALLBACK');
  }
  const data = await res.json();
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  if (data.state) writeLocalState(data.state);
  return data;
}

function localFallback(handler) {
  const state = readLocalState();
  const out = handler(state);
  writeLocalState(state);
  return out;
}

export const api = {
  async getState() {
    try { return await callServer('api/state'); }
    catch (e) { if (e.message !== 'FALLBACK' && !String(e).includes('Failed to fetch')) throw e; useLocalFallback = true; return { ok: true, state: readLocalState() }; }
  },
  async login(payload) {
    try { return await callServer('api/auth/login', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      const s = readLocalState();
      if (payload.biometric || String(payload.mpin) === s.mpin) return { ok: true };
      throw new Error('Incorrect MPIN. Please try again.');
    }
  },
  async changeMpin(mpin) {
    try { return await callServer('api/auth/mpin', { method: 'POST', body: JSON.stringify({ mpin }) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      if (!/^\d{6}$/.test(mpin)) throw new Error('MPIN must be 6 digits');
      return localFallback((s) => { s.mpin = mpin; return { ok: true, mpin }; });
    }
  },
  async pay(payload) {
    try { return await callServer('api/pay', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const amt = Number(payload.amount) || 0;
        const payee = payload.payee || {};
        const acc = s.accounts.find((a) => a.id === payload.accountId) || s.accounts[0];
        const utr = '4343' + Math.floor(10000000 + Math.random() * 89999999);
        const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (amt <= 0) throw new Error('Amount must be greater than ₹0');
        if (amt > acc.balance) throw new Error(`Insufficient balance in ${acc.name}`);
        if (s.spentToday + amt > s.dailyLimit) throw new Error('Daily UPI limit exceeded');
        if (payload.simulateFailure) {
          return { ok: true, result: { success: false, amount: amt, payee, utr, time: timeStr, reason: 'Beneficiary bank server timed out (Demo Error U30).' }, state: s };
        }
        acc.balance = +(Math.max(0, acc.balance - amt)).toFixed(2);
        s.spentToday = +(s.spentToday + amt).toFixed(2);
        if (payee.creditCardId) {
          const cc = s.cards.find((c) => c.id === payee.creditCardId);
          if (cc) cc.outstanding = Math.max(0, cc.outstanding - amt);
        }
        if (payee.requestId) {
          const r = s.requests.find((x) => x.id === payee.requestId);
          if (r) r.status = 'APPROVED';
        }
        s.transactions.unshift({
          id: 'tx_' + Date.now(), title: payee.name || 'Recipient', upi: payee.upi || 'payee@upi', type: 'debit',
          category: payee.billCategory ? 'Bills' : 'Sent', amount: amt, dateGroup: 'Today', time: timeStr, utr,
          accountId: acc.id, note: payload.note || 'UPI Payment', status: 'SUCCESS', disputed: false,
        });
        return { ok: true, result: { success: true, amount: amt, payee, utr, time: timeStr, accountName: acc.name }, state: s };
      });
    }
  },
  async createRequest(payload) {
    try { return await callServer('api/requests', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const name = payload.upi.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
        s.requests.unshift({ id: 'req_' + Date.now(), fromName: name, upi: payload.upi, amount: payload.amount, note: payload.note || 'Payment request', direction: 'outgoing', status: 'PENDING', time: 'Just now' });
        return { ok: true, state: s };
      });
    }
  },
  async declineRequest(id) {
    try { return await callServer('api/requests/decline', { method: 'POST', body: JSON.stringify({ id }) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => { const r = s.requests.find((x) => x.id === id); if (r) r.status = 'DECLINED'; return { ok: true, state: s }; });
    }
  },
  async disputeTx(id) {
    try { return await callServer('api/tx/dispute', { method: 'POST', body: JSON.stringify({ id }) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => { const tx = s.transactions.find((x) => x.id === id); if (tx) tx.disputed = true; return { ok: true, state: s }; });
    }
  },
  async updateCard(payload) {
    try { return await callServer('api/cards/update', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const c = s.cards[payload.idx || 0];
        if ('blocked' in payload) c.blocked = !!payload.blocked;
        if (payload.limits) Object.assign(c.limits, payload.limits);
        if (payload.redeemPoints && c.rewardPoints >= 1000) {
          c.rewardPoints -= 1000;
          if (c.kind === 'credit') c.outstanding = Math.max(0, c.outstanding - 250);
        }
        return { ok: true, state: s };
      });
    }
  },
  async createFd(amount, months) {
    try { return await callServer('api/fd/create', { method: 'POST', body: JSON.stringify({ amount, months }) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const acc = s.accounts[0];
        if (amount > acc.balance) throw new Error('Insufficient savings balance');
        acc.balance = +(acc.balance - amount).toFixed(2);
        s.fds.push({ id: 'fd_' + Date.now(), title: 'Instant FD', principal: amount, rate: 7.4, tenureMonths: months, maturityDate: 'Auto' });
        return { ok: true, state: s };
      });
    }
  },
  async updateProfile(payload) {
    try { return await callServer('api/profile/update', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        if ('primaryUpi' in payload) {
          if (!s.user.upiIds.includes(payload.primaryUpi)) s.user.upiIds.push(payload.primaryUpi);
          s.user.primaryUpi = payload.primaryUpi;
        }
        if ('dailyLimit' in payload) s.dailyLimit = Number(payload.dailyLimit);
        if ('language' in payload) s.language = payload.language;
        if ('theme' in payload) s.theme = payload.theme;
        if ('upiAlerts' in payload) s.user.notifPrefs.upiAlerts = !!payload.upiAlerts;
        if (payload.markNotificationsRead) s.notifications.forEach((n) => { n.unread = false; });
        return { ok: true, state: s };
      });
    }
  },
  async saveAccountDetails(payload) {
    try { return await callServer('api/editor/account', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const u = s.user;
        const acc = s.accounts[0];
        if (payload.name && payload.name.trim()) {
          u.name = payload.name.trim();
          u.initials = u.name.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'U';
        }
        if (payload.crn && payload.crn.trim()) u.crn = payload.crn.trim();
        if (payload.accountNumber && payload.accountNumber.trim()) {
          const num = payload.accountNumber.trim();
          acc.number = num;
          acc.masked = `XXXX XXXX ${num.slice(-4)}`;
          acc.shortCode = `KOTAK811 X${num.slice(-4)}`;
        }
        if (payload.ifsc && payload.ifsc.trim()) acc.ifsc = payload.ifsc.trim().toUpperCase();
        if (payload.branch && payload.branch.trim()) acc.branch = payload.branch.trim();
        if (payload.upi && payload.upi.trim()) {
          u.primaryUpi = payload.upi.trim();
          if (!u.upiIds.includes(u.primaryUpi)) u.upiIds.unshift(u.primaryUpi);
        }
        if ('balance' in payload && payload.balance !== '') acc.balance = +(Number(payload.balance) || 0).toFixed(2);
        if (s.cards && s.cards[0]) {
          const cc = s.cards[0];
          if (payload.cardNumber && payload.cardNumber.trim()) {
            const cnum = payload.cardNumber.trim();
            cc.fullNumber = cnum;
            const digits = cnum.replace(/\D/g, '');
            cc.masked = digits.length >= 8 ? `${digits.slice(0, 4)}  XXXX  XXXX  ${digits.slice(-4)}` : cnum;
          }
          if ('cardOutstanding' in payload && payload.cardOutstanding !== '') cc.outstanding = +(Number(payload.cardOutstanding) || 0).toFixed(2);
          if (s.cards[1] && payload.debitCardNumber && payload.debitCardNumber.trim()) {
            const dc = s.cards[1];
            const dnum = payload.debitCardNumber.trim();
            dc.fullNumber = dnum;
            const ddigits = dnum.replace(/\D/g, '');
            dc.masked = ddigits.length >= 8 ? `${ddigits.slice(0, 4)}  XXXX  XXXX  ${ddigits.slice(-4)}` : dnum;
          }
        }
        return { ok: true, state: s };
      });
    }
  },
  async saveTransaction(payload) {
    try { return await callServer('api/editor/tx/save', { method: 'POST', body: JSON.stringify(payload) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        const amt = +(Number(payload.amount) || 0).toFixed(2);
        if (amt <= 0) throw new Error('Amount must be greater than ₹0');
        const txType = payload.type === 'credit' ? 'credit' : 'debit';
        const txObj = {
          id: payload.id || 'tx_' + Date.now(),
          title: (payload.title || 'Transaction').trim(),
          upi: (payload.upi || 'kotak@upi').trim(),
          type: txType,
          category: payload.category || (txType === 'credit' ? 'Received' : 'Sent'),
          amount: amt,
          dateGroup: (payload.dateGroup || 'Today').trim(),
          time: (payload.time || 'Today, 12:00 PM').trim(),
          utr: (payload.utr || ('S' + Math.floor(10000000 + Math.random() * 89999999))).trim(),
          accountId: payload.accountId || 'acc_sav',
          note: (payload.note || '').trim(),
          status: 'SUCCESS',
          disputed: !!payload.disputed,
        };
        const idx = s.transactions.findIndex((t) => t.id === payload.id);
        if (idx >= 0) s.transactions[idx] = txObj;
        else {
          s.transactions.unshift(txObj);
          if (payload.adjustBalance) {
            const acc = s.accounts[0];
            acc.balance = +(txType === 'credit' ? acc.balance + amt : Math.max(0, acc.balance - amt)).toFixed(2);
          }
        }
        return { ok: true, state: s };
      });
    }
  },
  async deleteTransaction(id) {
    try { return await callServer('api/editor/tx/delete', { method: 'POST', body: JSON.stringify({ id }) }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      return localFallback((s) => {
        s.transactions = s.transactions.filter((t) => t.id !== id);
        return { ok: true, state: s };
      });
    }
  },
  async resetDemo() {
    try { return await callServer('api/reset', { method: 'POST', body: '{}' }); }
    catch (e) {
      if (!useLocalFallback) throw e;
      const init = getDefaultState();
      writeLocalState(init);
      return { ok: true, state: init };
    }
  },
};

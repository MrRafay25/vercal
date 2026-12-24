/* ===== EDIT THESE 3 LINES ===== */
const CONFIG = {
  depositAmount: 25,
  allocationAmount: 300,
  deadline: '2027-01-05T00:00:00Z',
  cap: 8000,
  raisedBase: 5670,
  slotsBase: 423,
  holdersBase: 227,
  bep20: '0x98aF1b03265245D763d855742fAd4eA7c6d77635',
  trc20: 'TPtXUm92sBuagktqAJXGqsgWPPpGhyP2DM',
  support: 'vercalsupport@gmail.com'
};
/* ============================== */

async function loadUsers() {
  try {
    return await (await fetch('users.json', { cache: 'no-store' })).json();
  } catch {
    return [];
  }
}

async function findUser(email) {
  const list = await loadUsers();
  return list.find(u => u.email === email) ||
    JSON.parse(localStorage.getItem('vc_' + email) || 'null');
}

const io = new IntersectionObserver(es => {
  es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const timer = document.getElementById('timer');
if (timer) {
  const end = new Date(CONFIG.deadline).getTime();
  const tick = () => {
    const left = end - Date.now();
    if (left <= 0) {
      timer.innerHTML = '<p class="done">Distribution in progress</p>';
      const note = document.getElementById('timerNote');
      if (note) note.textContent = '';
      return;
    }
    const p = n => String(n).padStart(2, '0');
    document.getElementById('d').textContent = p(Math.floor(left / 864e5));
    document.getElementById('h').textContent = p(Math.floor(left / 36e5) % 24);
    document.getElementById('m').textContent = p(Math.floor(left / 6e4) % 60);
    document.getElementById('s').textContent = p(Math.floor(left / 1e3) % 60);
  };
  tick();
  setInterval(tick, 1000);
}

const tr = document.getElementById('treasury');
if (tr) {
  tr.textContent = CONFIG.bep20;
  document.getElementById('scan').href = 'https://bscscan.com/address/' + CONFIG.bep20;
  loadUsers().then(list => {
    const paid = list.filter(u => Number(u.balance) > 0).length;
    const sum = list.reduce((s, u) => s + Number(u.balance || 0), 0);
    const raised = CONFIG.raisedBase + sum;
    const txt = raised.toLocaleString('en-US');
    document.getElementById('raised').textContent = txt;
    const r2 = document.getElementById('raised2');
    if (r2) r2.textContent = txt;
    document.getElementById('holders').textContent = CONFIG.holdersBase + paid;
    document.getElementById('slots').textContent = Math.max(0, CONFIG.slotsBase - paid);
    document.getElementById('bar').style.width = Math.min(100, raised / CONFIG.cap * 100) + '%';
  });
}

const sup = document.getElementById('sup');
if (sup) sup.textContent = CONFIG.support;
const cgo = document.getElementById('go');
if (cgo && document.getElementById('msg')) {
  cgo.onclick = () => {
    const e = document.getElementById('email').value.trim();
    const m = document.getElementById('msg').value.trim();
    if (!e || !m) return document.getElementById('err').textContent = 'Fill all fields';
    localStorage.setItem('vc_ticket_' + Date.now(), JSON.stringify({ e, m }));
    document.getElementById('err').textContent = '';
    document.getElementById('msg').value = '';
    cgo.textContent = 'Ticket created';
  };
}

if (document.getElementById('bal')) {
  const email = localStorage.getItem('vc_session');
  let net = 'BEP20';

  const paint = async () => {
    const u = (await findUser(email)) || {};
    const bal = Number(u.balance || 0);
    const alloc = Number(u.allocation || 0);
    document.getElementById('bal').textContent = bal.toFixed(2);
    document.getElementById('alloc').textContent = alloc;
    document.getElementById('congrats').hidden = alloc <= 0;
    document.getElementById('altext').textContent = alloc > 0
      ? 'Congratulations, you have successfully gained 300 Vercal. Distribution: 5 January 2027.'
      : 'No allocation yet. Hold 25 USDT to unlock 300 VRC.';
    const st = localStorage.getItem('vc_status_' + email);
    document.getElementById('state').textContent = st === 'pending' ? '25$ in processing' : '';
  };

  const isSet = v => v && v !== 'YOUR_BEP20_ADDRESS' && v !== 'YOUR_TRC20_ADDRESS';

  const addr = () => {
    const a = net === 'BEP20' ? CONFIG.bep20 : CONFIG.trc20;
    const el = document.getElementById('addr');
    const qr = document.getElementById('qr');
    const warn = document.getElementById('netwarn');
    if (isSet(a)) {
      el.textContent = a;
      qr.src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(a);
      qr.style.display = 'block';
    } else {
      el.textContent = 'Address not set yet';
      qr.style.display = 'none';
    }
    warn.textContent = net === 'BEP20'
      ? 'BEP20 (BSC) network only — other chains will be lost'
      : 'TRC20 (Tron) network only — other chains will be lost';
  };

  if (!CONFIG.trc20 || !isSet(CONFIG.trc20)) {
    const t = document.getElementById('netTrc');
    if (t) t.style.display = 'none';
  }

  addr();

  document.querySelectorAll('.net').forEach(b => b.onclick = () => {
    document.querySelectorAll('.net').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    net = b.dataset.n;
    addr();
  });

  document.getElementById('copy').onclick = async () => {
    const a = net === 'BEP20' ? CONFIG.bep20 : CONFIG.trc20;
    if (!isSet(a)) return;
    const btn = document.getElementById('copy');
    try {
      await navigator.clipboard.writeText(a);
      btn.textContent = 'Copied';
      setTimeout(() => btn.textContent = 'Copy address', 1600);
    } catch {
      btn.textContent = 'Copy manually';
    }
  };

  document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    ['dep', 'wd', 'al'].forEach(k => document.getElementById('p-' + k).hidden = k !== b.dataset.t);
  });

  document.getElementById('sent').onclick = () => {
    localStorage.setItem('vc_status_' + email, 'pending');
    paint();
  };

  document.getElementById('wgo').onclick = () => {
    const a = document.getElementById('waddr').value.trim();
    if (a.length < 10) return document.getElementById('wstate').textContent = 'Enter a valid BEP20 address';
    localStorage.setItem('vc_wd_' + email, JSON.stringify({ a, t: Date.now() }));
    document.getElementById('wstate').textContent = 'Withdrawal pending';
  };

  paint();
}
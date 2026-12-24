/* ===== EDIT THESE 3 LINES ===== */
const CONFIG = {
  depositAmount: 25,
  allocationAmount: 300,
  deadline: '2027-01-05T00:00:00Z',
  cap: 8000,
  bep20: 'YOUR_BEP20_ADDRESS',
  trc20: 'YOUR_TRC20_ADDRESS',
  support: 'YOUR_EMAIL'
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
  const local = JSON.parse(localStorage.getItem('vc_' + email) || 'null');
  const file = list.find(u => u.email === email);
  if (!file) return local;
  return { ...local, ...file, password: file.password || (local && local.password) };
}

/* countdown */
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

/* treasury + progress */
const tr = document.getElementById('treasury');
if (tr) {
  tr.textContent = CONFIG.bep20;
  document.getElementById('scan').href = 'https://bscscan.com/address/' + CONFIG.bep20;
  loadUsers().then(list => {
    const raised = list.reduce((s, u) => s + Number(u.balance || 0), 0);
    const paid = list.filter(u => Number(u.balance) > 0).length;
    document.getElementById('raised').textContent = raised;
    document.getElementById('slots').textContent = Math.max(0, Math.ceil(CONFIG.cap / CONFIG.depositAmount) - paid);
    document.getElementById('bar').style.width = Math.min(100, raised / CONFIG.cap * 100) + '%';
  });
}

/* contact */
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

/* dashboard */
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

  const addr = () => {
    const a = net === 'BEP20' ? CONFIG.bep20 : CONFIG.trc20;
    document.getElementById('addr').textContent = a;
    document.getElementById('qr').src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(a);
  };
  addr();

  document.querySelectorAll('.net').forEach(b => b.onclick = () => {
    document.querySelectorAll('.net').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    net = b.dataset.n;
    addr();
  });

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
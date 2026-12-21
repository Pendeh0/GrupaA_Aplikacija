// Zajedničke varijable i pomoćne funkcije
const API = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function getKorisnik() {
  const k = localStorage.getItem('korisnik');
  return k ? JSON.parse(k) : null;
}

function postaviSesiju(token, korisnik) {
  localStorage.setItem('token', token);
  localStorage.setItem('korisnik', JSON.stringify(korisnik));
}

function obrisiSesiju() {
  localStorage.removeItem('token');
  localStorage.removeItem('korisnik');
}

function formatVrijeme(v) {
  const h = Math.floor(v);
  const m = Math.round((v - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(API + url, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && !url.startsWith('/prijava') && !url.startsWith('/registracija')) {
    obrisiSesiju();
    if (typeof osvjeziPrikazKorisnika === 'function') osvjeziPrikazKorisnika();
  }

  if (!res.ok) throw new Error(data.greska || 'Greška na serveru');
  return data;
}

async function provjeriSesiju() {
  if (!getToken()) return null;
  try {
    const k = await apiFetch('/ja');
    localStorage.setItem('korisnik', JSON.stringify(k));
    return k;
  } catch (e) {
    obrisiSesiju();
    return null;
  }
}

// Tabovi na glavnoj stranici
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});
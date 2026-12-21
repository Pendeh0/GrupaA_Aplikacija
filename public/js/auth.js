// ---------- MODAL ----------
const modal = document.getElementById('authModal');
const loginBtn = document.getElementById('loginBtn');
const closeModal = document.getElementById('closeModal');
const userInfo = document.getElementById('userInfo');
const userName = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');

loginBtn.addEventListener('click', () => modal.classList.remove('hidden'));
closeModal.addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });

// Auth tabovi
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('auth-' + tab.dataset.auth).classList.add('active');
  });
});

// ---------- PRIJAVA ----------
document.getElementById('prijavaBtn').addEventListener('click', async () => {
  const email = document.getElementById('loginEmail').value.trim();
  const lozinka = document.getElementById('loginLozinka').value;
  const tip = document.getElementById('loginTip').value;
  const greskaEl = document.getElementById('loginGreska');
  greskaEl.classList.add('hidden');

  try {
    const data = await apiFetch('/prijava', {
      method: 'POST',
      body: JSON.stringify({ email, lozinka, tip })
    });
    postaviSesiju(data.token, data.korisnik);
    modal.classList.add('hidden');
    osvjeziPrikazKorisnika();
    if (['konobar', 'upravitelj'].includes(data.korisnik.uloga)) {
      window.location.href = '/zaposlenik.html';
    }
  } catch (e) {
    greskaEl.textContent = e.message;
    greskaEl.classList.remove('hidden');
  }
});

// ---------- REGISTRACIJA ----------
document.getElementById('registracijaBtn').addEventListener('click', async () => {
  const ime = document.getElementById('regIme').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const lozinka = document.getElementById('regLozinka').value;
  const greskaEl = document.getElementById('regGreska');
  greskaEl.classList.add('hidden');

  try {
    const data = await apiFetch('/registracija', {
      method: 'POST',
      body: JSON.stringify({ ime, email, lozinka })
    });
    postaviSesiju(data.token, data.korisnik);
    modal.classList.add('hidden');
    osvjeziPrikazKorisnika();
  } catch (e) {
    greskaEl.textContent = e.message;
    greskaEl.classList.remove('hidden');
  }
});

// ---------- ODJAVA ----------
logoutBtn.addEventListener('click', () => {
  obrisiSesiju();
  osvjeziPrikazKorisnika();
  window.location.href = '/';
});

// ---------- PRIKAZ KORISNIKA ----------
function osvjeziPrikazKorisnika() {
  const k = getKorisnik();
  const tabMoje = document.getElementById('tabMojeRezervacije');
  if (k) {
    loginBtn.classList.add('hidden');
    userInfo.classList.remove('hidden');
    userName.textContent = `${k.ime} (${k.uloga})`;
    if (tabMoje) {
      if (k.uloga === 'gost') {
        tabMoje.style.display = '';
      } else {
        tabMoje.style.display = 'none';
      }
    }
  } else {
    loginBtn.classList.remove('hidden');
    userInfo.classList.add('hidden');
    if (tabMoje) tabMoje.style.display = 'none';
  }
}

// ---------- INICIJALIZACIJA (async provjera sesije) ----------
(async () => {
  await provjeriSesiju();   // ako je server restartan, ovo briše stari token
  osvjeziPrikazKorisnika();
})();
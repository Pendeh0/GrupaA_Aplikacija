let odabraniStol = null;
let sviStolovi = [];
let zauzetiStolovi = new Set();

const TRAJANJE_BLOK_MIN = 105;

// ---------- INICIJALIZACIJA ----------
async function ucitajStolove() {
  try {
    sviStolovi = await apiFetch('/stolovi');
  } catch (e) {
    console.error('Greška pri učitavanju stolova:', e);
  }
}

function formatVrijeme(v) {
  const h = Math.floor(v);
  const m = Math.round((v - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

async function osvjeziZauzetost() {
  const datum = document.getElementById('datum').value;
  const vrijeme = formatVrijeme(parseFloat(document.getElementById('vrijemeSlider').value));
  if (!datum) return;

  try {
    const rezervacije = await apiFetch(`/zauzetost?datum=${datum}`);
    const [h, m] = vrijeme.split(':').map(Number);
    const pocetak = h * 60 + m;
    const kraj = pocetak + TRAJANJE_BLOK_MIN;

    zauzetiStolovi = new Set();
    rezervacije.forEach(r => {
      const [rh, rm] = r.vrijeme.split(':').map(Number);
      const rPocetak = rh * 60 + rm;
      const rKraj = rPocetak + TRAJANJE_BLOK_MIN;
      if (pocetak < rKraj && kraj > rPocetak) {
        zauzetiStolovi.add(r.stolId);
      }
    });
    nacrtajTlocrt();
  } catch (e) {
    console.error(e);
  }
}

// ---------- STOLICE ----------
function dodajStolicu(viz, klasa, lijevoPostotak, topPostotak) {
  const c = document.createElement('div');
  c.className = 'stol-stolica ' + klasa;
  if (lijevoPostotak !== null) c.style.left = lijevoPostotak + '%';
  if (topPostotak !== null) c.style.top = topPostotak + '%';
  viz.appendChild(c);
}

function postaviStolice(viz, mjesta, orientacija) {
  if (orientacija === 'vertical') {
    if (mjesta === 2) {
      dodajStolicu(viz, 'stolica-lijevo', null, 50);
      dodajStolicu(viz, 'stolica-desno', null, 50);
    } else if (mjesta === 3) {
      dodajStolicu(viz, 'stolica-lijevo', null, 50);
      dodajStolicu(viz, 'stolica-desno', null, 30);
      dodajStolicu(viz, 'stolica-desno', null, 70);
    } else if (mjesta === 4) {
      dodajStolicu(viz, 'stolica-lijevo', null, 30);
      dodajStolicu(viz, 'stolica-lijevo', null, 70);
      dodajStolicu(viz, 'stolica-desno', null, 30);
      dodajStolicu(viz, 'stolica-desno', null, 70);
    } else if (mjesta === 5) {
      dodajStolicu(viz, 'stolica-lijevo', null, 34);
      dodajStolicu(viz, 'stolica-lijevo', null, 66);
      dodajStolicu(viz, 'stolica-desno', null, 34);
      dodajStolicu(viz, 'stolica-desno', null, 66);
      dodajStolicu(viz, 'stolica-gore', 50, null);
    } else if (mjesta >= 6) {
      dodajStolicu(viz, 'stolica-lijevo', null, 34);
      dodajStolicu(viz, 'stolica-lijevo', null, 66);
      dodajStolicu(viz, 'stolica-desno', null, 34);
      dodajStolicu(viz, 'stolica-desno', null, 66);
      dodajStolicu(viz, 'stolica-gore', 50, null);
      dodajStolicu(viz, 'stolica-dolje', 50, null);
    }
  } else {
    if (mjesta === 2) {
      dodajStolicu(viz, 'stolica-gore', 50, null);
      dodajStolicu(viz, 'stolica-dolje', 50, null);
    } else if (mjesta === 3) {
      dodajStolicu(viz, 'stolica-gore', 30, null);
      dodajStolicu(viz, 'stolica-gore', 70, null);
      dodajStolicu(viz, 'stolica-dolje', 50, null);
    } else if (mjesta === 4) {
      dodajStolicu(viz, 'stolica-gore', 30, null);
      dodajStolicu(viz, 'stolica-gore', 70, null);
      dodajStolicu(viz, 'stolica-dolje', 30, null);
      dodajStolicu(viz, 'stolica-dolje', 70, null);
    } else if (mjesta === 5) {
      dodajStolicu(viz, 'stolica-gore', 25, null);
      dodajStolicu(viz, 'stolica-gore', 50, null);
      dodajStolicu(viz, 'stolica-gore', 75, null);
      dodajStolicu(viz, 'stolica-dolje', 33, null);
      dodajStolicu(viz, 'stolica-dolje', 67, null);
    } else if (mjesta >= 6) {
      dodajStolicu(viz, 'stolica-gore', 22, null);
      dodajStolicu(viz, 'stolica-gore', 50, null);
      dodajStolicu(viz, 'stolica-gore', 78, null);
      dodajStolicu(viz, 'stolica-dolje', 22, null);
      dodajStolicu(viz, 'stolica-dolje', 50, null);
      dodajStolicu(viz, 'stolica-dolje', 78, null);
    }
  }
}

// ---------- ZIDOVI I VRATA (SVG) ----------
function stvoriZidoveSVG() {
  return `
    <svg class="tlocrt-zidovi" viewBox="0 0 1000 625" preserveAspectRatio="none">
      <rect x="8" y="8" width="984" height="609" rx="10" fill="none" stroke="#2d3830" stroke-width="4"/>

      <line x1="350" y1="150" x2="350" y2="345" stroke="#526356" stroke-width="8" stroke-linecap="round"/>
      <line x1="350" y1="415" x2="350" y2="617" stroke="#526356" stroke-width="8" stroke-linecap="round"/>

      <line x1="350" y1="345" x2="398" y2="380" stroke="#4a9d6f" stroke-width="5" stroke-linecap="round"/>
      <path d="M 350 415 A 70 70 0 0 1 398 380" fill="none" stroke="#4a9d6f" stroke-width="2.5" stroke-dasharray="6 5"/>
      <text x="360" y="387" fill="#4a9d6f" font-size="13" font-weight="700">VRATA</text>

      <line x1="350" y1="150" x2="720" y2="150" stroke="#526356" stroke-width="8" stroke-linecap="round"/>
      <line x1="820" y1="150" x2="992" y2="150" stroke="#526356" stroke-width="8" stroke-linecap="round"/>

      <line x1="720" y1="150" x2="765" y2="195" stroke="#d4a017" stroke-width="5" stroke-linecap="round"/>
      <path d="M 820 150 A 100 100 0 0 0 765 195" fill="none" stroke="#d4a017" stroke-width="2.5" stroke-dasharray="6 5"/>
      <line x1="770" y1="48" x2="770" y2="130" stroke="#d4a017" stroke-width="5" stroke-linecap="round"/>
      <polygon points="770,143 758,120 782,120" fill="#d4a017"/>
      <text x="782" y="72" fill="#d4a017" font-size="14" font-weight="700">GLAVNI ULAZ</text>
    </svg>
  `;
}

// ---------- VIZUALNI TLOCRT ----------
function stvoriStolViz(stol, brojOsoba) {
  const viz = document.createElement('div');
  const orientacija = stol.orientacija || (stol.w >= stol.h ? 'horizontal' : 'vertical');
  viz.className = 'stol-viz ' + orientacija;
  viz.style.left = stol.x + '%';
  viz.style.top = stol.y + '%';
  viz.style.width = stol.w + '%';
  viz.style.height = stol.h + '%';

  const zauzet = zauzetiStolovi.has(stol.id);
  const premali = stol.mjesta < brojOsoba;
  const preporucen = !zauzet && !premali && stol.mjesta <= brojOsoba + 1;
  const veci = !zauzet && !premali && stol.mjesta > brojOsoba + 1;
  const odabran = odabraniStol === stol.id && !zauzet && !premali;

  if (zauzet) viz.classList.add('zauzet');
  else if (premali) viz.classList.add('premali');
  else if (preporucen) viz.classList.add('preporucen');
  else if (veci) viz.classList.add('veci');
  else viz.classList.add('slobodan');
  if (odabran) viz.classList.add('odabran');

  postaviStolice(viz, stol.mjesta, orientacija);

  const ploha = document.createElement('div');
  ploha.className = 'stol-ploha';
  ploha.textContent = stol.oznaka.replace('Stol ', '').replace('Terasa ', 'T');
  viz.appendChild(ploha);

  const badge = document.createElement('div');
  badge.className = 'stol-badge';
  badge.textContent = `${stol.mjesta} mj.`;
  viz.appendChild(badge);

  if (!zauzet && !premali) {
    viz.addEventListener('click', () => {
      // Ako još nije otvoren korak 2 (vrijeme), automatski prebaci tamo
      if (!jeKorakVrijeme()) {
        prebaciNaKorak('vrijeme');
      }
      odabraniStol = stol.id;
      azurirajOdabraniStolInfo();
      nacrtajTlocrt();
    });
  }

  return viz;
}

function nacrtajTlocrt() {
  const tlocrt = document.getElementById('tlocrt');
  tlocrt.innerHTML = '';
  const brojOsoba = parseInt(document.getElementById('brojOsoba').value) || 1;

  const blueprint = document.createElement('div');
  blueprint.className = 'tlocrt-blueprint';

  blueprint.innerHTML = `
    <div class="zona-podloga terasa"></div>
    <div class="zona-podloga terasa-gore"></div>
    <div class="zona-podloga unutra"></div>
    <div class="zona-oznaka terasa-l">Terasa</div>
    <div class="zona-oznaka unutra-lbl">Unutra</div>
    ${stvoriZidoveSVG()}
  `;

  sviStolovi.forEach(stol => {
    blueprint.appendChild(stvoriStolViz(stol, brojOsoba));
  });

  tlocrt.appendChild(blueprint);

  if (odabraniStol && zauzetiStolovi.has(odabraniStol)) {
    odabraniStol = null;
    azurirajOdabraniStolInfo();
  }
}

// ---------- KORACI (WIZARD) ----------
function jeKorakVrijeme() {
  return document.getElementById('panel-vrijeme').classList.contains('active');
}

function prebaciNaKorak(korak) {
  document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel-content').forEach(p => p.classList.remove('active'));

  const tab = document.querySelector(`.panel-tab[data-panel="${korak}"]`);
  const content = document.getElementById('panel-' + korak);
  if (tab) tab.classList.add('active');
  if (content) content.classList.add('active');

  const daljeBtn = document.getElementById('daljeBtn');
  const rezBtn = document.getElementById('rezervirajBtn');

  if (korak === 'vrijeme') {
    daljeBtn.classList.add('hidden');
    rezBtn.classList.remove('hidden');
    osvjeziZauzetost();
  } else {
    daljeBtn.classList.remove('hidden');
    rezBtn.classList.add('hidden');
  }
  azurirajOdabraniStolInfo();
}

function azurirajOdabraniStolInfo() {
  const info = document.getElementById('odabraniStolInfo');
  const rezBtn = document.getElementById('rezervirajBtn');
  const uVrijeme = jeKorakVrijeme();

  if (odabraniStol) {
    const stol = sviStolovi.find(s => s.id === odabraniStol);
    const vrijeme = formatVrijeme(parseFloat(document.getElementById('vrijemeSlider').value));
    const datum = document.getElementById('datum').value;
    if (stol) {
      info.textContent = `Odabrano: ${stol.oznaka} (${stol.mjesta} mj.) · ${datum} u ${vrijeme}`;
      info.classList.add('ima-stol');
      if (uVrijeme) rezBtn.disabled = false;
      return;
    }
  }
  info.textContent = uVrijeme ? 'Kliknite stol na tlocr tu' : 'Stol birate u 2. koraku';
  info.classList.remove('ima-stol');
  rezBtn.disabled = true;
}

// ---------- EVENT LISTENERI ----------
document.addEventListener('DOMContentLoaded', async () => {
  await ucitajStolove();

  const danas = new Date().toISOString().split('T')[0];
  document.getElementById('datum').min = danas;
  document.getElementById('datum').value = danas;

  // Tabovi u bočnom panelu
  document.querySelectorAll('.panel-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const korak = tab.dataset.panel;
      if (korak === 'vrijeme' && !jeKorakVrijeme()) {
        // Prijelaz na korak 2
        prebaciNaKorak('vrijeme');
      } else if (korak === 'osobe') {
        prebaciNaKorak('osobe');
      }
    });
  });

  // Dalje -> Vrijeme
  document.getElementById('daljeBtn').addEventListener('click', () => {
    prebaciNaKorak('vrijeme');
  });

  // Stepper gore/dolje za broj osoba
  const brojOsobaInput = document.getElementById('brojOsoba');
  document.getElementById('osobaUp').addEventListener('click', () => {
    const v = parseInt(brojOsobaInput.value) || 1;
    const max = parseInt(brojOsobaInput.max) || 6;
    if (v < max) {
      brojOsobaInput.value = v + 1;
      brojOsobaInput.dispatchEvent(new Event('change'));
    }
  });
  document.getElementById('osobaDown').addEventListener('click', () => {
    const v = parseInt(brojOsobaInput.value) || 1;
    const min = parseInt(brojOsobaInput.min) || 1;
    if (v > min) {
      brojOsobaInput.value = v - 1;
      brojOsobaInput.dispatchEvent(new Event('change'));
    }
  });

  document.getElementById('vrijemeSlider').addEventListener('input', e => {
    document.getElementById('vrijemeLabel').textContent = formatVrijeme(parseFloat(e.target.value));
    odabraniStol = null;
    osvjeziZauzetost();
  });

  document.getElementById('datum').addEventListener('change', () => {
    odabraniStol = null;
    osvjeziZauzetost();
  });

  brojOsobaInput.addEventListener('change', () => {
    odabraniStol = null;
    azurirajOdabraniStolInfo();
    nacrtajTlocrt();
  });

  prebaciNaKorak('osobe');
  await osvjeziZauzetost();
});

// ---------- REZERVACIJA ----------
document.getElementById('rezervirajBtn').addEventListener('click', async () => {
  const poruka = document.getElementById('rezervacijaPoruka');
  poruka.classList.add('hidden');

  const k = getKorisnik();
  if (!k) {
    poruka.textContent = 'Molimo prijavite se za rezervaciju.';
    poruka.className = 'poruka greska';
    poruka.classList.remove('hidden');
    document.getElementById('authModal').classList.remove('hidden');
    return;
  }

  if (!odabraniStol) {
    poruka.textContent = 'Molimo odaberite stol na tlocr tu.';
    poruka.className = 'poruka greska';
    poruka.classList.remove('hidden');
    return;
  }

  const datum = document.getElementById('datum').value;
  const vrijeme = formatVrijeme(parseFloat(document.getElementById('vrijemeSlider').value));
  const brojOsoba = parseInt(document.getElementById('brojOsoba').value);
  const napomena = document.getElementById('napomena').value;

  try {
    const rez = await apiFetch('/rezervacije', {
      method: 'POST',
      body: JSON.stringify({ stolId: odabraniStol, datum, vrijeme, brojOsoba, napomena })
    });
    poruka.textContent = `✅ Rezervirano: ${rez.stolOznaka}, ${rez.datum} u ${rez.vrijeme}.`;
    poruka.className = 'poruka uspjeh';
    poruka.classList.remove('hidden');
    odabraniStol = null;
    azurirajOdabraniStolInfo();
    await osvjeziZauzetost();
  } catch (e) {
    poruka.textContent = `❌ ${e.message}`;
    poruka.className = 'poruka greska';
    poruka.classList.remove('hidden');
  }
});

// ---------- MOJE REZERVACIJE ----------
async function ucitajMojeRezervacije() {
  const lista = document.getElementById('mojeRezervacijeLista');
  if (!lista) return;
  const k = getKorisnik();
  if (!k || k.uloga !== 'gost') return;

  try {
    const rezervacije = await apiFetch('/moje-rezervacije');
    if (rezervacije.length === 0) {
      lista.innerHTML = '<p style="color:#8a958a;">Nemate rezervacija.</p>';
      return;
    }
    rezervacije.sort((a, b) => (a.datum + a.vrijeme).localeCompare(b.datum + b.vrijeme));
    lista.innerHTML = rezervacije.map(r => `
      <div class="rezervacija-kartica">
        <div>
          <strong>${r.stolOznaka}</strong> — ${r.datum} u ${r.vrijeme} (${r.brojOsoba} osoba)
          <span class="status ${r.status}">${r.status}</span>
          ${r.napomena ? `<br><small style="color:#8a958a;">Napomena: ${r.napomena}</small>` : ''}
        </div>
        <div>
          ${r.status === 'potvrdena' ? `<button class="btn btn-small btn-otkazi" onclick="otkaziRezervaciju('${r.id}')">Otkaži</button>` : ''}
        </div>
      </div>
    `).join('');
  } catch (e) {
    lista.innerHTML = `<p class="greska">Greška: ${e.message}</p>`;
  }
}

window.otkaziRezervaciju = async (id) => {
  if (!confirm('Sigurno želiš otkazati rezervaciju?')) return;
  try {
    await apiFetch(`/rezervacije/${id}`, { method: 'DELETE' });
    await ucitajMojeRezervacije();
    await osvjeziZauzetost();
  } catch (e) {
    alert('Greška: ' + e.message);
  }
};

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.tab === 'moje-rezervacije') {
      ucitajMojeRezervacije();
    }
  });
});
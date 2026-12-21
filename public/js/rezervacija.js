let odabraniStol = null;
let sviStolovi = [];
let zauzetiStolovi = new Set();

// Trajanje: 90 min boravak + 15 min priprema = 105 min blok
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

// ---------- VIZUALNI TLOCRT ----------
function nacrtajTlocrt() {
  const tlocrt = document.getElementById('tlocrt');
  tlocrt.innerHTML = '';
  const brojOsoba = parseInt(document.getElementById('brojOsoba').value) || 1;

  sviStolovi.forEach(stol => {
    const viz = document.createElement('div');
    viz.className = 'stol-viz';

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

    // Stol (kružić u sredini)
    const table = document.createElement('div');
    table.className = 'stol-stol';
    table.textContent = stol.oznaka.replace('Stol ', '');
    viz.appendChild(table);

    // Stolice oko stola
    const chairs = stol.mjesta;
    const radius = 44;       // udaljenost centra stolice od centra stola (px)
    const center = 55;       // centar 110x110 kontejnera
    for (let i = 0; i < chairs; i++) {
      const angle = (360 / chairs) * i - 90;
      const rad = angle * Math.PI / 180;
      const cx = center + radius * Math.cos(rad);
      const cy = center + radius * Math.sin(rad);
      const chair = document.createElement('div');
      chair.className = 'stol-stolica';
      chair.style.left = (cx - 7) + 'px';
      chair.style.top = (cy - 7) + 'px';
      viz.appendChild(chair);
    }

    if (!zauzet && !premali) {
      viz.addEventListener('click', () => {
        odabraniStol = stol.id;
        nacrtajTlocrt();
        document.getElementById('rezervirajBtn').disabled = false;
      });
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'stol-wrapper';
    wrapper.appendChild(viz);
    const label = document.createElement('div');
    label.className = 'stol-naziv';
    label.textContent = `${stol.oznaka} · ${stol.mjesta} mj.`;
    wrapper.appendChild(label);
    tlocrt.appendChild(wrapper);
  });

  if (odabraniStol && zauzetiStolovi.has(odabraniStol)) {
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
  }
}

// ---------- EVENT LISTENERI ----------
document.addEventListener('DOMContentLoaded', async () => {
  await ucitajStolove();

  const danas = new Date().toISOString().split('T')[0];
  document.getElementById('datum').min = danas;
  document.getElementById('datum').value = danas;

  document.getElementById('vrijemeSlider').addEventListener('input', e => {
    document.getElementById('vrijemeLabel').textContent = formatVrijeme(parseFloat(e.target.value));
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
    osvjeziZauzetost();
  });

  document.getElementById('datum').addEventListener('change', () => {
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
    osvjeziZauzetost();
  });

  document.getElementById('brojOsoba').addEventListener('change', () => {
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
    nacrtajTlocrt();
  });

  await osvjeziZauzetost();
});

// ---------- REZERVACIJA ----------
document.getElementById('rezervirajBtn').addEventListener('click', async () => {
  const poruka = document.getElementById('rezervacijaPoruka');
  poruka.classList.add('hidden');

  // Ako nije prijavljen, otvori login modal
  const k = getKorisnik();
  if (!k) {
    poruka.textContent = 'Molimo prijavite se za rezervaciju.';
    poruka.className = 'poruka greska';
    poruka.classList.remove('hidden');
    document.getElementById('authModal').classList.remove('hidden');
    return;
  }

  if (!odabraniStol) {
    poruka.textContent = 'Molimo odaberite stol.';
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
    poruka.textContent = `✅ Rezervacija potvrđena! Stol: ${rez.stolOznaka}, ${rez.datum} u ${rez.vrijeme}.`;
    poruka.className = 'poruka uspjeh';
    poruka.classList.remove('hidden');
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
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

// Učitaj kad se klikne tab
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.tab === 'moje-rezervacije') {
      ucitajMojeRezervacije();
    }
  });
});
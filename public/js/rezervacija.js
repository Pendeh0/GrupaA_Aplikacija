let odabraniStol = null;
let sviStolovi = [];
let zauzetiStolovi = new Set();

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
    // Izračunaj koji su stolovi zauzeti u odabranom terminu (2h + 15min)
    const trajanjeMin = 135;
    const [h, m] = vrijeme.split(':').map(Number);
    const pocetak = h * 60 + m;
    const kraj = pocetak + trajanjeMin;

    zauzetiStolovi = new Set();
    rezervacije.forEach(r => {
      const [rh, rm] = r.vrijeme.split(':').map(Number);
      const rPocetak = rh * 60 + rm;
      const rKraj = rPocetak + trajanjeMin;
      if (pocetak < rKraj && kraj > rPocetak) {
        zauzetiStolovi.add(r.stolId);
      }
    });
    nacrtajTlocrt();
  } catch (e) {
    console.error(e);
  }
}

function nacrtajTlocrt() {
  const tlocrt = document.getElementById('tlocrt');
  tlocrt.innerHTML = '';
  const brojOsoba = parseInt(document.getElementById('brojOsoba').value) || 1;

  sviStolovi.forEach(stol => {
    const div = document.createElement('div');
    div.className = 'stol';
    const zauzet = zauzetiStolovi.has(stol.id);
    const premali = stol.mjesta < brojOsoba;
    if (zauzet || premali) div.classList.add('zauzet');
    if (odabraniStol === stol.id && !zauzet && !premali) div.classList.add('odabran');

    div.innerHTML = `
      <div class="oznaka">${stol.oznaka}</div>
      <div class="mjesta">${stol.mjesta} mjesta</div>
      <div class="zona">${stol.zona}</div>
    `;

    if (!zauzet && !premali) {
      div.addEventListener('click', () => {
        odabraniStol = stol.id;
        nacrtajTlocrt();
        document.getElementById('rezervirajBtn').disabled = false;
      });
    }
    tlocrt.appendChild(div);
  });

  // Ako odabrani stol više nije dostupan, resetiraj
  if (odabraniStol && (zauzetiStolovi.has(odabraniStol))) {
    odabraniStol = null;
    document.getElementById('rezervirajBtn').disabled = true;
  }
}

// ---------- EVENT LISTENERI ----------
document.addEventListener('DOMContentLoaded', async () => {
  await ucitajStolove();

  // Postavi minimalni datum na danas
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

  // Inicijalno učitaj zauzetost
  await osvjeziZauzetost();
});

// ---------- REZERVACIJA ----------
document.getElementById('rezervirajBtn').addEventListener('click', async () => {
  const poruka = document.getElementById('rezervacijaPoruka');
  poruka.classList.add('hidden');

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
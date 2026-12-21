const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'tajni_kljuc_za_ucenickiprojekt_2024';
const DB_PATH = path.join(__dirname, 'data', 'db.json');

const SERVER_INSTANCE_ID = uuidv4();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const STOLOVI_DEF = [
  // --- UNUTRA ---
  { id: 's1',  oznaka: 'Stol 1',  mjesta: 3, zona: 'unutra', x: 42, y: 39, w: 9,  h: 16, orientacija: 'vertical' },
  { id: 's2',  oznaka: 'Stol 2',  mjesta: 3, zona: 'unutra', x: 58, y: 39, w: 9,  h: 16, orientacija: 'vertical' },
  { id: 's3',  oznaka: 'Stol 3',  mjesta: 2, zona: 'unutra', x: 46, y: 76, w: 12, h: 10, orientacija: 'horizontal' },
  { id: 's4',  oznaka: 'Stol 4',  mjesta: 6, zona: 'unutra', x: 85, y: 74, w: 10, h: 22, orientacija: 'vertical' },
  { id: 's5',  oznaka: 'Stol 5',  mjesta: 6, zona: 'unutra', x: 85, y: 40, w: 10, h: 16, orientacija: 'vertical' },
  // --- TERASA ---
  { id: 's10', oznaka: 'Terasa 5', mjesta: 4, zona: 'terasa', x: 28, y: 11.5, w: 15, h: 9, orientacija: 'horizontal' },
  { id: 's11', oznaka: 'Terasa 6', mjesta: 4, zona: 'terasa', x: 52, y: 11.5, w: 15, h: 9, orientacija: 'horizontal' },
  { id: 's6',  oznaka: 'Terasa 1', mjesta: 4, zona: 'terasa', x: 17, y: 29, w: 16, h: 11, orientacija: 'horizontal' },
  { id: 's7',  oznaka: 'Terasa 2', mjesta: 4, zona: 'terasa', x: 17, y: 50, w: 16, h: 11, orientacija: 'horizontal' },
  { id: 's8',  oznaka: 'Terasa 3', mjesta: 4, zona: 'terasa', x: 17, y: 71, w: 16, h: 11, orientacija: 'horizontal' },
  { id: 's9',  oznaka: 'Terasa 4', mjesta: 2, zona: 'terasa', x: 17, y: 88.5, w: 12, h: 9, orientacija: 'horizontal' }
];

// Aktivni statusi koji zauzimaju stol u terminu
const AKTIVNI_STATUSI = ['potvrdena', 'na_cekanju', 'dosao'];

function initDB() {
  if (!fs.existsSync(path.join(__dirname, 'data'))) {
    fs.mkdirSync(path.join(__dirname, 'data'));
  }

  let db;
  if (!fs.existsSync(DB_PATH)) {
    db = {
      schemaVersion: 4,
      korisnici: [
        {
          id: uuidv4(),
          ime: 'Marko Konobar',
          email: 'konobar@restoran.hr',
          lozinka: bcrypt.hashSync('zaposlenik123', 10),
          uloga: 'konobar'
        },
        {
          id: uuidv4(),
          ime: 'Ana Upraviteljica',
          email: 'upravitelj@restoran.hr',
          lozinka: bcrypt.hashSync('upravitelj123', 10),
          uloga: 'upravitelj'
        }
      ],
      stolovi: STOLOVI_DEF,
      rezervacije: []
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } else {
    db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    if (db.schemaVersion !== 4) {
      db.stolovi = STOLOVI_DEF;
      db.schemaVersion = 4;
      if (Array.isArray(db.rezervacije)) {
        db.rezervacije.forEach(r => {
          const stol = STOLOVI_DEF.find(s => s.id === r.stolId);
          if (stol) r.stolOznaka = stol.oznaka;
        });
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    }
  }
}

function readDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function writeDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

initDB();

function imaPreklapanje(db, stolId, datum, vrijeme) {
  const trajanjeMin = 90 + 15;
  const [h, m] = vrijeme.split(':').map(Number);
  const pocetak = h * 60 + m;
  const kraj = pocetak + trajanjeMin;

  return db.rezervacije.find(r => {
    if (r.stolId !== stolId || r.datum !== datum) return false;
    if (!AKTIVNI_STATUSI.includes(r.status)) return false;
    const [rh, rm] = r.vrijeme.split(':').map(Number);
    const rPocetak = rh * 60 + rm;
    const rKraj = rPocetak + trajanjeMin;
    return pocetak < rKraj && kraj > rPocetak;
  });
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ greska: 'Niste prijavljeni' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.instanceId !== SERVER_INSTANCE_ID) {
      return res.status(401).json({ greska: 'Sesija je istekla (server je ponovno pokrenut)' });
    }
    req.korisnik = payload;
    next();
  } catch {
    return res.status(401).json({ greska: 'Neispravan token' });
  }
}

function requireRole(...uloge) {
  return (req, res, next) => {
    if (!req.korisnik || !uloge.includes(req.korisnik.uloga)) {
      return res.status(403).json({ greska: 'Nemate ovlasti za ovu radnju' });
    }
    next();
  };
}

// ---------- REGISTRACIJA ----------
app.post('/api/registracija', (req, res) => {
  const { ime, email, lozinka } = req.body;
  if (!ime || !email || !lozinka) {
    return res.status(400).json({ greska: 'Sva polja su obavezna' });
  }
  if (lozinka.length < 6) {
    return res.status(400).json({ greska: 'Lozinka mora imati najmanje 6 znakova' });
  }
  const db = readDB();
  if (db.korisnici.find(k => k.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ greska: 'Korisnik s tim emailom već postoji' });
  }
  const novi = {
    id: uuidv4(),
    ime,
    email: email.toLowerCase(),
    lozinka: bcrypt.hashSync(lozinka, 10),
    uloga: 'gost'
  };
  db.korisnici.push(novi);
  writeDB(db);
  const token = jwt.sign(
    { id: novi.id, ime: novi.ime, uloga: novi.uloga, instanceId: SERVER_INSTANCE_ID },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  res.json({ token, korisnik: { id: novi.id, ime: novi.ime, email: novi.email, uloga: novi.uloga } });
});

// ---------- PRIJAVA ----------
app.post('/api/prijava', (req, res) => {
  const { email, lozinka, tip } = req.body;
  const db = readDB();
  const korisnik = db.korisnici.find(k => k.email.toLowerCase() === email.toLowerCase());
  if (!korisnik) return res.status(401).json({ greska: 'Pogrešan email ili lozinka' });
  if (!bcrypt.compareSync(lozinka, korisnik.lozinka)) {
    return res.status(401).json({ greska: 'Pogrešan email ili lozinka' });
  }
  if (tip === 'zaposlenik' && !['konobar', 'upravitelj'].includes(korisnik.uloga)) {
    return res.status(403).json({ greska: 'Ovaj račun nije zaposlenički' });
  }
  const token = jwt.sign(
    { id: korisnik.id, ime: korisnik.ime, uloga: korisnik.uloga, instanceId: SERVER_INSTANCE_ID },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  res.json({ token, korisnik: { id: korisnik.id, ime: korisnik.ime, email: korisnik.email, uloga: korisnik.uloga } });
});

// ---------- TRENUTNI KORISNIK ----------
app.get('/api/ja', authMiddleware, (req, res) => {
  const db = readDB();
  const k = db.korisnici.find(x => x.id === req.korisnik.id);
  if (!k) return res.status(404).json({ greska: 'Korisnik nije pronađen' });
  res.json({ id: k.id, ime: k.ime, email: k.email, uloga: k.uloga });
});

// ---------- STOLOVI ----------
app.get('/api/stolovi', (req, res) => {
  const db = readDB();
  res.json(db.stolovi);
});

// ---------- SLOBODNI TERMINI ----------
app.get('/api/zauzetost', (req, res) => {
  const { datum } = req.query;
  if (!datum) return res.status(400).json({ greska: 'Datum je obavezan' });
  const db = readDB();
  const rezervacije = db.rezervacije.filter(r =>
    r.datum === datum &&
    AKTIVNI_STATUSI.includes(r.status)
  );
  res.json(rezervacije);
});

// ---------- KREIRANJE REZERVACIJE (online gost) ----------
app.post('/api/rezervacije', authMiddleware, (req, res) => {
  const { stolId, datum, vrijeme, brojOsoba, napomena } = req.body;
  const db = readDB();

  const stol = db.stolovi.find(s => s.id === stolId);
  if (!stol) return res.status(404).json({ greska: 'Stol ne postoji' });
  if (brojOsoba > stol.mjesta) {
    return res.status(400).json({ greska: `Stol ima samo ${stol.mjesta} mjesta` });
  }

  if (imaPreklapanje(db, stolId, datum, vrijeme)) {
    return res.status(409).json({ greska: 'Termin je zauzet za ovaj stol' });
  }

  const rezervacija = {
    id: uuidv4(),
    korisnikId: req.korisnik.id,
    korisnikIme: req.korisnik.ime,
    stolId,
    stolOznaka: stol.oznaka,
    datum,
    vrijeme,
    brojOsoba,
    napomena: napomena || '',
    status: 'potvrdena',
    createdAt: new Date().toISOString()
  };

  db.rezervacije.push(rezervacija);
  writeDB(db);
  res.status(201).json(rezervacija);
});

// ---------- RUČNI UNOS REZERVACIJE (konobar / upravitelj) ----------
app.post('/api/rezervacije/rucno', authMiddleware, requireRole('konobar', 'upravitelj'), (req, res) => {
  const { imeGosta, telefon, stolId, datum, vrijeme, brojOsoba, napomena, izvor } = req.body;

  if (!imeGosta || !imeGosta.trim()) {
    return res.status(400).json({ greska: 'Ime gosta je obavezno' });
  }
  if (!stolId || !datum || !vrijeme || !brojOsoba) {
    return res.status(400).json({ greska: 'Sva obavezna polja moraju biti popunjena' });
  }

  const db = readDB();
  const stol = db.stolovi.find(s => s.id === stolId);
  if (!stol) return res.status(404).json({ greska: 'Stol ne postoji' });
  if (brojOsoba > stol.mjesta) {
    return res.status(400).json({ greska: `Stol ima samo ${stol.mjesta} mjesta` });
  }

  if (imaPreklapanje(db, stolId, datum, vrijeme)) {
    return res.status(409).json({ greska: 'Termin je zauzet za ovaj stol' });
  }

  const rezervacija = {
    id: uuidv4(),
    korisnikId: null,
    korisnikIme: imeGosta.trim(),
    telefon: telefon ? telefon.trim() : '',
    stolId,
    stolOznaka: stol.oznaka,
    datum,
    vrijeme,
    brojOsoba,
    napomena: napomena || '',
    izvor: izvor === 'bez_najave' ? 'bez_najave' : 'telefon',
    status: 'potvrdena',
    createdAt: new Date().toISOString()
  };

  db.rezervacije.push(rezervacija);
  writeDB(db);
  res.status(201).json(rezervacija);
});

// ---------- MOJE REZERVACIJE ----------
app.get('/api/moje-rezervacije', authMiddleware, (req, res) => {
  const db = readDB();
  const moje = db.rezervacije.filter(r => r.korisnikId === req.korisnik.id);
  res.json(moje);
});

// ---------- SVE REZERVACIJE (zaposlenici) ----------
app.get('/api/sve-rezervacije', authMiddleware, requireRole('konobar', 'upravitelj'), (req, res) => {
  const db = readDB();
  res.json(db.rezervacije);
});

// ---------- OTKAZIVANJE ----------
app.delete('/api/rezervacije/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const r = db.rezervacije.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ greska: 'Rezervacija nije pronađena' });
  if (req.korisnik.uloga === 'gost' && r.korisnikId !== req.korisnik.id) {
    return res.status(403).json({ greska: 'Možete otkazati samo svoju rezervaciju' });
  }
  r.status = 'otkazana';
  writeDB(db);
  res.json({ ok: true });
});

// ---------- PROMJENA STATUSA (zaposlenici) ----------
app.patch('/api/rezervacije/:id/status', authMiddleware, requireRole('konobar', 'upravitelj'), (req, res) => {
  const { status } = req.body;
  const dozvoljeni = ['potvrdena', 'na_cekanju', 'dosao', 'zavrsena', 'otkazana', 'nedolazak'];
  if (!dozvoljeni.includes(status)) return res.status(400).json({ greska: 'Nepoznat status' });
  const db = readDB();
  const r = db.rezervacije.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ greska: 'Rezervacija nije pronađena' });
  r.status = status;
  writeDB(db);
  res.json(r);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server radi na http://localhost:${PORT}`);
  console.log(`📡 Lokalna mreža: http://<tvoja-IP-adresa>:${PORT}`);
});
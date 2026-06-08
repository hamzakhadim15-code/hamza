/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   SYSTÈME DE VOTE ÉLECTRONIQUE — Backend Node.js/Express    ║
 * ║   Module : Programmation Client-Serveur — MIAGE Casa        ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * Routes :
 *   GET  /api/candidates   → Liste de tous les candidats
 *   POST /api/vote         → Enregistrer un vote
 *   GET  /api/results      → Résultats du scrutin
 *   GET  /api/stats        → Statistiques générales
 */

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = 3000;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Base de données SQLite ────────────────────────────────────────────────────
const db = new sqlite3.Database('./votes.db', err => {
  if (err) { console.error('❌ Erreur SQLite :', err.message); process.exit(1); }
  console.log('✅ Connecté à la base de données SQLite (votes.db)');
});

// Helper : promisify les requêtes SQLite
const dbRun = (sql, params = []) =>
  new Promise((res, rej) =>
    db.run(sql, params, function (err) { err ? rej(err) : res(this); })
  );

const dbGet = (sql, params = []) =>
  new Promise((res, rej) =>
    db.get(sql, params, (err, row) => { err ? rej(err) : res(row); })
  );

const dbAll = (sql, params = []) =>
  new Promise((res, rej) =>
    db.all(sql, params, (err, rows) => { err ? rej(err) : res(rows); })
  );

// ─── Initialisation des tables ─────────────────────────────────────────────────
async function initDB() {
  await dbRun(`
    CREATE TABLE IF NOT EXISTS candidates (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      photo      TEXT    NOT NULL,
      program    TEXT    NOT NULL,
      slogan     TEXT    NOT NULL DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS votes (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id   TEXT    NOT NULL UNIQUE,
      candidate_id INTEGER NOT NULL,
      voted_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id)
    )
  `);

  // Données de démo — insérer seulement si vide
  const { count } = await dbGet('SELECT COUNT(*) AS count FROM candidates');
  if (count === 0) {
    const seed = [
      {
        name:    'Amina Benali',
        photo:   'https://i.pravatar.cc/400?img=47',
        slogan:  '« L\'avenir appartient à ceux qui le préparent »',
        program: 'Digitalisation de la bibliothèque, ateliers de coding hebdomadaires, création d\'un espace de coworking étudiant et renforcement de la cohésion de promotion.'
      },
      {
        name:    'Youssef El Idrissi',
        photo:   'https://i.pravatar.cc/400?img=11',
        slogan:  '« Ensemble, bâtissons notre excellence »',
        program: 'Partenariats avec entreprises tech, journal de promotion en ligne, négociation de réductions étudiantes et organisation de hackathons mensuels.'
      },
      {
        name:    'Salma Ouazzani',
        photo:   'https://i.pravatar.cc/400?img=45',
        slogan:  '« Chaque étudiant compte, chaque voix porte »',
        program: 'Système de tutorat par les pairs, sorties culturelles et professionnelles, amélioration du cadre de vie du campus et veille sur les droits des étudiants.'
      },
      {
        name:    'Karim Tazi',
        photo:   'https://i.pravatar.cc/400?img=12',
        slogan:  '« Innovation, inclusion, impact »',
        program: 'Club entrepreneuriat, plateforme d\'entraide entre étudiants, modernisation de l\'espace détente et organisation de conférences de professionnels du secteur.'
      }
    ];

    const stmt = db.prepare(
      'INSERT INTO candidates (name, photo, slogan, program) VALUES (?, ?, ?, ?)'
    );
    seed.forEach(c => stmt.run([c.name, c.photo, c.slogan, c.program]));
    stmt.finalize();
    console.log('✅ Données initiales insérées (4 candidats)');
  }
}

// ─── Gestionnaire d'erreurs asynchrones ───────────────────────────────────────
const asyncHandler = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ─── ROUTES API ───────────────────────────────────────────────────────────────

/**
 * GET /api/candidates
 * Retourne la liste de tous les candidats
 */
app.get('/api/candidates', asyncHandler(async (req, res) => {
  const candidates = await dbAll('SELECT * FROM candidates ORDER BY id');
  res.json({ success: true, data: candidates });
}));

/**
 * GET /api/candidates/:id
 * Retourne un candidat par son ID
 */
app.get('/api/candidates/:id', asyncHandler(async (req, res) => {
  const candidate = await dbGet('SELECT * FROM candidates WHERE id = ?', [req.params.id]);
  if (!candidate) return res.status(404).json({ success: false, error: 'Candidat introuvable.' });
  res.json({ success: true, data: candidate });
}));

/**
 * POST /api/vote
 * Enregistre le vote d'un étudiant
 * Body : { student_id: string, candidate_id: number }
 */
app.post('/api/vote', asyncHandler(async (req, res) => {
  const { student_id, candidate_id } = req.body;

  // Validation
  if (!student_id || !candidate_id) {
    return res.status(400).json({
      success: false,
      error: 'Les champs student_id et candidate_id sont requis.'
    });
  }

  const sid = String(student_id).trim().toUpperCase();
  if (sid.length < 3) {
    return res.status(400).json({
      success: false,
      error: 'L\'identifiant étudiant est trop court (minimum 3 caractères).'
    });
  }

  // Vérifier que le candidat existe
  const candidate = await dbGet('SELECT id, name FROM candidates WHERE id = ?', [candidate_id]);
  if (!candidate) {
    return res.status(404).json({ success: false, error: 'Candidat introuvable.' });
  }

  // Vérifier si l'étudiant a déjà voté
  const existing = await dbGet('SELECT id, voted_at FROM votes WHERE student_id = ?', [sid]);
  if (existing) {
    return res.status(409).json({
      success: false,
      error: `Vous avez déjà voté le ${new Date(existing.voted_at).toLocaleString('fr-FR')}. Un seul vote par étudiant est autorisé.`
    });
  }

  // Enregistrer le vote
  const result = await dbRun(
    'INSERT INTO votes (student_id, candidate_id) VALUES (?, ?)',
    [sid, candidate_id]
  );

  res.status(201).json({
    success: true,
    message: `Votre vote pour ${candidate.name} a été enregistré avec succès !`,
    data: { vote_id: result.lastID, student_id: sid, candidate_id }
  });
}));

/**
 * GET /api/results
 * Retourne les résultats complets du scrutin
 */
app.get('/api/results', asyncHandler(async (req, res) => {
  const rows = await dbAll(`
    SELECT
      c.id,
      c.name,
      c.photo,
      c.slogan,
      COUNT(v.id) AS vote_count
    FROM candidates c
    LEFT JOIN votes v ON c.id = v.candidate_id
    GROUP BY c.id
    ORDER BY vote_count DESC, c.id ASC
  `);

  const total = rows.reduce((sum, r) => sum + r.vote_count, 0);

  const results = rows.map((r, i) => ({
    rank:       i + 1,
    id:         r.id,
    name:       r.name,
    photo:      r.photo,
    slogan:     r.slogan,
    vote_count: r.vote_count,
    percentage: total > 0 ? parseFloat(((r.vote_count / total) * 100).toFixed(1)) : 0,
    is_winner:  i === 0 && total > 0
  }));

  res.json({ success: true, data: { results, total, updated_at: new Date().toISOString() } });
}));

/**
 * GET /api/stats
 * Statistiques générales du scrutin
 */
app.get('/api/stats', asyncHandler(async (req, res) => {
  const totalVotes      = await dbGet('SELECT COUNT(*) AS n FROM votes');
  const totalCandidates = await dbGet('SELECT COUNT(*) AS n FROM candidates');
  const lastVote        = await dbGet('SELECT voted_at FROM votes ORDER BY voted_at DESC LIMIT 1');

  res.json({
    success: true,
    data: {
      total_votes:      totalVotes.n,
      total_candidates: totalCandidates.n,
      last_vote_at:     lastVote ? lastVote.voted_at : null
    }
  });
}));

// ─── Fallback : toutes les routes non-API → index.html ────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Middleware d'erreur global ────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('❌ Erreur serveur :', err.message);
  res.status(500).json({ success: false, error: 'Erreur interne du serveur.' });
});

// ─── Démarrage ────────────────────────────────────────────────────────────────
initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🗳️  Serveur démarré → http://localhost:${PORT}`);
      console.log(`📡  API disponible  → http://localhost:${PORT}/api/candidates\n`);
    });
  })
  .catch(err => {
    console.error('❌ Impossible d\'initialiser la base de données :', err.message);
    process.exit(1);
  });

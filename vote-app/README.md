# 🗳️ Système de Vote Électronique

**Examen de Fin de Cursus — Programmation Client-Serveur**  
MIAGE Casa · Filière TS Développement Informatique 2ème Année

---

## 📁 Structure du projet

```
vote-app/
├── server.js            ← Backend Express.js + API REST complète
├── package.json         ← Dépendances Node.js
├── votes.db             ← Base SQLite (créée automatiquement)
└── public/
    └── index.html       ← Frontend complet (HTML + CSS + JS)
```

---

## ⚙️ Technologies utilisées

| Couche    | Technologie                     |
|-----------|--------------------------------|
| Frontend  | HTML5, CSS3, JavaScript Vanilla |
| Backend   | Node.js + Express.js            |
| Base de données | SQLite (package `sqlite3`)  |

---

## 🚀 Installation & Démarrage

### Prérequis
- Node.js v16+ installé
- npm

### 1. Installer les dépendances

```bash
cd vote-app
npm install
```

### 2. Démarrer le serveur

```bash
npm start
```

Vous devriez voir :
```
✅ Connecté à la base de données SQLite (votes.db)
✅ Données initiales insérées (4 candidats)

🗳️  Serveur démarré → http://localhost:3000
📡  API disponible  → http://localhost:3000/api/candidates
```

### 3. Ouvrir l'application

Naviguer vers : **http://localhost:3000**

> Pour le mode développement avec rechargement automatique :
> ```bash
> npm run dev
> ```

---

## 📡 API REST

### `GET /api/candidates`
Retourne la liste de tous les candidats.

**Réponse 200 :**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Amina Benali",
      "photo": "https://...",
      "slogan": "L'avenir appartient...",
      "program": "Digitalisation de la bibliothèque..."
    }
  ]
}
```

---

### `GET /api/candidates/:id`
Retourne un candidat par son ID.

---

### `POST /api/vote`
Enregistre le vote d'un étudiant.

**Corps de la requête :**
```json
{
  "student_id": "ETU2024001",
  "candidate_id": 1
}
```

**Réponse 201 — Succès :**
```json
{
  "success": true,
  "message": "Votre vote pour Amina Benali a été enregistré avec succès !",
  "data": { "vote_id": 1, "student_id": "ETU2024001", "candidate_id": 1 }
}
```

**Réponse 409 — Déjà voté :**
```json
{
  "success": false,
  "error": "Vous avez déjà voté le 08/06/2026 à 14:32. Un seul vote par étudiant est autorisé."
}
```

**Réponse 400 — Données manquantes :**
```json
{
  "success": false,
  "error": "Les champs student_id et candidate_id sont requis."
}
```

---

### `GET /api/results`
Retourne les résultats complets avec pourcentages.

**Réponse 200 :**
```json
{
  "success": true,
  "data": {
    "total": 12,
    "updated_at": "2026-06-08T14:32:00.000Z",
    "results": [
      {
        "rank": 1,
        "id": 1,
        "name": "Amina Benali",
        "vote_count": 5,
        "percentage": 41.7,
        "is_winner": true
      }
    ]
  }
}
```

---

### `GET /api/stats`
Retourne les statistiques générales.

---

## 🔒 Garanties du système

- **Unicité du vote** : contrainte `UNIQUE` sur `student_id` dans la base de données → un étudiant ne peut voter qu'une seule fois, même en cas de requêtes simultanées.
- **Validation** : vérification côté serveur de tous les champs obligatoires.
- **Gestion d'erreurs** : middleware global, réponses JSON cohérentes pour toutes les erreurs.

---

## 📱 Responsive Design

L'interface est utilisable sur :
- 🖥️ **Ordinateur** (≥ 1024px)
- 📱 **Tablette** (640px – 1023px)
- 📱 **Smartphone** (< 640px)

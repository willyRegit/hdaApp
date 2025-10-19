# Willyread — Guide complet de mise en place (A → Z)

Ce document décrit pas à pas l’installation, l’hébergement (LWS), la configuration de la base de données, l’API/back‑office, la connexion du frontend et les bonnes pratiques de sécurité.

---
## 0. Vue d’ensemble

- Frontend: Vite + React (willyread/), PWA/Capacitor possible
- Backend: PHP 8.1+ + MySQL (willyread/backend-php)
- Back‑office: Bootstrap (pages PHP) pour gérer Livres/Chapitres/Médias
- API REST: authentification par token (sessions), CORS configurable

---
## 1. Pré‑requis

- Un hébergement LWS avec PHP 8.1+ et MySQL (phpMyAdmin + FTP)
- Un domaine/sous‑domaine pour l’API: ex. `https://api.votre-domaine.tld`
- Un domaine/sous‑domaine pour l’app: ex. `https://app.votre-domaine.tld`

---
## 2. Déployer le backend PHP sur LWS

1) Uploadez le dossier `backend-php/` par FTP dans votre espace web, par ex: `/www/backend-php`.
2) Vérifiez que le répertoire `backend-php/uploads/` est inscriptible (chmod 755 ou 775 selon LWS).
3) Le fichier `.htaccess` (fourni) route toutes les URL vers `api/index.php`.

Structure côté serveur:
```
/var/www/.../www/backend-php
  ├── .htaccess
  ├── api/index.php
  ├── admin/*.php
  ├── config.php
  ├── schema.sql
  └── uploads/    (écriture autorisée)
```

---
## 3. Créer la base de données

1) Dans le panel LWS: créez une base MySQL + un utilisateur.
2) Ouvrez phpMyAdmin → sélectionnez la base → onglet Importer → uploadez `backend-php/schema.sql`.

Tables créées: `users`, `sessions`, `books`, `chapters`, `attachments`.

---
## 4. Configurer le backend (config.php)

Éditez `backend-php/config.php` et mettez vos valeurs:
```php
const DB_HOST = 'localhost';
const DB_NAME = 'willyread';            // Nom de votre base
const DB_USER = 'willyread_user';       // Utilisateur MySQL
const DB_PASS = 'change-me';            // Mot de passe MySQL
const APP_URL = 'https://api.votre-domaine.tld';
const UPLOAD_DIR = __DIR__ . '/uploads';
const UPLOAD_URL = APP_URL . '/backend-php/uploads';
const CORS_ORIGIN = 'https://app.votre-domaine.tld'; // URL du frontend
const TOKEN_TTL_MINUTES = 60 * 24 * 7; // 7 jours
```
En prod, NE PAS laisser `'*'` pour CORS.

---
## 5. Créer un compte administrateur

Méthode recommandée (API):
```
POST https://api.votre-domaine.tld/backend-php/api/auth/register
Content-Type: application/json

{ "email": "admin@exemple.com", "name": "Admin", "password": "VotreMDP!" }
```
La réponse contient `token` + `user`. Vous pouvez l’utiliser pour les appels admin (Authorization: Bearer <token>).

Alternative (phpMyAdmin): insérer un utilisateur directement et générer `password_hash(...)` via un petit script PHP si besoin.

---
## 6. Accéder au back‑office

- URL: `https://api.votre-domaine.tld/backend-php/admin/login.php`
- Connectez‑vous avec l’utilisateur créé.
- Pages:
  - Tableau de bord: `/admin/index.php`
  - Gérer les livres: `/admin/books.php`
  - Gérer les médias (attachments): `/admin/attachments.php`

Les uploads se stockent dans `/backend-php/uploads` et obtiennent une URL publique.

---
## 7. API REST — Endpoints principaux

Base: `https://api.votre-domaine.tld/backend-php/api`

- Auth
  - `POST /auth/register` { email, name, password }
  - `POST /auth/login` { email, password } → token
  - `GET /auth/me`

- Livres
  - `GET /books` → liste
  - `POST /books` (admin) → créer
  - `GET /books/:id` → détail
  - `PUT /books/:id` (admin) → modifier
  - `DELETE /books/:id` (admin) → supprimer

- Chapitres
  - `GET /books/:id/chapters` → liste
  - `POST /books/:id/chapters` (admin) → créer

- Médias (attachments)
  - `GET /attachments?bookId=ID` → liste
  - `POST /attachments` (admin) → créer { book_id, chapter_id?, type, title?, url, lang? }

- Upload fichier (admin)
  - `POST /upload` form‑data `file`

Exemple cURL (création de livre):
```bash
curl -X POST \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Mon livre","languages":["fr","en"],"availability_ebook":true}' \
  https://api.votre-domaine.tld/backend-php/api/books
```

---
## 8. Connecter le frontend

1) Hébergez votre frontend (static) où vous voulez (LWS possible). Pour Vite:
```bash
cd willyread
bun install
bun run build
# uploadez le contenu de willyread/dist/ sur votre hébergement web
```

2) Configurez la base d’API côté frontend: ajoutez un `.env.production` (ou `.env`) à la racine du projet frontend avec:
```
VITE_API_BASE=https://api.votre-domaine.tld/backend-php/api
```

3) Remplacez les appels locaux par l’API (exemples):
- Auth: utilisez `/auth/login`, `/auth/register`, stockez le token en local (Authorization: Bearer). 
- Livres/Chapitres/Médias: utilisez `/books`, `/books/:id/chapters`, `/attachments` pour alimenter l’UI.

4) CORS: assurez‑vous que `CORS_ORIGIN` dans `config.php` correspond à l’URL du frontend.

5) Back‑office: utilisez‑le pour créer votre catalogue; l’app reflète ces données via l’API.

> Note: l’app actuelle contient une auth locale de démo; la connexion à l’API consiste à brancher les fetchs sur `VITE_API_BASE` et à remplacer le stockage local des comptes par le token API.

---
## 9. Sécurité & bonnes pratiques

- HTTPS obligatoire (Let’s Encrypt activable sur LWS)
- CORS: n’autoriser que l’origine du frontend
- Mots de passe: `password_hash` / `password_verify` (déjà en place)
- Sessions: tokens stockés en DB avec `expires_at` → ajouter une tâche CRON (hebdomadaire) pour purger les sessions expirées:
  ```sql
  DELETE FROM sessions WHERE expires_at < NOW();
  ```
- Uploads: conserver `uploads/` non indexable (optionnel: `.htaccess` avec `Options -Indexes`)
- Rôles: `users.role` (admin/user). Par défaut le premier user peut être admin; ne laissez pas d’inscriptions publiques ouvertes si non voulu.

---
## 10. OAuth & reCAPTCHA (optionnel)

- OAuth: ajoutez des endpoints (Google/Apple/Facebook) côté backend (bibliothèques SDK officielles) et stockez `provider` + `provider_id`.
- reCAPTCHA: côté frontend (v3/invisible) et vérification serveur (Google API) avant `register`/`login`.

---
## 11. Sauvegardes & logs

- Sauvegardes MySQL quotidiennes via LWS + export régulier de `uploads/`
- Activez les logs PHP (LWS) pour débogage. Conservez les versions de `config.php` en dehors du dépôt public.

---
## 12. Dépannage rapide

- 500 sur l’API: vérifier `config.php` (DB), droits `uploads/`, version PHP.
- 404 API: vérifier `.htaccess` (mod_rewrite activé côté LWS).
- CORS blocant: ajuster `CORS_ORIGIN` et nettoyer le cache navigateur.
- Auth échoue: tester `/auth/me` avec le token; vérifier `sessions.expires_at`.

---
## 13. Roadmap recommandée

1) Déployer le backend sur LWS + créer le compte admin
2) Connecter le frontend (VITE_API_BASE) et tester `/books`
3) Entrer le catalogue via le back‑office
4) Activer HTTPS + CORS strict
5) (Optionnel) OAuth + reCAPTCHA
6) Sauvegardes & monitoring

---
## 14. Support

Je peux réaliser l’installation sur LWS et brancher totalement le frontend à l’API (auth réelle, synchro des livres/chapitres/médias). Fournissez vos accès FTP/DB ou un compte dédié.

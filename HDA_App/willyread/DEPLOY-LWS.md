# Déploiement Willyread sur LWS (PHP + MySQL)

Ce guide explique comment héberger le backend PHP (API + back‑office) et connecter le frontend.

## 1) Pré‑requis
- Hébergement LWS avec PHP 8.1+ et MySQL
- Accès FTP + phpMyAdmin
- Un domaine ou sous‑domaine pour le backend (ex: api.votre‑domaine.tld)

## 2) Fichiers à uploader
- Dossier `backend-php/` complet à envoyer dans un répertoire web (ex: `/www/backend-php`)
- Vérifiez que `backend-php/uploads/` est inscriptible (chmod 755/775 selon l’hébergeur)

## 3) Base de données
- Créez une base MySQL depuis le panel LWS
- Ouvrez phpMyAdmin → **Importer** → uploadez `backend-php/schema.sql`
- (Optionnel analytics) Importez aussi `backend-php/schema-analytics.sql` pour activer le tableau de bord des visites

## 4) Configuration
- Éditez `backend-php/config.php` et renseignez:
  ```php
  const DB_HOST = 'localhost';
  const DB_NAME = '...';
  const DB_USER = '...';
  const DB_PASS = '...';
  const APP_URL = 'https://api.votre-domaine.tld';
  const CORS_ORIGIN = 'https://app.votre-domaine.tld'; // URL du frontend
  ```
- Laissez `UPLOAD_DIR` et `UPLOAD_URL` par défaut (uploads sous `backend-php/uploads`)
- Le fichier `.htaccess` inclus route toutes les requêtes vers `api/index.php`.

## 5) Accès back‑office
- Rendez‑vous sur `https://api.votre-domaine.tld/admin/login.php`
- Créez un 1er compte admin via l’API (ou directement en DB) :
  - Depuis phpMyAdmin, insérez une ligne dans `users`:
    - email: votre email
    - password_hash: utilisez `password_hash('votre_mdp', PASSWORD_DEFAULT)` (via un script PHP rapide ou la console PHP), ou changez provisoirement `provider`/`role`.
- Connectez‑vous et commencez à créer des livres/chapitres/médias.

## 6) API REST (extraits)
- `POST /api/auth/register` { email, name, password }
- `POST /api/auth/login` { email, password } → token Bearer
- `GET  /api/auth/me`
- `GET  /api/books`
- `POST /api/books` (admin)
- `GET  /api/books/:id`
- `PUT  /api/books/:id` (admin)
- `DELETE /api/books/:id` (admin)
- `GET  /api/books/:id/chapters`
- `POST /api/books/:id/chapters` (admin)
- `GET  /api/attachments?bookId=ID`
- `POST /api/attachments` (admin)
- `POST /api/upload` (form‑data file)

Les endpoints admin exigent un header `Authorization: Bearer <token>`.

## 7) Connexion du frontend
- Dans le frontend (Vite), créez un fichier `.env` avec:
  ```
  VITE_API_BASE=https://api.votre-domaine.tld/api
  ```
- Implémentez les appels dans `src/backend/api.ts` (exemple fourni) pour lister livres, attachments, etc.
- Déployez le frontend (PWA/Capacitor) où vous souhaitez; autorisez l’origine côté backend (CORS_ORIGIN).

## 8) Sécurité & production
- Remplacez `CORS_ORIGIN='*'` par l’URL exacte de votre app
- Mettez `uploads/` non indexable (un `.htaccess` `Options -Indexes` si besoin)
- Activez HTTPS (Let’s Encrypt sur LWS)
- Pour OAuth réels (Google/Apple/Facebook): ajoutez des endpoints dédiés ou passez à un framework plus complet (Laravel) si souhaité

## 9) Sauvegardes
- Sauvegardes DB quotidiennes (LWS) + copie régulière des `uploads/`

---
Support: fournissez votre accès FTP et DB (ou un compte dédié) si vous souhaitez que j’effectue l’installation pour vous.

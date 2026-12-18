# 🚗 CNH Service - Lavage Auto à Domicile

Site web professionnel avec backend Node.js pour une entreprise de lavage auto à domicile au Canada.

## 🚀 Démarrage rapide

```bash
# Installer les dépendances
npm install

# Lancer le serveur
npm start

# Le serveur démarre sur http://localhost:3000
```

## 📁 Structure du projet

```
├── server.js          # Serveur Express (API REST)
├── database.js        # Base de données : Turso (Vercel) ou SQLite locale (sql.js)
├── package.json       # Dépendances Node.js
├── vercel.json        # Configuration de déploiement Vercel (serverless)
├── ecosystem.config.js# Configuration PM2 (production VPS)
├── .env.example       # Variables d'environnement (copier vers .env)
├── deploy/
│   └── nginx-cnh.conf # Exemple de reverse proxy Nginx
├── scripts/
│   ├── backup-db.js   # Sauvegarde DB + rétention (npm run backup)
│   ├── set-password.js# Changer le mot de passe admin (local ou Turso)
│   └── purge-old-data.js # Purge données anciennes Loi 25 (npm run purge)
├── mailer.js          # Module d'envoi d'emails (Resend/Brevo)
├── test/
│   └── audit.test.js  # Tests sécurité & conformité (npm test)
├── cnh_service.db     # Base de données locale (auto-générée, hors Vercel)
├── public/
│   ├── index.html     # Site principal (hero avec vidéo réelle de fond)
│   ├── reservation.html  # Page de réservation avec calendrier
│   ├── admin.html     # Dashboard admin protégé (réservations, laveurs, tarifs…)
│   ├── laveur.html    # Espace laveur mobile (missions, carte, partage GPS)
│   ├── suivi.html     # Suivi client par lien sécurisé (/suivi/<jeton>)
│   ├── videos/        # Vidéo du hero (MP4 sans son) + poster
│   ├── install.html   # Page installation PWA
│   ├── offline.html   # Page hors connexion
│   ├── confidentialite.html # Politique de confidentialité (Loi 25)
│   ├── conditions.html     # Conditions d'utilisation
│   ├── robots.txt     # Robots.txt pour SEO
│   └── sitemap.xml    # Sitemap XML pour SEO
└── README.md
```

## 🔐 Accès Admin

| Champ | Valeur |
|-------|--------|
| URL | http://localhost:3000/admin |
| Utilisateur | `admin` |
| Mot de passe | **défini via `ADMIN_INITIAL_PASSWORD`** — voir `scripts/set-password.js` |

> ⚠️ **Sécurité** : À la première installation, **aucun admin n'est créé automatiquement**.
> Définissez la variable d'environnement `ADMIN_INITIAL_PASSWORD` (minimum **12 caractères**)
> avant le premier démarrage pour créer le compte initial.
>
> Si un compte admin existe déjà avec le mot de passe par défaut historique (`cnh2026`),
> la connexion est bloquée au démarrage avec un message explicite.
> Lancez immédiatement :
>
> ```bash
> node scripts/set-password.js            # saisie interactive (masquée)
> # ou sans interaction (CI) :
> ADMIN_PASSWORD='motdepasse12caracteres' node scripts/set-password.js
> ```
>
> Le script fonctionne aussi bien sur la base locale (`cnh_service.db`) que sur
> Turso (définissez `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`), et invalide les
> sessions existantes de l'utilisateur après le changement.

## 👷 Laveurs & suivi GPS

- Les comptes **laveurs** se créent dans l'admin, onglet **Laveurs** (nom, utilisateur, mot de passe ≥ 8 caractères, email/téléphone optionnels).
- Un laveur se connecte sur `/laveur` (page mobile, `noindex`). Il ne voit que les missions qui lui sont assignées dans l'onglet **Réservations** de l'admin.
- Statuts de mission : `assigned` → `accepted` → `en_route` → `arrived` → `completed`.
- Le laveur peut ouvrir une carte Leaflet/OpenStreetMap de la mission et partager sa position **après acceptation**. Le partage et les coordonnées sont arrêtés dès le signal d'arrivée ou de fin de mission.
- Chaque réservation porte un **jeton de suivi** aléatoire (48 caractères hex). Le lien `/suivi/<jeton>` (copiable depuis l'admin ou l'espace laveur) affiche au client le statut, l'adresse et la position du laveur, sans ses données privées (nom, email, téléphone, notes, prix).
- La destination est géocodée avec **Nominatim (OpenStreetMap)** puis mise en cache (`dest_lat`/`dest_lng`). Pour désactiver le géocodage (tests, mode hors ligne) : `GEOCODING_DISABLED=1`. Les adresses sont envoyées à OpenStreetMap ; à mentionner dans la politique de confidentialité.
- Les coordonnées GPS (`dest_lat`, `dest_lng`, `washer_lat`, `washer_lng`, `washer_location_at`) sont purgées par `npm run purge` (option `coordinates`, incluse par défaut) pour les missions passées ou clôturées.

## 💰 Tarifs

Tous les montants affichés sur le site (services à l'unité, forfaits, options et
extras, ainsi que le supplément éventuel par type de véhicule) vivent dans la
table `pricing` et se modifient depuis l'admin, onglet **Tarifs** : prix,
description, icône, ordre d'affichage et visibilité (`Actif`), sans toucher au
code. L'accueil et la page de réservation rechargent la grille via
`/api/pricing` (le HTML statique de l'accueil sert de repli si l'API est
indisponible).

Les **types de véhicule** (`category = 'vehicle'`) alimentent la liste déroulante
du formulaire de réservation ; leur prix est un supplément ajouté automatiquement
au total. Tous sont à **0 $** par défaut, donc « tout type de véhicules = même
prix » : saisissez un montant (ex. +15 $ pour un SUV) pour différencier, ou
laissez 0 pour ne rien facturer de plus.

Le total estimé d'une réservation (service/forfait + extras cochés) est calculé
**côté serveur** au moment de la réservation, à partir de la grille, puis figé
dans `reservations.price_total` — l'historique reste donc juste même si les prix
changent ensuite.

## 📡 API Endpoints

### Auth
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/login` | Connexion admin ou laveur (renvoie `role`: `admin` ou `washer`) |
| POST | `/api/auth/logout` | Déconnexion |
| GET | `/api/auth/verify` | Vérifier le token (`valid`, `role`, `name`) |

### Laveurs (admin)
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/washers` | Lister les laveurs (sans hash de mot de passe) |
| POST | `/api/washers` | Créer un laveur |
| PATCH | `/api/washers/:id` | Modifier profil, statut actif ou réinitialiser le mot de passe |
| DELETE | `/api/washers/:id` | Supprimer et désassigner ses missions |

### Espace laveur (rôle `washer`)
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/washer/missions` | Missions assignées au laveur connecté |
| PATCH | `/api/washer/missions/:id` | Changer le statut de mission (`accepted`, `en_route`, `arrived`, `completed`) |
| GET | `/api/washer/missions/:id/map` | Destination géocodée, position live, jeton de suivi |
| PATCH | `/api/washer/missions/:id/location` | Partager la position (accepté/en route seulement) |

### Suivi client (public, sans compte)
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/tracking/:token` | Statut, adresse, position live du laveur (sans données privées) |
| GET | `/suivi/:token` | Page mobile de suivi par lien sécurisé |

### Contacts
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/contacts` | Envoyer un message |
| GET | `/api/contacts` | Lister les contacts (admin) |
| PATCH | `/api/contacts/:id` | Modifier le statut |

### Réservations
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/reservations/slots?date=YYYY-MM-DD` | Créneaux disponibles |
| POST | `/api/reservations` | Créer une réservation |
| GET | `/api/reservations` | Lister les réservations (admin) |
| GET | `/api/reservations/export.csv` | Export CSV de toutes les réservations, extras et total inclus (admin, filtre `status` optionnel) |
| PATCH | `/api/reservations/:id` | Modifier le statut et/ou assigner un laveur (`washer_id`, `null` pour désassigner) |
| DELETE | `/api/reservations/:id` | Supprimer |

### Stats & Settings
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/stats/dashboard` | Statistiques (admin) |
| POST | `/api/stats/visit` | Enregistrer une visite |
| GET | `/api/stats/public` | Compteurs publics (voitures lavées, note) |
| GET | `/api/settings` | Paramètres publics |
| PUT | `/api/settings` | Modifier les paramètres (admin) |

### Tarifs (grille tarifaire)
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/pricing` | Grille publique (lignes actives uniquement) |
| GET | `/api/pricing/admin` | Toutes les lignes, y compris désactivées (admin) |
| POST | `/api/pricing` | Ajouter un tarif (admin) |
| PATCH | `/api/pricing/:id` | Modifier un tarif (admin) |
| DELETE | `/api/pricing/:id` | Supprimer un tarif (admin) |

### Témoignages
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/testimonials` | Témoignages approuvés (public) |
| POST | `/api/testimonials` | Soumettre un témoignage (modération) |
| GET | `/api/testimonials/admin` | Lister tous les témoignages (admin) |
| PATCH | `/api/testimonials/:id` | Approuver / masquer (admin) |
| DELETE | `/api/testimonials/:id` | Supprimer (admin) |

## 🗄️ Base de données

Deux modes, détectés automatiquement dans `database.js` :

- **Turso** (libSQL/SQLite managé) — activé quand `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` sont définis. **Requis sur Vercel**, où le filesystem est éphémère et en lecture seule. La base persiste côté Turso, et les sessions admin sont stockées en base pour survivre aux cold starts serverless.
- **Local** (sql.js) — mode par défaut (dev / VPS). La base `cnh_service.db` est sauvegardée automatiquement toutes les 30 secondes.

Tables :
- `admin_users` — Utilisateurs administrateurs
- `contacts` — Messages du formulaire de contact
- `reservations` — Réservations en ligne (colonne `extras` : options de soins esthétiques et extras choisis)
- `settings` — Paramètres du site
- `stats` — Statistiques de visite
- `pricing` — Grille tarifaire : services à l'unité, forfaits, types de véhicule (suppléments) et options/extras (éditable depuis l'admin)
- `testimonials` — Témoignages clients (modérés)
- `sessions` — Tokens de session (colonne `role` : `admin` ou `washer`)
- `washers` — Comptes laveurs (mot de passe bcrypt, actif/inactif)

Colonnes ajoutées à `reservations` : `washer_id`, `mission_status`, `tracking_token`, `dest_lat`, `dest_lng`, `washer_lat`, `washer_lng`, `washer_location_at`. Les migrations sont additives (aucune perte de données).

## 🌐 Déploiement (VPS Linux + PM2 + Nginx)

### 1. Prérequis
- Un VPS (DigitalOcean, Linode, OVH, …) avec Node.js ≥ 18 : `node -v`
- PM2 global : `npm install -g pm2`
- Nginx : `sudo apt install nginx`

### 2. Installation de l'application
```bash
# Uploader le dossier du projet sur le serveur, puis :
cd cnh-service
npm install --omit=dev          # ou: npm install
cp .env.example .env            # ajuster PORT etc. si besoin
node server.js                  # test rapide -> http://localhost:3000
```

### 3. Lancer avec PM2 (redémarrage auto + au reboot)
```bash
mkdir -p logs
pm2 start ecosystem.config.js
pm2 save
pm2 startup                  # exécuter la commande affichée
pm2 logs cnh-service         # voir les logs
pm2 restart cnh-service      # après un futur déploiement
```

### 4. Reverse proxy Nginx + HTTPS
```bash
sudo cp deploy/nginx-cnh.conf /etc/nginx/sites-available/cnhservice
sudo ln -s /etc/nginx/sites-available/cnhservice /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d cnhservice.com -d www.cnhservice.com   # HTTPS auto
```
Le fichier `deploy/nginx-cnh.conf` contient la config prête à l'emploi (proxy vers `127.0.0.1:3000`, gzip, commentaires pour certbot).

### 5. Sauvegardes automatiques (script + cron)
La base SQLite (`cnh_service.db`) est écrite automatiquement toutes les 30 s par l'application.
Le script `scripts/backup-db.js` vérifie l'intégrité de la base puis enregistre une copie horodatée dans `backups/`, en ne conservant que les 30 plus récentes (`--keep` pour changer).

Test rapide :
```bash
mkdir -p logs backups
npm run backup                 # ou : node scripts/backup-db.js --dir /var/backups
ls backups/                    # -> cnh_service_2026-09-03T14-05-00.db
```

Planification quotidienne avec cron (2 h 30 du matin) :
```bash
crontab -e
# ajouter la ligne suivante (adapter le chemin du projet et le chemin de node) :
30 2 * * * cd /var/www/cnh-service && /usr/bin/node scripts/backup-db.js >> logs/backup.log 2>&1
```
Conseils :
- Vérifier régulièrement `tail -f logs/backup.log` (ligne `Backup OK : ...`)
- Pour une rétention de 90 jours : `--keep 90`
- Sauvegarder aussi le dossier sur un stockage externe (ex. rsync hebdomadaire de `backups/`)
- Cron s'exécute avec la base au repos la nuit : la copie est fiable même sans arrêter PM2

Conseils :
- Vérifier régulièrement `tail -f logs/backup.log` (ligne `Backup OK : ...`)
- Pour une rétention de 90 jours : `--keep 90`
- Sauvegarder aussi le dossier sur un stockage externe (ex. rsync hebdomadaire de `backups/`)
- Cron s'exécute avec la base au repos la nuit : la copie est fiable même sans arrêter PM2

### 6. Tests & Purge (Loi 25)

**Tests unitaires** (sécurité, validation, XSS, consentement, rôles, GPS, CSP, etc.) :
```bash
npm test
```
La suite utilise une base SQLite temporaire isolée (`DB_PATH`) et n'écrit jamais dans `cnh_service.db`.

**Purge des données anciennes** (Loi 25, rétention paramétrable) :
```bash
# Mode dry-run (défaut) — affiche ce qui serait purgé
npm run purge

# Exécution réelle — purge les données > 36 mois (défaut)
npm run purge -- --execute

# Rétention personnalisée (ex. 24 mois)
npm run purge -- --months 24 --execute

# Tables spécifiques
npm run purge -- --tables contacts,reservations --execute

# Coordonnées GPS uniquement (missions passées ou clôturées)
npm run purge -- --tables coordinates --execute
```

### 7. Vérifications finales
- Ouvrir `https://www.cnhservice.com` et `/admin`
- Si vous fixez `CORS_ORIGIN` dans `.env`, seuls ces domaines sont autorisés via l'API
- Firewall : n'ouvrir que les ports 80 et 443 (le port Node reste interne)

## ▲ Déploiement Vercel (serverless + Turso)

### 1. Créer une base Turso
```bash
# Installer l'outil Turso puis créer une base (gratuit pour démarrer)
npm install -g @libsql/cli     # ou: curl -sSfL https://get.tur.so/install.sh | bash
turso auth login
turso db create cnh-service
turso db show cnh-service      # récupérer l'URL (libsql://cnh-service-xxxx.turso.io)
turso db tokens create cnh-service   # récupérer le token d'accès
```

### 2. Connecter le dépôt sur Vercel
1. Importer le dépôt GitHub sur https://vercel.com (framework : **Other**).
2. Ajouter les variables d'environnement :
   - `TURSO_DATABASE_URL` → l'URL `libsql://...` de la base
   - `TURSO_AUTH_TOKEN` → le token généré
   - `ADMIN_INITIAL_PASSWORD` → mot de passe admin initial (**>=12 caractères**, requis au premier déploiement)
   - `CORS_ORIGIN` → ex. `https://cnhservices.ca,https://www.cnhservices.ca`
   - `MAIL_PROVIDER` → `resend` ou `brevo` (pour notifications email)
   - `MAIL_API_KEY` → clé API du fournisseur d'emails
   - `MAIL_FROM` → ex. `CNH Service <noreply@cnhservices.ca>`
   - `NOTIFY_TO` → email destinataire des notifications admin (ex. propriétaire)
   - `NOTIFY_TO_NAME` → nom affiché pour le destinataire
3. Déployer. `vercel.json` route toutes les requêtes vers `server.js` (les sessions et les données vivent dans Turso, pas sur le filesystem).
4. Ouvrir `https://<projet>.vercel.app/admin` — connectez-vous avec le compte `admin` créé au premier démarrage (mot de passe = `ADMIN_INITIAL_PASSWORD`), puis **changez immédiatement le mot de passe** avec `node scripts/set-password.js` (en définissant `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` pour viser la base Turso).

> Les fichiers `cnh_service.db`, `backups/` et le script `scripts/backup-db.js` ne servent qu'en mode local/VPS : sur Vercel, les sauvegardes sont gérées par Turso.

# Rapport final — Évolution CNH Service

Date : 18 décembre 2026
Branche de travail : `feature/cnh-evolution`
Production (`main`) : intacte, aucun merge automatique, aucun déploiement effectué.

## 1. Résumé par phase

| Phase | Contenu | État |
|-------|---------|------|
| 0 | Audit initial, création de la branche `feature/cnh-evolution` | Terminé |
| 1 | Analyse de référence, direction artistique bleu nuit/bleu ciel, plan photo | Terminé |
| 2 | Refonte visuelle du site public avec les photos réelles `CNH-PHOTOS/` (WebP), galerie + lightbox, FAQ, sections | Terminé |
| 3 | Parcours de réservation : accessibilité, validation, calendrier 90 jours, pré-sélection, CSP, service worker | Terminé |
| 4 | Gestion des laveurs : rôles, onglet admin, espace mobile `/laveur`, statuts de mission, CSP admin | Terminé |
| 5 | GPS Leaflet/OpenStreetMap, partage de position, lien de suivi sécurisé `/suivi/<jeton>`, arrêt à l'arrivée, purge des coordonnées | Terminé |
| 5 bis | Vidéo réelle `CNH-PHOTOS/VID-20261208-WA0006.mp4` en fond du hero | Terminé |
| 6 | Tests d'audit corrigés et complétés, CI, validation de la prestation réservée | Terminé |
| 7 | Rapport final, sauvegarde, plan de retour arrière | Terminé |

## 2. Commits sur `feature/cnh-evolution`

- `0e048ad` Reprendre les correctifs de fix/audit-complet dans feature/cnh-evolution
- `8bedca9` Phase 2 : refonte du site public avec les photos réelles CNH Service
- `9ddd520` Phase 3 : améliorer le parcours de réservation
- `1eac0f5` Phase 4 : ajouter la gestion des laveurs et l'espace mobile
- `939383e` Phase 5 : ajouter le suivi GPS sécurisé et la purge des coordonnées
- `74c8d83` Hero : ajouter la vidéo réelle en fond de section
- Commit final Phase 6/7 : tests, CI, README et ce rapport

## 3. Principaux changements

### Site public
- Hero avec vidéo réelle optimisée : `public/videos/hero-cnh.mp4` (H.264 muet, 512×384, 41,5 s, 653 Ko) + poster `hero-poster.jpg`. Chargement progressif : pas de vidéo si `prefers-reduced-motion`, économie de données ou 2G. Repli sur le dégradé et l'image existants.
- Photos réelles uniquement (dossier `CNH-PHOTOS/` ignoré par Git), pas de photos de stock ni Unsplash.
- Compteurs non réels masqués, contenus commerciaux non inventés.
- `public/reservation.html` : validation, accessibilité, calendrier borné à 90 jours, pré-sélection `/reservation?service=...`, erreurs inline, consentement.
- `/laveur` : espace mobile pour les laveurs (connexion, missions, carte, partage GPS, statuts).
- `/suivi/<jeton>` : page client mobile de suivi par lien sécurisé (`noindex`).

### Administration
- Page `/admin` sans gestionnaires d'événements inline (compatible CSP `script-src-attr 'none'`).
- Onglet **Laveurs** : création, modification, activation/désactivation, réinitialisation de mot de passe, suppression (missions désassignées).
- Onglet **Réservations** : assignation d'un laveur, colonne statut de mission, bouton de copie du lien de suivi.
- Rôles séparés : un laveur ne peut pas appeler les routes admin, un admin ne peut pas appeler les routes laveur. Désactivation ou changement de mot de passe = sessions révoquées.

### Serveur et base
- Nouvelles tables/colonnes (migrations additives) : `washers`, `sessions.role`, `reservations.washer_id`, `mission_status`, `tracking_token`, `dest_lat`, `dest_lng`, `washer_lat`, `washer_lng`, `washer_location_at`.
- Jeton de suivi aléatoire de 48 caractères hex, index unique.
- `/api/tracking/:token` ne renvoie aucune donnée privée (nom, email, téléphone, notes, prix, extras, plaque) et ne renvoie plus de coordonnées pour une mission terminée ou annulée.
- Position live acceptée uniquement après acceptation et avant l'arrivée, expirée après 10 minutes, effacée à l'arrivée, à la fin, à la désassignation ou à la suppression du laveur.
- La prestation réservée est maintenant refusée (400) si elle n'est pas active et réservable dans la grille tarifaire.
- Géocodage destination via Nominatim/OpenStreetMap, mis en cache. Désactivable avec `GEOCODING_DISABLED=1`.
- `scripts/purge-old-data.js` : ajout de la purge `coordinates` (missions passées ou clôturées), correction de l'import `usingTurso`.
- Mode test : `DB_PATH` permet une base temporaire isolée ; la minuterie d'auto-sauvegarde ne bloque plus la fin des processus.

### Sécurité et Loi 25
- CSP : suppression des références Unsplash, ajout des tuiles OpenStreetMap et de cdnjs (Leaflet/Font Awesome), `script-src-attr 'none'`.
- `/admin`, `/laveur` et `/suivi` : `X-Robots-Tag: noindex`, jamais mis en cache par le service worker (cache `cnh-static-v7`).
- Jetons de session stockés en SHA-256, sessions 7 jours, limitation de débit, honeypot, consentement obligatoire.
- Purge des coordonnées GPS et des anciennes données disponible en mode simulation par défaut.

### CI
- Déclenchement sur `feature/**` et `fix/**`.
- Vérification des secrets corrigée (recherche de vrais jetons, contrôle que `.env` n'est pas suivi) ; ajout des contrôles de syntaxe `public/sw.js` et `test/audit.test.js`.

## 4. Tests effectués

### Suite automatisée
```
npm test
```
Résultat final : **64 tests, 64 réussis, 0 échec**, durée ≈ 5 s, base temporaire isolée.

Couvre : authentification, XSS, validation et anti-spam, limitation de débit, logique de réservation, export CSV, absence de références Laurentides/Vercel, consentement, en-têtes de sécurité, rôles et laveurs, suivi GPS et lien sécurisé, absence de handlers inline, service worker, vidéo du hero, purge des coordonnées.

### Vérifications navigateur (Playwright/Chrome, sessions précédentes)
- Phase 3 : 17 contrôles (formulaire de réservation, CSP, console sans erreur).
- Phase 4 : 49 contrôles API + 21 contrôles interface (admin, laveur mobile, assignation, statuts).
- Phase 5 : 38 contrôles API + 25 contrôles interface (carte Leaflet, partage GPS simulé, arrêt à l'arrivée, suivi client, vidéo, `prefers-reduced-motion`).
- Purge testée en simulation et en exécution réelle sur une réservation ancienne avec coordonnées.
- La vidéo finale (512×384) a été vérifiée en lecture dans Chrome ; capture du hero examinée.

### Non vérifié / limites
- Preview Vercel et isolation des variables Turso : **à confirmer avant tout test en ligne** (le `.env` local pointe vers la base réelle).
- Géocodage Nominatim réel non testé (désactivé pendant les tests locaux) : à vérifier en ligne.
- GPS testé avec position simulée dans Chrome ; nécessite HTTPS et l'autorisation de localisation sur un vrai téléphone.
- `/laveur` et `/suivi` non examinés sur un téléphone physique.
- Vidéo limitée à 512×384 pour rester légère (653 Ko) ; qualité volontairement réduite car affichée sous un voile sombre.
- `npm audit` (réseau) et la CI GitHub n'ont pas été exécutés dans cette session.

## 5. Sauvegarde

- Sauvegarde locale effectuée avant la clôture :
  `backups/cnh_service_2026-12-18T17-13-21.db` (77 824 octets, contrôle d'intégrité SQLite OK).
- Commande : `npm run backup` (rétention 30 fichiers par défaut, `--keep` pour modifier).
- Le dossier `backups/` est ignoré par Git.
- Sur Vercel/Turso : sauvegardes gérées par Turso. Avant tout déploiement, faire un dump (`turso db dump` ou sauvegarde depuis le tableau de bord) ou créer une base de préproduction et vérifier que la Preview n'utilise pas la base de production.

## 6. Plan de retour arrière

### Production
- Aucun déploiement ni merge n'a été fait. `main` et la production n'ont pas changé.
- Pour ignorer cette évolution : ne pas fusionner `feature/cnh-evolution`, ou supprimer la Preview.

### Code (préproduction / local)
```bash
# Arrêter le serveur local, puis revenir à la version précédente
git checkout main
# ou annuler un commit précis sans réécrire l'historique
git revert <commit>
```
Les migrations de base sont **additives** (nouvelles tables/colonnes, valeurs par défaut). Un ancien code continue de fonctionner sur une base migrée. Pour repartir d'un schéma antérieur propre, restaurer la sauvegarde ci-dessous.

### Base locale
```bash
# Arrêter le serveur (Ctrl+C ou pm2 stop cnh-service)
cp backups/cnh_service_2026-12-18T17-13-21.db cnh_service.db
# Redémarrer le serveur
npm start
```

### Base Turso (si déployée plus tard)
- Restaurer la sauvegarde Turso créée avant le déploiement (tableau de bord Turso, `turso db dump` / import, ou nouvelle base + mise à jour des variables d'environnement Vercel).
- La purge `--execute` des coordonnées GPS est irréversible pour ces coordonnées (les autres champs ne sont pas touchés par `--tables coordinates`). La purge des réservations anciennes anonymise les champs client : ne l'exécuter qu'après sauvegarde.

### Vidéo du hero
- Pour retirer uniquement la vidéo : `git revert 74c8d83` ou supprimer `public/videos/hero-cnh.mp4` et `hero-poster.jpg` après avoir retiré le bloc vidéo de `public/index.html`. Le hero retombe sur le dégradé existant.

## 7. Points en attente de validation du propriétaire

- Mentions d'expérience, FAQ, politique de confidentialité et conditions (dont la mention du géocodage OpenStreetMap/Nominatim et des tuiles OSM).
- Tarifs définitifs et email de contact.
- Choix de la précision de la vidéo du hero si une version plus haute résolution est souhaitée.
- Isolation des variables Turso de la Preview Vercel avant tout test en ligne.

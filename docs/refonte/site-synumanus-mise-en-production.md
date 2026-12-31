# Mise en production — procédure (Dragon)

Version 1.0 — 23/11/2026. **À exécuter uniquement après validation de TawfiqDev (gate G4).**
État actuel : production hors ligne (décision CEO), pré-production `https://preprod.synumanus.fr` validée.

## 1. Préalables (bloquants)

| # | Point | Responsable |
|---|---|---|
| P1 | ~~Validation CEO du site, des tunnels et de l'offre « Diagnostic »~~ — validés le 24/11 (offre sans compte rendu écrit) ; reste le feu vert de publication | TawfiqDev |
| P2 | ~~Téléphone de l'hébergeur dans les mentions légales~~ — fait le 25/11 (+370 645 03378) | TawfiqDev → Law |
| P3 | ~~Réception de l'e-mail interne du formulaire~~ — confirmée le 25/11 | TawfiqDev |
| P4 | ~~`.env` privé de production~~ — recréé le 25/11, lu par le serveur (inscription newsletter de test réussie) | TawfiqDev |
| P5 | ~~Données de prospects retirées de `var/`~~ — retirées du suivi Git le 25/11 (restent dans l'historique) | Dragon |

Contenu du `.env` de production (valeurs secrètes saisies par TawfiqDev, jamais dans le dépôt ni dans une conversation) :

```
SYNUMANUS_LOCAL_MOCK=0
SYSTEMEIO_API_KEY=<clé systeme.io>
SYSTEMEIO_NEWSLETTER_TAG_ID=2312383
SYNUMANUS_PROJECT_RECIPIENT=contact@synumanus.fr
SYNUMANUS_PROJECT_FROM=site@synumanus.fr
```

## 2. Déploiement

1. `python3 build.py` (configuration de production : vrai calendrier, indexation autorisée, CSS/JS versionnés, CSP générée).
2. Contrôles locaux : `python3 -m unittest test_build_security.py`, recette locale (axe, AC-18, tunnels).
3. Envoi : `scripts/hostinger-upload.py <auth> dist .` (jeton `hosting_files_generate-upload-url`, temporaire). Les fichiers sont envoyés un par un : rien d'autre n'est effacé (ne **pas** utiliser « deploy static archive », qui écrase le site).
4. Supprimer `public_html/.DS_Store` (fichier parasite) et vérifier qu'aucun fichier de la pré-production n'est servi par erreur sous `www`.
5. Purger le cache : `hosting_cache_clear` sur `synumanus.fr`.

## 3. Après l'envoi

1. Recette de production : `node tests/recette-preprod.cjs https://www.synumanus.fr` — attendus : vrai 404, 20 URL du sitemap en 200 ; le contrôle « non indexable » doit **échouer** en production (c'est normal : la production doit être indexée).
2. En-têtes : `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options` présents ; console du navigateur sans violation CSP.
3. Tâche planifiée des relances (README §worker) : déposer `scripts/project-reminders.php` dans `domains/synumanus.fr/scripts/` (hors `public_html`), lancer une fois `php scripts/project-reminders.php --check`, puis créer la tâche **chaque minute** (connecteur : `hosting_cron-jobs_create`, utilisateur `u473285295`) : `* * * * * cd ~/domains/synumanus.fr && /usr/bin/php scripts/project-reminders.php` (sans redirection, refusée par le connecteur).
4. systeme.io : redirection « Thank You » des pages calendrier → `https://www.synumanus.fr/demarrer-un-projet/?booking=confirmed` ; newsletter : première édition (brouillon n° 5644786) à compléter puis envoyer depuis systeme.io › Newsletters (voir `site-synumanus-tunnels.md`).
5. Test réel de bout en bout avec une adresse interne (formulaire, réservation sur le calendrier, newsletter), puis suppression des contacts de test.
6. Google Search Console : soumettre `https://www.synumanus.fr/sitemap.xml`. Nouvelle exploration Screaming Frog sur la production.

## 4. Retour arrière

La production étant vide aujourd'hui, le retour arrière consiste à remettre `public_html` dans son état actuel (`.htaccess` seul) : conserver une copie de l'`.htaccess` de production (relu le 23/11/2026, repris dans `src/static/.htaccess`). Pour les versions suivantes : sauvegarde Hostinger du jour avant tout envoi.

## 5. Sécurité en place

- CSP stricte générée au build : aucun `'unsafe-inline'`, scripts en ligne autorisés par empreinte SHA-256, cadres limités à `studio.synumanus.fr`, appels réseau limités au site. Vérifiée sans violation sur les 25 pages et les parcours (23/11).
- HSTS 1 an (sans sous-domaines, pour rester réversible), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Fichiers cachés refusés (`.env`, `.git`…), listing des dossiers désactivé.
- Jetons et clés : jamais dans le dépôt ; clé systeme.io côté serveur uniquement.

## 6. État au 25/11/2026 (publication)

| Étape | État |
|---|---|
| Site publié sur `https://www.synumanus.fr` (67 fichiers), cache purgé | ✅ |
| Redirections : `http` → `https`, `synumanus.fr` → `www`, `/form/` → formulaire | ✅ |
| En-têtes de sécurité (CSP, HSTS, X-Frame-Options, nosniff), fichiers cachés refusés | ✅ |
| Recette production 25/28 (3 écarts attendus : site indexable, vrai calendrier) ; Lighthouse 100/100/100/100 ; Screaming Frog 0 anomalie | ✅ |
| Script des relances déposé dans `domains/synumanus.fr/scripts/` | ✅ |
| `.env` de production | ✅ recréé et lu (newsletter testée en production, contact de test supprimé) |
| Tâche planifiée des relances | ✅ chaque minute (uid `0wWTqtT4cR`) : `echo RELANCES: \`/usr/bin/php /home/u473285295/domains/synumanus.fr/scripts/project-reminders.php 2>&1 \| paste -s -d ' '\`` ; `--check` OK, 1re exécution : 0 erreur |
| systeme.io : redirection « Thank You » des pages calendrier | ⏳ TawfiqDev (interface systeme.io) |
| Google Search Console : sitemap | ⏳ TawfiqDev |

### Notes d'exploitation (Dragon)
- Résultat de la dernière exécution : connecteur Hostinger `hosting_cron-jobs_output` (uid `0wWTqtT4cR`) → `RELANCES: {"booked":…,"reminded":…,"deferred":…,"errors":0}`.
- La sortie des tâches planifiées Hostinger n'est lisible que sous la forme `echo …` avec la commande entre accents graves, sans `cd`, sans `$` ni `%` (interprétés par le planificateur).
- `domains/synumanus.fr/scripts/diag-verrou.php` : diagnostic du 25/11, neutralisé (`exit`), à supprimer depuis le gestionnaire de fichiers hPanel.

### Ajouter une vidéo (page `/videos/`)
1. Dans `src/data/videos.json`, ajouter une entrée : `{"id": "<11 caractères après v= dans l'adresse YouTube>", "titre": "…", "theme": "…", "duree": "3 min", "description": "…"}`.
2. `python3 build.py` : un identifiant ou une adresse de chaîne invalide arrête le build. Dès la 1re vidéo, la page devient indexable et entre dans le sitemap.
3. Avant la 1re vidéo publiée : ajouter à la politique de confidentialité un paragraphe « Vidéos YouTube » (lecteur de Google chargé au clic, mode confidentialité renforcée) — à valider par TawfiqDev.

## 7. Publication du 02/12/2026

| Étape | État |
|---|---|
| Contenu : 7 nouvelles solutions, menus Média (Actus, Vidéos) et Ressources sans « Méthode », page `/videos/` (non indexée tant qu'elle est vide), 301 `/conseil-ia-generative/` → `/services/conseil-transformation/`, accueil : 4 piliers « Ce qui nous distingue » et « Nos garanties », textes « équipe / responsable de projet dédié » (accueil, Agence) | ✅ |
| Envoi : 78/78 fichiers dans `public_html`, cache `synumanus.fr` purgé | ✅ |
| Recette production `tests/recette-preprod.cjs` : 31/34 (3 écarts attendus : site indexable, vrai calendrier, événement réel 43565) | ✅ |
| Menus : `tests/parcours-menus.cjs` 180/180 ouvertures ; `tests/menu-solutions.cjs` OK sur toutes les pages, ordinateur et mobile | ✅ |
| Accessibilité : axe 0 défaut sur 13 pages × 2 tailles ; aucun débordement ; aucune erreur JS | ✅ |
| Lighthouse accueil : mobile 98/100/100/100, ordinateur 100/100/100/100 | ✅ |
| En-têtes : CSP avec `frame-src` YouTube sans cookie, HSTS | ✅ |
| Fichier obsolète `public_html/conseil-ia-generative/index.html` : jamais servi (redirection 301 prioritaire), à supprimer depuis hPanel à l'occasion | ⏳ TawfiqDev |

## 8. Publication du 07/12/2026

| Étape | État |
|---|---|
| Contenu : pages Réalisations, Notre méthode, Notre vision, Boîte à outils (`/ressources/`) ; Agence → À propos (sous-menu Qui sommes-nous / Notre méthode / Notre vision, photo du fondateur) ; Médilia (nom officiel) ; accueil « testable toutes les deux semaines » + réalisations réelles | ✅ |
| Envoi : 86/86 fichiers, cache `synumanus.fr` purgé | ✅ |
| Redirections : `/a-propos/agence/` → `/a-propos/` (règle de réécriture), `/conseil-ia-generative/` → `/services/conseil-transformation/` | ✅ |
| Recette production : 37/40 (3 écarts attendus : site indexable, vrai calendrier, événement réel) ; menus 288/288 ; 32 contrôles axe et débordement sans défaut | ✅ |
| Lighthouse accueil : mobile 93/100/100/100, ordinateur 100/100/100/100 | ✅ |
| Fichier obsolète `public_html/a-propos/agence/index.html` : jamais servi (redirection), à supprimer depuis hPanel avec `conseil-ia-generative/` | ⏳ TawfiqDev |

## 9. Publication du 07/12/2026 (soir) — mesure d'audience GA4

| Étape | État |
|---|---|
| GA4 `G-QW4S394R2W` avec bandeau de consentement ; politique de confidentialité mise à jour | ✅ |
| Envoi 87/87, cache purgé | ✅ |
| Contrôles en ligne : bandeau affiché, aucun appel Google avant accord ni après refus, « Gestion des cookies » rouvre le bandeau, gtag.js chargé après accord **sans violation CSP**, cookies 13 mois, événements `formulaire_etape` et `rendez_vous_reserve`, axe 0 avec bandeau, 320 px sans débordement | ✅ 12/12 |
| Recette production 37/40 (3 écarts attendus) ; menus 288/288 | ✅ |
| GA4 › Administration : conservation des données à régler sur 14 mois ; vérifier l'arrivée des premières données dans « Temps réel » | ⏳ TawfiqDev |

## 10. Publication du 08/12/2026

| Étape | État |
|---|---|
| Contenu : bandeau de consentement en bas à gauche ; réservation sans formulaire ni confirmation systeme.io visibles (option A : formulaire systeme.io réduit à l'e-mail pré-rempli, redirection vers la confirmation du site) ; étape 3 sans la consigne « 20 caractères » ; accueil sans démos interactives ; cas d'usage sans illustration à côté du titre ; service Logiciel SaaS retiré ; Radars Tech → Glossaire ; nouvelles illustrations Actus et Générateur ; animation du bouton WhatsApp ; défilement des chiffres « Nos garanties » | ✅ |
| Page calendrier réelle systeme.io (44283209) : champs Nom, Prénom, Téléphone retirés, e-mail pré-rempli seul | ✅ |
| Envoi : 84/84 fichiers, cache `synumanus.fr` purgé | ✅ |
| Redirections 301 : `/services/logiciel-saas/` → `/applications-web-metier/`, `/ressources/radars-tech/` → `/ressources/glossaire/` | ✅ |
| Recette production 38/41 (3 écarts attendus : site indexable, vrai calendrier, événement réel) ; menus 276/276 ; axe 0 défaut sur 13 pages | ✅ |
| Contrôles en ligne 8/8 : bandeau (x = 24 px, 400 px), aucun appel Google avant accord, animation WhatsApp, chiffres, accueil sans démos, iframe du vrai calendrier avec e-mail, formulaire systeme.io à 1 champ pré-rempli (sans réservation) | ✅ |
| Section « Technologies » de la page Applications web & métier : textes validés le 09/12, publiée le 09/12 (1 fichier envoyé, cache purgé ; contrôles en ligne 10/10 : 4 cartes, axe 0, aucun débordement à 320 px, aucune erreur JS) | ✅ |
| Dossiers obsolètes à supprimer depuis hPanel : `services/logiciel-saas/`, `ressources/radars-tech/` (jamais servis : redirections) | ⏳ TawfiqDev |

## 11. Publication du 16/12/2026

| Étape | État |
|---|---|
| Contenu validé par le CEO : À propos (histoire du fondateur, mot du fondateur en 4 questions avec photo visible pendant la lecture, raison d'être / mission / 3 axes / vision / valeurs, équipe agile, qualité des livraisons) ; Notre méthode réécrite (méthode agile, IA sous contrôle humain) ; Accueil (un développeur mobile senior, conseil honnête) ; pages solutions (sections de confiance, logos des technologies) ; Actus (seul l'article RGPD) | ✅ |
| Page « Notre vision » supprimée : redirection 301 `/notre-vision/` → `/a-propos/` (vérifiée en ligne) | ✅ |
| Envoi : 85/85 fichiers, cache `synumanus.fr` purgé | ✅ |
| Recette production 39/42 (3 écarts attendus : site indexable, vrai calendrier, événement réel) ; menus 264/264 ; axe 0 défaut sur 7 pages (ordinateur et mobile) | ✅ |
| Dossier obsolète à supprimer depuis hPanel : `notre-vision/` (jamais servi : redirection) | ⏳ TawfiqDev |

## 12. Publication du 20/12/2026

| Étape | État |
|---|---|
| Contenu validé par le CEO le 17/12 : menu reconstruit (Solutions en 3 colonnes dont les titres mènent aux piliers ; Média : Actualités, Vidéos ; À propos : Qui sommes-nous ?, Notre histoire, Notre méthode, Nos engagements) ; 5 nouvelles pages (Audit & conseil technique, Création de sites internet, Applications web métier, API & intégrations, Automatisation des processus) ; pilier renommé « Solutions web & métier » | ✅ |
| Envoi : 90/90 fichiers, cache `synumanus.fr` purgé ; les 5 nouvelles pages répondent 200, `/notre-vision/` toujours en 301 | ✅ |
| Recette production 44/47 (3 écarts attendus : site indexable, vrai calendrier, événement réel) ; menu Solutions OK sur toutes les pages | ✅ |
| Parcours des menus en ligne : arrêt sur mobile à « À propos › Notre histoire » depuis la page À propos (le lien vers une section de la même page laissait le menu ouvert). Correctif dans `v2/ds.js` (menu refermé après un lien vers une section de la page ; panneau mobile qui suit l'en-tête pendant le défilement) : vérifié en local (300/300 ouvertures) et en pré-production (recette 47/47, 4/4 liens vers une section) | ✅ publié le 20/12 avec accord de TawfiqDev (90/90 fichiers, cache purgé ; en ligne : recette 44/47 attendu, 4/4 liens vers une section, menus 300/300) |

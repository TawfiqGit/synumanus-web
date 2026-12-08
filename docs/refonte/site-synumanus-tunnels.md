# Tunnels de conversion — newsletter et campagne « Diagnostic automatisation »

Version 1.0 — 23/11/2026 — Lili (parcours), Law (développement, systeme.io), Dragon (publication), Ace (recette).
Statut : **construit et testé en pré-production, non publié**. Publication et activation dans systeme.io après validation de TawfiqDev.

---

## 1. Tunnel newsletter — **validé par TawfiqDev le 24/11/2026**

Définition (TawfiqDev) : la newsletter est **un message envoyé régulièrement à des personnes abonnées** pour partager des actualités, des conseils ou des offres. Dans systeme.io, elle relève de la rubrique **Newsletters** (envoi groupé aux contacts de l'étiquette `newsletter`), et non des **campagnes** (suites d'e-mails automatiques déclenchées à l'inscription).

| Étape | Page / outil | Rôle | Mesure |
|---|---|---|---|
| 1. Arrivée | Pied de page de toutes les pages, `/newsletter/` (indexée, dans le sitemap), lien « Newsletter » du pied de page | Promesse : actualités, conseils et offres, une fois par mois | Visites de `/newsletter/` |
| 2. Inscription | Formulaire e-mail + consentement obligatoire (AC-12.1) → `api/newsletter.php` → contact systeme.io + étiquette `newsletter` (id 2312383) | Recueillir un consentement explicite | Taux d'inscription = inscriptions / visites |
| 3. Confirmation | `/newsletter/merci/` (noindex) : la prochaine édition arrivera dès sa parution + 3 chemins (guide, démos, échange) | Garder l'élan | Clics vers démos / formulaire |
| 4. Envoi mensuel | systeme.io › Newsletters : une édition par mois, audience = étiquette `newsletter` (contenu : Azim, validation : TawfiqDev) | Informer, conseiller, proposer une offre | Ouvertures, clics, désinscriptions |

Aucun e-mail automatique n'est envoyé à l'inscription.

Source transmise au serveur : `page-newsletter` ou `pied-de-page` (champ `source`).

### Édition n° 1 (brouillon dans systeme.io)

- Newsletter systeme.io n° **5644786**, audience : étiquette `newsletter`, **non envoyée, non programmée** (créée le 24/11/2026).
- Objet : Newsletter Synumanus n° 1 — La règle des trois répétitions
- Rubriques : le conseil du mois (règle des trois répétitions) ; la checklist « 5 signes qu'une tâche peut être automatisée » ; l'actualité Synumanus (**à compléter avant l'envoi**) ; l'offre : premier échange de 30 minutes, gratuit (lien avec `utm_source=newsletter&utm_campaign=edition-1`).
- Un autre brouillon « Actus » (n° 5290419), antérieur, existe dans le compte : non modifié.
- La campagne « Bienvenue newsletter » créée le 23/11 (n° 1240869) a été **supprimée** le 24/11 : elle confondait newsletter et suite automatique. Elle était inactive, aucun e-mail n'est parti.

---

## 2. Tunnel de campagne « Diagnostic automatisation »

Offre — **validée par TawfiqDev le 24/11/2026, sans engagement de compte rendu écrit** : **diagnostic de 30 minutes offert** ; pendant l'échange, trois tâches à automatiser, l'estimation du temps gagné, la solution adaptée et des pistes d'action. Aucun document écrit ni délai n'est promis. Elle s'appuie sur l'échange gratuit de 30 minutes déjà proposé.

| Étape | Page / outil | Rôle | Mesure |
|---|---|---|---|
| 1. Annonce | LinkedIn (posts d'Azim, publicité éventuelle), newsletter mensuelle, e-mail direct | Attirer avec une question chiffrée | Clics |
| 2. Page d'arrivée | `/campagne/diagnostic-automatisation/` (noindex, hors sitemap) : offre, symptômes, calculateur, déroulé, preuves, FAQ | Convaincre, faire estimer son temps perdu | Taux de clic vers le formulaire |
| 3. Qualification | `/demarrer-un-projet/?campagne=diagnostic-automatisation` : besoin pré-coché « Automatisation ou IA », source envoyée au serveur | Qualifier en 2 minutes | Taux de remplissage |
| 4. Réservation | Calendrier systeme.io (étape 4) | Fixer le rendez-vous | Taux de réservation |
| 5. Remerciement | `/campagne/diagnostic-automatisation/merci/` (noindex) : 4 étapes jusqu'aux pistes d'action | Réduire les absences | Présence au rendez-vous |
| 6. Relance | Campagne systeme.io existante « Relance Projet » si pas de réservation (mécanisme actuel, inchangé) | Récupérer les hésitants | Réservations après relance |

### Liens à utiliser (convention UTM)

| Canal | Adresse |
|---|---|
| Post LinkedIn | `https://www.synumanus.fr/campagne/diagnostic-automatisation/?utm_source=linkedin&utm_medium=social&utm_campaign=diagnostic` |
| Publicité LinkedIn | `…?utm_source=linkedin&utm_medium=paid&utm_campaign=diagnostic&utm_content=<visuel>` |
| Newsletter | `…?utm_source=newsletter&utm_medium=email&utm_campaign=edition-<n>` |

La source arrive dans l'e-mail interne (« Source : formulaire Démarrer un projet — campagne=diagnostic-automatisation; utm_source=linkedin; … ») et dans la base des demandes. Elle n'est pas envoyée à systeme.io (aucun champ à créer).

### Sécurité et données
- Liste fermée de campagnes dans `project.js` : une campagne inconnue est ignorée, aucune redirection vers une adresse reçue dans l'URL.
- Paramètres UTM nettoyés (lettres, chiffres, `_ . -`, 40 caractères) ; champ `source` revalidé par le serveur (200 caractères, caractères sûrs).
- Aucune nouvelle donnée personnelle collectée.

---

## 3. Activation après validation (ordre à suivre)

1. **Publication du site** (Dragon) : build de production, envoi, purge du cache, recette de production.
2. **Serveur** : `SYSTEMEIO_NEWSLETTER_TAG_ID=2312383` dans le `.env` privé de production.
3. **systeme.io — calendriers** : réglage « Thank You » des pages calendrier → `https://www.synumanus.fr/demarrer-un-projet/?booking=confirmed` (le site oriente ensuite vers la bonne page de remerciement).
4. **systeme.io — newsletter** : compléter l'actualité de l'édition n° 1 (n° 5644786), la relire, puis l'envoyer ou la programmer depuis systeme.io › Newsletters (décision TawfiqDev).
5. **Test de bout en bout** avec une adresse interne, puis suppression du contact de test.

## 4. Indicateurs à suivre (Plausible, dès son installation par Dragon)

Visites des pages d'arrivée, clics vers le formulaire, demandes envoyées (par source), réservations, inscriptions newsletter. Objectifs de départ à fixer après 4 semaines de données réelles.

## 5. Confirmation d'inscription newsletter (double opt-in) — **annulée le 07/12/2026**

Décision CEO du 07/12/2026 (« annuler mécanisme »), le jour même de sa préparation. La newsletter reste en **inscription directe** (étiquette `newsletter`), comme décidé le 24/11.

| Élément | État après annulation |
|---|---|
| Code du site (`api/newsletter.php`, page merci) | Modifications retirées (revert du commit 915555d) |
| Workflows systeme.io « Newsletter — envoi de la confirmation d'inscription » et « Newsletter — inscription confirmée » | **Désactivés**, tâches en cours arrêtées (aucun rappel ne partira) |
| Contact de test (alias du CEO) | Supprimé ; un seul e-mail de test a été envoyé (07/12, 14 h 45) |
| E-mail d'automatisation, tunnel et page « Newsletter — confirmation d'inscription », étiquette « newsletter à confirmer » | Conservés mais **sans effet** (aucun déclencheur actif) ; suppression possible depuis le tableau de bord systeme.io |

## 6. Réservation : formulaire systeme.io réduit et confirmation masquée — 08/12/2026 (option A validée par TawfiqDev)

- **Côté site** (`src/static/project.js`) : l'e-mail saisi dans le formulaire du site est transmis au calendrier (`?email=`, paramètre lu par systeme.io). Quand la réservation est confirmée, le calendrier envoie `postMessage({ type: "funnel_step_<id>_form_submit_success" })` à la page parente ; le site vérifie l'origine et la source, masque l'iframe et redirige vers la page merci du site (`/rendez-vous-confirme/` ou page merci de la campagne). L'écran de confirmation systeme.io n'est donc pas visible.
- **Côté systeme.io** : le formulaire du calendrier ne garde que le champ e-mail (pré-rempli) et le texte « Votre e-mail est déjà renseigné : confirmez votre créneau. ». Nom, prénom et téléphone sont retirés : ils arrivent par l'e-mail du formulaire du site. Le contact systeme.io n'a donc que l'e-mail.
  - Calendrier de test (page 47026345) : **modifié le 08/12**.
  - Calendrier réel (page 44283209, « Discovery call ») : **à modifier au moment de la mise en production du site** (sinon les visiteurs de la production devraient saisir leur e-mail à la main).
- **Limite** : l'étape systeme.io (e-mail + bouton « Confirmer mon créneau ») ne peut pas être supprimée depuis le site : elle est dans le cadre systeme.io. Réserver via des interfaces internes non publiées de systeme.io est exclu.
- **systeme.io refuse les adresses dont le domaine n'a pas de serveur de messagerie** (ex. example.com) : tests avec une adresse fictive en @synumanus.fr, contact supprimé ensuite.
- **Recette 08/12** : réservation réelle sur l'événement de test → redirection vers `/rendez-vous-confirme/` (1,5 s, envoi compris) ; contact de test supprimé ; la réservation de test du 14/12 reste à annuler dans systeme.io (pas d'outil d'annulation dans le connecteur).

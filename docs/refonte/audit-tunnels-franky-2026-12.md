# Audit des tunnels systeme.io et plan d'optimisation — Franky (Growth & Ops), avec Nami

Version 1.0 — 07/12/2026. Périmètre : tunnels en production sur https://www.synumanus.fr et compte systeme.io.
Statut : **proposition — décisions A3 du CEO attendues** (section 8). Aucune automatisation n'a été activée ni modifiée.

Légende : ✅ donnée réelle (source, date) · 🔶 hypothèse / estimation · ➡️ recommandation.

---

## 1. Résumé exécutif

- Les tunnels sont **techniquement complets** (formulaire 4 étapes + calendrier + relance automatique, campagne « Diagnostic », newsletter), mais ils n'ont **presque pas de trafic à convertir** : 1 contact au total dans systeme.io depuis la mise en ligne.
- Le site n'a **aucune mesure d'audience** : on ne peut pas savoir combien de visiteurs entrent dans chaque tunnel ni où ils abandonnent. Tout test A/B est impossible à ces volumes.
- Priorité : **1) mesurer, 2) alimenter le haut du tunnel, 3) transformer les outils gratuits en prise de contact**, avant d'optimiser les taux de conversion.

## 2. Données réelles

| Donnée | Valeur | Source |
|---|---|---|
| Contacts systeme.io (total) | **1** | API systeme.io, 07/12/2026 |
| Étiquette `newsletter` | 1 contact | API systeme.io, 07/12/2026 |
| Étiquette `appointment-valid` (rendez-vous réservé) | 1 contact | API systeme.io, 07/12/2026 |
| Étiquette `appointment-reminder` (relance déclenchée) | 0 contact | API systeme.io, 07/12/2026 |
| Mesure d'audience sur le site | **Aucune** (pas de GA4, pas de Plausible ; CSP limitée au site) | Code source et en-têtes, 07/12/2026 |
| Google Search Console | Propriété vérifiée (enregistrement DNS présent) ; sitemap **non soumis** (action CEO en attente depuis le 25/11) | Zone DNS Hostinger, journal de production |
| Authentification e-mail | DKIM systeme.io ✅ (`systemeio1/2._domainkey`) ; DMARC `p=none` ✅ ; SPF limité à Outlook (`-all`) ⚠️ | Zone DNS Hostinger, 07/12/2026 |
| Newsletter n° 1 | Brouillon (n° 5644786), non envoyée | Journal des tunnels, 24/11 |

🔶 Le contact unique est probablement un test interne : le tunnel n'a donc pas encore de données de conversion exploitables.

## 3. Tunnels en place

```mermaid
flowchart LR
  subgraph Acquisition
    A1[Pages de service] --> F
    A2[Accueil / Réalisations] --> F
    L[LinkedIn / newsletter<br/>liens UTM] --> C[Landing Diagnostic<br/>noindex]
    C --> F
    O[Outils gratuits] -.aucune capture.-> X((sortie))
  end
  F[Formulaire<br/>4 étapes] --> R{Rendez-vous<br/>réservé ?}
  R -- oui --> T[Page merci<br/>⚠️ redirection Thank You<br/>non configurée]
  R -- non, 15 min --> RL[Tag appointment-reminder<br/>→ campagne Relance Projet]
  N[Pied de page / Newsletter] --> NL[Tag newsletter<br/>sans confirmation]
  NL --> E[Édition mensuelle<br/>non encore envoyée]
```

| Tunnel | Points forts | Points faibles |
|---|---|---|
| **Prise de contact** (formulaire 4 étapes + calendrier) | Qualifiant, accessible, relance automatique après 15 min sans réservation, source UTM conservée | Page de confirmation de réservation non reliée (réglage « Thank You » systeme.io en attente) ; aucun suivi des abandons par étape |
| **Campagne « Diagnostic automatisation »** | Offre claire (30 min), calculateur, page merci | Page non indexée et non reliée au site : elle ne reçoit du trafic que si des posts LinkedIn ou la newsletter la diffusent ; aucune diffusion à ce jour 🔶 |
| **Newsletter** | Consentement explicite, page dédiée | Inscription simple (sans confirmation par e-mail), 1 abonné, aucune édition envoyée ; promesse « une fois par mois » non tenue à ce jour |
| **Outils gratuits** (calculateur, guide, générateur, radar) | Utiles, déjà en ligne, désormais regroupés | **Aucune prise de contact** : le résultat reste dans le navigateur, le visiteur repart sans laisser de moyen de le recontacter |
| **Réalisations / Médilia** | Preuve réelle, CTA « Concevoir une application similaire » | Source non transmise au formulaire : impossible de savoir si une demande vient d'une réalisation |

## 4. Diagnostic

1. **Le goulot est en haut du tunnel (trafic), pas en bas (conversion).** Optimiser les taux de conversion avec ~0 visiteur mesuré n'a pas d'effet.
2. **Sans mesure, aucune décision n'est vérifiable.** Le plan Plausible n'a pas été exécuté.
3. **Les meilleurs aimants à prospects du site (les outils) ne captent rien.**
4. **Tests A/B impossibles** : pour détecter une hausse de 3 % à 4,5 % d'un taux de conversion, il faut environ 2 500 visiteurs par variante (puissance 80 %, risque 5 %, calcul standard pour deux proportions) — hors de portée en 4 semaines. On procède par changements séquentiels « avant / après, non significatif » et par tests utilisateurs qualitatifs (5 personnes de la cible).

## 5. Plan d'optimisation (priorisé ICE : impact × confiance × facilité, sur 10)

| # | Action | ICE | Responsable | A3 |
|---|---|---|---|---|
| **P0-1** | **Soumettre le sitemap dans Google Search Console** (5 min) — premières données de recherche sous 2 à 4 semaines | 9·9·10 | CEO | — |
| **P0-2** | **Mesure d'audience** : option A **Plausible** (sans cookie, donc sans bannière) ou option B **GA4** (gratuit, mais bannière de consentement CNIL obligatoire et chiffres partiels). Événements : étape du formulaire atteinte, demande envoyée, rendez-vous réservé, inscription newsletter, outil utilisé, clic Google Play | 9·9·7 | Dragon, Law | **Choix de l'outil et coût** |
| **P0-3** | **Relier la confirmation de réservation** : réglage « Thank You » des calendriers systeme.io → `/demarrer-un-projet/?booking=confirmed` (en attente depuis le 25/11) | 8·9·10 | CEO | — |
| **P1-1** | **Outils → prise de contact** : sous le résultat du calculateur et du générateur, proposer « Recevoir mon résultat par e-mail » (e-mail + consentement), tag systeme.io `outil-calculateur` / `outil-generateur` ; inscription newsletter **sur case distincte, non précochée** | 8·7·7 | Franky (tunnel), Reiju (textes), Law | Textes de consentement ; envoi du résultat par e-mail |
| **P1-2** | **Diffuser la campagne « Diagnostic »** : 2 posts LinkedIn par mois avec liens UTM déjà prêts, page Diagnostic reliée depuis la Boîte à outils et le calculateur | 8·7·8 | Reiju, Nami, CEO (publication) | Publication |
| **P1-3** | **Newsletter n° 1 : l'envoyer** (même à peu d'abonnés), puis le guide mensuel comme contenu principal de chaque édition | 6·8·9 | Reiju, CEO | Envoi |
| **P2-1** | **Source des demandes** : transmettre `source=realisation-medilia`, `source=outil-calculateur`, etc. au formulaire (liste fermée, comme les campagnes) | 6·9·9 | Law | — |
| **P2-2** | **Confirmation d'inscription newsletter (double opt-in)** : meilleure délivrabilité et liste propre. ⚠️ Revient sur la décision du 24/11 « aucun e-mail automatique à l'inscription » | 5·7·7 | Franky, Reiju | **Revenir sur la décision du 24/11** |
| **P2-3** | **SPF** : vérifier l'expéditeur des e-mails internes du site (`site@synumanus.fr`, serveur Hostinger) ; l'ajouter au SPF ou passer par un envoi authentifié | 6·8·8 | Dragon | Modification DNS |
| **P3** | Synchronisation vers le CRM Notion et grille de scoring | 4·6·5 | Franky | Grille de scoring |

**Écarté pour l'instant** : publicité payante (le suivi des conversions n'existe pas encore, aucun tunnel gratuit ne convertit de façon mesurée, aucun budget autorisé) ; nouveaux outils (Calendly, n8n, Clay) — systeme.io couvre les besoins à ces volumes.

## 6. Objectifs mesurables (après 4 semaines de mesure)

| Indicateur | Point de départ | Cible à 3 mois |
|---|---|---|
| Visiteurs mensuels | non mesuré | à fixer sur les 4 premières semaines |
| Demandes « Démarrer un projet » | ✅ 1 contact au total | 🔶 4 par mois |
| Rendez-vous réservés | ✅ 1 au total | 🔶 2 par mois |
| Prospects issus des outils | 0 (aucune capture) | 🔶 10 par mois |
| Abonnés newsletter | ✅ 1 | 🔶 50 |

Les cibles 🔶 sont des hypothèses de départ, à recaler sur les premières données réelles.

## 7. Plan de test

Chaque changement est testé en pré-production sur données fictives (adresse de test, contact supprimé ensuite) : inscription, tag attendu dans systeme.io, absence de doublon (même e-mail deux fois), relance non déclenchée si rendez-vous réservé, désinscription. Procédure d'arrêt : désactiver la règle d'automatisation dans systeme.io ; côté site, retirer le bloc de capture (sans effet sur le formulaire principal).

## 8. Validation CEO (A3)

1. Ordre de priorité P0 → P3.
2. **Outil de mesure** : Plausible (payant, sans bannière) ou GA4 (gratuit, avec bannière de consentement) ?
3. **Outils → prise de contact** (P1-1) : principe et textes de consentement.
4. **Double opt-in** de la newsletter (revient sur la décision du 24/11) : oui ou non ?
5. Actions CEO immédiates : sitemap Search Console, réglage « Thank You », envoi de la newsletter n° 1.

## 9. Sources (consultées le 07/12/2026)

- API systeme.io (`/tags`, `/contacts`) — comptages par étiquette, sans lecture de données personnelles.
- Zone DNS de synumanus.fr (Hostinger).
- Code du site (dépôt `synumanus-web`, commit 6bf6928) et `docs/refonte/site-synumanus-tunnels.md`.

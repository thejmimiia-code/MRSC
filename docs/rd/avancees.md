# Avancées réutilisables de la R&D

**Document de travail généré.** Il ne certifie rien et ne remplace ni une relecture, ni un audit, ni une décision éditoriale. Il retient ce qu'un lot a appris de durable, avec la preuve locale qui le soutient, le contrôle qui le maintient et la limite qui l'accompagne.

**À quoi cela sert :** un autre agent reprend le projet sans avoir à reconstituer l'histoire. Chaque entrée dit aussi ce qu'elle ne prouve pas, pour qu'une avancée ne se transforme pas en argument d'autorité.

**Date du registre :** 2026-12-24 — dernière revue consignée dans `avancees.toml`. Cette sortie ne dépend pas du jour où elle est régénérée.

## 1. Vue d'ensemble

| Mesure | Valeur |
| --- | ---: |
| Avancées consignées | 127 |
| Période couverte | du 2026-10-20 au 2026-12-27 |
| Contrôles exécutables cités | 143 |
| Initiatives du portefeuille concernées | 17 |

Ces nombres mesurent la traçabilité du registre, pas la valeur des avancées. Une entrée peut être parfaitement traçable et se révéler fausse plus tard : c'est le contrôle qui la contredira.

## 2. Les avancées

### `carte-de-sujet-avant-premiere-fiche` — Ouvrir une carte de sujet avant la première fiche évite le doublon et le hors-périmètre

*Consignée le 2026-10-20.*

**Constat.** Créer directement une fiche sur un sujet vide (`a-creer`) expose à répéter une fiche voisine déjà présente dans un autre domaine (`tech-electronique-capteur` pour les systèmes embarqués) ou à déborder sur un sujet exigeant une relecture experte préalable (`premiers-secours` ou `securite-electricite`).

**Ce que cela change.** Chaque sujet sans fiche travaillé passe d'abord par une carte `docs/rd/sujet-<id>.md` reliée à `docs/rd/carte-lacunes.md`, qui fixe les sources primaires lues, ce qu'elles ne prouvent pas et la frontière phrase par phrase avec les fiches voisines avant toute rédaction dans `catalogue.toml`.

**Preuves dans le dépôt :**

- `docs/rd/carte-lacunes.md`
- `docs/rd/sujet-ecoute-prononciation.md`
- `docs/rd/sujet-systemes-embarques.md`
- `docs/rd/sujet-securite-sciences.md`
- `outils/construire-carte-lacunes.py`

**Contrôle qui la maintient :** `python3 outils/construire-carte-lacunes.py --verifier && python3 outils/auditer-prototypes.py --verifier`

**Limite — ce que cela ne prouve pas.** Une carte de sujet et une fiche prototype conforme aux contrôles mécaniques ne remplacent ni la relecture par une personne compétente du domaine, ni l'essai avec des personnes apprenantes.

**Suite.** Faire relire `info-objet-connecte-local-distant` et décider, à partir de `docs/rd/sujet-securite-sciences.md`, s'il faut rédiger un premier prototype sur la lecture complète d'une étiquette CLP.

Initiatives liées : `cartographier-les-lacunes`, `relire-les-44-prototypes`.

### `indice-de-confrontation-non-certifiant` — Confronter une affirmation par ancres donne un indice et ses angles morts, jamais une validation

*Consignée le 2026-10-20.*

**Constat.** Chercher des mots-clés d'une fiche dans sa page source détecte utilement la présence des termes attendus, mais échoue dès qu'une négation inverse le sens (mentions interdites sur Service-Public F2451) ou qu'un PDF coupe un mot dans une formule (« dur é e »).

**Ce que cela change.** Le prototype `docs/rd/confrontations-sources.toml` borne chaque ancre à cinq mots sans recopier d'extrait sous droits, interdit tout état de validation, exige l'écriture explicite d'un faux positif et d'un faux négatif par fiche, et reste hors de la porte de publication.

**Preuves dans le dépôt :**

- `docs/rd/confrontations-sources.toml`
- `docs/rd/confrontations-sources.md`
- `outils/confronter-sources.py`
- `outils/test_confronter_sources.py`

**Contrôle qui la maintient :** `python3 outils/test_confronter_sources.py && python3 outils/confronter-sources.py --verifier`

**Limite — ce que cela ne prouve pas.** Un indice concordant ne prouve jamais que la fiche dit vrai ni qu'elle respecte la portée de la source ; un constat d'ancre absente ou de page inaccessible ne prouve jamais que la fiche est fausse.

**Suite.** Mesurer les faux positifs et faux négatifs avec une personne relectrice avant d'envisager d'étendre l'échantillon au-delà des neuf fiches du prototype.

Initiatives liées : `confronter-une-affirmation-a-sa-source`, `relire-les-44-prototypes`, `prospective-apprentissages-2030`.

### `mesure-servie-reverifiee` — Ce que l'hébergement sert est mesuré, puis revérifié hors ligne

*Consignée le 2026-10-20.*

**Constat.** Un rapport d'en-têtes arrivait chaque mois dans une issue, était lu une fois, puis ne prouvait plus rien : rien ne signalait qu'une image avait changé depuis la mesure, ni qu'une cible de la sonde avait disparu du relevé.

**Ce que cela change.** Le relevé est désormais un fichier daté du dépôt, confronté aux fichiers à chaque porte sans réseau : une image ou une icône doit faire exactement la taille du fichier du dépôt, une page ou une feuille de style doit arriver compressée et plus petite, et le relevé doit couvrir exactement les cibles de la sonde — ni plus, ni moins.

**Preuves dans le dépôt :**

- `docs/rd/en-tetes-servis-2026-10-20.toml`
- `outils/verifier-fichiers-servis.py`
- `outils/test_fichiers_servis.py`

**Contrôle qui la maintient :** `python3 outils/test_fichiers_servis.py && python3 outils/verifier-fichiers-servis.py`

**Limite — ce que cela ne prouve pas.** Le contrôle compare des tailles, pas du contenu : une image servie à l'identique peut être inadaptée, et une page compressée peut être fausse. Il ne mesure ni le rendu, ni la vitesse réelle, ni l'empreinte du réseau ; la durée de cache de dix minutes vient de GitHub Pages et ne se règle pas depuis le dépôt.

**Suite.** Refaire la mesure réseau après tout changement d'image ou de cible, mettre à jour le relevé daté dans le même lot, et laisser l'issue de suivi ouverte comme journal de mesures.

Initiatives liées : `optimisation-du-site`, `indexation-et-lecteurs-de-contenu`.

### `page-ouverte-avant-citation` — Aucune page n'est citée sans avoir été ouverte

*Consignée le 2026-10-20.*

**Constat.** Chercher une page qui « a l'air » de répondre ne suffit pas : il faut l'ouvrir, y lire la phrase qui étaye l'affirmation, et noter ce qu'elle n'étaye pas. Vingt-deux fiches ont été traitées ainsi ; sept pages ont été refusées après tentative ou lecture.

**Ce que cela change.** Le catalogue porte, pour chaque page ajoutée, la date de consultation et une phrase qui sépare ce que la page étaye de ce qu'elle n'étaye pas — par exemple un document sur les changements d'état qui ne parle pas de dissolution.

**Preuves dans le dépôt :**

- `docs/apprentissage/catalogue.toml`
- `docs/apprentissage/audit-automatique.md`
- `docs/apprentissage/paquets-relecture.md`

**Contrôle qui la maintient :** `python3 outils/auditer-prototypes.py --verifier && python3 outils/construire-paquets-relecture.py --verifier`

**Limite — ce que cela ne prouve pas.** Une page qui étaye une phrase ne vaut ni expertise de domaine, ni contrôle des droits, ni essai d'usage réel ; le registre des relectures humaines reste vide.

**Suite.** Poursuivre fiche par fiche sur le constat restant (`arts-composer-formes`), en préférant une page réellement lue à un portail de plus.

Initiatives liées : `relire-les-44-prototypes`.

### `phrase-publique-recalculee` — La phrase publique se recalcule, elle ne se recopie pas

*Consignée le 2026-10-20.*

**Constat.** Une phrase écrite à la main dans une page publique vieillit au premier changement de mesure. Les nombres de l'audit ont changé trois fois en une journée.

**Ce que cela change.** La porte de vérification recalcule l'état depuis le catalogue et exige que la page de transparence contienne exactement la phrase dérivée : échecs, constats, nombre de contrôles et nombre de relectures consignées.

**Preuves dans le dépôt :**

- `outils/verifier-rd-continue.py`
- `transparence.html`
- `docs/apprentissage/audit-automatique.md`

**Contrôle qui la maintient :** `python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** La phrase reste vraie sur ce que la machine mesure ; elle ne dit rien de la qualité des fiches et ne remplace aucune relecture.

**Suite.** Étendre le même principe à toute affirmation publique qui reprend un chiffre du dépôt.

Initiatives liées : `coherence-textes-publics`, `coordination-de-tous-les-agents`.

### `portail-declare-ou-erreur` — Une source-racine doit s'annoncer comme portail

*Consignée le 2026-10-20.*

**Constat.** Une fiche qui ne cite que la racine d'un site n'offre aucune page à confronter. Ce n'est pas mécaniquement faux, mais une racine présentée comme une page consultée laisse croire à une vérification qui n'a pas eu lieu.

**Ce que cela change.** Le contrôle de précision des sources distingue deux cas : racine annoncée par écrit comme portail, point d'entrée ou page d'accueil — constat ; racine présentée comme une page lue — échec. La discipline est vérifiable, pas déclarative.

**Preuves dans le dépôt :**

- `outils/auditer-prototypes.py`
- `outils/test_audit_prototypes.py`
- `docs/apprentissage/catalogue.toml`

**Contrôle qui la maintient :** `python3 outils/auditer-prototypes.py --verifier`

**Limite — ce que cela ne prouve pas.** La machine vérifie la présence de la phrase, pas sa sincérité ni la pertinence du portail. Elle ne dit pas si le portail suffit à étayer l'affirmation de la fiche.

**Suite.** Quand une page précise remplace un portail, consigner ce qu'elle étaye et ce qu'elle n'étaye pas, comme pour les douze fiches déjà traitées.

Initiatives liées : `relire-les-44-prototypes`, `veille-savoirs-evolutifs`.

### `refus-de-source-illisible` — Une source illisible se refuse et se consigne

*Consignée le 2026-10-20.*

**Constat.** Certaines pages utiles en apparence ne peuvent pas être lues : une page de l'IGN sur la lecture de carte répond 403, une page de présentation de HAL décrivait une fonctionnalité au lieu du mécanisme cherché. Les citer aurait fait baisser un compteur sans rien prouver.

**Ce que cela change.** Le refus devient une information du projet : la page écartée et sa raison sont écrites, et une autre page est cherchée quand elle existe. Un chiffre qui baisse sans explication est désormais un signal d'alerte, pas un progrès.

**Preuves dans le dépôt :**

- `docs/rd/journal.md`
- `docs/apprentissage/audit-automatique.md`

**Contrôle qui la maintient :** `python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** Un refus consigné ne vaut pas preuve d'exhaustivité : d'autres pages accessibles peuvent exister et n'ont pas été cherchées.

**Suite.** Tenir une liste des sources refusées et de leur motif, pour éviter de les rechercher deux fois et pour documenter les angles morts.

Initiatives liées : `veille-savoirs-evolutifs`, `relire-les-44-prototypes`.

### `registre-des-avancees-verifie` — Une avancée sans preuve, contrôle et limite n'est pas une avancée

*Consignée le 2026-10-20.*

**Constat.** Les leçons d'un lot se perdent entre deux agents : elles restent dans un journal daté, mêlées à la chronologie, sans contrôle qui empêche de les déformer plus tard.

**Ce que cela change.** Ce registre est généré et vérifié : chaque entrée exige une preuve locale qui existe, un contrôle exécutable, une limite écrite, une suite et une initiative du portefeuille. Le fichier publié est comparé à la source par la porte de vérification.

**Preuves dans le dépôt :**

- `docs/rd/avancees.toml`
- `outils/construire-avancees.py`
- `outils/test_avancees.py`

**Contrôle qui la maintient :** `python3 outils/test_avancees.py && python3 outils/construire-avancees.py --verifier`

**Limite — ce que cela ne prouve pas.** Le registre vérifie la forme et la traçabilité, pas la vérité de l'avancée : une limite mal choisie passe le contrôle. C'est une mémoire disciplinée, pas une expertise.

**Suite.** Relire ce registre à chaque revue du portefeuille et y verser les avancées du lot suivant, en supprimant celles qui seraient devenues fausses.

Initiatives liées : `coordination-de-tous-les-agents`.

### `registre-des-refus-verifie` — Une source refusée entre dans un registre relié au catalogue, pas seulement dans le journal

*Consignée le 2026-10-20.*

**Constat.** Noter un refus de source dans le seul journal chronologique n'empêche pas un lot suivant de retenter la même page en 403 ou hors périmètre, ni de l'inscrire par inadvertance dans le catalogue.

**Ce que cela change.** Le registre `docs/apprentissage/sources-refusees.toml` et son générateur vérifient que chaque refus porte sa date, son motif et sa limite, qu'aucune URL refusée n'est citée comme source active du catalogue, et qu'un refus dit remplacé pointe une URL réellement présente sur la fiche.

**Preuves dans le dépôt :**

- `docs/apprentissage/sources-refusees.toml`
- `docs/apprentissage/sources-refusees.md`
- `outils/construire-sources-refusees.py`
- `outils/test_sources_refusees.py`

**Contrôle qui la maintient :** `python3 outils/test_sources_refusees.py && python3 outils/construire-sources-refusees.py --verifier`

**Limite — ce que cela ne prouve pas.** Ce registre ne recense que les pages effectivement tentées puis écartées par un agent ou une personne : il ne prouve ni l'exhaustivité des recherches documentaires, ni la validité de la source de remplacement.

**Suite.** Consigner chaque nouveau refus (403, accès payant, page retirée ou hors sujet après lecture) dans ce registre au moment où il survient.

Initiatives liées : `sources-fermees-et-registre-des-refus`, `relire-les-44-prototypes`, `veille-savoirs-evolutifs`.

### `trois-etats-de-controle` — Un contrôle automatique a trois états, pas deux

*Consignée le 2026-10-20.*

**Constat.** Un même contrôle peut rencontrer trois situations distinctes : le fait est conforme, le fait est faux et réparable sans jugement, ou le fait est exact mais la machine ne sait pas s'il est acceptable. Traiter la troisième comme un échec fabrique de faux défauts ; la traiter comme un vert efface un reste réel.

**Ce que cela change.** L'audit automatique des prototypes ne compte plus seulement échecs et réussites : il nomme des constats, hors échecs et hors verts, et chaque interface qui reprend l'audit (paquets de relecture, phrase publique) reprend les trois états.

**Preuves dans le dépôt :**

- `outils/auditer-prototypes.py`
- `outils/test_audit_prototypes.py`
- `docs/apprentissage/audit-automatique.md`

**Contrôle qui la maintient :** `python3 outils/test_audit_prototypes.py && python3 outils/auditer-prototypes.py --verifier`

**Limite — ce que cela ne prouve pas.** Ce partage ne dit rien de la valeur d'une fiche : il déplace seulement la frontière entre ce qu'un script tranche et ce qu'une personne doit trancher. Un constat nommé n'est ni une relecture ni une validation.

**Suite.** Éprouver le même partage sur d'autres contrôles à venir : avant d'ajouter un contrôle, se demander s'il peut produire un constat plutôt qu'un échec.

Initiatives liées : `relire-les-44-prototypes`.

### `sortie-commitee-sans-horloge` — Une sortie commitée ne se date pas avec l'horloge

*Consignée le 2026-10-22.*

**Constat.** Deux fichiers générés et commités portaient la date du jour de leur génération. Comparés octet par octet par une porte CI, ils divergeaient dès le lendemain sans qu'aucun contenu ait changé : la porte « qualite » et la publication du site échouaient, et régénérer réparait le jour même en re-cassant le suivant.

**Ce que cela change.** L'horodatage des sorties vient désormais des registres — `meta.derniere_revue` pour les avancées, la plus récente `revue_le` du catalogue pour l'audit — et non de `date.today()`. La validation, elle, continue de juger les dates au jour réel. Un contrôle rejoue toutes les portes CI qui comparent un fichier généré avec une horloge déplacée de +37 et +400 jours, et prouve par mutation qu'il détecte bien un générateur fautif.

**Preuves dans le dépôt :**

- `outils/construire-avancees.py`
- `outils/auditer-prototypes.py`
- `outils/test_reproductibilite_artefacts.py`
- `docs/rd/avancees.md`
- `docs/apprentissage/audit-automatique.md`

**Contrôle qui la maintient :** `python3 outils/test_reproductibilite_artefacts.py && python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** Le contrôle prouve qu'une sortie est stable, jamais qu'une date est juste : la véracité d'une date de revue reste une relecture humaine. Il ne couvre pas non plus les scripts d'un futur lot, ni les rapports non commités de la veille, qui restent hors du périmètre comparé.

**Suite.** Étendre la règle au prochain générateur ajouté : si sa sortie est commitée puis comparée, son horodatage doit venir d'une donnée du dépôt et une entrée doit être ajoutée aux portes rejouées.

Initiatives liées : `optimisation-du-site`, `coordination-de-tous-les-agents`.

### `boite-non-nulle-nest-pas-affichee` — Une boîte non nulle ne prouve pas qu'un élément est affiché

*Consignée le 2026-10-23.*

**Constat.** Un balayage de la taille des cibles a signalé 50 liens de 15 px sur `apprendre.html`. Ils étaient dans des `<details>` refermés : Chromium leur donne une boîte non nulle, un texte vide et une position, alors que personne ne les voit et qu'aucun clavier ne les atteint. Le même angle mort menaçait la lecture à voix haute livrée la veille, dont le filtre reposait sur `getClientRects` seul.

**Ce que cela change.** Quatre cas ont été mesurés et séparés : `display:none` donne un texte mais pas de boîte, `visibility:hidden` et un `<details>` refermé donnent une boîte mais pas de texte, `aria-hidden` est visible pour l'œil et doit être écarté à part. Toute liste d'éléments « affichés » du dépôt — lecture à voix haute, audit des cibles, échantillon de focus — vérifie désormais `checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })`, garde `getClientRects` et `innerText` en secours, et écarte `details:not([open])` explicitement.

**Preuves dans le dépôt :**

- `assets/js/site.js`
- `outils/auditer-criteres-22.mjs`
- `outils/verifier-affichages.py`
- `outils/test-experience.cjs`
- `docs/rd/inclusion-criteres-wcag-22.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && node outils/test-experience.cjs`

**Limite — ce que cela ne prouve pas.** Ces trois signaux décrivent un rendu dans Chromium, pas la perception : un contenu à contraste insuffisant, hors cadre après défilement ou recouvert par un bandeau reste « affiché » pour la mesure. Le cas d'un contenu animé, d'un iframe ou d'un canvas n'est pas couvert, et aucun de ces tests ne remplace une passe au clavier avec un lecteur d'écran.

**Suite.** Reprendre ce filtre pour tout futur balayage d'éléments interactifs, et vérifier qu'aucun script du dépôt ne conclut « visible » à partir d'une seule mesure de boîte.

Initiatives liées : `optimisation-du-site`, `ecouter-la-page`.

### `ecouter-sans-promettre-une-conformite` — Une aide d'inclusion se mesure sur ce qu'elle n'envoie pas, pas sur ce qu'elle déclare

*Consignée le 2026-10-23.*

**Constat.** Une lecture à voix haute pouvait sembler une simple fonctionnalité de confort. Trois vérifications en ont fait une décision de conception : le texte lu ne doit jamais quitter l'appareil, la commande ne doit pas exister sur un appareil sans voix, et le résultat ne doit jamais être présenté comme une conformité. Un service public a d'ailleurs été mis en demeure en juin 2026 pour avoir déclaré « totalement conforme » un espace mesuré à 42,11 %.

**Ce que cela change.** Toute aide d'accessibilité ajoutée au site est désormais instruite comme une option comparée de la note prospective, avec sa source externe, son coût, son repli et ses limites publiées à côté de la commande. Trois garanties sont vérifiables dans le code plutôt que dans une intention : aucune création de la commande sans moteur de synthèse, aucun envoi réseau dans le module, et langue de chaque bloc respectée. Le contrôle statique refuse un `fetch`, un appel à un service de synthèse et une commande construite mais jamais ajoutée au panneau.

**Preuves dans le dépôt :**

- `docs/rd/inclusion-lecture-vocale.md`
- `assets/js/site.js`
- `outils/verifier-affichages.py`
- `outils/test-experience.cjs`
- `outils/verifier-accessibilite.cjs`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && node outils/test-experience.cjs && node outils/verifier-accessibilite.cjs`

**Limite — ce que cela ne prouve pas.** Aucune voix réelle n'a été écoutée, aucun lecteur d'écran n'a été utilisé et aucune personne n'a essayé la commande : le banc remplace `speechSynthesis` par un double qui enregistre les énoncés. La limite affichée sous le bouton dit seulement ce que le dispositif ne peut pas garantir ; elle ne prouve aucune amélioration de compréhension, et les chiffres d'effet cités viennent d'études scolaires anglophones.

**Suite.** Faire écouter la fonction à une personne qui lit difficilement et à une personne utilisant un lecteur d'écran, puis consigner les mots mal prononcés et le cran de vitesse qui lui convient ; retirer le lot si la voix perd le fil ou si un bloc est lu deux fois.

Initiatives liées : `ecouter-la-page`.

### `reponse-chiffree-reliee-au-test` — Vérifier le résultat écrit dans la fiche, pas seulement un calcul parallèle

*Consignée le 2026-10-24.*

**Constat.** Un test peut recalculer une moyenne exacte sans repérer une réponse fausse écrite dans le catalogue. L'ajout d'une fiche faisait aussi croître les totaux attendus d'anciens relevés axe, comme si une nouvelle page avait été mesurée automatiquement.

**Ce que cela change.** Les exemples du lot moyenne/médiane sont reliés à leurs passages de correction dans le catalogue. Deux mutations des réponses doivent échouer. Les compteurs courants sont distingués des anciens relevés d'accessibilité, conservés à leur périmètre daté.

**Preuves dans le dépôt :**

- `outils/test_exemples_statistiques.py`
- `docs/apprentissage/catalogue.toml`
- `docs/rd/lot-statistiques-2026-10-24.md`
- `outils/verifier-site-statique.py`

**Contrôle qui la maintient :** `python3 outils/test_exemples_statistiques.py && python3 outils/verifier-site-statique.py`

**Limite — ce que cela ne prouve pas.** Les contrôles portent sur des passages identifiés et des calculs finis : ils ne comprennent pas la totalité du texte, ne prouvent pas l'efficacité d'une analogie et ne remplacent aucune relecture mathématique ou pédagogique indépendante.

**Suite.** Faire relire les deux fiches et leurs tâches candidates, puis étendre les assertions aux prochains exemples sans transformer une correction automatique en promesse de compréhension.

Initiatives liées : `relire-les-44-prototypes`, `co-conception-et-essais`.

### `un-espacement-impose-casse-la-page` — Un espacement imposé casse la page avant de la rendre lisible

*Consignée le 2026-10-24.*

**Constat.** Le critère WCAG 1.4.12 ne demande pas d'afficher un texte espacé, mais de supporter qu'une personne impose interligne 1,5, interlettrage 0,12 em, espacement des mots 0,16 em et 2 em après chaque paragraphe. Appliqué aux 98 pages, il a sorti la barre de navigation du cadre de 47 à 56 px entre 1 261 et 1 366 px — « Nous contacter » finissait hors de la fenêtre — et fait déborder les 84 fiches de 22 px à 1 280 px. Aucun des deux défauts ne se voyait sans imposer cet espacement.

**Ce que cela change.** `outils/auditer-criteres-22.mjs` applique les quatre valeurs du critère en `!important`, puis cherche deux pertes : une page qui se met à défiler horizontalement et un texte rogné par un ancêtre en `overflow: hidden` ou `clip`, nœud de texte par nœud de texte. Deux corrections sont livrées : `flex-wrap: wrap` sur `.nav-links`, qui laisse la ligne unique tant qu'elle tient, et `white-space: normal` sur le seul bouton de la colonne latérale d'une fiche. Un seizième contrôle de `verifier-affichages.py` refuse le retour en arrière.

**Preuves dans le dépôt :**

- `outils/auditer-criteres-22.mjs`
- `outils/verifier-affichages.py`
- `assets/css/site.css`
- `docs/rd/formats-affichage.md`
- `docs/rd/inclusion-criteres-wcag-22.md`
- `docs/rd/audit-criteres-22-2026-10-24.json`
- `transparence.html`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && node outils/auditer-criteres-22.mjs`

**Limite — ce que cela ne prouve pas.** La mesure voit un débordement et un rognage, pas une perte de sens : un chevauchement partiel, une coupure de mot, un texte masqué par un `clip-path` sans `overflow` ou déplacé hors du champ visible sans déborder lui échappent. Aucune personne n'a relu ce critère, et rien ne prouve qu'une personne qui a besoin de cet espacement lit mieux la page : c'est une géométrie, pas un usage.

**Suite.** Faire lire la page à une personne qui agrandit l'interlettrage, puis étendre la mesure au zoom 200 % et au critère 1.4.10 (redistribution du contenu), qui n'ont jamais été éprouvés ici.

Initiatives liées : `optimisation-du-site`.

### `un-total-sans-son-manque` — Un total de mesure doit dire ce qu'il n'a pas mesuré

*Consignée le 2026-10-24.*

**Constat.** Le relevé WCAG 2.2 publiait « 825 éléments testés, 0 entièrement masqué » alors que le site compte 8 856 cibles atteignables : le plafond de 60 par page et les huit pages de l'échantillon coupaient la passe sans que le chiffre le dise. `anglais-aventure.html` en compte 448, dont 60 seulement étaient portées au focus. Le même outil, lancé sans serveur local, rendait « 0 cible, 0 masquée » — indiscernable d'une page parfaite.

**Ce que cela change.** Le plafond passe à 500, au-delà du maximum observé, le focus est mesuré sur les 98 pages aux deux largeurs, le bilan publie les pages coupées et les cibles non testées, et un chargement en échec est compté comme un échec — avec sortie en erreur si toutes les pages échouent. Résultat du 24 octobre 2026 : 8 856 éléments testés sur 8 856 atteignables, 0 masqué, 0 page coupée ; relevé conservé dans `docs/rd/audit-criteres-22-2026-10-24.json`.

**Preuves dans le dépôt :**

- `outils/auditer-criteres-22.mjs`
- `docs/rd/audit-criteres-22-2026-10-24.json`
- `docs/rd/inclusion-criteres-wcag-22.md`

**Contrôle qui la maintient :** `node outils/auditer-criteres-22.mjs --sans-focus && python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** Le chiffre est plus honnête, pas plus concluant : cinq points par élément ne disent rien de la lisibilité du contour de focus, le recouvrement n'est testé qu'après un défilement que la mesure provoque elle-même, et un bandeau qui apparaît au clavier réel n'est pas reproduit. Aucun lecteur d'écran ni appareil réel n'a servi à cette passe.

**Suite.** Appliquer la même règle aux autres mesures du dépôt : tout script qui publie un total doit publier aussi ce qu'il a écarté, et refuser de rendre « zéro » quand il n'a rien pu charger.

Initiatives liées : `optimisation-du-site`, `ecouter-la-page`.

### `un-trace-remplace-une-photo-de-logo` — Restaurer une identité refusée plutôt que défendre son remplacement

*Consignée le 2026-10-24.*

**Constat.** Les tracés SVG introduits le 24 octobre ont été rejetés : leur netteté ne justifiait pas une réinterprétation de l'identité. Sur la page IA, des règles mobiles déplaçaient les pastilles mais pas les extrémités des rayons.

**Ce que cela change.** Les images antérieures de l'accueil et d'Apprendre sont restaurées avec leurs variantes et proportions. L'accueil est plafonné à 700 CSS px pour sa source de 1400 px à densité 2. La constellation utilise des ancres identiques sur téléphone et bureau, vérifiées dans un navigateur.

**Preuves dans le dépôt :**

- `assets/images/accueil-logo-mrsc-3d.jpg`
- `assets/images/mondes-savoirs-hero.jpg`
- `outils/verifier-graphismes.cjs`
- `docs/rd/ligne-graphique.md`
- `docs/rd/audit-graphismes-2026-10-24.json`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && node outils/verifier-graphismes.cjs`

**Limite — ce que cela ne prouve pas.** Trois visuels seulement, Chromium, densités 1 et 2 : ni validation de tout le site, ni contraste mesuré sur les pixels des images, ni avis humain sur téléphone. Les illustrations restaurées ne sont pas des photographies documentaires.

**Suite.** Étendre le contrôle aux autres visuels et aux densités supérieures, mesurer le contraste et faire relire la direction photographique.

Initiatives liées : `optimisation-du-site`.

### `controle-preventif-qui-prouve-qu-il-mord` — Un contrôle préventif qui ne trouve rien doit prouver qu'il mord

*Consignée le 2026-10-28.*

**Constat.** Le contrôle `outils/verifier-taux-dates.py`, écrit le 28 octobre 2026 pour empêcher qu'une fiche recopie un taux de cotisation sans sa date, rend « 85 fiches contrôlées, 0 défaut » : le catalogue est propre, et un contrôle qui ne signale jamais rien est indiscernable d'un contrôle cassé. C'est le même piège que le relevé WCAG publiant « 0 élément masqué » quand il n'avait rien pu charger.

**Ce que cela change.** Le contrôle est livré avec `outils/test_verifier_taux_dates.py`, qui plante dans une copie du catalogue les quatre fautes qu'il doit voir — taux sans année, montant légal sans année, règle datée sans source datée, phrase dans une liste — et qui rejoue l'outil par sous-processus pour vérifier que la sortie en erreur est bien celle du programme, pas seulement d'une fonction. Chaque ligne verte du dépôt vaut donc pour ce qu'elle prouve : une phrase acceptée est une phrase dont la forme est datée, pas une phrase exacte.

**Preuves dans le dépôt :**

- `outils/verifier-taux-dates.py`
- `outils/test_verifier_taux_dates.py`
- `docs/rd/sujet-revenus-salaire-impots.md`

**Contrôle qui la maintient :** `python3 outils/test_verifier_taux_dates.py && python3 outils/verifier-taux-dates.py && python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** Le contrôle ne lit que des chiffres écrits en pourcentage ou en euros et qu'un vocabulaire fermé de droit, de fiscalité et de protection sociale : une règle écrite en toutes lettres (« le dixième du brut ») ou un taux cité sans le mot attendu lui échappent, et il ne compare aucun barème à sa date. Ses quatorze tests disent qu'il détecte les cas plantés, pas qu'il couvre les cas réels. Il ne remplace ni la relecture compétente du domaine ni l'ouverture de la source officielle.

**Suite.** Deux portes sont désormais éprouvées par mutation (`verifier-affichages.py`, `verifier-site-statique.py`, dix fautes plantées au total, aides partagées dans `outils/banc_mutations.py`). L'inventaire écrit des outils a depuis été livré et tenu par un garde : `docs/rd/inventaire-controles.md` et `outils/verifier-inventaire-controles.py` (45 fichiers, 37 contrôles, 17 appuyés sur un test capable d'échouer). `verifier-securite.py`, le premier de cette liste, a depuis reçu son banc (six fautes, `test_mutations_securite.py`) : 27 contrôles sur 37 ont désormais une preuve d'échec.

Initiatives liées : `cartographier-les-lacunes`, `relire-les-44-prototypes`.

### `inventaire-des-controles-tenu-par-un-garde` — Un inventaire des contrôles ne vaut que s'il échoue quand on l'oublie

*Consignée le 2026-10-28.*

**Constat.** Le 28 octobre 2026, l'inventaire écrit des outils du dépôt a rendu un chiffre désagréable : sur 37 contrôles, 17 seulement s'appuient sur un test capable d'échouer. Mais un inventaire tenu à la main devient faux au premier outil ajouté, et rien dans la CI ne l'aurait signalé : le document aurait décrit un dépôt qui n'existe plus, en donnant l'impression que le sujet était traité.

**Ce que cela change.** `outils/verifier-inventaire-controles.py` lit le tableau de `docs/rd/inventaire-controles.md` et échoue si un fichier d'`outils/` n'y figure pas, si une ligne désigne un outil absent, si un statut sort des six admis ou si le fichier de test annoncé n'existe pas. Il ne juge pas les statuts — il empêche seulement l'inventaire de mentir par omission. Son propre banc, `outils/test_verifier_inventaire_controles.py`, plante cinq fautes dans une copie complète du dépôt, dont celle qui compte : un outil ajouté sans ligne. Les deux tournent dans `verification.yml` et dans `deploy-pages.yml`, et `AGENTS.md` exige la ligne dans le même commit que l'outil.

**Preuves dans le dépôt :**

- `outils/verifier-inventaire-controles.py`
- `outils/test_verifier_inventaire_controles.py`
- `docs/rd/inventaire-controles.md`
- `AGENTS.md`
- `outils/banc_mutations.py`

**Contrôle qui la maintient :** `python3 outils/test_verifier_inventaire_controles.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le garde vérifie la forme de l'inventaire, jamais la justesse d'un statut : une ligne qui déclare `banc` en citant un test existant mais sans rapport passerait. La couverture repose sur une convention de nommage (`test_*`, `__*` exclus) : un outil rangé ailleurs, ou un fichier d'aide nommé comme un contrôle, fausse le compte sans être vu. Enfin l'inventaire lui-même n'a été rempli qu'en lisant les tests, sans exécuter chaque mutation possible — c'est un jugement daté, pas une mesure.

**Suite.** Prendre les contrôles par ordre de rentabilité écrite dans l'inventaire : `verifier-securite.py` n'a aucun test, puis `verifier-fusions.py`, puis les deux portes de publication, puis `auditer-criteres-22.mjs` et son « 0 élément masqué » publié sans avoir rien pu charger. Chaque nouveau banc met à jour la ligne correspondante dans le même commit.

Initiatives liées : `optimisation-du-site`, `cartographier-les-lacunes`.

### `la-file-de-relecture-prouve-son-tri` — Une file de relecture doit prouver son tri, pas seulement sa fraîcheur

*Consignée le 2026-10-28.*

**Constat.** `outils/file-relecture.py` et `outils/construire-paquets-relecture.py` fabriquent la file de travail qu'une personne suivra pour les 59 prototypes : ordre de priorité, domaines à relecture spécialisée, mots-clés sensibles. Leur seule garde était `--verifier`, c'est-à-dire la comparaison du fichier commité avec sa régénération. Cette comparaison prouve que le fichier est frais, jamais que le tri classe encore : un classement silencieusement cassé resterait vert, et la file paraîtrait simplement plus courte.

**Ce que cela change.** `outils/test_mutations_files_relecture.py` éprouve cinq cas dans une copie complète : le catalogue change sans régénération (les deux outils refusent), la file est supprimée, la file est éditée à la main, et — le cas qui compte — une fiche porteuse du mot « vaccin » est ajoutée dans un domaine neutre : elle doit apparaître avec le motif « santé : vaccin » et être rangée « hors domaine sensible, signalé par mots-clés » dans les paquets. Cinq tests, 3,7 s, un seul banc pour les deux outils qui partagent le même module de tri.

**Preuves dans le dépôt :**

- `outils/file-relecture.py`
- `outils/construire-paquets-relecture.py`
- `outils/test_mutations_files_relecture.py`
- `docs/apprentissage/file-relecture.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_files_relecture.py && python3 outils/file-relecture.py --verifier && python3 outils/construire-paquets-relecture.py --verifier`

**Limite — ce que cela ne prouve pas.** Le banc vérifie qu'un mot-clé connu est repéré, pas que la liste de mots-clés couvre les sujets sensibles : une fiche qui parle de santé sans employer aucun terme listé reste invisible, et c'est une limite de la méthode, pas du banc. `construire-paquets-relecture.py` emprunte en outre `auditer-prototypes.py`, qui ne lit pas `MRSC_RACINE` : ses états automatiques viennent toujours du dépôt réel, ce qui interdit de muter cette partie-là dans la copie. Enfin, classer n'est pas relire : la file reste une liste de travail, jamais une validation.

**Suite.** Éprouver `verifier-maj-amont.py`, qui garde la fraîcheur du moteur embarqué, puis attaquer les contrôles navigateur (`auditer-criteres-22.mjs`, `auditer-affichages.mjs`, `verifier-accessibilite.cjs`, `verifier-fiches-statistiques.cjs`) depuis le job `graphismes`.

Initiatives liées : `relire-les-44-prototypes`, `co-conception-et-essais`.

### `la-memoire-du-projet-a-son-banc` — La mémoire du projet est un contrôle comme un autre : elle doit savoir échouer

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-rd-continue.py` garde ce qui rend la R&D reprenable : les skills des agents, le portefeuille d'initiatives, les avancées, les sources refusées, le registre de relecture, ce que la page de transparence en dit, et l'horaire de la veille. C'est la partie du dépôt qui décide de la suite du travail — et sa seule preuve était son propre vert. Un contrôle qui se tromperait sur le portefeuille aurait l'air aussi rassurant qu'un contrôle juste.

**Ce que cela change.** `outils/test_mutations_rd_continue.py` plante quatre fautes dans une copie complète : une initiative privée de son champ `question`, une section `## Garde-fous` retirée d'un skill, l'ancre `rd-innovation` renommée dans `transparence.html`, et la veille hebdomadaire décalée du lundi au mardi. Cinq tests, 5 s, lancés dans `verification.yml` et dans `deploy-pages.yml`. `verifier-rd-continue.py` lit sa racine par `MRSC_RACINE`.

**Preuves dans le dépôt :**

- `outils/verifier-rd-continue.py`
- `outils/test_mutations_rd_continue.py`
- `docs/rd/portefeuille.toml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_rd_continue.py && python3 outils/verifier-rd-continue.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Les quatre fautes couvrent quatre familles, pas les trente-six contrôles du fichier : la carte des lacunes, les paquets de relecture, l'audit automatique et le registre des relectures restent éprouvés seulement par leur propre lecture. La mutation du skill a un effet en cascade sur le portefeuille, ce qui rend le message exact mais plus long : le banc vérifie le premier message, pas la liste complète. Rien ici ne dit qu'un portefeuille rempli soit un portefeuille juste.

**Suite.** Éprouver `auditer-criteres-22.mjs` — dont le banc devra tourner dans le job `graphismes`, puisqu'il demande Chromium — puis `verifier-poids-pages.py`, la promesse publique de sobriété.

Initiatives liées : `coordination-de-tous-les-agents`, `documentation-rd-eva`.

### `la-porte-de-publication-se-prouve-en-retirant-un-fichier` — Une porte de publication se prouve en retirant un fichier de sa propre liste

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-publication-locale.py` est né d'un vrai défaut : le favicon existait dans le dépôt, les pages le demandaient, et il manquait à la liste de copie de `deploy-pages.yml` — donc introuvable sur le site. Depuis, il relit cette liste, reconstruit le périmètre servi et confronte liens, `url()` du CSS, sitemap et liste blanche de l'aperçu local. Rien n'éprouvait ce contrôle : sa seule preuve était son propre vert.

**Ce que cela change.** `outils/test_mutations_publication_locale.py` plante six fautes dans une copie complète du dépôt : une page ajoutée à la racine et oubliée à la copie, `favicon.ico` retiré de la liste — le défaut d'origine, rejoué —, un lien des pages vers un fichier non publié, une entrée en trop dans l'aperçu local, **l'inverse** (une page publiée que l'aperçu local ne sert pas), et une adresse du sitemap qui ne correspond à aucun fichier. Sept tests, 0,9 s. `verifier-publication-locale.py` lit sa racine par `MRSC_RACINE`.

**Preuves dans le dépôt :**

- `outils/verifier-publication-locale.py`
- `outils/test_mutations_publication_locale.py`
- `.github/workflows/deploy-pages.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_publication_locale.py && python3 outils/verifier-publication-locale.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Les mutations portent sur ce que la liste de copie déclare, jamais sur ce que GitHub Pages sert réellement : si le workflow copiait un fichier correctement mais que l'hébergement l'omettait, la porte resterait verte. Elle ne voit pas non plus les en-têtes HTTP ni les redirections. Les deux sens de l'aperçu local sont couverts, mais uniquement pour les fichiers racine — un dossier publié que l'aperçu servirait en trop lui échapperait.

**Suite.** Éprouver `verifier-integration.py`, dernière porte à forte conséquence qui ne soit vérifiée que par elle-même, puis `auditer-criteres-22.mjs`.

Initiatives liées : `optimisation-du-site`, `raccordement-domaine-www`.

### `onze-verifications-internes-jamais-vues-en-echec` — Un outil qui contient onze vérifications n'est pas un outil vérifié

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-securite.py` exécutait onze fonctions de contrôle — en-têtes Vercel, épinglage des actions, limites WSGI, provenance navigateur, liste statique — et l'inventaire du 28 octobre 2026 le classait `aucun-test`. Le classement était exact et contre-intuitif : l'outil contient des assertions, mais rien dans le dépôt ne prouvait qu'une seule d'entre elles savait échouer. Un `verifier(...)` qui ne peut pas mordre est un commentaire qui s'imprime « OK ».

**Ce que cela change.** `outils/test_mutations_securite.py` plante six fautes réelles dans une copie complète du dépôt et exige l'échec avec le message attendu : en-tête `X-Frame-Options` retiré de `vercel.json`, `maxDuration` abaissé de 60 à 30 (la CSP restant intacte), action GitHub dé-épinglée sur `@v4`, runner repassé à `ubuntu-latest`, liste statique élargie à tout fichier de la racine, plafond de lecture d'une source distante supprimé du moteur. Sept tests, 3,3 s. `verifier-securite.py` lit désormais sa racine par `MRSC_RACINE`, y compris pour importer `simulateur/` : c'est la copie mutée qui est éprouvée, jamais l'original.

**Preuves dans le dépôt :**

- `outils/verifier-securite.py`
- `outils/test_mutations_securite.py`
- `outils/banc_mutations.py`
- `docs/rd/inventaire-controles.md`
- `vercel.json`

**Contrôle qui la maintient :** `python3 outils/test_mutations_securite.py && python3 outils/verifier-securite.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Six mutations épuisent ce que le banc sait voir, pas ce que la porte devrait couvrir : les contrôles de provenance navigateur, de cache partagé, de redirections et de limite WSGI ne sont éprouvés par aucune faute plantée, et deux d'entre eux reposent sur des objets simulés à l'intérieur de l'outil — un faux opener peut mentir sur le comportement réel d'urllib. Le banc ne dit rien non plus des frontières qui n'ont pas encore de contrôle du tout.

**Suite.** Éprouver de la même façon les contrôles de provenance navigateur et de redirections (faux opener remplacé par un serveur local qui répond réellement), puis passer à `verifier-fusions.py`, qui garde la règle « ne rien perdre en fusionnant » sur un journal de 137 entrées.

Initiatives liées : `optimisation-du-site`, `cartographier-les-lacunes`.

### `taux-date-hors-de-la-fiche` — Un taux daté n'entre pas dans une fiche : on enseigne la vérification, pas le chiffre

*Consignée le 2026-10-28.*

**Constat.** La fiche F2302 de Service-Public, vérifiée le 1er janvier 2026, publie des taux et des plafonds de cotisations salariales (assurance vieillesse, CSG dont une part non déductible, CRDS, retraites complémentaires) qui changent en tout ou partie à chaque exercice. Une fiche qui écrirait « la CSG est de 9,2 % » deviendrait fausse sans qu'aucun contrôle du dépôt ne le voie : ni `auditer-prototypes.py`, qui juge la forme et les sources, ni le prototype de confrontation, qui cherche des ancres lexicales, ne comparent un barème à sa date.

**Ce que cela change.** La carte `docs/rd/sujet-revenus-salaire-impots.md` borne le sujet à ce qui ne vieillit pas : l'ordre de lecture d'un bulletin fictif, les deux soustractions à refaire, et la distinction des trois montants appelés « net » (à payer, imposable, social). Les taux et plafonds sont cités une fois, avec la date de vérification de l'éditeur, puis renvoyés à la source officielle ; la fiche à venir ne doit en recopier aucun.

**Preuves dans le dépôt :**

- `docs/rd/sujet-revenus-salaire-impots.md`
- `docs/rd/carte-lacunes.md`
- `docs/rd/portefeuille.toml`

**Contrôle qui la maintient :** `python3 outils/construire-carte-lacunes.py --verifier && python3 outils/construire-avancees.py --verifier && python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** Cette règle n'est pas automatisée : rien ne détecte aujourd'hui un pourcentage ou un plafond en euros écrit dans une fiche sans date, et la carte n'est pas une fiche. Aucune relecture par une personne compétente en paie ou en droit du travail n'a eu lieu, aucun essai avec des personnes non plus, et les quatre pages ont été lues une seule fois, le 28 octobre 2026 : une réforme peut les changer avant la première fiche.

**Suite.** Lors de la rédaction du prototype, vérifier qu'aucun taux ni plafond ne figure hors d'un encadré daté, puis examiner un contrôle qui signalerait dans une fiche d'économie un pourcentage présenté comme une connaissance stable.

Initiatives liées : `cartographier-les-lacunes`, `relire-les-44-prototypes`.

### `un-banc-coute-le-prix-de-ce-qu-il-eprouve` — Un banc coûte le prix de ce qu'il éprouve, et ce prix se décide

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-integration.py` — 1 599 lignes, seize routes montées comme le fait Vercel, les chiffres annoncés en prose recalculés depuis le catalogue, les ressources orphelines traquées — n'était éprouvé que par son propre vert. Son banc est le plus lent du dépôt : la porte lance elle-même quatre outils et un serveur, soit 21 secondes par exécution.

**Ce que cela change.** `outils/test_mutations_integration.py` plante trois fautes — une ressource ajoutée à `assets/` que rien ne cite, un nombre annoncé dans `apprendre.html` qui ne correspond plus au catalogue, une page publique supprimée — et retient la leçon de coût : 67 secondes pour quatre tests. Les autres bancs tournent aussi à la publication ; celui-ci reste sur les pull requests, parce que rejouer les mêmes trois fautes après chaque fusion n'apprend rien de neuf et doublerait la durée du travail de mise en ligne. Le choix est écrit dans le workflow, à l'endroit où il s'applique, et non seulement dans le journal.

**Preuves dans le dépôt :**

- `outils/verifier-integration.py`
- `outils/test_mutations_integration.py`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_integration.py && python3 outils/verifier-integration.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Trois fautes ne couvrent ni les routes HTTP — éprouvées par `verifier-securite.py` — ni les contrôles que la porte délègue à d'autres outils (`construire-simulateur.py`, `generer-fonctions-api.py`, `verifier-site-statique.py`, `verifier-rd-continue.py`), dont deux ne lisent pas `MRSC_RACINE` : une mutation visant leur sortie serait restée invisible. Le banc coûte 67 s de CI à chaque pull request, et cette dépense se justifie par l'enjeu, pas par la vitesse.

**Suite.** Éprouver `auditer-criteres-22.mjs`, qui a déjà publié « 0 élément masqué » sans avoir rien pu charger, puis `verifier-rd-continue.py`.

Initiatives liées : `optimisation-du-site`, `co-conception-et-essais`.

### `un-budget-qui-se-prouve-en-le-baissant` — Un budget affiché se prouve aussi en l'abaissant sur une copie intacte

*Consignée le 2026-10-28.*

**Constat.** Le site annonce des budgets de poids — 300 Kio mobile, 450 Kio grand écran, gzip estimé — et `outils/verifier-poids-pages.py` les fait respecter. Rien ne prouvait que ce contrôle savait refuser : une promesse publique tenue par un calcul jamais vu en échec est une promesse qu'on croit, et il suffit d'une illustration de 400 Kio pour qu'une page double sans que personne ne s'en aperçoive.

**Ce que cela change.** `outils/test_mutations_poids_pages.py` plante quatre fautes dans une copie complète : une image incompressible de 400 Kio référencée par l'accueil (le budget mobile de 300 Kio cède), une ressource locale absente, un `<picture>` sans repli exploitable, et — sans toucher au dépôt — la même copie intacte lancée avec `--budget-mobile 1`, où rien ne doit passer. Cinq tests, 22 s, lancés dans `verification.yml` et dans `deploy-pages.yml`.

**Preuves dans le dépôt :**

- `outils/verifier-poids-pages.py`
- `outils/test_mutations_poids_pages.py`
- `docs/rd/poids-pages.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_poids_pages.py && python3 outils/verifier-poids-pages.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc éprouve le calcul et les seuils, pas la promesse : les budgets de 300 et 450 Kio restent des seuils de travail choisis, qu'aucune mesure réseau, aucun cache et aucun appareil réel ne valident. La mutation « image lourde » écrit 400 Kio de hasard, ce qui simule une illustration mal compressée et non un usage réel. Et le contrôle ne pèse que ce qu'il sait lire : une police distante ou un média chargé après action lui échappent, comme son en-tête le dit déjà.

**Suite.** Éprouver `auditer-criteres-22.mjs` — dont le banc devra tourner dans le job `graphismes`, puisqu'il demande Chromium — puis `verifier-budgets-visuels.py`.

Initiatives liées : `poids-et-sobriete-numerique`, `optimisation-du-site`.

### `un-controle-qui-n-a-pas-pu-chercher-ne-doit-pas-rassurer` — Un contrôle qui n'a pas pu chercher doit le dire, pas annoncer qu'il n'a rien trouvé

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-planches-statuts.py` garde 12 planches citées, 203 liens d'image, 343 empreintes d'archive et l'absence de PNG suivi dans `docs/rd/statuts-animation/`. Il n'avait aucun test. En écrivant son banc, le cas « copie sans dépôt git » a révélé un défaut réel : `git ls-files` en échec renvoie une sortie vide, `splitlines()` rend une liste vide, et le contrôle annonçait « aucun PNG suivi » — il affirmait le résultat d'une recherche qu'il n'avait jamais pu faire. Le défaut ne se voyait pas dans le dépôt, où la commande réussit toujours.

**Ce que cela change.** Le banc `outils/test_mutations_planches_statuts.py` plante sept situations dans une copie complète du dépôt : planche citée supprimée, référence `statuts-animation/…` sans fichier ni archive, lien d'image non résolu, manifeste à 342 empreintes, manifeste de 344 empreintes dont deux homonymes, PNG réellement suivi par `git add`, et copie privée de dépôt git. Huit tests, 1,3 s. `verifier-planches-statuts.py` honore `MRSC_RACINE` et lève une erreur explicite quand `git ls-files` échoue, au lieu de rendre un silence complice. Inventaire : `banc`, et le total passe à 28 contrôles sur 37.

**Preuves dans le dépôt :**

- `outils/verifier-planches-statuts.py`
- `outils/test_mutations_planches_statuts.py`
- `outils/banc_mutations.py`
- `docs/rd/plan-statuts-animation.md`
- `docs/rd/statuts-animation/ARCHIVE-film-associatif.sha256`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/test_mutations_planches_statuts.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc prouve que le contrôle refuse ces sept situations, pas qu'il voit toutes les façons de casser une archive : une empreinte fausse pour un fichier présent, une planche citée depuis un fichier binaire ou un `.gitignore` trop large lui échappent. Le manifeste est vérifié en nombre, en unicité de noms et en forme de ligne, jamais en contenu : un fichier modifié sous une empreinte recopiée passerait. Et `git ls-files` reste la seule autorité sur les PNG suivis : le banc en simule l'absence de dépôt, pas une sortie incohérente.

**Suite.** Vérifier aussi les empreintes elles-mêmes (`sha256sum -c` sur l'archive), puis attaquer les quatre contrôles navigateur depuis le job `graphismes`.

Initiatives liées : `documentation-rd-eva`, `optimisation-du-site`.

### `un-faux-navigateur-prouve-le-contrat-pas-la-mesure` — Un faux navigateur prouve le contrat de sortie, et il a trouvé un vrai défaut de rapport

*Consignée le 2026-10-28.*

**Constat.** `outils/auditer-criteres-22.mjs` mesure trois critères WCAG dans un vrai Chromium et n'avait aucun test. Sa géométrie ne se teste pas sans navigateur, mais son contrat de sortie si — et c'est là qu'il a menti une fois : sans serveur local, il rendait « 0 cible, 0 élément testé », c'est-à-dire une page parfaite. En écrivant le banc, un second défaut est apparu, latent : la ligne des cibles à corriger poussait `{ page, largeur, ...cible }`, et la cible portait elle aussi une clé `largeur`. La largeur de fenêtre était donc écrasée par la largeur de la cible, dans le compte rendu comme dans le JSON — mais seulement quand il y avait quelque chose à corriger. Le relevé du 24 octobre 2026, qui en comptait zéro, était juste par accident.

**Ce que cela change.** Deux faux paquets (`outils/faux-navigateur/puppeteer-core` et `@sparticuz/chromium`) sont copiés dans un `node_modules` jetable, et `outils/test_auditer_criteres_22.mjs` lance **le vrai script** quatre fois : nominal, échec total (code 1, « Toutes les pages ont échoué », aucune ligne de bilan), échec partiel (le doute est écrit, la page en échec est nommée), défauts (cible trop petite, débordement, rognage, focus masqué, passe coupée par le plafond). 4 cas, 4 s, aucun binaire. Le rapport nomme désormais `largeurCible` et `hauteurCible` à côté de `largeur`, la fenêtre.

**Preuves dans le dépôt :**

- `outils/auditer-criteres-22.mjs`
- `outils/test_auditer_criteres_22.mjs`
- `outils/faux-navigateur/puppeteer-core/index.js`
- `outils/faux-navigateur/@sparticuz/chromium/index.js`
- `outils/verifier-inventaire-controles.py`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `node outils/test_auditer_criteres_22.mjs && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc ne mesure rien : il regarde ce que le script fait de mesures qu'on lui donne. La justesse de la géométrie — taille réelle d'une cible, recouvrement réel d'un bandeau, rognage réel d'un texte — reste hors de sa portée, et c'est pourquoi l'inventaire le classe `faute-en-memoire` et non `banc`. Le faux onglet départage la description d'une cible de ses points par le rang d'appel, ce qui casse si le script change l'ordre de ses appels ; et aucun banc ne couvre encore `verifier-accessibilite.cjs` ni `verifier-fiches-statistiques.cjs`, qui demandent, eux, un vrai Chromium.

**Suite.** Éprouver les deux contrôles navigateur restants dans le job `graphismes` (le banc y a sa place : il lui faut un vrai Chromium), puis `etat-rd.py`.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `un-petit-depot-cobaye-pour-les-controles-git` — Un contrôle qui lit l'historique git se teste sur un dépôt neuf, jamais sur le vrai

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-fusions.py` garde la règle « ne rien perdre en fusionnant » : état de fusion, marqueurs de conflit, fichiers de sauvegarde, ordre et unicité du journal, et avec `--branches` l'atteignabilité des blobs d'une branche distante. Deux régimes très différents, aucun test. L'éprouver en mutant le dépôt réel était exclu : y fabriquer une branche perdue ou un dossier `MERGE_HEAD` serait une faute, pas un test, et le banc doit pouvoir tourner sur une copie sans historique.

**Ce que cela change.** `outils/test_mutations_fusions.py` fabrique à chaque cas un **petit dépôt git neuf** (deux entrées de journal, deux pages, un commit) et y casse une seule propriété : marqueur de conflit commité, `.orig` suivi, entrées de journal inversées, titres en double, branche distante portant un fichier présent nulle part ailleurs. Deux cas honnêtes restent verts et le prouvent : une branche déjà contenue dans `main` est dite telle avant toute comparaison d'objets, et une branche **recopiée** — contenu identique, commits distincts, donc pas un ancêtre — doit rester « supprimable sans perte », sinon le contrôle crierait au vol à chaque fusion par recopie. Huit tests, 0,5 s. `verifier-fusions.py` lit sa racine par `MRSC_RACINE`.

**Preuves dans le dépôt :**

- `outils/verifier-fusions.py`
- `outils/test_mutations_fusions.py`
- `docs/rd/inventaire-controles.md`
- `AGENTS.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_fusions.py && python3 outils/verifier-fusions.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Les dépôts d'essai comptent trois fichiers : le banc prouve que le contrôle réagit aux fautes plantées, pas qu'il tient sur un dépôt de 436 fichiers suivis ni sur un vrai historique de 137 entrées de journal. Le cas `MERGE_HEAD` et l'index non fusionné ne sont pas couverts, faute de pouvoir créer proprement un index conflictuel sans toucher à un dépôt réel. Enfin la suppression effective d'une branche reste une décision humaine : le contrôle dit « supprimable sans perte », il ne supprime rien.

**Suite.** Éprouver les deux portes de publication (`verifier-publication-locale.py`, `verifier-integration.py`), puis `auditer-criteres-22.mjs` et son « 0 élément masqué » publié sans avoir rien pu charger.

Initiatives liées : `optimisation-du-site`, `coordination-de-tous-les-agents`.

### `un-titre-tronque-n-est-pas-une-faute-de-gout` — Un titre trop long n'est pas une faute de goût : c'est un budget qui doit mordre

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-budgets-visuels.py` existe parce qu'aucun test ne voyait deux choses : un `<title>` tronqué dans les résultats de recherche, et un H1 qui s'allonge sans que personne ne le remarque à 320 px. Il lit les valeurs réellement écrites dans `assets/css/site.css` au lieu de recopier des constantes — et rien ne prouvait qu'il savait échouer.

**Ce que cela change.** `outils/test_mutations_budgets_visuels.py` plante trois fautes dans une copie complète : un `<title>` allongé à 79 caractères pour un plafond de 60, une page privée de sa balise `<title>`, et le plancher du `clamp()` de `h1` gonflé, qui fait passer l'estimation du titre d'accueil de 6 à 63 lignes. Quatre tests, 0,3 s.

**Preuves dans le dépôt :**

- `outils/verifier-budgets-visuels.py`
- `outils/test_mutations_budgets_visuels.py`
- `assets/css/site.css`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_budgets_visuels.py && python3 outils/verifier-budgets-visuels.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** La géométrie du héros des mondes et la couverture des modes d'affichage ne sont pas éprouvées : une mutation du `srcset` retirant la variante 1672 px n'a pas fait échouer le contrôle, et ce constat vaut mieux que la prétention inverse. Les nombres de lignes restent des estimations hors ligne (police système, avance moyenne) qu'aucun rendu ne confirme ; un budget respecté dit qu'une chaîne est courte, pas qu'elle est bien écrite.

**Suite.** Éprouver les deux outils de la file de relecture (`file-relecture.py`, `construire-paquets-relecture.py`), puis passer à `auditer-criteres-22.mjs` depuis le job `graphismes`.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `une-sentinelle-reseau-se-teste-sans-reseau` — Une sentinelle réseau se teste sans réseau, en substituant sa sonde et non sa décision

*Consignée le 2026-10-28.*

**Constat.** `outils/verifier-maj-amont.py` compare la révision embarquée dans `simulateur/PROVENANCE.json` à celle de la branche `main` du dépôt amont, et sort en erreur quand une mise à jour est disponible. Ce code 1 est son signal utile : `maj-simulateur.yml` en fait une alerte. Rien ne prouvait pourtant qu'il distinguait trois états très différents — à jour, en retard, amont injoignable — et une panne réseau qui se lirait « rien à signaler » serait le pire des défauts, parce qu'il ressemble à une bonne nouvelle.

**Ce que cela change.** `outils/test_verifier_maj_amont.py` charge l'outil en mémoire, remplace `revision_amont` par une valeur fixe ou par une fonction qui échoue, et lit la provenance d'une copie du dépôt : quatre cas — amont identique (code 0, « à jour »), amont plus récent (code 1, « Mise à jour disponible » et la commande à lancer), amont injoignable (arrêt non nul, jamais le mot « à jour »), sortie `--json` (`a_jour: false`, révisions présentes). Quatre tests, 0,2 s, sans aucun accès réseau.

**Preuves dans le dépôt :**

- `outils/verifier-maj-amont.py`
- `outils/test_verifier_maj_amont.py`
- `simulateur/PROVENANCE.json`
- `.github/workflows/maj-simulateur.yml`

**Contrôle qui la maintient :** `python3 outils/test_verifier_maj_amont.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** La sonde `git ls-remote` n'est jamais exercée : le test remplace la fonction qui l'appelle, donc il prouve la décision et pas la lecture du réseau — d'où le classement en `faute-en-memoire`, pas en `banc`. Un changement de format de sortie de `git ls-remote` lui échapperait. Le test ne dit rien non plus de la mise à jour elle-même, qui reste une opération relue et validée par une personne.

**Suite.** Éprouver `verifier-planches-statuts.py`, puis attaquer les quatre contrôles navigateur depuis le job `graphismes`.

Initiatives liées : `documentation-rd-eva`, `veille-savoirs-evolutifs`.

### `la-mesure-se-confrontait-a-sa-propre-mutation` — La mesure des graphismes se confrontait à sa propre mutation

*Consignée le 2026-10-29.*

**Constat.** Les trois mutations internes de `verifier-graphismes.cjs` (`distorsion`, `densite`, `ancre`) étaient rejouées en CI et leurs rapports contrôlés : une mutation qui n'aurait pas produit l'erreur attendue faisait échouer le job. Mais les mutations sont plantées **par le script lui-même** : un `getBoundingClientRect` mal lu, une densité calculée à l'envers, une dimension native recopiée de `naturalWidth` au lieu du bitmap décodé auraient produit les mêmes messages, sur les mêmes pages, et le contrôle serait resté vert. Personne n'avait jamais confronté les nombres relevés à une géométrie connue d'avance.

**Ce que cela change.** `outils/test_mesure_graphismes.mjs` génère une page de contrôle dans un dossier temporaire — un PNG unicolore écrit octet par octet, une boîte en pixels écrite dans la feuille de style — et la fait mesurer par un vrai Chromium en périmètre réduit (`MRSC_PERIMETRE_REDUIT=1`, déclaré dans le rapport). Trois cas : image 600 × 300 dans une boîte 200 × 100 (aucune erreur, densité 3) ; la même image étirée dans une boîte 200 × 200 (« distorsion » et « ratio de boîte différent de la source ») ; une image 60 × 30 dans une boîte 200 × 100 (« densité insuffisante » aux deux densités d'écran). Les dimensions natives, la boîte rendue, la densité et la distorsion sont recalculées à partir du relevé et comparées à l'arithmétique, jamais à des constantes recopiées.

**Preuves dans le dépôt :**

- `outils/test_mesure_graphismes.mjs`
- `outils/verifier-graphismes.cjs`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `node outils/test_mesure_graphismes.mjs`

**Limite — ce que cela ne prouve pas.** Premier passage réel en CI le 29 octobre, vert à l'exécution 41032306541 (le banc sort en code 2 sans navigateur, donc un vert signifie qu'il a mesuré). La page de contrôle est une image PNG simple, à une disposition, une taille de texte et un mode de contraste : les trois pages réelles, les `srcset` et la constellation ne sont pas couverts. Le banc ne dit pas non plus que les seuils (distorsion > 0,01, écart d'ancre > 2 px) sont les bons — seulement que la mesure qui les alimente est juste. Il demande Chromium : sans les paquets navigateur il sort en code 2 et le dit, ce qui n'est pas un succès.

**Suite.** Étendre les pages de contrôle aux autres mesures navigateur qui n'ont jamais été confrontées à une géométrie connue d'avance.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `le-reseau-se-teste-sur-la-boucle-locale` — Un contrôle réseau se prouve sur la boucle locale, sans simuler HTTP

*Consignée le 2026-10-29.*

**Constat.** `outils/verifier-source-distante.py` était le dernier contrôle de l'inventaire sans aucune preuve. Il décide de la bascule du site vers la version en ligne du simulateur : page servie **et** API de calcul qui répond. Son banc ne pouvait pas se contenter de simuler — `api/verifier-source.py` fait ses requêtes avec `urllib` dans un module chargé par `importlib`, et le script est un sous-processus. Et il restait une faiblesse de rapport : quand `/api/scenarios` répondait 200 avec un JSON sans les clés attendues, seule la route suivante (`/api/catalogue`, 404) était affichée, et la raison réelle du refus disparaissait.

**Ce que cela change.** `outils/test_verifier_source_distante.py` fait tourner un vrai serveur sur un port éphémère de la boucle locale et lance le script en sous-processus avec `SIMULATEUR_SOURCE_DISTANTE_TEST_LOCALE=1`, la seule exception prévue pour les tests. Neuf cas : page et API fonctionnelles, page de présentation refusée, API absente, seconde route qui suffit, JSON 200 sans les clés attendues, port fermé (jamais un succès), hôte non autorisé (refus sans requête), `--json` sur un refus, et la forme du JSON. `api/verifier-source.py` gagne `api_essais` — toutes les routes essayées, dans l'ordre — et le script imprime une ligne par essai. 9 cas, 4,5 s, aucun octet hors de la machine.

**Preuves dans le dépôt :**

- `outils/verifier-source-distante.py`
- `outils/test_verifier_source_distante.py`
- `api/verifier-source.py`
- `outils/verifier-integration.py`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/test_verifier_source_distante.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le serveur local répond exactement ce que le cas décide : le banc prouve la décision du script sur des réponses connues, pas la réalité de Vercel — un déploiement amont cassé ne serait pas vu, et la vérification réelle reste une action humaine. Le cas « port fermé » dépend d'un port rendu au système après fermeture, ce qui peut échouer si une autre processus le reprend entre-temps. Enfin, la lecture du JSON ne juge pas son contenu : un moteur qui renvoie des clés vides passe pour fonctionnel.

**Suite.** Vérifier les empreintes de l'archive des statuts (`sha256sum -c`), que `verifier-planches-statuts.py` ne contrôle jamais en contenu, puis éprouver les trois scripts qui sont eux-mêmes des tests.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `un-balayage-vide-ne-vaut-pas-un-site-sans-violation` — Un balayage qui n'a rien analysé ne vaut pas un site sans violation

*Consignée le 2026-10-29.*

**Constat.** `outils/verifier-accessibilite.cjs` visite 12 pages à deux largeurs et une vingtaine d'états interactifs — menu ouvert, panneau Affichage, contraste renforcé, lecture à voix haute, filtres d'Apprendre, aides dépliées, mission des Mondes, commandes du simulateur — et passe axe-core sur chacun. Il n'avait aucun test. Trois mensonges possibles : n'analyser aucune page et annoncer « 0 violation », perdre le lien entre une violation et l'état qui la porte, ou sortir en succès malgré une règle en échec. Un total agrégé ne dit jamais où regarder.

**Ce que cela change.** `outils/test_verifier_accessibilite.mjs` remplace `puppeteer-core`, `@sparticuz/chromium` et `axe-core` par trois faux, lance le vrai script — sans serveur local, via `MRSC_A11Y_BASE` — et vérifie trois cas : nominal (code 0, chaque exécution annoncée a sa ligne de verdict, les états interactifs sont relevés séparément), violations (code 1, deux règles nommées avec nœud, état et largeur, message rappelant qu'une mesure n'est pas un audit), chargement impossible (code 2, aucun rapport écrit). Le nombre d'états n'est pas recopié dans le banc : il est confronté au décompte publié par le script. 3 cas, 40 s.

**Preuves dans le dépôt :**

- `outils/verifier-accessibilite.cjs`
- `outils/test_verifier_accessibilite.mjs`
- `outils/faux-navigateur/puppeteer-core/index.js`
- `outils/faux-navigateur/axe-core/axe.min.js`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `node outils/test_verifier_accessibilite.mjs && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Aucune règle axe n'est évaluée : le faux rend les violations qu'on lui demande, donc le banc prouve le traitement d'un résultat, jamais sa détection. Un axe-core cassé ou mal chargé ne serait pas vu, et aucune page réelle n'est ouverte. Les 40 secondes viennent des attentes d'interface du script lui-même, ce qui en fait le banc le plus coûteux de la série ; il tourne malgré tout dans `qualite`, sans navigateur.

**Suite.** Éprouver `auditer-affichages.mjs`, dernier script navigateur sans banc, puis `verifier-source-distante.py` en remplaçant sa sonde réseau.

Initiatives liées : `optimisation-du-site`, `co-conception-et-essais`.

### `un-banc-a-dix-minutes-se-reduit-en-lecrivant` — Un banc qui coûte dix minutes se réduit, en l'écrivant au-dessus du banc

*Consignée le 2026-10-29.*

**Constat.** `outils/auditer-affichages.mjs` mesure 13 pages dans 19 formats et 10 modes — 2 470 mesures — et n'avait aucun test. Son contrat de sortie s'éprouve comme celui des trois autres scripts navigateur, mais chaque mesure est suivie d'une pause de 120 ms dans le script : une exécution complète prend dix minutes, mesurées le 29 octobre 2026, et il en faut trois pour couvrir les cas. Un banc qu'on n'exécute pas ne prouve rien, et un banc qui coûte une demi-heure sera contourné.

**Ce que cela change.** `outils/test_auditer_affichages.mjs` monte une arborescence jetable — `outils/` copié, le reste lié symboliquement, les faux paquets dans `node_modules` — parce que ce script, contrairement aux trois autres, importe ses dépendances en modules ES sans lire de variable. Il lance le script du dépôt après avoir réduit le périmètre **dans la copie** à une page, un format et deux modes, par ancres exactes qui échouent si le script est reformaté. Trois cas : nominal (chaque mesure annoncée est écrite, aucune clé ne manque), défauts (code 1, mesure nommée avec mode, page, format et compteurs), chargement impossible (arrêt non nul, aucun rapport partiel). 2,7 s au lieu de 30 minutes.

**Preuves dans le dépôt :**

- `outils/auditer-affichages.mjs`
- `outils/test_auditer_affichages.mjs`
- `outils/faux-navigateur/puppeteer-core/index.js`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `node outils/test_auditer_affichages.mjs && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** La réduction du périmètre est le point sensible : le banc ne prouve pas que les 19 formats et les 10 modes sont couverts, seulement que le script traite une mesure, nomme un défaut et écrit son rapport. Une régression qui ne toucherait qu'un format particulier (le 4k, le pliable 280) passerait sans être vue — c'est un choix assumé au nom du coût, et il est écrit dans l'en-tête du banc. Le faux navigateur ne charge aucune page : les six contrôles de géométrie ne sont jamais exercés sur du vrai HTML, et la netteté d'image dépend d'ImageMagick, absent ici.

**Suite.** Éprouver `verifier-source-distante.py`, dernier contrôle sans preuve, en remplaçant sa sonde réseau.

Initiatives liées : `optimisation-du-site`, `poids-et-sobriete-numerique`.

### `un-code-de-sortie-ne-dit-pas-pourquoi` — Un code de sortie ne dit pas pourquoi : une mutation doit constater ce qu'elle plante

*Consignée le 2026-10-29.*

**Constat.** `verifier-graphismes.cjs` rejoue trois fautes internes — `distorsion`, `densite`, `ancre` — et la CI exigeait seulement que le contrôle sorte en erreur (code 1). Or un échec peut venir d'une panne sans rapport avec la mutation : un serveur absent, une page renommée, une exception dans une mesure. La CI aurait été verte avec un contrôle qui ne voit plus ce qu'il prétend voir, ce qui est exactement le défaut que la série de bancs cherchait à éliminer ailleurs.

**Ce que cela change.** `outils/verifier-mutation-graphismes.py` lit le rapport JSON de chaque passe mutée et exige que l'erreur attendue y figure : « distorsion » pour `distorsion`, « densité insuffisante » pour `densite`, « ancre » pour `ancre`. Un rapport absent ou illisible est un refus, pas un silence. Le job `graphismes` appelle ce contrôle après chaque mutation, à côté du test du code de sortie. `outils/test_verifier_mutation_graphismes.py` couvre six cas hors ligne, dont un qui **relit les messages attendus dans le script** : une reformulation de `verifier-graphismes.cjs` fait échouer le test au lieu de le rendre faux.

**Preuves dans le dépôt :**

- `outils/verifier-mutation-graphismes.py`
- `outils/test_verifier_mutation_graphismes.py`
- `outils/verifier-graphismes.cjs`
- `.github/workflows/verification.yml`
- `docs/rd/audit-graphismes-2026-10-24.json`

**Contrôle qui la maintient :** `python3 outils/test_verifier_mutation_graphismes.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le contrôle dit qu'une erreur attendue a été constatée, jamais qu'elle a été constatée **pour la bonne raison** : la chaîne cherchée est un fragment, et un rapport qui la contiendrait par accident passerait. Il ne voit pas non plus une mutation qui n'échouerait sur aucune page, si le rapport contient par ailleurs l'erreur cherchée sur un autre relevé. Enfin, la liste des messages attendus reste une convention écrite à deux endroits — le script et le contrôle — et seule la relecture du test relie les deux.

**Suite.** Éprouver les trois scripts qui sont eux-mêmes des tests (`test-experience.cjs`, `test-cache-css-ia.cjs`, `verifier-graphismes.cjs`), en commençant par vérifier que leurs mutations portent sur ce qu'ils mesurent.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `un-etat-qui-perd-une-source-garde-l-air-complet` — Un rapport d'état qui perd une source sans le dire garde l'air complet

*Consignée le 2026-10-29.*

**Constat.** `outils/etat-rd.py` imprime le tableau que le brief de décision prospective cite comme pièce justificative — initiatives, fiches, prototypes, revues, poids maximal. Il n'avait aucun test, et son défaut n'était pas de se tromper : il était de **se taire**. Un `poids-pages.md` absent ou reformaté faisait disparaître trois lignes du tableau, un journal sans entrée datée en retirait une autre, un portefeuille absent levait une trace d'exception, et une fiche dont `revue_le` ne se lisait pas était écartée du compte des revues échues — une date mal écrite rendait la fiche **moins** suivie. Dans les trois premiers cas, le tableau restait lisible, donc rassurant.

**Ce que cela change.** `etat-rd.py` honore `MRSC_RACINE`, traduit toute source absente ou illisible en `SourceIllisible` et l'inscrit comme une ligne « **non lu** — cause » au lieu de la supprimer ; les fiches à date illisible sont comptées et nommées dans une ligne « Revues non calculables » ; une sortie incomplète porte un code non nul et un avertissement explicite (« ce tableau ne doit pas servir de pièce jointe en l'état »). `outils/test_etat_rd.py` couvre sept cas dans une copie complète du dépôt : copie intacte, relevé de poids supprimé, relevé reformaté à trois colonnes, journal sans entrée datée, fiche au `revue_le` illisible, portefeuille absent, échéance calculée depuis `--date`. 1,2 s.

**Preuves dans le dépôt :**

- `outils/etat-rd.py`
- `outils/test_etat_rd.py`
- `outils/banc_mutations.py`
- `docs/rd/poids-pages.md`
- `docs/rd/portefeuille.toml`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/test_etat_rd.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc prouve que l'outil nomme ce qu'il n'a pas pu lire, pas que ce qu'il lit est juste : une valeur fausse dans un fichier bien formé passerait sans être vue. La lecture du tableau de poids reste liée à sa forme — quatre colonnes, nom entre accents graves — et un futur relevé correctement rempli mais autrement formaté serait refusé, ce qui est le comportement voulu mais coûtera une correction. Rien ne vérifie non plus que les chiffres publiés correspondent à ce qu'un humain considérerait comme l'état de la R&D : c'est un compte, pas un jugement.

**Suite.** Éprouver `verifier-fiches-statistiques.cjs`, `verifier-accessibilite.cjs` et `auditer-affichages.mjs` avec le faux navigateur, puis `verifier-source-distante.py` en remplaçant sa sonde réseau.

Initiatives liées : `documentation-rd-eva`, `veille-savoirs-evolutifs`.

### `un-manifeste-verifie-sa-forme-ne-verifie-pas-son-contenu` — Un manifeste dont on vérifie la forme ne dit rien de son contenu

*Consignée le 2026-10-29.*

**Constat.** `outils/verifier-planches-statuts.py` concluait « manifeste de 343 empreintes conforme » alors qu'il ne vérifiait que trois choses : le nombre de lignes, l'unicité des noms et la forme des empreintes. Le contenu n'était jamais comparé, et le mot « conforme » se lisait comme « archive intacte ». La comparaison existe pourtant — `sha256sum -c` sur une archive restaurée — mais elle reste une étape manuelle documentée, donc non rejouée. Mesuré le 29 octobre 2026 : la bible du film présente dans l'arbre a une empreinte (`e6c9d68c…`) différente de celle du manifeste (`6f3dcb4e…`), ce qui interdit de comparer naïvement l'arbre au manifeste.

**Ce que cela change.** `verifier-planches-statuts.py` accepte `--empreintes DOSSIER` : il recalcule les empreintes d'une archive restaurée, nomme chaque écart, compte les fichiers réellement vérifiés et ceux qui sont absents de la copie. Sans l'option, le résumé ne dit plus « conforme » mais « 343 empreintes bien formées (contenu non vérifié ici : l'archive vit hors de l'arbre) ». Le banc gagne trois cas : deux fichiers non conformes nommés, un fichier conforme compté (empreinte recalculée, jamais recopiée), un dossier absent dit comme un manque. 11 tests, 1,6 s.

**Preuves dans le dépôt :**

- `outils/verifier-planches-statuts.py`
- `outils/test_mutations_planches_statuts.py`
- `docs/rd/statuts-animation/ARCHIVE-film-associatif.sha256`
- `docs/rd/archives-et-poids-du-depot.md`

**Contrôle qui la maintient :** `python3 outils/test_mutations_planches_statuts.py && python3 outils/verifier-planches-statuts.py`

**Limite — ce que cela ne prouve pas.** La vérification reste optionnelle, donc absente de la CI : l'archive pèse plus d'un gigaoctet et vit hors du dépôt. Tant qu'une personne ne lance pas `--empreintes` sur une copie restaurée, le contenu n'est pas vérifié — le résumé le dit, ce qui vaut mieux qu'un « conforme » trompeur, mais ne remplace pas la vérification. L'écart d'empreinte de la bible du film, lui, a été tranché le 29 octobre 2026 : la copie de l'étiquette `planches-statuts-animation-2026-10`, extraite par `git archive`, porte exactement l'empreinte du manifeste, donc l'archive est intacte et c'est le document de l'arbre qui a évolué. Une seule empreinte a été vérifiée sur les 343 : l'extraction complète pèse plus d'un gigaoctet.

**Suite.** Éprouver les trois scripts qui sont eux-mêmes des tests (`test-experience.cjs`, `test-cache-css-ia.cjs`, `verifier-graphismes.cjs`). La vérification complète des 343 empreintes reste une action humaine, faute de place pour extraire l'archive.

Initiatives liées : `documentation-rd-eva`, `poids-et-sobriete-numerique`.

### `un-releve-qui-n-existe-pas-ne-dit-pas-zero-defaut` — Un relevé qui n'existe pas ne dit pas « zéro défaut »

*Consignée le 2026-10-29.*

**Constat.** `outils/verifier-fiches-statistiques.cjs` promène les deux fiches de statistiques dans 288 configurations (4 largeurs × 3 tailles de texte × 6 dispositions × contraste et espacement renforcés) et écrit un relevé JSON dans `docs/rd/`. Il n'avait aucun test. Son pire défaut n'était pas de mal mesurer : c'était qu'un relevé **absent** se lise comme un audit propre. Le script sort en code 2 si un chargement échoue, mais rien n'était vérifié là-dessus, et le fichier de relevé commité pouvait être écrasé par un simple lancement depuis le dépôt.

**Ce que cela change.** `outils/test_verifier_fiches_statistiques.mjs` remplace `puppeteer-core` et `@sparticuz/chromium` par les deux faux paquets et lance **le vrai script** quatre fois : nominal (288 relevés, 0 échec, périmètre écrit dans le fichier), géométrie fautive (288 échecs comptés, l'erreur nommée), statut absent (le contrôle de statut n'est pas avalé par le contrôle géométrique), chargement impossible (code 2 et **aucun relevé écrit**). Le banc vérifie enfin que le relevé commité n'a pas bougé — il redirige toujours l'écriture hors du dépôt. 5 cas, 0,3 s.

**Preuves dans le dépôt :**

- `outils/verifier-fiches-statistiques.cjs`
- `outils/test_verifier_fiches_statistiques.mjs`
- `outils/faux-navigateur/puppeteer-core/index.js`
- `docs/rd/audit-fiches-statistiques-2026-10-24.json`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `node outils/test_verifier_fiches_statistiques.mjs && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc ne mesure aucune géométrie : il vérifie ce que le script fait du résultat qu'on lui donne, pas si un élément est réellement hors écran. Le faux reconnaît la fonction de géométrie à son texte (elle ne prend aucun argument et cherche `Prototype à relire`) : si le script était reformulé, le faux rendrait une valeur neutre et les cas d'échec ne mordraient plus — c'est le point fragile, écrit dans le code source du faux. Rien ne dit non plus que les 288 configurations soient les bonnes : c'est le choix de l'outil, pas une mesure.

**Suite.** Éprouver `verifier-accessibilite.cjs` et `auditer-affichages.mjs` de la même façon, puis `verifier-source-distante.py` en remplaçant sa sonde réseau.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `un-test-de-cache-qui-ne-sert-plus-rien-reste-vert` — Un test de cache qui ne sert plus rien reste vert

*Consignée le 2026-10-29.*

**Constat.** `test-cache-css-ia.cjs` simule un téléphone qui aurait gardé l'ancienne feuille de style : il intercepte la requête du CSS et sert lui-même deux feuilles, puis exige que les pastilles de la constellation soient décalées avec l'ancienne et alignées avec la versionnée. Rien ne prouvait que ce test mord encore. Sa panne la plus discrète n'est pas un écart de géométrie : c'est de **ne plus servir l'ancienne feuille**. Si l'interception disparaît, ou si les deux cas servent la même feuille, le test continue d'afficher un bilan vert sans rien reproduire du tout.

**Ce que cela change.** `outils/test_test_cache_css_ia.mjs` lance le vrai script dans une racine factice (ses deux fichiers d'entrée et les faux paquets) et éprouve cinq cas : nominal — douze essais, les deux URL demandées, et le nombre annoncé relu dans la sortie puis confronté au relevé ; version de CSS périmée dans la page — code 1, message nommé, aucun relevé écrit ; attente des deux cas inversée dans une copie du script — code 1 ; `setRequestInterception` retiré — code 1 ; CSS courant servi comme « ancien » — code 1. Le faux `puppeteer-core` rejoue l'interception et tire la distance pastille/point du CSS **réellement servi**.

**Preuves dans le dépôt :**

- `outils/test_test_cache_css_ia.mjs`
- `outils/test-cache-css-ia.cjs`
- `outils/faux-navigateur/puppeteer-core/index.js`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `node outils/test_test_cache_css_ia.mjs`

**Limite — ce que cela ne prouve pas.** Le faux navigateur ne mesure rien : il encode la seule règle « l'ancien CSS décale les pastilles », et le banc prouve donc la plomberie du test — qu'il sert bien deux feuilles, qu'il les distingue, que ses assertions mordent — jamais que le CSS de f3c4ddf décalait réellement de 12 px sur un téléphone. Les trois cas mutés portent sur des copies jetables ; la racine factice ne contient que le CSS, la page et le script, si bien qu'une dépendance nouvelle du script à un autre fichier du dépôt ferait échouer le cas nominal — c'est voulu, mais ce n'est pas dit par le script lui-même.

**Suite.** Éprouver `test-experience.cjs`, dernier script qui est lui-même un test, en commençant par ce qui est faisable sans navigateur : le compte d'essais annoncé et l'existence d'au moins une assertion par essai.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `un-test-que-personne-ne-lancait` — Un test que personne ne lançait : neuf essais navigateur hors de toute CI

*Consignée le 2026-10-29.*

**Constat.** `test-experience.cjs` contient neuf essais interactifs — choix immédiat, clavier et retour du focus, en-tête compact, panneaux à 320 et 1 440 px, contraste et espacement, stockage bloqué, guide, lecture à voix haute, iframe synchronisée — et **aucun workflow ne le lançait**. Il n'était exercé qu'à la main, sur une machine équipée de Chromium. L'inventaire le classait `test-en-soi`, statut dont la définition dit « lancé par la CI » : la définition était fausse pour lui. Un test que rien ne lance ne protège rien, même quand il passe.

**Ce que cela change.** Deux corrections. Le job `graphismes` — le seul qui installe Chromium — lance désormais `node outils/test-experience.cjs` contre le serveur du site qu'il a déjà démarré. Et `outils/test_test_experience.mjs` éprouve le **harnais** : avec le faux navigateur en échec total, les neuf essais doivent être comptés une fois, nommés, le bilan annoncé doit être `0/9`, et le code de sortie 1. Trois mutations sont rejetées par ce verdict — `process.exitCode` effacé, succès enregistré malgré l'exception, essai renommé — et deux invariants sont lus dans la source : aucune assertion absente d'un essai, aucun nom en double.

**Preuves dans le dépôt :**

- `outils/test_test_experience.mjs`
- `outils/test-experience.cjs`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `node outils/test_test_experience.mjs`

**Limite — ce que cela ne prouve pas.** Le banc ne rejoue aucun essai : le faux navigateur ne clique pas et ne mesure pas. Il prouve que le harnais ne peut pas raconter un succès qui n'a pas eu lieu — comptage, nommage, bilan, code de sortie — jamais que les neuf essais mesurent ce qu'ils annoncent. Ce second point est tenu par le job `graphismes` et un vrai Chromium : observé vert le 29 octobre (exécution 40972858034). Il a d'abord échoué, et c'est instructif — servi par `python3 -m http.server`, `simulateur/` reçoit des 404 sur son API, n'ouvre jamais `#overlay.visible`, et quatre essais tombent en `TimeoutError`. Le script doit donc démarrer `outils/serveur-local.py`, comme sa documentation le dit. Rien de tout cela ne prouve que les neuf essais couvrent ce qu'ils prétendent couvrir : ils sont verts, pas exhaustifs.

**Suite.** Éprouver la mesure de `verifier-graphismes.cjs`, dernier contrôle sans second témoin.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `des-points-de-rupture-aux-mesures` — Le panneau se place à la mesure au lieu d'obéir à des points de rupture

*Consignée le 2026-10-30.*

**Constat.** Trois règles successives ont ancré le panneau « Personnalisation » : `right: 0`, puis `min-width: 761px and min-height: 561px`, puis l'ajout de `min-width: 921px`. Chacune était juste pour le format signalé et fausse pour le suivant — la dernière laissait passer 980 × 4xx. Empiler des points de rupture pour suivre des fenêtres qu'on redimensionne, qu'on zoome et qu'on tourne à longueur de journée est une course perdue : il y aura toujours un format qu'on n'a pas imaginé.

**Ce que cela change.** `placerPanneauPersonnalisation()` dans `site.js` remplace les trois règles : elle mesure la fenêtre (`visualViewport` quand il existe), le bouton et l'en-tête, borne la largeur à la fenêtre moins deux marges, aligne le bord droit du panneau sur celui du bouton puis le rabat à gauche s'il déborde, borne la position aux marges et la hauteur pour laisser 160 px visibles. Le calcul est refait à chaque ouverture, à chaque `resize`, `orientationchange`, changement de fenêtre visuelle (barre d'adresse, clavier) et de hauteur d'en-tête. `outils/test_placement_panneau.mjs` extrait la fonction livrée et l'exécute sans navigateur sur 3 600 positions ; il a trouvé avant tout Chromium un dépassement de 8 px par le bas dans une fenêtre de 320 px avec un en-tête de 180. `verifier-affichages.py` vérifie désormais le calcul et refuse tout retour d'un ancrage par `@media`, et `test-experience.cjs` mesure huit formats puis quatre redimensionnements panneau ouvert dans un vrai navigateur.

**Preuves dans le dépôt :**

- `assets/js/site.js`
- `assets/css/site.css`
- `outils/test_placement_panneau.mjs`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `outils/test-experience.cjs`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `node outils/test_placement_panneau.mjs && python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py`

**Limite — ce que cela ne prouve pas.** Trois défauts ont été trouvés avant la fusion, et aucun ne se voyait à la lecture : une borne de hauteur qui ne réservait pas la marge du bas (banc sans navigateur), un panneau qui gardait les coordonnées de l'en-tête agrandi après réduction, et un panneau restauré ouvert par Chromium après `load` sans aucun événement `toggle` (les deux derniers par la CI). Le banc sans navigateur éprouve l'arithmétique, pas le rendu : un `visualViewport` réel, un zoom de page, un clavier virtuel ou un `backdrop-filter` qui déplace le référentiel peuvent se comporter autrement ; l'essai navigateur tranche, et il est vert depuis l'exécution 41195802262. Le placement dépend aussi d'un script : sans JavaScript, le panneau reste lisible mais pas nécessairement bien placé, et c'est écrit dans la feuille de style comme un repli assumé.

**Suite.** Lire le premier passage en CI de l'essai à huit formats et quatre redimensionnements ; s'il tombe, savoir lequel des deux niveaux se trompe — le calcul sans navigateur ou le rendu.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `la-hauteur-n-aurait-jamais-du-entrer-dans-la-requete` — Le panneau ressortait par la gauche sur un téléphone en aperçu ordinateur

*Consignée le 2026-10-30.*

**Constat.** Retour d’usage : en mode réduit, sur aperçu ordinateur depuis un smartphone, le menu était logé à gauche et à moitié visible, capture à l’appui — le panneau « Personnalisation » sortait par la gauche, libellés rognés. La règle du 28 octobre qui l'ouvre vers la droite portait un second garde, `min-height: 561px`. Un téléphone en aperçu ordinateur n'annonce pas une petite fenêtre mais une fenêtre **large et basse** (980 × 4xx) : elle dépasse 761 px de large sans atteindre 561 px de haut, la règle ne s'appliquait pas, et le panneau retombait sur `right: 0`, ancré à droite d'un bouton placé au début de la barre. Le défaut corrigé le 28 revenait par un format que la mesure du 28 n'avait pas visité.

**Ce que cela change.** La question n'est pas la hauteur, c'est la largeur : au-delà de 920 px, le format « paysage court » n'existe plus, donc le panneau a la place de s'ouvrir à droite. La requête devient `@media (min-width: 921px), (min-width: 761px) and (min-height: 561px)` — les deux cas en ou, aucun autre format touché. `test-experience.cjs` porte un dixième essai mesuré, « Aperçu ordinateur depuis un téléphone : 980 × 440 », qui visite quatre formats (980 × 440, 1 024 × 500, 1 440 × 1 000, 800 × 500 en paysage court), réduit l'en-tête comme le fait l'utilisateur, puis exige que le panneau et chacune de ses lignes restent dans la fenêtre. Le garde-fou statique `verifier-affichages.py` exige désormais les deux branches de la requête.

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `outils/verifier-affichages.py`
- `outils/test-experience.cjs`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py`

**Limite — ce que cela ne prouve pas.** L'essai a été vu mordre : avec la requête d'avant remise en place, il tombe en CI et nomme le défaut mesuré — à 980 × 440, panneau à gauche = −43 px, cinq lignes à −35 px. La correction est déduite des dimensions annoncées par le mode « aperçu ordinateur » (980 px de large, moins de 561 px de haut) et de la feuille de style : aucun navigateur ne tourne dans l'atelier où elle a été écrite, donc elle n'a pas été re-mesurée là. L'essai qui la mesure existe mais son premier passage réel sera celui de la CI. Rien ne prouve non plus que 980 × 4xx soient les dimensions exactes du téléphone de la capture : ce sont celles du mode, pas celles de l'appareil.

**Suite.** Lire le premier passage en CI de l'essai « Aperçu ordinateur », et vérifier sur le site publié qu'un téléphone en mode bureau ne rogne plus le panneau.

Initiatives liées : `optimisation-du-site`, `documentation-rd-eva`.

### `attente-navigateur-nommee` — Nommer la condition qu'une attente de navigateur attendait

*Consignée le 2026-10-31.*

**Constat.** La CI est tombée sur un TimeoutError de Puppeteer qui ne nommait ni la condition, ni la ligne du script ; les journaux du job étant inatteignables depuis l'atelier et l'annotation bornée à trois lignes de contexte, diagnostiquer a demandé deux relances et une lecture de source pour une information que le script possédait.

**Ce que cela change.** Le module outils/attente-navigateur.cjs enveloppe page.waitForFunction : à l'expiration, le message recopie la source de la condition, le délai appliqué et la cause d'origine avec son type (TimeoutError et TypeError ne se réparent pas pareil). Les 53 attentes de test-experience.cjs passent par lui. L'annotation du workflow garde huit lignes de contexte et filtre les cadres du script. Deux bancs entrent dans qualite : test_attente_navigateur.cjs (4 cas, page factice) et test_test_experience.mjs, qui existait depuis le 14 octobre sans tourner dans aucune porte.

**Preuves dans le dépôt :**

- `outils/attente-navigateur.cjs`
- `outils/test_attente_navigateur.cjs`
- `outils/test-experience.cjs`
- `outils/test_test_experience.mjs`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `node outils/test_attente_navigateur.cjs && node outils/test_test_experience.mjs && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc éprouve le message d'échec sur une page factice, pas le comportement de Puppeteer : il ne dit pas si trente secondes suffisent à un vrai navigateur, ni pourquoi le job est tombé le 31 octobre 2026 — cette cause reste inconnue, et un vert ultérieur ne la prouverait pas.

**Suite.** Relire la prochaine annotation, qui nomme la condition, et traiter la cause réelle du TimeoutError au lieu de la deviner.

Initiatives liées : `optimisation-du-site`.

### `aucune-grille-a-pistes-egales-ne-depend-plus-d-une-largeur-d-ecran` — Aucune grille à pistes égales ne dépend plus d'une largeur d'écran

*Consignée le 2026-10-31.*

**Constat.** Vingt-deux grilles dessinées à colonnes égales décidaient encore de leur nombre de colonnes par un `@media` de largeur. La dernière, `.ai-path-steps`, imposait `repeat(3, …)` sous 520 px et recentrait sa cinquième étape par `grid-column: 2` : deux règles qui se répondaient pour rattraper une mise en page, et des cartes de 59 px de large à 240 px de fenêtre.

**Ce que cela change.** La grille porte une largeur de piste (`minmax(min(220px, 100%), 1fr)`) et les deux règles du palier disparaissent. Le nombre de colonnes suit la place disponible : cinq au conteneur maximal, puis quatre, trois, deux, une. Mesure avant conversion : 94 largeurs sur 233 changeaient de nombre de colonnes, écart maximal 3 — un changement visible, dit comme tel. État : 22 grilles dynamiques, aucune grille à pistes égales sous palier de largeur, 34 grilles à pistes inégales assumées non convertibles, 195 règles sous condition de largeur (214 avant les trois lots du 31 octobre).

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/compter-paliers.py && python3 outils/test_paliers_affichage.py && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** Le rendu réel n'est pas vérifié : Chromium reste indisponible en sandbox et un banc navigateur sort en code 2. Le modèle suppose le conteneur `min(1160, W − 48)` et ne dit rien d'un cercle de 44 px dans une piste de 220 px ni d'un libellé long sur deux lignes. Ce qui reste sous condition de largeur n'est plus une grille mais des paliers de mise en page et les présentations choisies par l'utilisateur (compacte, lecture, panorama, vitrine), dont le statut reste à décider.

**Suite.** Décider, mesure en main, si les présentations choisies par l'utilisateur relèvent de la même règle dynamique ou d'un choix explicite qui a le droit d'être fixe.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `bande-de-changement-des-grilles` — Lire où une conversion change les colonnes, pas seulement combien de largeurs

*Consignée le 2026-10-31.*

**Constat.** Le relevé des grilles à pistes inégales donnait un compte de largeurs (« 29 sur 233 diffèrent de la cascade ») sans dire lesquelles. Deux grilles au compte voisin, .participation-grid (13) et .ai-path-panel (29), cachaient donc des conséquences opposées : la seconde passait d'une à deux colonnes sur toute la plage 720–1 000 px, la première restait à deux colonnes et ne changeait que des largeurs.

**Ce que cela change.** modele-grilles.py --pistes imprime la bande de largeurs où le nombre de colonnes change, et de combien, en réutilisant la règle de calcul du nombre de colonnes en flex (extraite en colonnes_en_flex, une seule fois). La décision de convertir .ai-path-panel et de retenir .participation-grid est écrite, avec sa bande, dans le journal et dans formats-affichage.md § 20.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/journal.md`
- `docs/rd/formats-affichage.md`
- `docs/rd/grilles-dynamiques.toml`

**Contrôle qui la maintient :** `python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --verifier && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** La bande est calculée sur la présentation par défaut (contenu de 1 160 px) ; en Lecture (940 px) et en Panorama (1 480 px) elle se décale, et le modèle ne mesure pas ces présentations. Elle suppose aussi un contenu de largeur fixe : un titre long ou une image à ratio peuvent changer le repli réel, ce qu'aucun calcul hors navigateur ne tranche.

**Suite.** Mesurer dans le navigateur le rendu de .ai-path-panel dans la bande 720–1 000 px, puis traiter .home-share-panel dont la bande traverse le palier de 760 px, ce qui demande de savoir ce que ce palier porte encore.

Initiatives liées : `optimisation-du-site`.

### `base-flex-en-em` — Faire suivre le repli d'une grille à la taille du texte, pas à celle de la fenêtre

*Consignée le 2026-10-31.*

**Constat.** Les conversions en flex-wrap gardaient le minimum déclaré comme base, ce qui créait une plage où deux colonnes apparaissaient sous 760 px, et laissait le repli dépendre uniquement de la largeur de la fenêtre. Une base en pixels ignore totalement le réglage de taille de texte, alors que le contenu, lui, grandit avec elle.

**Ce que cela change.** modele-grilles.py --pistes propose désormais un plancher de compromis : la plus petite base qui reproduit le nombre de colonnes de la cascade à toutes les largeurs mesurées (325,64 px pour .hero-grid). .hero-grid est converti avec une base en em (20.4em), choisie au centième supérieur, et le registre déclare l'écriture et sa valeur en pixels pour que le contrôle recoupe les deux. À 130 %, la base passe de 326 à 424 px et le repli avance sans qu'aucune condition de largeur d'écran n'intervienne.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `assets/css/site.css`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --verifier && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** La reproduction est arithmétique : elle garantit le même nombre de colonnes, pas le même dessin — une colonne peut varier de 68,7 px (24,3 %) au lieu de 58,9 px (20,9 %). Le compromis est calculé sur la présentation par défaut (contenu 1 160 px) ; en Lecture, à 940 px, le repli avance et le modèle ne mesure pas cette présentation. Aucun rendu n'a été observé dans un navigateur.

**Suite.** Appliquer la même méthode à .mission-grid (compromis 20.9em) et .learning-work-panel (21.3em), puis traiter à part .ai-feature-panel et .simulateur-promo-panel, pour lesquels aucune base ne reproduit la cascade — le relevé le dit désormais.

Initiatives liées : `optimisation-du-site`.

### `compteur-paliers-avoue` — Reconnaître que le compteur de paliers ne mesure plus l'avancement

*Consignée le 2026-10-31.*

**Constat.** Trois grilles ont quitté leur palier le même jour, et le compteur n'a baissé que de 189 à 188 : .ai-questions-layout et .learning-hero-grid occupaient des règles à plusieurs sélecteurs, et retirer un sélecteur d'une règle ne change ni le nombre de blocs ni celui des règles. Le chiffre restait juste, mais il ne disait plus ce qu'on croyait y lire.

**Ce que cela change.** Le registre des paliers écrit la limite en clair — il compte des règles et des blocs, pas des décisions — et les deux seuls chiffres d'avancement retenus sont désormais le nombre de grilles en flex-wrap (11) et le nombre de grilles « proportion » restantes (4). Le même jour, .ai-questions-layout (20.85em), .learning-hero-grid (21.09em) et .participation-grid (21.29em) sont converties avec une base de compromis qui reproduit exactement leur repli d'avant.

**Preuves dans le dépôt :**

- `docs/rd/paliers-affichage.toml`
- `docs/rd/grilles-dynamiques.toml`
- `outils/compter-paliers.py`
- `outils/modele-grilles.py`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/compter-paliers.py && python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** Le compteur reste utile comme garde-fou d'augmentation (un palier de plus est un écran de plus présumé) ; c'est comme mesure d'avancement qu'il ne vaut rien. Et les bases de compromis sont calculées sur la présentation par défaut (contenu 1 160 px), pas en Lecture ni en Panorama.

**Suite.** Traiter les quatre grilles « proportion » restantes, dont trois n'ont aucune base qui reproduit leur repli : la méthode doit être dite, pas improvisée.

Initiatives liées : `optimisation-du-site`.

### `la-premiere-grille-a-pistes-inegales-quitte-son-palier` — La première grille à pistes inégales quitte son palier, et une présentation ne se replie plus dans le vide

*Consignée le 2026-10-31.*

**Constat.** `.ai-hero-grid` portait un palier à 760 px qui la repliait d'un coup. La mesure de la veille autorisait la conversion (2 largeurs sur 233 changent de nombre de colonnes, 4,9 % d'écart de largeur au plus). Deux lectures étaient fausses : huit grilles portaient un écart lu comme 16 px là où la feuille écrit `clamp(2rem, 5vw, 4.5rem)` — parfois tronqué en `clamp(2rem,` — et six grilles étaient classées « proportion » alors qu'une de leurs colonnes a un **plafond** en pixels, que `flex` ne sait pas reproduire. Surtout, le modèle ne voyait pas que la présentation « Lecture » repliait `.ai-hero-grid` par `grid-template-columns` : sur un conteneur flex, cette déclaration n'a aucun effet.

**Ce que cela change.** L'écart entre colonnes est lu comme une expression et évalué à chaque largeur (`ecart_a`), une expression illisible rendant `None` au lieu de 16 ; les colonnes à plafond forment une famille « borne » (6 grilles). `.ai-hero-grid` passe en `display: flex; flex-wrap: wrap`, chaque panneau portant `flex: <fr> 1 330px` et `min-width: 0`. La présentation « Lecture » replie par `flex-basis: 100%`, et `--verifier` refuse désormais toute présentation qui impose `grid-template-columns` à une grille convertie. Le registre garde la grille d'avant et le contrôle **recalcule** l'écart au lieu de croire le total écrit. Paliers : 194 règles (214 en début de journée).

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `docs/rd/grilles-dynamiques.toml`
- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py && python3 outils/test_paliers_affichage.py`

**Limite — ce que cela ne prouve pas.** Le rendu n'a pas été vérifié : Chromium reste indisponible en sandbox. Le repli et la largeur des colonnes sont calculés, la position du texte ne l'est pas. À 760 px de fenêtre l'écart passe de 32 à 38 px et le repli tombe vers 745 px au lieu de 760. Les treize grilles « proportion » restantes ne sont pas converties : plusieurs dépassent 9 % d'écart de largeur, et aucune n'a été vue à l'écran.

**Suite.** Convertir `.english-promo-panel` (13 largeurs, 4,3 % d'écart) puis `.participation-grid` (9,0 %), en vérifiant à chaque fois qu'aucune présentation ne les replie par `grid-template-columns`.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `mesurer-avant-d-ecrire-ce-qu-un-flex-wrap-ferait-des-pistes-inegales` — Mesurer avant d'écrire : ce qu'un `flex-wrap` ferait des pistes inégales

*Consignée le 2026-10-31.*

**Constat.** Les 30 grilles à pistes inégales gardent leurs paliers. Était-ce un raccommodage, ou la seule façon de tenir deux colonnes de largeurs différentes ? Sans mesure, la réponse aurait été une opinion — et convertir à l'aveugle aurait redessiné des panneaux dont le rapport entre colonnes porte le sens (texte large + colonne étroite).

**Ce que cela change.** `modele-grilles.py --pistes` classe les 30 grilles inégales en 14 « contenu » (une piste `auto` ou `max-content` fait dépendre le repli du texte : aucun modèle ne le tranche sans navigateur), 15 « proportion » (un `flex: <g> 1 <plancher>px` reproduirait le rapport, avec un écart calculable) et 1 « motif » (`repeat(…)` imbriquée). Écarts mesurés sur 233 largeurs : 4 pour `.ai-hero-grid`, 13 à 18 pour six grilles, 24 à 32 pour trois autres, 179 à 221 pour trois panneaux. Onze grilles changent de colonnes sur moins d'un huitième du balayage : elles seules seraient remplaçables sans redessiner. Rien n'a été écrit dans la feuille.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --pistes && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** Le calcul suppose que le contenu se comporte comme une piste de largeur fixe : un titre long, une image à ratio ou une hauteur imposée ne s'y voient pas. Un écart de quatre largeurs sur 233 reste un écart, et seul un navigateur dirait si quelqu'un le voit — Chromium reste indisponible en sandbox. Deux erreurs de calcul ont été corrigées avant publication (comparer à `colonnes_anciennes`, qui répond toujours « 1 » pour une grille inégale, et oublier la borne par la capacité mesurée) : ce sont les deux mêmes qui avaient coûté deux journées sur les grilles égales.

**Suite.** Convertir les grilles « proportion » dont l'écart tient sous 18 largeurs, une par une et relevé en main, en commençant par `.ai-hero-grid` (4 largeurs), puis vérifier dans un navigateur que le rapport entre colonnes est conservé.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `plage-de-deux-colonnes-assumee` — Accepter une plage de deux colonnes quand le palier contredisait la grille

*Consignée le 2026-10-31.*

**Constat.** .home-share-panel demandait minmax(260px,.8fr) : deux colonnes tiennent dès 592 px de fenêtre, mais un palier de 760 px en imposait une seule. La valeur fixe refusait ce que l'arithmétique de la grille autorisait, et le compteur de paliers la comptait comme une dette sans dire qu'elle contredisait le contenu.

**Ce que cela change.** Le panneau passe en flex-wrap (260 px de base, rapport 1 / 0,8). Entre 600 et 760 px, il montre deux colonnes de 264 px : la seule plage qui change, assumée et bornée par trois vérifications écrites (flex-wrap ne déborde pas, les boutons tiennent dans 264 px, le texte est plafonné à 60ch). Le registre des paliers passe de 191 à 190 règles.

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`
- `docs/rd/formats-affichage.md`
- `outils/test_modele_grilles.py`

**Contrôle qui la maintient :** `python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --verifier && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** Aucune mesure navigateur n'a été faite à 600 px : l'arithmétique prouve l'absence de débordement, pas la lisibilité de deux colonnes de 264 px. C'est la raison pour laquelle .participation-grid, dont le contenu est typographiquement plus lourd, reste retenu.

**Suite.** Mesurer le panneau à 600 et 700 px dans un navigateur avant de convertir .hero-grid et .mission-grid, dont l'écart de largeur est trois fois plus grand (59 et 91 px).

Initiatives liées : `optimisation-du-site`.

### `repli-avant-verifie` — Vérifier qu'une base de flex reproduit le repli qu'elle prétend remplacer

*Consignée le 2026-10-31.*

**Constat.** Le lot précédent affirmait que la base de .hero-grid reproduisait exactement l'ancien repli, mais la règle de palier ayant disparu avec la conversion, aucun contrôle ne pouvait refaire le calcul. Une promesse qu'on ne peut pas vérifier ne vaut pas mieux qu'une valeur fixe non mesurée.

**Ce que cela change.** Le registre des grilles flex gagne repli_avant_px : la largeur sous laquelle la cascade d'avant imposait une colonne. --verifier reconstruit cette cascade, applique la base déclarée et refuse si le nombre de colonnes diffère à une seule des 233 largeurs, en nommant la plage fautive. .mission-grid (20.85em) et .learning-work-panel (21.29em) sont converties avec cette garantie ; un cas de banc remet la base d'origine et exige le refus.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/formats-affichage.md`
- `assets/css/site.css`

**Contrôle qui la maintient :** `python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --verifier`

**Limite — ce que cela ne prouve pas.** Le contrôle suppose une seule condition de repli sous la largeur déclarée : une grille dont le palier changeait deux fois demanderait un champ par condition. Et la reproduction reste arithmétique : même nombre de colonnes, pas même dessin — .mission-grid conserve 116,8 px (44,7 %) d'écart de largeur de colonne, le plus élevé du fil, à cause de son rapport 1,35 / 0,65 très dissymétrique.

**Suite.** Étendre le champ aux grilles à plusieurs conditions de repli, puis traiter les quatre grilles « proportion » sans compromis calculable (.ai-feature-panel, .learning-coverage-topic, .simulateur-promo-panel) par une autre méthode, en le disant.

Initiatives liées : `optimisation-du-site`.

### `un-conteneur-flex-ne-lit-pas-les-declarations-de-grille` — Un conteneur flex ne lit pas les déclarations de grille — et le compteur les comptait

*Consignée le 2026-10-31.*

**Constat.** Le palier `@media (min-width: 761px)` de `.english-promo-panel` portait deux déclarations : le plafond de l'illustration, indispensable à sa déclaration `sizes`, et `justify-items: start` sur la grille. Une fois la grille convertie en `flex-wrap`, la seconde ne décide plus rien — mais elle reste une règle, elle continue de compter dans la dette, et aucun contrôle ne la voyait. C'est la même classe d'erreur que la déclaration morte déjà refusée pour les colonnes, étendue à toute la famille des propriétés de grille.

**Ce que cela change.** `.english-promo-panel` passe en `flex-wrap` (280 px de base par panneau) : 13 largeurs sur 233 changent de nombre de colonnes, 14 px (5 %) d'écart de largeur au plus ; le palier de 760 px et le `justify-items` du palier de 761 px disparaissent. `--verifier` refuse désormais, sur une grille déclarée en `flex-wrap`, toute règle qui lui applique `grid-template-columns`, `grid-template-rows`, `grid-auto-flow` ou `justify-items`. `.participation-grid` (28 px, 9,9 % d'écart) est mesurée, retenue, et son chiffre écrit plutôt que décidé au jugé. Paliers : 192 règles (214 en début de journée).

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `docs/rd/grilles-dynamiques.toml`
- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** Le rendu reste non vérifié localement : Chromium est indisponible en sandbox, et seuls les calculs de repli et de largeur de colonne sont faits. Six grilles gardent une colonne à plafond en pixels, qu'un `flex` ne reproduit pas sans `max-width` — et aucun contrôle de `max-width` n'existe encore. Un banc a échoué en cours de route parce qu'il mutait un fragment réécrit par la conversion : quand l'écriture est partagée par plusieurs conversions, le banc doit viser une condition stable.

**Suite.** Convertir `.participation-grid` si sa mesure se confirme après suppression de ses paliers, puis traiter les six grilles « borne » en écrivant d'abord le contrôle de `max-width` qui manque.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `un-modele-de-grille-doit-savoir-ce-qu-on-y-met` — Un modèle de grille qui ignore ce qu'on y met ajoute des colonnes que personne n'a dessinées

*Consignée le 2026-10-31.*

**Constat.** La règle des deux colonnes donnait 350 px pour les neuf grilles restantes. Appliquée telle quelle, `.document-grid` — quatre cartes de documents, dessinées en deux colonnes — aurait affiché trois colonnes dès 1 130 px de conteneur et laissé la quatrième carte seule sur sa ligne ; `.simulateur-passeport` aurait coupé ses paires `dt`/`dd` en trois. Le modèle calculait des largeurs de piste sans jamais regarder combien d'éléments les pages mettent dans la grille. Et deux bugs de lecture muets se sont révélés en chemin : `gap: .75rem 1.1rem` était lu comme 12 px alors que l'écart **entre colonnes** est 17,6 px ; et un `@media` vide — trois blocs laissés sans règle après conversion — faisait attribuer les règles suivantes à cette condition, si bien que le rapport est passé de 33 grilles à 16 sans un mot, huit conversions comprises.

**Ce que cela change.** `modele-grilles.py` lit désormais les pages (`lire_capacites` : enfants directs, balises `dl` reconnues comme listes de paires), et la règle à deux colonnes a trois branches : repli là où la cascade renonçait ; minimum relevé juste assez pour interdire une troisième colonne quand la grille reçoit plus de deux éléments ; minimum inchangé quand `auto-fit` ne peut pas remplir une piste vide. Le registre déclare `items` et le contrôle le remesure dans le HTML — une capacité fausse est refusée. L'analyseur CSS referme les blocs vides sur les accolades et refuse une accolade orpheline, et `auto_fit` borne son résultat par la capacité mesurée. Ce lot : neuf grilles converties (21 au total), 197 règles sous condition de largeur (205 avant, 214 avant le lot précédent), une seule grille égale encore sous palier.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`
- `assets/css/site.css`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py && python3 outils/test_paliers_affichage.py`

**Limite — ce que cela ne prouve pas.** La capacité se mesure sur le HTML statique : une grille remplie par script échapperait au compte, et aucune ne l'est aujourd'hui. Le modèle ne mesure pas les préférences d'affichage (compacte, lecture, panorama, vitrine), qui réimposent des nombres de colonnes, ni la lisibilité : une carte de 350 px peut encore casser un titre long, et seul un navigateur le dirait. Enfin, l'analyseur reste pauvre : `@supports` est traversé sans être interprété, et une condition de largeur exprimée en `em` serait refusée plutôt que devinée.

**Suite.** Traiter `.ai-path-steps`, dernière grille égale sous palier : sa cascade passe de 5 à 3 colonnes à 520 px, un cas que la règle « une seule largeur de piste » n'exprime pas encore.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `un-rapport-ne-porte-pas-deux-recommandations-sous-un-mot` — Un rapport ne porte pas deux recommandations sous le même mot, et un compteur qui ne voit pas le travail le nie

*Consignée le 2026-10-31.*

**Constat.** Deux défauts de mesure trouvés le même jour, tous deux invisibles dans le résultat. 1) `modele-grilles.py` calculait deux minima différents pour la même grille : l'un par ajustement à l'ancienne cascade (`meilleur_minimum`), l'autre par la règle de conception (`minimum_pour_k`). Le rapport les appelait tous deux « le minimum recommandé » ; huit grilles ont été converties avec le premier (230, 280, 310 px) alors que la règle demandait l'autre (270, 370). 2) `compter-paliers.py` comptait les **blocs** `@media` et non les règles qu'ils décident : douze grilles ont quitté leurs paliers et le relevé annonçait toujours « 41 blocs, dette inchangée ». Un compteur qui ne voit pas le travail le nie, et décourage exactement ce qu'il prétend mesurer.

**Ce que cela change.** `meilleur_minimum` n'est plus qu'un diagnostic et n'apparaît plus comme consigne ; la recommandation a une seule source, `minimum_recommande`, avec deux cas explicités (trois colonnes et plus : plus large minimum qui garde `k` colonnes au conteneur maximal ; deux colonnes : minimum qui replace le repli là où la cascade le plaçait, sans quoi `.document-grid` se serait replié à 1 027 px au lieu de 760). `compter-paliers.py` compte désormais les **règles** de chaque bloc, les inscrit au registre (`regles = N`) et refuse aussi bien leur augmentation que leur baisse non datée. Ce lot : 12 grilles dynamiques, 214 → 205 règles sous condition de largeur, 34 grilles à pistes inégales explicitement déclarées non convertibles au lieu d'être comptées à tort.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/compter-paliers.py`
- `outils/test_modele_grilles.py`
- `outils/test_paliers_affichage.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`
- `assets/css/site.css`

**Contrôle qui la maintient :** `python3 outils/compter-paliers.py && python3 outils/modele-grilles.py --verifier && python3 outils/test_paliers_affichage.py && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** Le compte des règles ne voit pas une règle qui perd un sélecteur : `.contact-grid` figurait dans un bloc de 760 px pour y imposer une seule colonne à une grille déjà à une colonne, et le compte n'a pas bougé quand le sélecteur a été retiré. Il ne voit pas non plus ce que la règle décide réellement — une règle qui redéclare la valeur de base compte autant qu'une règle qui change tout. Et la correction des huit minima est passée par la comparaison du registre au CSS, pas par un test : sans registre, rien n'aurait signalé l'écart.

**Suite.** Étendre le compte aux sélecteurs morts à l'intérieur d'une règle vivante, et convertir la famille des grilles à deux colonnes (seuil 760 px, minimum 350 px) avant de vérifier dans un navigateur ce que ni l'un ni l'autre des compteurs ne peut dire : le rendu réel d'une carte de 350 px.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `une-copie-de-banc-ne-se-mute-pas-par-ses-liens` — Une copie de banc faite de liens ne se mute qu'après matérialisation du chemin

*Consignée le 2026-10-31.*

**Constat.** Les bancs de ce dépôt travaillent sur une copie jetable remplie de liens symboliques (`outils/banc_mutations.py`) : `copie/assets` pointe vers `assets` du dépôt. Un banc écrit le 31 octobre 2026 a appelé `(copie / 'assets/css/site.css').unlink()` et `(copie / 'docs/rd/paliers-affichage.toml').unlink()` pour éprouver les cas « source absente ». Le chemin traverse un lien : ce sont la feuille de style réelle — 5 255 lignes — et le registre réel qui ont été supprimés. Le banc était vert sur tout le reste et rien ne le signalait : il éprouvait une copie qu'il venait de détruire à la place de l'original.

**Ce que cela change.** `banc_mutations.cible(dossier, relatif)` matérialise le chemin — défait le lien, copie le fichier — puis vérifie que le chemin résolu reste **dans la copie**, et lève une erreur explicite sinon (`le chemin résolu sort de la copie`). `outils/test_paliers_affichage.py` ne touche plus aucun fichier autrement, et un de ses cas éprouve la garde elle-même. Le même lot ajoute une garde symétrique côté outil : `compter-paliers.py --mettre-a-jour` refuse d'écrire un registre qui résout hors de la racine qu'il a reçu l'ordre de lire (code 2, « pointe hors de la racine lue »). Le 31 octobre, cette seconde garde a été écrite **parce que** la première ne suffisait pas : la régénération du registre écrivait encore dans le vrai fichier à travers le lien.

**Preuves dans le dépôt :**

- `outils/banc_mutations.py`
- `outils/test_paliers_affichage.py`
- `outils/compter-paliers.py`
- `docs/rd/paliers-affichage.toml`

**Contrôle qui la maintient :** `python3 outils/test_paliers_affichage.py`

**Limite — ce que cela ne prouve pas.** La garde protège les écritures qui passent par `cible` ; un banc futur peut encore écrire par un chemin brut. Elle ne dit rien des suppressions faites par un outil externe, ni des liens que le banc créerait lui-même vers l'extérieur. Le dégât a été réparable (`git checkout` pour la feuille, réécriture pour un registre non encore versionné) ; un fichier non versionné, lui, serait perdu sans trace.

**Suite.** Faire lire ce cas par tout nouveau banc : la copie n'est pas un bac à sable, c'est une arborescence de liens. Étendre `cible` aux bancs existants lors de leur prochaine retouche.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `une-dette-d-affichage-se-compte-ou-se-perd` — Une règle d'affichage dynamique qui n'est pas comptée se perd un palier à la fois

*Consignée le 2026-10-31.*

**Constat.** La règle écrite le 30 octobre 2026 — pas de valeurs fixes de fenêtre, l'agencement mesure l'espace disponible — ne portait que sur un panneau. La feuille `assets/css/site.css` contenait 66 blocs `@media` et personne ne savait combien reposaient sur une taille d'écran supposée. Deux écritures différentes d'une même condition y vivaient même côte à côte (`(max-width:760px)` à côté de `(max-width: 760px)`, `(forced-colors:active)` à côté de `(forced-colors: active)`) : un comptage naïf aurait annoncé un palier de plus qu'il n'en existait.

**Ce que cela change.** `outils/compter-paliers.py` relève chaque `@media`, canonise la condition, la classe (`format` si elle dépend d'une largeur, d'une hauteur ou de l'orientation ; `preference` si elle suit un réglage de la personne) et la confronte à `docs/rd/paliers-affichage.toml`, qui exige pour chaque condition de format une raison écrite, une décision (`dette` ou `assume`) et un compte exact. Une augmentation échoue — « un palier de plus est un écran de plus que le site présume » —, une diminution aussi, avec un autre message : c'est une avancée à dater. `--mettre-a-jour` inscrit les paliers inconnus avec une raison **vide**, que la vérification refuse ensuite : le script ne peut pas blanchir ce qu'il vient de découvrir. Banc de 19 cas, dont trois sources illisibles qui doivent sortir en code 2.

**Preuves dans le dépôt :**

- `outils/compter-paliers.py`
- `outils/test_paliers_affichage.py`
- `docs/rd/paliers-affichage.toml`
- `assets/css/site.css`
- `docs/rd/formats-affichage.md`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/compter-paliers.py --releve && python3 outils/test_paliers_affichage.py`

**Limite — ce que cela ne prouve pas.** Le contrôle compte les `@media` d'une seule feuille (`assets/css/site.css`) ; la feuille de l'aventure et celle du simulateur embarqué ne sont pas relevées, et une condition écrite sous `@supports` échapperait au compte. Il ne juge pas les raisons : une phrase de quarante caractères passe, même fausse. Enfin, le relevé du 31 octobre 2026 — 17 conditions de format, 45 blocs, 15 en dette — est un compte de **déclarations**, pas une mesure de ce que les gens voient : il ne dit pas quel écran réel tombe de quel côté d'un palier.

**Suite.** Résorber la dette par ordre de rentabilité : les trois paliers de grilles (1000, 981, 601 px, treize blocs) s'obtiennent en `auto-fit`/`minmax` sans condition ; puis le seuil 1260/1261 px, tenu à la main en deux endroits ; puis le cas paysage court, qui suppose qu'un écran bas est forcément étroit. Étendre le relevé à `anglais-aventure.css` et à l'habillage du simulateur.

Initiatives liées : `optimisation-du-site`, `coordination-de-tous-les-agents`.

### `une-ecriture-n-est-pas-un-dessin-et-ce-qui-doit-rester-fixe-se-declare` — Une écriture n'est pas un dessin : ce qui doit rester fixe se déclare

*Consignée le 2026-10-31.*

**Constat.** Le modèle ne reconnaissait les colonnes égales qu'écrites `repeat(k, minmax(…))`. `repeat(3, 1fr)` et `1fr 1fr` tombaient donc dans « pistes inégales », et le rapport annonçait 34 grilles inégales là où quatre étaient seulement écrites autrement. La correction a mis au jour cinq vignettes du panneau Personnalisation (`.layout-choice-preview`) dont la forme 3 × 2 **est** l'information : le modèle n'avait aucun moyen de le savoir et leur proposait une conversion qui aurait détruit ce qu'elles montrent.

**Ce que cela change.** `REPEAT_FR` et `FR_EGALES` classent `repeat(k, 1fr)` et `N × 1fr` comme colonnes égales : 36 grilles à pistes égales, 30 inégales. Le registre gagne une section `[[grille_fixe]]` (sélecteur, nombre de colonnes, raison) : `--verifier` refuse une grille déclarée fixe qui disparaît, passe en largeur de piste ou change de nombre de colonnes, et `--regle` ne leur propose plus de conversion. Trois cas de banc ajoutés (24 au total).

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** Le classement reste textuel : `minmax(120px,1fr) minmax(160px,1fr)` n'est pas reconnu comme égal, et `.map-info` (`1fr 1fr` sous 920 px) n'entre dans aucune liste parce que sa règle de base n'existe pas — le modèle ne lit que la règle de base d'une grille. La liste des grilles fixes est une déclaration humaine : rien n'empêche d'y inscrire une grille qui devrait bouger.

**Suite.** Mesurer, sans toucher à la feuille, ce qu'un `flex-wrap` exprimerait des 30 grilles à pistes inégales — et ce qu'il ne saurait pas décider sans navigateur.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `une-largeur-de-piste-se-calcule-pas-se-choisit` — Une grille dynamique n'a pas besoin de palier : sa largeur de piste se calcule

*Consignée le 2026-10-31.*

**Constat.** Comptée le 31 octobre 2026, la dette d'affichage restait de 15 paliers, et la prochaine action écrite était de la « résorber ». Compter ne dit pas comment. Les grilles en montraient la raison : `.principle-grid` passait de 4 colonnes à **2** sous 1 000 px, sans jamais passer par 3 — la cascade sautait une étape. À 952 px de conteneur, deux cartes de 468 px occupaient la place de trois cartes de 306. Aucun de ces nombres n'était écrit nulle part : ils se déduisaient du CSS, à la main, grille par grille.

**Ce que cela change.** `outils/modele-grilles.py` reconstitue la cascade réelle d'un sélecteur (règle de base, puis chaque `@media`, dans l'ordre du fichier) et calcule le nombre de colonnes à 233 largeurs, de 240 à 2 560 px, pour l'ancienne écriture comme pour `auto-fit`. La règle de conversion est unique et calculée : le **plus large** minimum de piste qui laisse encore `k` colonnes au conteneur maximal. Quatre grilles sont converties (`.principle-grid`, `.ai-fraud-grid`, `.ai-fraud-steps`, `.home-voice-grid`), quatre blocs `@media` disparaissent, et `docs/rd/grilles-dynamiques.toml` engage chaque grille sur trois points vérifiés : `auto-fit` dans la règle de base, minimum égal à celui que la règle donne, aucun `@media` qui réimpose un nombre de colonnes. Le compteur de paliers est passé de 45 à 41 blocs de format et a refusé la baisse jusqu'à ce qu'elle soit datée.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`
- `assets/css/site.css`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py`

**Limite — ce que cela ne prouve pas.** Le modèle ne lit que la présentation par défaut (`--content: 1160px`) : Panorama, Vitrine, Lecture, Compacte et Mosaïque fixent d'autres largeurs de conteneur et gardent leurs paliers. Il ne modélise pas les conditions de hauteur, réduit un bloc `(orientation: landscape) and (max-height: 560px)` à sa largeur maximale, suppose le conteneur `min(1160, W − 48)` et ignore toute grille hors de `.container`. Il calcule des largeurs de piste, pas la lisibilité d'une carte : un titre long dans 270 px peut encore casser sur trois lignes.

**Suite.** Convertir les 32 grilles restantes qui fixent encore leur nombre de colonnes, en commençant par celles dont le bloc `@media` ne tient que par la largeur, puis vérifier dans un navigateur ce que le modèle ne peut pas voir : la lisibilité réelle d'une carte de 270 px à 1 024 px de fenêtre.

Initiatives liées : `optimisation-du-site`, `coordination-de-tous-les-agents`.

### `badges-en-rem` — Séparer une colonne d'icône d'un plafond, et la faire suivre la taille du texte

*Consignée le 2026-11-01.*

**Constat.** Le relevé classait six grilles « borne » — le mot d'un plafond. Cinq n'en avaient aucun : des colonnes de numéro ou d'icône à zéro palier, qui ne se replient jamais et n'avaient donc rien à convertir. Leur défaut réel était ailleurs : quatre étaient écrites en pixels nus, donc insensibles au réglage de taille de texte du site, alors que le numéro qu'elles portent, lui, grandit.

**Ce que cela change.** Le relevé distingue désormais badge, plafond, proportion, contenu et motif, et dit pour chaque badge son nombre de paliers et l'unité de ses pistes. Huit pistes en pixels ont été réécrites en rem à longueur égale (44/38/20/54/18/40 px côté site, 42/36 px dans la feuille de l'aventure, 20/54 px dans le panneau du simulateur) : rendu identique à 100 %, suivent le texte à 115 % et 130 %. --verifier refuse toute piste en pixels nus dans les trois sources qui sont de nous. Le seul vrai plafond, .learning-article-layout, est refusé avec sa mesure : la piste vaut 300 px sur les 180 largeurs à deux colonnes, la borne de 230 px n'est jamais atteinte, et flex ne sait pas rendre ce panneau pleine largeur quand il est seul sur sa ligne.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `assets/css/site.css`
- `assets/css/anglais-aventure.css`
- `outils/construire-simulateur.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/verifier-integration.py`

**Limite — ce que cela ne prouve pas.** Aucun de ces changements n'a été regardé à 130 % dans un navigateur : la preuve est arithmétique. La feuille du moteur embarqué du simulateur vient de l'amont et n'est pas lue : ses pistes restent en pixels. Et la vérification ne lit que le texte des déclarations, pas une piste calculée en JavaScript.

**Suite.** Traiter les huit grilles « contenu », dont le repli dépend du texte : la CI dispose d'un Chromium, l'atelier non — mesurer là-bas, ou écrire pourquoi on ne mesure pas.

Initiatives liées : `optimisation-du-site`.

### `bande-d-un-pixel` — Une promesse vérifiée au pas de 10 px ne vaut rien : la fenêtre d'une base flex fait un demi-pixel

*Consignée le 2026-11-01.*

**Constat.** Six grilles converties en flex-wrap portaient au registre la phrase « aucune largeur ne change de nombre de colonnes », vérifiée aux largeurs multiples de 10 px. Le même balayage au pixel (2 321 largeurs de 240 à 2 560) a montré que trois d'entre elles changeaient de colonnes à 761 px — une bande d'un seul pixel. Pour un repli voulu à 760 px, les bases qui le reproduisent forment une fenêtre de 0,46 px de large ; 20.4em (326,40 px) tombait 0,34 px au-dessus de la fenêtre de .hero-grid (325,60 à 326,06 px), et 21.29em (340,64 px) au-dessus de celle de .learning-work-panel et .participation-grid (340,00 à 340,50 px). La veille avait validé trois grilles que son pas n'avait pas vues.

**Ce que cela change.** Les trois bases sont réécrites (20.37em, 21.28em, 21.28em) et le calcul est corrigé à la racine : la base en em est arrondie vers le bas puis vérifiée au pixel (arrondir vers le haut sort de la fenêtre et rouvre la bande), et la tolérance du registre passe de 0,5 px à 0,01 px — plus large que la fenêtre, elle ne contrôlait rien. .simulateur-intro est convertie (base 28.53em, repli 1 000 px, 0 bande) et son palier supprimé. Deux formes sont nommées au lieu d'être forcées : sans-plancher (.footer-grid, deux marches 4 → 2 → 1, aucune base unique) et decor. Le relevé compte 16 grilles à pistes inégales, les paliers 17 conditions / 35 blocs / 175 règles.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `assets/css/site.css`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/paliers-affichage.toml`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/compter-paliers.py && python3 outils/verifier-integration.py`

**Limite — ce que cela ne prouve pas.** La promesse est tenue au pixel, mais sur la présentation par défaut (contenu 1 160 px) et avec une racine à 16 px : à 115 % et 130 % la base en em avance le repli, ce qui est voulu et non mesuré. « Aucune bande » ne veut pas dire « mêmes largeurs » : le coût de conversion reste réel (68,6 px, 24,3 % pour .hero-grid). Le balayage au pixel coûte du temps (test_modele_grilles.py passe de 19 s à 61 s). Et un refus faux a été trouvé en réparant les bancs : un modèle peut répondre « aucune base » sans avoir mesuré, quand il ne reconnaît pas la forme d'écriture d'une règle de palier.

**Suite.** Traiter les deux grilles « proportion » restantes et les cinq « contenu », puis mesurer le repli des bases en em à 115 % et 130 % — la CI a un Chromium, l'atelier non.

Initiatives liées : `optimisation-du-site`.

### `classes-mortes-relevees` — Mesurer les grilles que personne n'ouvre, avant de les convertir

*Consignée le 2026-11-01.*

**Constat.** Le relevé annonçait quatre grilles « proportion » restantes et proposait pour deux d'entre elles (.ai-feature-panel, .simulateur-promo-panel) des conversions, dont un compromis chiffré à 28,54em. Ces deux grilles n'étaient ouvertes par aucune page : toute une famille ai-feature-* (13 classes) et simulateur-promo-* (2) dormait dans la feuille, avec 25 classes mortes au total. Un modèle arithmétique ne sait pas distinguer une grille d'un nom dans une feuille.

**Ce que cela change.** Un nouveau contrôle, outils/auditer-selecteurs-morts.py, lit chaque sélecteur de assets/css et cherche le nom de classe dans les sources capables d'en produire une instance (pages, scripts, générateurs, données). Trois verdicts : lue, dynamique (construite à l'exécution, donc indécidable : adventure-learning-world-${n}) ou morte. Les 25 classes mortes sont retirées de la feuille, branche par branche dans les listes et les :is(...), et un composé entièrement mort condamne le sélecteur. Compteurs : 20 → 17 grilles à pistes inégales, 4 → 2 « proportion », 37 → 36 blocs de format, 188 → 176 règles de palier.

**Preuves dans le dépôt :**

- `outils/auditer-selecteurs-morts.py`
- `outils/test_auditer_selecteurs_morts.py`
- `assets/css/site.css`
- `docs/rd/paliers-affichage.toml`
- `docs/rd/formats-affichage.md`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/auditer-selecteurs-morts.py --verifier && python3 outils/test_auditer_selecteurs_morts.py && python3 outils/compter-paliers.py && python3 outils/modele-grilles.py --verifier`

**Limite — ce que cela ne prouve pas.** Le relevé ne voit pas une classe construite par une source qu'il ne lit pas, et il ne dit rien de l'utilité d'une classe qu'il trouve : une règle peut viser une classe présente et n'avoir aucun effet. Les six classes d'anglais-aventure.css construites à l'exécution restent indécidables, comptées mais non jugées. Les deux « proportion » qui restent ne sont pas converties : .learning-coverage-topic est une composition avec un enfant placé (grid-column:2), et .map-layout coûterait 212,9 px (78,8 %) d'écart de largeur de colonne.

**Suite.** Instruire les six grilles « borne » — un plafond en pixels n'a pas d'équivalent direct en flex — puis les huit « contenu », dont le repli dépend du texte et qu'aucun modèle ne tranche sans navigateur.

Initiatives liées : `optimisation-du-site`.

### `conteneur-jamais-mesure` — Le conteneur du modèle était une constante, et le navigateur l'a dit

*Consignée le 2026-11-01.*

**Constat.** Le modèle des grilles ne calcule pas des colonnes dans l'abstrait : il les calcule dans un conteneur, et ce conteneur valait min(1160, largeur - 48) — 48 px de marge, partout, toujours. La première confrontation à un vrai navigateur (34 grilles, 743 points) a trouvé 70 points divergents sur 673 confirmés, dans 23 grilles sur 34, et les largeurs d'éléments imprimées désignent trois causes : la feuille réduit la gouttière à 2rem sous 760 px (le conteneur réel est 16 px plus large que le modèle), la gouttière est en rem et suit donc la taille du texte (7,2 puis 14,4 px d'écart à 115 et 130 %), et une grille qui porte son propre remplissage donne moins que le conteneur à ses enfants (.learning-work-panel : 652 px de contenu pour 713 px d'élément à 761 px).

**Ce que cela change.** La promesse « aucune largeur ne change de nombre de colonnes », portée par six grilles converties, est réfutée dans un navigateur. Pour les grilles dont le palier tombait à 760 px, elle est même démontrée irréalisable : à 760 px le conteneur vaut 728 px et exige une base supérieure à 333,6 px, à 761 px il vaut 713 px et exige une base inférieure à 326,06 px — l'intersection est vide, parce que le conteneur rétrécit de 15 px quand la fenêtre grandit d'un pixel. Aucun flex-basis ne peut produire un repli quand la place augmente. La promesse sera donc retirée du registre, pas adoucie, et le conteneur deviendra une fonction de la largeur et de la taille du texte, lue dans la feuille. Le relevé navigateur, lui, reste un relevé jusqu'à cette correction : il publie, il ne juge pas, et le dit.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/mesurer-grilles.cjs`
- `outils/rapporter-mesure-grilles.py`
- `docs/rd/formats-affichage.md`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --releve-json /tmp/releve.json et node outils/mesurer-grilles.cjs, puis python3 outils/rapporter-mesure-grilles.py --resume`

**Limite — ce que cela ne prouve pas.** La mesure est celle d'un navigateur sans personne devant : elle compte des colonnes, elle ne dit rien de la lisibilité. Elle ne couvre que la présentation par défaut, pas les cinq autres où --content vaut 940 ou 1 480 px. Et les annotations de CI sont plafonnées à une dizaine par étape : le total est donc imprimé avant le détail et le workflow avoue le nombre de grilles coupées.

**Suite.** Modéliser le conteneur (gouttière 3rem au-dessus de 760 px, 2rem à 760 et moins, multipliée par la taille du texte), puis retirer repli_avant_px des six grilles dont le palier était à 760 px : une promesse irréalisable se retire, elle ne s'adoucit pas. Le relevé ne devient un contrôle qu'après, et son premier passage en --controler devra donner zéro divergence.

Initiatives liées : `optimisation-du-site`.

### `gouttiere-lue-pas-supposee` — Le conteneur cesse d'être un chiffre : la gouttière est lue dans la feuille

*Consignée le 2026-11-01.*

**Constat.** Le modèle des grilles calculait les colonnes dans un conteneur qu'il ne lisait pas : min(1160, largeur - 48), 48 px de gouttière partout. La feuille écrit calc(100% - 3rem) et, sous 760 px, calc(100% - 2rem). À 760 px le conteneur réel vaut 728 px et le modèle en présumait 712. Conséquence non vue depuis le premier jour : le conteneur rétrécit de 16 px quand la fenêtre grandit d'un pixel, si bien que la promesse « le repli ne bouge pas » des six grilles converties sur un palier de 760 px était géométriquement irréalisable — reproduire ce repli exige une base supérieure à 333,6 px d'un côté du seuil et inférieure à 326,06 px de l'autre, et l'intersection est vide.

**Ce que cela change.** Trois lectures remplacent trois suppositions. La gouttière est lue dans la règle .container (3rem au-dessus de 760 px, 2rem à 760 et moins) et une lecture impossible fait sortir l'outil en code 2 au lieu de retomber sur 48 px. La taille du texte devient un paramètre : 1rem vaut 16 px × 1,15 ou × 1,3, donc la gouttière grandit et le conteneur rétrécit quand quelqu'un agrandit, tandis que vw ne suit pas le texte. Le remplissage du conteneur est lu aussi (padding de la règle de base), parce qu'une grille qui en porte un ne donne pas sa largeur à ses enfants. La promesse irréalisable est retirée, pas adoucie : six grilles déclarent repli_refuse_px et le contrôle recalcule la fenêtre des bases qui y arriveraient, en refusant si elle n'est pas vide. À la place, un invariant qui survivra aux prochaines conversions : une grille ne perd jamais une colonne en gagnant de la place, vérifié aux trois tailles de texte. Le relevé navigateur ne recalcule plus aucune largeur : la largeur présumée est écrite point par point dans la prédiction.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `outils/test_modele_grilles.py`
- `outils/rapporter-mesure-grilles.py`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/test_rapporter_mesure_grilles.py && python3 outils/modele-grilles.py --releve-json /tmp/releve.json`

**Limite — ce que cela ne prouve pas.** Après correction, la mesure est passée de 70 divergences dans 23 grilles à 39 dans 8, dont 4 à moins d'un pixel de la bascule (comptées, tolérance déclarée à 1 px, plus petite qu'une colonne). Les 35 autres viennent de quatre grilles posées dans une colonne, dont le parent est plus étroit que le conteneur : .simulateur-chiffres mesure 521,44 px là où le modèle en présume 1 112, .learning-code-grid 615,84 contre 956. La chaîne des ancêtres n'est pas modélisée, et l'étape reste un relevé tant que ces 35 divergences ne sont pas expliquées par le modèle. Seule la présentation par défaut et la gouttière de .container sont lues : un conteneur qui écrirait sa largeur autrement (max-width, pourcentage imbriqué) sort en code 2 plutôt que d'être deviné. Ni le décalage de défilement, ni les marges d'un parent plus étroit que .container, ni les grilles posées dans une colonne ne sont modélisés. Le relevé navigateur ne dit toujours rien de la lisibilité, et son passage en contrôle attend que la mesure corrigée montre zéro divergence.

**Suite.** Donner au modèle la chaîne des ancêtres : une grille posée dans une piste de .learning-article-layout ou de .simulateur-duo ne reçoit pas le conteneur entier, et largeurs_pistes sait déjà calculer la piste du parent. Ces 35 divergences tomberont alors, et l'étape pourra passer en --controler.

Initiatives liées : `optimisation-du-site`.

### `memoire-a-trois-horizons` — Une mémoire à trois horizons, avec un pointeur par fait

*Consignée le 2026-11-01.*

**Constat.** Le projet savait mesurer ses grilles et vérifier ses contrôles, mais rien ne répondait à la question la plus simple : où est écrit ce que je sais ? Un dépôt de 78 documents, un journal de plusieurs dizaines de décisions et 65 avancées ne se relisent pas à chaque tour — et les relire coûte exactement ce que ce projet reproche ailleurs : charger beaucoup pour peu. La demande d'origine parlait de mémoire humaine à court, moyen et long terme, sans qu'aucun endroit du dépôt ne la porte.

**Ce que cela change.** outils/memoire-eva.py construit 404 entrées à trois horizons : 11 de court terme (trois dernières décisions, trois dernières avancées, phases en cours, recalculées donc jamais périmées), 350 de moyen terme (journal daté, avancées, 19 branches du portefeuille), 43 de long terme (documents de fond). Chaque entrée porte un titre, un résumé de 160 caractères au plus et un pointeur fichier:ligne — aucune ne recopie un document. L'index pèse 159 294 octets pour un corpus de 1 508 189, soit 10,6 %, et une recherche imprime ses cinq pointeurs avec le poids lu. Le graphe est dérivé et non saisi : graphe.md (Mermaid, lisible dans Obsidian ou Graphify) et graphe.dot (221 nœuds, 428 arêtes). Le contrôle refuse un pointeur mort, une ligne hors fichier, un résumé trop long, un fait écrit deux fois, un renvoi qui ne résout plus, et un index qui n'est plus le rendu de ses sources.

**Preuves dans le dépôt :**

- `outils/memoire-eva.py`
- `outils/test_memoire_eva.py`
- `docs/rd/eva/memoire.json`
- `docs/rd/eva/graphe.md`
- `docs/rd/eva/graphe.dot`

**Contrôle qui la maintient :** `python3 outils/memoire-eva.py --verifier && python3 outils/memoire-eva.py --evaluer && python3 outils/test_memoire_eva.py`

**Limite — ce que cela ne prouve pas.** L'index retrouve des mots, pas un sens : une question mal formulée ne trouve rien. Le résumé est la première phrase de la source, pas un résumé écrit pour le sujet. Le graphe ne porte aucune information qui ne soit déjà écrite ailleurs. La médiane de rappel mesurée (19,78 ms) est celle de l'index, pas celle d'une pensée, et aucune comparaison avec un temps de réponse humain n'est revendiquée.

**Suite.** Brancher la mémoire sur les fiches d'apprentissage (phase apprentissages-et-relecture) dès qu'une personne accepte un rôle de relecture, et donner au modèle des grilles la chaîne des ancêtres.

Initiatives liées : `documentation-rd-eva`, `coordination-de-tous-les-agents`, `veille-savoirs-evolutifs`.

### `modele-confronte-au-navigateur` — Un modèle qui se valide lui-même ne prouve que sa cohérence

*Consignée le 2026-11-01.*

**Constat.** La promesse « aucune largeur ne change de nombre de colonnes », portée par six grilles converties, n'était vérifiée que par le modèle lui-même : modele-grilles.py calculait les colonnes de sa propre formule et se déclarait d'accord. Le 1er novembre 2026, un balayage plus fin a trouvé trois bandes d'un pixel dans ces grilles — et rien, dans le dépôt, ne pouvait les contredire. Un contrôle qui ne se compare qu'à sa propre arithmétique ne prouve que sa cohérence.

**Ce que cela change.** Une chaîne de trois pièces séparées. modele-grilles.py --releve-json écrit la prédiction pour 34 grilles : les largeurs qui encadrent chaque rupture annoncée, plus treize largeurs de repère, aux trois tailles de texte pour une base en em (100, 115, 130 %) et à 100 % seulement pour une base en pixels, ce que le relevé écrit. mesurer-grilles.cjs compte dans un vrai Chromium : rangées d'un flex-wrap repérées par la position horizontale (le haut serait faux en align-items: center), pistes non nulles d'une grille (auto-fit replie une piste vide à 0 px), et fenêtre élargie de la largeur de l'ascenseur pour que clientWidth vaille la largeur demandée. rapporter-mesure-grilles.py compare et nomme : largeur, échelle, valeur annoncée, valeur vue, et largeur réelle de l'élément à côté du conteneur présumé. Codes de sortie écrits avant la première mesure : 2 sans navigateur, 1 si une page ou un sélecteur échappe à la mesure, et un point annoncé sans mesure est compté non mesuré.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/mesurer-grilles.cjs`
- `outils/rapporter-mesure-grilles.py`
- `outils/test_rapporter_mesure_grilles.py`
- `outils/test_modele_grilles.py`
- `.github/workflows/verification.yml`
- `docs/rd/formats-affichage.md`

**Contrôle qui la maintient :** `python3 outils/test_rapporter_mesure_grilles.py && python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --releve-json /tmp/releve.json`

**Limite — ce que cela ne prouve pas.** L'atelier n'a pas de Chromium : la première mesure réelle n'a lieu que dans le job graphismes, et tant qu'elle n'a pas tourné, ce lot livre l'instrument, pas la preuve. Le relevé ne couvre que la présentation par défaut — les cinq autres replient plusieurs de ces grilles par d'autres règles — et un seul point par couple page/grille, sur la page où la grille reçoit le plus d'éléments. Il compte des colonnes : il ne dit rien de la lisibilité. Le mode --controler existe mais n'est pas encore celui de la CI : le premier passage publie, il ne juge pas.

**Suite.** Lire le relevé de la première exécution, puis passer l'étape en --controler : soit le modèle est confirmé, soit ses divergences sont nommées, et la première cause à écarter est le remplissage des panneaux que conteneur() ne modélise pas.

Initiatives liées : `optimisation-du-site`.

### `plan-eva-qui-se-laisse-contredire` — Un plan de 12 phases qui refuse de présenter une intention comme un résultat

*Consignée le 2026-11-01.*

**Constat.** Une demande de plan complet sur un projet d'assistant — mémoire, temps de réponse, conscience, corps, exosquelette — se traduit d'ordinaire en promesses datées. Le dépôt avait déjà la bonne règle en prose (eva.html ne prétend pas que toutes les fonctions existent) mais rien ne l'exécutait : aucune mécanique n'empêchait une phase de passer faite sans preuve, ni un refus de devenir un abandon déguisé.

**Ce que cela change.** docs/rd/eva/plan.toml porte 12 phases et plan.md en est le rendu régénéré. outils/verifier-plan-eva.py refuse sept fautes : une phase faite sans preuve, sans banc ou sans citation au journal ; une phase en-cours sans test ; un hors-portée ou en-attente sans condition de révision d'au moins 40 caractères ; une dépendance inconnue ; un cycle ; une date future ; une branche du portefeuille servie par aucune phase ; et une phase déclarée faite alors que ce dont elle dépend ne l'est pas. Trois phases sont hors de portée (conscience et corps, parité de délai avec un humain) avec la condition exacte qui les ferait changer de statut : définition falsifiable, mesure indépendante reproduite, revue de sûreté, décision associative — les quatre, pas l'une des quatre. Le prénom et l'année 1980 sont écrits comme fiction de conception, dans un champ que le rendu affiche avant les phases.

**Preuves dans le dépôt :**

- `docs/rd/eva/plan.toml`
- `docs/rd/eva/plan.md`
- `outils/verifier-plan-eva.py`
- `outils/test_verifier_plan_eva.py`

**Contrôle qui la maintient :** `python3 outils/verifier-plan-eva.py && python3 outils/test_verifier_plan_eva.py`

**Limite — ce que cela ne prouve pas.** Le contrôle vérifie qu'un test existe, pas qu'il prouve ce que la phase prétend : la lecture du test reste humaine, et l'inventaire des contrôles le dit. Couvrir une branche prouve qu'elle est nommée, pas qu'elle avance — c'est le statut de la phase qui dit où l'on en est. Aucun de ces textes n'a été relu par une personne extérieure au dépôt.

**Suite.** Faire relire le plan et la page publique par une personne de l'association, et traiter les deux phases en-attente qui dépendent d'elles (apprentissages-et-relecture, voix-et-ecoute).

Initiatives liées : `documentation-rd-eva`, `coherence-textes-publics`, `cartographier-les-lacunes`.

### `cadrages-personnalises-au-pixel` — Le cadrage personnalisé entre dans le contrôle, au demi-pixel près

*Consignée le 2026-11-02.*

**Constat.** La promesse « la mise en page suit l'espace disponible » n'était vérifiée que dans un cadrage : présentation par défaut, trois tailles de texte. Le panneau en propose six présentations et cinq crans de 75 à 130 %, et `--content` comme les gouttières changent avec eux : une grille n'a pas la même place dans 940 px qu'en 1 480. Aucun contrôle ne confrontait donc la feuille à ce qu'elle affiche réellement dans les cadrages que le visiteur peut choisir.

**Ce que cela change.** `outils/cadrages.py` construit un plan de 480 combinaisons (6 présentations × 5 crans × 4 largeurs × 4 pages), `outils/mesurer-cadrages.cjs` le mesure dans un vrai Chromium — débordement horizontal et nombre de colonnes de chaque grille déclarée — et `--controler` refuse tout écart au-delà de 0,5 px, le plus petit écart qu'un navigateur puisse produire en arrondissant une longueur. Une combinaison non mesurée est une erreur : un contrôle incomplet ne vaut pas un contrôle vide. Trois fautes du modèle ont été trouvées par cette mesure : la cascade des présentations retenait la première règle applicable au lieu de la dernière (96 écarts faux), la règle d'une présentation était appliquée à des grilles qu'elle ne nomme pas, et le cache des largeurs ignorait `--content`. Après correction : 480 combinaisons mesurées, 0 débordement, 0 écart de colonnes. La garde est elle-même éprouvée sur une copie jetable : `min-width: 900px` sur `.home-share-panel` en Vitrine fait refuser les cinq crans, avec l'élément et la mesure exacte (588,09 px à 75 %).

**Preuves dans le dépôt :**

- `outils/cadrages.py`
- `outils/mesurer-cadrages.cjs`
- `outils/test_cadrages.py`
- `docs/rd/cadrages.toml`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/cadrages.py --releve-json /tmp/plan.json && node outils/mesurer-cadrages.cjs /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --controler /tmp/plan.json /tmp/rapport.json && python3 outils/test_cadrages.py`

**Limite — ce que cela ne prouve pas.** Le contrôle mesure le débordement horizontal et le nombre de colonnes : il ne dit rien de la hauteur, du contraste ni de la lisibilité d'une carte étroite, et une page sans grille déclarée n'est pas visitée. Les chevauchements de cartes, d'abord hors de portée, sont couverts depuis l'avancée « ni mot coupé, ni carte superposée ». La mutation qui prouve la garde est faite à la main sur une copie jetable, elle n'est pas automatisée. Coût mesuré : 5 min 02 pour 480 combinaisons, ce qui a fait relever le plafond du job graphismes de 20 à 30 minutes.

**Suite.** Couvrir la hauteur des blocs et le contraste, puis automatiser la mutation qui prouve la garde.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-chaine-des-ancetres` — La grille n'occupe pas le conteneur : la chaîne des ancêtres, et le relevé devenu contrôle

*Consignée le 2026-11-02.*

**Constat.** Le modèle des grilles présumait que chaque grille occupait `.container` entier. Vrai pour trente grilles, faux pour quatre : `.simulateur-chiffres` mesurait 521,44 px là où le modèle en présumait 1 112, `.learning-code-grid` 615,84 contre 956, `.ai-fraud-steps` 505,13 contre 554, `.ai-path-steps` 394,02 contre 448,4. Ces quatre grilles vivent dans une colonne : un parent flex qui partage sa largeur entre deux enfants, un parent grid à colonne de 300 px, le remplissage et la bordure d'un parent bloc. Le modèle ne connaissait pas leurs ancêtres, et c'est ce qui interdisait de transformer le relevé navigateur en contrôle.

**Ce que cela change.** `outils/modele-grilles.py` lit la page et la feuille par classe : `chaine_d_ancetres` retrouve l'élément et ses parents, `definir_feuille` indexe les règles, et `largeur_de_la_chaine` calcule ce que la chaîne laisse — bloc, flex en ligne (grow, shrink, base, repli) ou grid à pistes évaluables, remplissage, bordures et marges compris. Ce qui n'est pas lisible rend `None` et le relevé l'écrit (`conteneur_source`) : base `flex: auto`, piste `auto`, bordure sans épaisseur. La gouttière du conteneur devient une suite de paliers lue en entier — `3rem` partout, `2rem` sous 760 px, `1.35rem` sous 520 px — là où le modèle n'en connaissait que deux et présumait 448 px à 480 de fenêtre au lieu des 458,39 mesurés. Résultat mesuré sur 756 points : 39 divergences dans 8 grilles deviennent 4 dans 4 grilles, toutes à moins d'un pixel du point de bascule (0,20 · 0,28 · 0,60 · 0,78 px), 752 points confirmés, 0 non mesuré. L'étape de CI passe en `--controler` : une divergence franche échoue en nommant la grille, la largeur et les deux largeurs d'élément ; une divergence au seuil est comptée, jamais absorbée.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `outils/mesurer-grilles.cjs`
- `outils/rapporter-mesure-grilles.py`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && MRSC_BROWSER_NODE_MODULES=… node outils/mesurer-grilles.cjs … && python3 outils/rapporter-mesure-grilles.py --releve … --rapport … --controler`

**Limite — ce que cela ne prouve pas.** La chaîne est lue sur la page où la grille apparaît le plus souvent, et sur le premier élément portant la classe : une grille posée dans deux contextes n'a qu'une prédiction. Les `min()` et `repeat()` d'un `grid-template-columns` parent ne sont pas modélisés. Les minima de piste recommandés raisonnent encore dans le conteneur entier, donc à tort pour une grille large d'une demi-colonne : c'est le défaut suivant, écrit au journal, pas un acquis. Le relevé ne mesure que la présentation par défaut.

**Suite.** Faire entrer la chaîne des ancêtres dans le calcul des minima recommandés, puis étendre le balayage aux autres présentations.

Initiatives liées : `optimisation-du-site`, `poids-et-sobriete-numerique`, `coherence-textes-publics`.

### `grilles-comparaison-largeur-par-largeur` — Ce que l'adoption d'un minimum changerait : une grille clignote, trois perdraient leur paire

*Consignée le 2026-11-02.*

**Constat.** Un minimum de piste adopté ne dit rien de ce que la page montre. Les sept propositions du lot précédent étaient des nombres ; décider lequel adopter demandait de savoir, largeur par largeur, combien de colonnes la grille affiche avec l'un et avec l'autre.

**Ce que cela change.** `--comparer` mesure, pour chaque grille où la proposition diffère du minimum adopté, le nombre de colonnes aux 233 largeurs de fenêtre balayées, avec la place réelle et la capacité mesurée, et nomme les largeurs où le dessin change. Trois résultats renversent la lecture du lot précédent : pour `.eva-listes-grid`, `.simulateur-duo` et `.ai-balance-grid`, les 350 px adoptés montrent déjà deux colonnes de 750 à 780 px, donc la proposition de 360 px retirerait une paire existante ; `.learning-code-grid` à 300 px clignote (deux colonnes de 650 à 760 px, une seule jusqu'à 1 000, deux dès 1 010) parce que la gouttière du conteneur rétrécit la place à 761 px ; `.ai-path-steps` ne dépasse pas deux colonnes dans les 669,6 px reçus, ce qui confirme sa dérogation. Deux phrases du lot précédent sont corrigées avec les bandes mesurées, pas effacées.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --comparer && python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** La comparaison est celle du modèle, pas du navigateur : elle ne dit rien d'une carte trop étroite pour son contenu ni d'un texte qui déborde, et elle ne couvre que la présentation par défaut. Aucun minimum n'a été adopté, et la feuille n'a pas changé d'un pixel.

**Suite.** Trancher les sept propositions une par une avec ce tableau : refuser celles qui retireraient une paire, ou décider explicitement que le repli de 760 px vaut mieux que la paire de 750 à 780 px, puis mesurer le dessin retenu dans un navigateur.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-dessins-jamais-atteints` — Trois dessins que le registre justifiait et que la page n'a jamais montrés

*Consignée le 2026-11-02.*

**Constat.** Le registre des grilles dynamiques justifie chaque minimum de piste par un nombre de colonnes « au conteneur maximal ». Trois grilles ne reçoivent jamais ce conteneur, parce que leur parent le partage : `.learning-code-grid` demande 956 px pour deux pistes de 470 alors que sa place la plus large vaut 812 ; `.ai-fraud-steps` demande 1 120,8 px pour quatre pistes de 270 contre 1 087,6 disponibles, 33 px trop court ; `.ai-path-steps` demande 1 132 px pour cinq pistes de 220 contre 669,6. Trois dessins justifiés par un raisonnement, jamais vérifiés contre ce que la page affiche.

**Ce que cela change.** `pistes_jamais_atteintes` mesure pour chaque grille déclarée la plus large place qu'elle occupe sur tout le balayage, chaîne d'ancêtres comprise, et refuse un minimum dont `k` colonnes ne tiennent nulle part. La dérogation écrite (`piste_jamais_atteinte` + `motif`) est contrôlée dans les deux sens : sans motif de 40 caractères elle est refusée, et si deux pistes tiennent de nouveau elle est refusée aussi — une exemption qui ne se démontre plus redevient un oubli. Les trois dérogations sont nommées à chaque passage réussi, avec leur mesure. Aucun minimum n'a été changé : les trois décisions sont écrites, chiffrées et laissées à une personne, y compris les valeurs qui les rendraient vraies (390 ou 298 px pour `.learning-code-grid`, 260 px pour `.ai-fraud-steps`, 127 px pour `.ai-path-steps`). Le commentaire de la feuille qui annonçait « cinq étapes au conteneur maximal » porte désormais la mesure : deux colonnes au plus.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `assets/css/site.css`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** La règle de recommandation (`minimum_recommande`, `minimum_pour_k`) raisonne encore dans le conteneur entier : la brancher sur la chaîne demanderait 370 px à `.ai-fraud-steps` au lieu de 270 et ferait changer quatre grilles d'un coup, sur une décision qui n'a pas été prise. Le contrôle porte donc la mesure sans réécrire les minima par la petite porte. Les valeurs proposées pour rendre les dessins vrais ne sont pas mesurées dans un navigateur : elles sont des candidats, pas des corrections.

**Suite.** Reprendre `minimum_recommande` sur la place réelle, puis re-dériver les vingt-deux minima d'un seul lot en mesurant chaque dessin avant et après dans un navigateur.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-place-reelle-proposee` — Sept minima calculés dans une largeur que la grille n'occupe pas

*Consignée le 2026-11-02.*

**Constat.** La règle qui dérive les minima de piste (`minimum_recommande`) raisonne dans le conteneur entier. Or sept grilles sur vingt-deux ne le reçoivent pas : `.learning-code-grid` n'occupe que 812 px au plus large, `.ai-fraud-steps` 1 087,6 px, `.ai-path-steps` 669,6 px, `.simulateur-chiffres` 952 px, et trois grilles n'ont que 728 px au seuil de 760. La première tentative de brancher la chaîne des ancêtres sur la règle a produit six faux écarts, parce que `colonnes_de_conception` déduisait le nombre de colonnes du minimum en vigueur : dans la place réelle la paire ne tenait pas, le modèle concluait « une colonne » et proposait de ratifier l'échec.

**Ce que cela change.** L'intention vient désormais du registre (`colonnes`, `seuil_une_colonne`) et la place de la chaîne d'ancêtres. `minimum_propose`, appuyé sur `minimum_pour_place` et `minimum_au_seuil`, mesure ce que la règle dirait dans la place réelle ; il ne l'applique pas. `ecarts_de_place` refuse le silence : chaque écart est nommé avec sa place, sa proposition et le minimum adopté, et exige un `motif_ecart` d'au moins 40 caractères, re-vérifié dans les deux sens — un motif qui ne recouvre plus aucun écart est refusé. Sept motifs sont écrits, chacun disant l'effet du changement et le fait que rien n'est adopté. Résultat mesuré : quinze grilles d'accord, sept écarts — `.learning-code-grid` 470 → 300 px, `.ai-fraud-steps` 270 → 260 px, `.simulateur-chiffres` 380 → 360 px, `.eva-listes-grid`, `.simulateur-duo` et `.ai-balance-grid` 350 → 360 px, `.ai-path-steps` sans proposition possible sous le plancher de 180 px. Les deux premières propositions répareraient exactement les deux dérogations de piste jamais atteinte encore en place. Aucune valeur de la feuille n'a changé.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** La règle adoptée n'a pas bougé : `minimum_recommande` raisonne toujours dans le conteneur, et les sept propositions ne sont ni mesurées dans un navigateur ni approuvées. Un fait gênant est écrit plutôt que contourné : à 350 px, la paire de `.eva-listes-grid`, `.simulateur-duo` et `.ai-balance-grid` tient encore à 760 px de fenêtre (719,2 px dans 728) là où leur palier supprimé n'en montrait qu'une — la proposition de 360 px replace ce repli sans le décider. `.ai-path-steps` n'a aucune proposition : cinq étapes dans 669,6 px demandent 127 px par étape, sous le plancher de 180 px du modèle.

**Suite.** Adopter, refuser ou borner chacune des sept propositions dans un même lot, en mesurant le dessin avant et après dans un navigateur, en commençant par `.learning-code-grid` et `.ai-fraud-steps`, où l'adoption ferait tomber deux des trois dérogations.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-plancher-de-lecture-retire` — Un plancher de lisibilité que personne ne lisait, et une carte annoncée dans un conteneur que la grille n'a pas

*Consignée le 2026-11-02.*

**Constat.** `CARTE_MINIMALE = 220` déclarait, en commentaire, la largeur « en dessous de laquelle une grille tasse son contenu ». Le dépôt ne la lisait nulle part. Mesurée, elle est fausse pour les vingt-deux grilles : à 240 px de fenêtre, la carte unique de chaque grille vaut 218,4 px, sous le seuil qu'elle prétendait défendre. Et `carte_minimale`, qui calcule la carte la plus étroite réellement affichée, la calculait dans le conteneur : un rapport faux dès qu'une grille vit dans une colonne.

**Ce que cela change.** La constante est retirée, avec la raison écrite à sa place : un chiffre rond qui ne sert à rien et que la feuille contredit est un chiffre inventé. `carte_minimale` se lit désormais dans la place réelle avec `colonnes_avec`, et le chiffre change de nature : `.ai-fraud-steps` 174,8 px, `.ai-path-steps` 164 px, contre 218,4 px pour les vingt autres grilles — deux grilles de la page IA montrent donc déjà des cartes plus étroites que le plancher imaginaire. Les deux colonnes de `--regle` (« pire carte avant → après ») se lisent dans la même place. Donner la chaîne à `--regle` a été essayé puis écarté : deux régimes mélangés dans un même rapport produisent `.ai-path-steps : 2 col. — aucune piste ne tient`, un chiffre qui n'appartient à aucun ; `--regle` reste la règle du conteneur, `--comparer` porte la place réelle.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --regle && python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** La carte la plus étroite reste un calcul de modèle : elle ne dit rien du texte qui déborde ni de la hauteur d'une carte, et elle ne couvre que la présentation par défaut. Aucun seuil de lisibilité n'est déclaré à la place de la constante retirée — le modèle dit ce qu'il mesure, il ne fixe pas une limite de confort.

**Suite.** Prendre la carte la plus étroite comme critère des décisions ouvertes sur les tracés, puis trancher les sept propositions avec les bandes mesurées.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-presentations-contradictions` — Vitrine promet les plus grandes tuiles et en donne de plus petites

*Consignée le 2026-11-02.*

**Constat.** Une fois la matrice imprimée grille par grille, deux faits apparaissent qu'aucun document ne disait : en « Vitrine », toutes les grilles tombent à trois colonnes quel que soit leur dessin déclaré (quatre, trois ou deux), et pour les cinq grilles déclarées à deux colonnes cela veut dire plus de colonnes que par défaut — donc des tuiles plus petites dans la présentation dont la feuille annonce « rythme lent, grandes zones et une idée à la fois ». Second fait, dans l'autre sens : en « Compacte » et « Panorama », `.ai-fraud-steps` repasse à quatre colonnes, les quatre cartes de prose que le lot précédent avait écartées.

**Ce que cela change.** `contradictions_d_ordre` mesure l'intention inscrite dans le nom des présentations — Compacte et Panorama au moins autant de colonnes que par défaut, Vitrine moins — et `--verifier` nomme les cinq grilles à chaque passage réussi, sans faire échouer ; `--presentations` imprime la matrice complète (20 grilles × 4 présentations) avec les contradictions signalées. Rien n'est corrigé : porter le minimum de Vitrine à 410 px supprimerait la troisième colonne, mais aucun navigateur ne mesure cette présentation, et changer une valeur que rien ne vérifie est précisément le geste refusé depuis le 1er novembre 2026.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/journal.md`
- `docs/rd/grilles-dynamiques.toml`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/modele-grilles.py --presentations && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** La matrice est calculée dans le conteneur de chaque présentation, sans chaîne d'ancêtres et sans navigateur : elle dit l'ordre des nombres, pas ce que la page affiche. Aucune de ces valeurs n'est dérivée, et le relevé navigateur ne sait toujours mesurer que la présentation par défaut.

**Suite.** Apprendre au relevé navigateur à mesurer une autre présentation que celle par défaut, puis trancher les cinq contradictions de Vitrine et le retour de `.ai-fraud-steps` à quatre colonnes en Compacte et Panorama.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-presentations-declarees` — Les cinq autres présentations réimposaient des colonnes que personne ne vérifiait

*Consignée le 2026-11-02.*

**Constat.** Le modèle des grilles et le relevé navigateur ne connaissent que la présentation par défaut. Or cinq autres réimposent des colonnes aux grilles déclarées : panorama 260 px, vitrine 340 px, compacte 215 px, lecture une colonne, mosaïque 2 puis 4 colonnes sous condition de largeur — 106 couples grille × présentation, choisis à la main le 18 octobre 2026, dont aucun n'était dérivé ni mesuré. `decouper` conserve un `:is(…)` comme un seul sélecteur : ces règles n'étaient donc rattachées à aucune grille et échappaient à tous les contrôles.

**Ce que cela change.** `presentations_lues` relit les règles portées par `html[data-layout='…']`, et `presentations_declarees` exige qu'une présentation qui touche une grille déclarée porte un régime : `auto-fit` avec son minimum, `fixe` avec ses nombres de colonnes, ou `colonne-unique`. Le régime est confronté à la feuille dans les deux sens — une valeur qui a changé est refusée, un régime qui ne porte plus aucune règle aussi. Cinq entrées du registre remplacent ce qui aurait été 106 lignes. `--presentations` imprime la matrice et dit, à chaque ligne, que la présentation n'est pas mesurée. Effet constaté : en vitrine, toutes les grilles concernées tombent à trois colonnes au conteneur maximal, alors que le registre en déclare quatre, trois ou deux selon les grilles.

**Preuves dans le dépôt :**

- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/modele-grilles.py --presentations && python3 outils/test_modele_grilles.py`

**Limite — ce que cela ne prouve pas.** Aucun de ces minima n'est dérivé : le calcul exigerait la place réelle dans chaque présentation, où `--content` passe de 1 160 à 940, 1 240, 1 380 et 1 480 px, et où la chaîne des ancêtres serait à recalculer. Les présentations restent non mesurées par un navigateur : le relevé ne couvre que la présentation par défaut, et `--presentations` l'écrit à chaque ligne.

**Suite.** Dériver les minima par présentation en commençant par vitrine — 340 px pour toutes les grilles, alors que le registre en déclare quatre, trois ou deux — puis apprendre au relevé navigateur à mesurer une autre présentation que celle par défaut.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `grilles-qualite-tracés-tranches` — Qualité d'abord : quatre tracés corrigés, deux promesses retirées, la règle réunifiée

*Consignée le 2026-11-02.*

**Constat.** Sept propositions de minima restaient ouvertes, et trois grilles portaient un minimum justifié par un dessin qui n'existe nulle part. La consigne reçue — qualité et professionnalisme dans tous les cas — a permis de trancher sur la mesure plutôt que sur un chiffre rond.

**Ce que cela change.** Deux grilles sortent du `auto-fit` et sont déclarées fixes à une colonne : `.learning-code-grid` (jamais plus de 812 px de place ; à 300 px la paire apparaîtrait, disparaîtrait jusqu'à 1 004 px et reviendrait, et ses blocs `white-space:pre` défileraient dans une piste étroite) et `.ai-path-steps` (aucun minimum ne donne un nombre de colonnes monotone, parce que le panneau `flex` lui retire la moitié de sa largeur dès 783 px ; les cinq étapes s'empilent). Deux minima sont adoptés : `.ai-fraud-steps` 270 → 360 px avec 2 colonnes déclarées au lieu de 4 — 270 px montrait trois colonnes dès 958 px, donc la quatrième étape seule, et 260 px aurait donné quatre cartes de 261,7 px de prose ; `.simulateur-chiffres` 380 → 360 px, la paire passant de 823 à 783 px sans changer le haut de la plage. Trois minima restent à 350 px (`.eva-listes-grid`, `.simulateur-duo`, `.ai-balance-grid`) avec un motif réécrit sur la bande exacte : paire de 752 à 760 px, effacée de 761 à 767, revenue dès 768, là où 360 px la repousserait à 788 et la retirerait à une tablette de 768 px. Enfin la règle est réunifiée : `verifier()` confronte la feuille au registre, et `ecarts_de_place` confronte le registre à la règle dans la place réelle, motif à l'appui. Les trois dérogations `piste_jamais_atteinte` disparaissent faute d'objet.

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `docs/rd/formats-affichage.md`
- `docs/rd/grilles-dynamiques.toml`
- `outils/modele-grilles.py`
- `outils/test_modele_grilles.py`
- `ia-societe.html`

**Contrôle qui la maintient :** `python3 outils/modele-grilles.py --verifier && python3 outils/test_modele_grilles.py && python3 outils/modele-grilles.py --releve-json … && node outils/mesurer-grilles.cjs … && python3 outils/rapporter-mesure-grilles.py --controler`

**Limite — ce que cela ne prouve pas.** Aucun de ces quatre tracés n'a été regardé par un œil humain : le modèle et le navigateur comptent des colonnes, ils ne disent pas si une carte de 537 px est agréable à lire ni si cinq étapes empilées valent mieux qu'une rangée impossible. Une carte seule sur la dernière rangée n'est pas toujours évitable — `auto-fit` traverse tous les nombres de colonnes avant d'atteindre le plus grand — et quatre grilles restent dans ce cas, mesurées mais non corrigées : `.ai-metric-grid`, `.ai-forms-grid`, `.learning-level-grid`, `.learning-ecosystem-grid` (4 éléments, 1 160 px de place) et `.home-voice-grid` (3 éléments, deux colonnes de 804 à 1 189 px).

**Suite.** Faire relire les quatre tracés sur les pages réelles, puis décider pour chaque grille à carte orpheline entre un autre nombre de colonnes déclaré et une orpheline assumée avec son motif.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `memoire-index-regenerer-en-dernier` — Une CI rouge qui disait « code 1 » et rien d'autre, reproduite en local

*Consignée le 2026-11-02.*

**Constat.** La PR #259 est tombée sur l'étape « Vérifier la mémoire et le plan d'ÉVA », avec pour seule annotation « Process completed with exit code 1 » — les journaux du job sont illisibles depuis cet atelier. L'échec venait de l'ordre des gestes : l'index de mémoire avait été régénéré, puis une ligne vide de fin de fichier retirée dans `docs/rd/formats-affichage.md`. Un octet de moins dans le corpus, et l'index ne correspondait plus.

**Ce que cela change.** L'étape a été rejouée en local commande par commande, l'échec s'est reproduit immédiatement sur `memoire-eva.py --verifier`, et l'index a été régénéré après la correction de forme (418 entrées, 233 nœuds, 483 arêtes, index de 165 331 octets pour un corpus de 1 577 489, soit 10,5 %). La règle de méthode est écrite au journal : `--regenerer` se lance en dernier, après toute retouche de texte, y compris une fin de fichier.

**Preuves dans le dépôt :**

- `outils/memoire-eva.py`
- `docs/rd/eva/memoire.json`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/memoire-eva.py --verifier && python3 outils/memoire-eva.py --evaluer && python3 outils/verifier-plan-eva.py && python3 outils/test_memoire_eva.py && python3 outils/test_verifier_plan_eva.py`

**Limite — ce que cela ne prouve pas.** Le contrôle attrape l'index périmé, mais la CI ne dit pas pourquoi : son unique annotation est un code de sortie, et les journaux du job restent inaccessibles depuis cet atelier. La reproduction locale est donc le seul moyen d'apprendre la cause — une limite d'outillage, pas de méthode.

**Suite.** Reproduire localement chaque étape qui tombe, plutôt que relancer la CI à l'aveugle, et relancer `--regenerer` en dernier geste de chaque lot qui touche un document.

Initiatives liées : `documentation-rd-eva`, `coherence-textes-publics`, `cartographier-les-lacunes`.

### `ni-mot-coupe-ni-carte-superposee` — Ni mot coupé, ni carte superposée : ce que le visiteur lit entre dans la mesure

*Consignée le 2026-11-02.*

**Constat.** Le contrôle des cadrages mesurait le débordement horizontal et le nombre de colonnes. Il ne regardait pas ce que le visiteur lit : un mot rogné par une zone de découpe, ou deux cartes dessinées l'une sur l'autre, ne changent ni la largeur du document ni le nombre de colonnes. Le site pouvait donc passer vert en perdant du texte.

**Ce que cela change.** Le relevé navigateur compte désormais, à chaque cadrage, les **mots coupés** et les **cartes qui se recouvrent** dans une grille déclarée ; `--controler` refuse les deux, nomme l'élément, la mesure en pixels et l'extrait du mot perdu. Le texte se compte sur les nœuds de texte, jamais sur `scrollHeight` : le 2 novembre 2026, la mesure grossière accusait 51 fois — fonds décoratifs, badges, flèches qui débordent d'un conteneur en `overflow: hidden` — pour **zéro mot réellement perdu**. La version précise garde la promesse et ne dénonce pas un dessin qui la tient. Résultat sur les 480 combinaisons : **0 mot coupé, 0 chevauchement**. La garde est éprouvée dans les deux sens sur une copie jetable : `max-height: 40px` avec `overflow: hidden` sur `.home-action-card` fait refuser **8 mots coupés** (« article.home-action-card coupe un mot de 303,8 px »), et `top: -70px` sur une carte sur deux de `.home-action-grid` fait refuser **2 chevauchements** de 368,39 × 32,75 px. Un relevé d'avant ce contrôle est refusé : les deux clés absentes valent « non mesuré », pas accord. Ces deux mutations ne sont plus une preuve manuelle : `outils/test_mutations_cadrages.py` les rejoue seul sur une copie jetable servie par un port libre, deux cadrages par cas, et exige que la copie **intacte** passe — sans quoi un contrôle qui refuserait tout paraîtrait infaillible. Trois cas, 13 s, code 2 sans navigateur.

**Preuves dans le dépôt :**

- `outils/mesurer-cadrages.cjs`
- `outils/cadrages.py`
- `outils/test_cadrages.py`
- `outils/test_mutations_cadrages.py`
- `docs/rd/cadrages.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/cadrages.py --releve-json /tmp/plan.json && node outils/mesurer-cadrages.cjs /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --controler /tmp/plan.json /tmp/rapport.json && python3 outils/test_cadrages.py && python3 outils/test_mutations_cadrages.py`

**Limite — ce que cela ne prouve pas.** Le contrôle ne dit rien de la hauteur totale de la page, du contraste, ni de la lisibilité d'une carte étroite — une carte peut rester lisible à 300 px et devenir illisible à 260. Il ne voit les chevauchements qu'entre enfants directs d'une grille déclarée : une superposition entre deux sections, ou avec un élément en position fixe, lui échappe. Il ne mesure que le visible à l'instant du relevé : un mot coupé qui n'apparaît qu'au survol ou dans un panneau ouvert n'est pas vu. Coût : 275 s pour 480 combinaisons.

**Suite.** Confronter la hauteur des blocs à une grille typographique et le contraste à un seuil mesuré.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `rangees-incompletes-chiffrees` — Les rangées incomplètes passent du ressenti au chiffre

*Consignée le 2026-11-02.*

**Constat.** Les cinq grilles à carte orpheline étaient connues par leur nom, pas par leur ampleur. Nul ne savait dans quels cadrages le défaut apparaît, ni combien de place il laisse vide : à 100 % sur un téléphone une rangée incomplète se voit à peine, à 75 % sur 1 440 px elle peut vider un tiers de la page.

**Ce que cela change.** `cadrages.py --orphelins` lit le relevé navigateur et nomme, page par grille, le nombre de cadrages où la dernière rangée laisse plus de 0,5 px libres — le même seuil que le débordement, pour la même raison. Le relevé navigateur compte désormais, par grille, les cartes, les rangées, les cartes de la dernière rangée et la place qui reste, gouttières déduites. **16 couples page/grille** sont concernés : le pire est `apprendre.html · .learning-catalogue-grid` (35 cadrages, **1 176,50 px** libres en « Compacte » à 75 % sur 1 440 px, une carte sur six colonnes), suivi de `ia-societe.html · .ai-fraud-lesson-list` et `liens-utiles.html · .link-grid` (35 cadrages, 1 048,19 px chacun). Le nombre est passé de 13 à 16 le 3 novembre 2026, quand le contrôle a cessé de ne visiter que quatre pages. Le diagnostic ne refuse rien : il chiffre, et l'étape de CI l'imprime en annotation à chaque passage. Une grille dont la rangée n'a pas été relevée est nommée au lieu d'être passée sous silence.

**Preuves dans le dépôt :**

- `outils/cadrages.py`
- `outils/mesurer-cadrages.cjs`
- `outils/test_cadrages.py`
- `docs/rd/cadrages.toml`
- `.github/workflows/verification.yml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/cadrages.py --releve-json /tmp/plan.json && node outils/mesurer-cadrages.cjs /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --controler /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --orphelins /tmp/plan.json /tmp/rapport.json && python3 outils/test_cadrages.py`

**Limite — ce que cela ne prouve pas.** Le diagnostic mesure un vide géométrique, pas une gêne : une rangée incomplète peut être le dessin voulu, et une rangée pleine peut rester laide. Il ne voit que les enfants directs d'une grille déclarée, à l'instant du relevé, et ne regardait que le **premier exemplaire** d'un sélecteur qui en nomme plusieurs — limite levée le 3 novembre 2026 par `contraste-et-pages-oubliees`, qui relève chaque exemplaire et applique la capacité aux grilles qui replient. La décision de corriger reste humaine et n'est pas prise : aucune règle n'a été changée.

**Suite.** Trancher, grille par grille, entre assumer la rangée incomplète et changer le dessin — sans ajouter de palier, et en re-mesurant après chaque décision.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`, `poids-et-sobriete-numerique`.

### `contraste-et-pages-oubliees` — Toutes les pages, chaque exemplaire, et ce qu'on peut y lire : contraste mesuré

*Consignée le 2026-11-03.*

**Constat.** Trois angles morts se répondaient. Le contrôle ne visitait que quatre pages : `404`, `anglais-aventure`, `confidentialite`, `documents`, `eva`, `liens-utiles`, `localisation`, `nous-contacter` et `transparence` n'étaient confrontées à aucun cadrage, et le registre l'écrivait noir sur blanc. Il ne mesurait ensuite qu'**un exemplaire** par sélecteur, alors qu'un même sélecteur nomme plusieurs grilles dans une page — `liens-utiles.html` en porte sept, `transparence.html` deux — et que le registre déclarait déjà des listes de tailles possibles (`items = [1, …, 7]`) : la preuve était écrite, le banc ne la lisait pas. Enfin il ne mesurait que la géométrie : une page peut tenir exactement dans la fenêtre et afficher un texte que personne ne lit.

**Ce que cela change.** Les pages sont lues sur le disque (`pages_publiees`) : les **13 pages publiées** entrent dans le plan, les huit qui portent une grille déclarée dans les six présentations, les cinq autres dans la présentation par défaut. **1 060 combinaisons**, et **chaque exemplaire** d'une grille est relevé à part (plafond de 12, nommé quand il est atteint). Le plan annonce une **capacité**, le contrôle applique à chaque exemplaire le nombre de cartes réellement lu — et seulement quand la grille **replie** ses pistes (`auto-fit`) : un `repeat(4, …)` garde quatre colonnes avec une seule carte. Le relevé calcule en plus le **contraste WCAG** de chaque texte sur fond uni ; `cadrages.py` décide seul du seuil (4,5:1, ou 3:1 à partir de 24 px, ou 18,66 px en gras) et refuse en nommant le rapport, le seuil, la taille et l'extrait. Le décoratif déclaré (`aria-hidden`) et le texte posé sur une image sont écartés **et nommés** par `--ecartes`. Résultat : **1 060 cadrages mesurés, 0 débordement, 0 mot coupé, 0 chevauchement, 0 écart de colonnes, 0 refus de contraste** sur **375 520 textes** posés sur un fond uni ; 27 700 textes sur fond d'image et 3 460 textes décoratifs sont hors de portée et comptés. Cinq fautes de la sonde ont été trouvées et corrigées avant de conclure : `font-size: 0` jugé illisible, `script`/`style` jugés comme du texte, décor confondu avec le contenu, texte réservé aux lecteurs d'écran compté comme coupé (**160** faux refus à 1 px près), et exemplaire unique supposé (**44** faux écarts au total, 14 puis 30).

**Preuves dans le dépôt :**

- `outils/mesurer-cadrages.cjs`
- `outils/cadrages.py`
- `outils/test_cadrages.py`
- `docs/rd/cadrages.toml`
- `.github/workflows/verification.yml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/cadrages.py --releve-json /tmp/plan.json && node outils/mesurer-cadrages.cjs /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --controler /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --ecartes /tmp/rapport.json && python3 outils/test_cadrages.py`

**Limite — ce que cela ne prouve pas.** Le contraste n'est mesuré que sur un fond de couleur unie : 27 700 textes posés sur une image sont comptés, pas mesurés, et les états de survol, de focus ou révélés par script ne le sont pas non plus. Le seuil de 3:1 pour un grand texte est celui de WCAG 2.2 AA ; le RGAA 5, aligné dessus, n'est pas encore publié. Douze exemplaires au plus par sélecteur sont inspectés. La matrice statique (`modele-grilles.py --presentations`) borne, elle, son calcul par le plus grand nombre de cartes déclaré : c'est un outil de conception, pas le contrôle, et les deux nombres peuvent différer sans que l'un mente. Rien de tout cela ne remplace une relecture humaine.

**Suite.** Étendre la mesure aux états interactifs et aux fonds en image, en disant ce que la méthode coûte — la capture d'écran a été chiffrée à 690 ms par élément et n'a pas été retenue.

Initiatives liées : `optimisation-du-site`, `ecouter-la-page`, `coherence-textes-publics`.

### `un-anneau-de-focus-se-mesure-comme-un-texte` — Un anneau de focus se mesure : quarante liens invisibles au clavier

*Consignée le 2026-11-03.*

**Constat.** Le contraste du texte était mesuré cadrage par cadrage depuis la veille ; l'indicateur de focus ne l'était pas. Or une page peut passer tous les contrôles de lisibilité et rester impraticable au clavier : si l'anneau de focus a la couleur du fond, la personne qui avance à la touche Tab ne sait plus où elle est. Le dépôt mesurait le focus **non masqué** (WCAG 2.2, 2.4.11) — l'élément n'est pas caché derrière un bandeau — jamais le focus **visible** (2.4.7) ni le contraste de son indicateur (1.4.11).

**Ce que cela change.** `outils/mesurer-focus.cjs` presse réellement la touche Tab — `element.focus()` ne déclenche pas `:focus-visible` de façon fiable, et juger un style qui ne s'applique pas serait une faute de sonde déguisée en conformité. Le repos d'un élément n'est **jamais** obtenu en le défocalisant : la touche Tab suivante le relâche d'elle-même, et son apparence à ce moment-là sert de référence — une première version qui défocalisait a échoué en intégration continue sur `documents.html`, et le garde a refusé de conclure plutôt que de rendre un chiffre faux dans le sens rassurant. Pour chaque élément atteint, il relève ce qui change (contour, ombre, fond, bordure, texte), la couleur de l'indicateur, le **fond réellement vu** derrière lui — les couches sont composées du bas vers le haut — et le rapport WCAG. `outils/focus.py` pose le seuil : **3:1** (WCAG 2.2 AA, 1.4.11), **3,0:1 passe, 2,99:1 est refusé**. Premier passage : **40 liens sous le seuil**, tous sur la surface marine de `.creator-note`, où le bleu du site donne **1,76:1**. Corrigé par le jeton `--focus-ring` (bleu par défaut, blanc sur les cinq surfaces sombres) plutôt que par un `outline-color` répété par composant. Résultat : **26 relevés, 2 621 éléments portés au focus, 2 497 indicateurs jugés, 0 sous le seuil, 0 sans indicateur**, 124 sur fond d'image comptés à part, 0 relevé arrêté au plafond, en 38 s.

**Preuves dans le dépôt :**

- `outils/mesurer-focus.cjs`
- `outils/focus.py`
- `outils/test_focus.py`
- `outils/test_mutations_focus.py`
- `assets/css/site.css`
- `docs/rd/formats-affichage.md`
- `docs/rd/cadrages.toml`
- `.github/workflows/verification.yml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/focus.py --plan /tmp/focus-plan.json && node outils/mesurer-focus.cjs /tmp/focus-plan.json /tmp/focus-rapport.json && python3 outils/focus.py --controler /tmp/focus-plan.json /tmp/focus-rapport.json && python3 outils/test_focus.py && python3 outils/test_mutations_focus.py`

**Limite — ce que cela ne prouve pas.** Deux largeurs (390 et 1 440 px) : un anneau de focus ne dépend pas de la place, mais deux largeurs ne prouvent pas l'absence de cas propres aux intermédiaires. Les états de survol, de focus programmatique et de focus dans une iframe ne sont pas mesurés ; 124 éléments posés sur une image restent hors de portée et sont comptés. La traversée s'arrête au premier élément déjà vu et dit si elle a buté sur le plafond, pas ce qu'elle n'a pas atteint. Le seuil de 3:1 est celui de WCAG 2.2 AA ; le RGAA 5, aligné dessus, n'est pas encore publié. Enfin, un indicateur conforme à 3:1 peut rester peu visible sur un écran de téléphone en plein soleil : la mesure donne un chiffre, elle ne remplace pas une traversée au clavier par une personne.

**Suite.** Mesurer les états intermédiaires (768 px) et les éléments révélés par script — panneaux ouverts, menus déployés — en disant d'abord combien d'éléments cela ajoute et ce que la mesure coûte.

Initiatives liées : `ecouter-la-page`, `optimisation-du-site`, `coherence-textes-publics`.

### `un-degrade-est-une-plage-de-contraste` — Un texte sur un dégradé n'est pas un texte sans fond : la plage a un pire point, sous le texte

*Consignée le 2026-11-03.*

**Constat.** 27 700 textes étaient posés sur un « fond d'image » et **comptés, jamais jugés** : la méthode ne lisait que des couleurs unies, et un dégradé n'en est pas une. Le classement était pourtant faux dès le départ — le site ne pose aucune image en fond de texte, il pose des dégradés : bandeaux, panneaux d'appel, héros, cartes teintées. Un fond qu'on ne sait pas lire n'est pas un fond conforme, mais ce n'était pas une raison pour le déclarer illisible : c'était une raison de le lire.

**Ce que cela change.** Le relevé lit les **arrêts** de chaque couche — Chromium les normalise en `rgb(…)`, la lecture est donc exacte — et retient la **boîte** de la couche. `cadrages.py` projette la boîte du texte sur l'axe du dégradé, n'échantillonne que la **portion réellement sous le texte** (neuf points régulièrement espacés, plus chaque arrêt qui y tombe), compose les couches avec leurs transparences sur le fond opaque le plus proche et retient le **pire** rapport, nommé avec son point : « small contraste 4.444:1 sur un dégradé, seuil 4.5:1 pour 12 px — pire point rgb(237, 242, 250) ». Trois fautes corrigées en chemin. La remontée s'arrête au premier fond **opaque** (un bouton plein sur un bandeau dégradé était jugé contre le bandeau qu'il recouvre : 24 faux refus à 1,06:1). Le classement « image » tombe à **0**. Et la découpe des couches, faite d'abord sur une expression régulière, confondait la virgule entre deux **arrêts** et celle entre deux **couches** : chaque arrêt devenait un calque, la plage portait sur des aplats qui n'existent nulle part. La découpe se fait maintenant sur la **profondeur des parenthèses**, et un banc la rejoue. Résultat mesuré sur 1 060 cadrages : **385 810** textes sur fond uni, **17 500** sur dégradé, pire rapport **4,782:1**, aucun refus. La géométrie resserre le majorant — 16 515 verdicts plus permissifs, 985 identiques, **aucun** plus sévère. Avec l'ancienne valeur du jeton `--muted` (`#647086`), le même relevé refuserait **732 textes** sur **cinq** sélecteurs (pire : 4,444:1) : assombri à `#5f6b81`, le pire remonte à 4,782:1 et **0 refus** subsiste.

**Preuves dans le dépôt :**

- `outils/mesurer-cadrages.cjs`
- `outils/cadrages.py`
- `outils/test_cadrages.py`
- `outils/test_contraste-degrade.py`
- `assets/css/site.css`
- `docs/rd/formats-affichage.md`
- `docs/rd/cadrages.toml`
- `docs/rd/inventaire-couleurs-jetons.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `MRSC_BROWSER_NODE_MODULES=… node outils/mesurer-cadrages.cjs /tmp/plan.json /tmp/rapport.json && python3 outils/cadrages.py --controler /tmp/plan.json /tmp/rapport.json && python3 outils/test_cadrages.py && MRSC_BROWSER_NODE_MODULES=… python3 outils/test_contraste-degrade.py`

**Limite — ce que cela ne prouve pas.** La mesure suit la géométrie du dégradé, pas celle du glyphe : la zone est celle de la boîte du texte, ligne à ligne non. Un dégradé **radial** n'est situé que si son centre est écrit en pourcentage et son rayon en pixels ; sinon la zone vaut la plage entière, majorant assumé et non silence. Une image `url(...)`, un `conic-gradient`, un `repeating-*` ou une `color-mix()` restent comptés et nommés, jamais jugés (le site n'en pose aucun). L'interpolation suivie est celle de sRGB ; la boîte du dégradé est prise au `border-box`, qu'une bordure épaisse décalerait. Le banc couvre un dégradé linéaire à arrêts en pourcentage et un halo circulaire à arrêt en pixels ; les formes `ellipse`, les tailles en mots-clés et les arrêts radiaux en pourcentage retombent sur la plage entière, sans cas qui le chiffre. La capture de pixels, qui lèverait la limite de géométrie, a été chiffrée à 690 ms par élément : hors budget pour 17 500 textes.

**Suite.** Chiffrer ce que coûte l'absence de zone pour les formes `ellipse` et les arrêts radiaux en pourcentage — combien de textes sont jugés contre une plage qu'ils ne voient pas — puis descendre à la ligne de texte plutôt qu'à la boîte.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`, `ecouter-la-page`.

### `un-yaml-casse-n-etait-pas-une-erreur` — Un workflow illisible n'était pas une erreur : c'était un silence, et il ressemblait à un succès

*Consignée le 2026-11-03.*

**Constat.** Un nom d'étape écrit « Confronter chaque cadrage personnalisé : géométrie, mots, cartes et contraste » a suffi. Dans un scalaire YAML non cité, « : » suivi d'une espace ouvre une table : le fichier n'était plus lisible. GitHub a répondu « This run likely failed because of a workflow file issue » et n'a lancé **aucun** job — ni `qualite`, ni `graphismes`. Pendant ce temps, rien dans le dépôt ne lisait les workflows : un contrôle absent ne pouvait pas échouer, donc tout était vert. C'est la forme la plus dangereuse du défaut, celle qui ressemble à une réussite.

**Ce que cela change.** `outils/verifier-workflows.py` lit chaque fichier de `.github/workflows/` avec un vrai analyseur YAML, puis vérifie la forme attendue : clé `jobs` non vide, `runs-on` par job, `name` et exactement un de `run`/`uses` par étape. Sans analyseur disponible, il sort en **code 2** en le disant — jamais en code 0 comme si les six fichiers avaient été lus. Son banc, `outils/test_verifier_workflows.py`, plante la faute exacte du 3 novembre dans une copie jetable et **huit** cas au total, dont le refus « aucun workflow », qui empêche un dossier vide de passer pour un dépôt vérifié. L'étape est entrante dans le job `qualite`, avant les autres contrôles : un workflow illisible rend les suivants inutiles. Deux étapes du job `graphismes` n'avaient pas de nom — elles en ont un, sans quoi la règle n'aurait pas pu être tenue.

**Preuves dans le dépôt :**

- `outils/verifier-workflows.py`
- `outils/test_verifier_workflows.py`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/test_verifier_workflows.py && python3 outils/verifier-workflows.py`

**Limite — ce que cela ne prouve pas.** Le contrôle juge la **forme**, pas le sens : un workflow lisible peut appeler une action obsolète, demander des droits excessifs ou lancer un banc qui ne mesure rien. Il ne remplace pas une exécution — il garantit seulement que GitHub peut démarrer les jobs. Il exige PyYAML : la CI l'installe explicitement dans l'étape, et hors CI l'absence du module est un refus, pas un silence. Le nom obligatoire par étape est une règle du dépôt, pas de GitHub : elle coûte deux lignes et rend les annotations d'échec lisibles.

**Suite.** Vérifier la validité des workflows dans les autres dépôts du projet, et étendre la garde aux déclencheurs (`on:`) et aux versions d'actions épinglées, que `verifier-securite.py` couvre en partie.

Initiatives liées : `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `un-majorant-qu-on-ne-chiffre-pas-se-lit-comme-une-mesure` — Un majorant radial cesse d'être tu : 600 textes jugés sans être situés, et aucun verdict qui en dépende

*Consignée le 2026-11-04.*

**Constat.** Depuis le 3 novembre 2026, les limites du registre disaient qu'un dégradé **radial** n'est situé que si son centre est écrit en pourcentage et son rayon en pixels — sinon la zone vaut la plage entière. C'était un majorant assumé, écrit avec honnêteté, et **jamais chiffré**. Un majorant qu'on ne chiffre pas se lit comme une mesure : personne ne savait s'il touchait trois textes ou trois mille, ni s'il faisait refuser quelqu'un.

**Ce que cela change.** Le relevé dit maintenant, couche par couche, si la zone est située et sinon **pourquoi** ; il compte les textes concernés sur **tous** les textes mesurés, et non sur l'échantillon plafonné joint au rapport ; `cadrages.py --radiaux` publie le compte, la répartition des motifs et, sur l'échantillon, combien de **verdicts** tiennent au majorant seul. Un rapport d'avant ce chiffrage est refusé (code 2) plutôt que lu comme zéro. Le banc a ensuite appris, en sortant rouge, que **Chromium n'écrit pas `at 50% 50%`** — c'est le centre par défaut du CSS : ces halos étaient comptés « centre absent » alors que leur centre est connu. Corrigé, et le motif `centre-absent` a disparu. Résultat mesuré sur 1 060 cadrages : **17 500** textes sur un dégradé, dont **6 400** sur un radial ; **600** jugés contre une plage qu'ils ne voient pas, tous par absence de rayon en pixels ; **600** portent un halo au centre implicite, situés depuis la correction. Sur l'échantillon joint, les 600 voient leur pire rapport changer si l'on retire la couche ambiguë — tous de plus d'un point, le pire de **3,267** points (`span.ai-node`, 12,367:1 avec la couche, 15,634:1 sans) — mais **aucun verdict ne tient au majorant** : la ligne « verdicts en jeu » n'apparaît que s'il y en a, et elle n'est pas apparue.

**Preuves dans le dépôt :**

- `outils/mesurer-cadrages.cjs`
- `outils/cadrages.py`
- `outils/test_cadrages.py`
- `outils/test_contraste-degrade.py`
- `.github/workflows/verification.yml`
- `docs/rd/cadrages.toml`
- `docs/rd/formats-affichage.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/test_cadrages.py && python3 outils/cadrages.py --radiaux RAPPORT.json`

**Limite — ce que cela ne prouve pas.** Le chiffrage mesure un **écart** entre deux bornes, pas la vraie zone : celle d'un halo à arrêt en pourcentage reste entre les deux, et le diagnostic ne refuse ni ne corrige rien. Les formes `ellipse`, les tailles en mots-clés et les centres écrits en pixels retombent encore sur la plage entière — le site n'en pose pas aujourd'hui (aucun `centre-non-lu` relevé), mais le cas n'est pas chiffré séparément. Le croisement « non situé et centre implicite » n'est pas compté : les deux nombres sont indépendants et ne disent pas qu'il s'agit des mêmes textes.

**Suite.** Laisser la géométrie en l'état tant qu'aucun refus n'en dépend ; le jour où un refus en dépendrait, `ellipse` et le rayon en pourcentage deviendront le sujet — et « verdicts en jeu » le dira avant qu'on le suppose.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `un-vide-assume-porte-son-motif` — Un vide assumé porte son motif écrit — et un vide sans motif n'est pas assumé

*Consignée le 2026-11-04.*

**Constat.** Seize couples page/grille laissent un vide dans leur dernière rangée, et **sept de ces vides étaient invisibles** : l'annotation de CI est plafonnée à douze lignes, donc neuf couples s'y montraient. Un diagnostic qui n'imprime qu'une partie de sa liste ne vaut pas mieux qu'un diagnostic muet — celui qui décide croit avoir tout vu.

**Ce que cela change.** Trois décisions du 4 novembre 2026, prises par une personne sur une planche visuelle, et **rendues exécutoires**. **A2** : le vide reste, et son motif s'écrit dans `docs/rd/cadrages.toml` (`[rangees.motifs]`), à côté de son chiffre ; `--orphelins` lit ces motifs et imprime `SANS MOTIF ÉCRIT` pour tout vide qui n'en a pas — une dérogation en blanc n'est plus comptée comme assumée. **Les seize motifs sont écrits et chiffrés** (le plus fort : 85 fiches en six colonnes, 1 176,50 px, arithmétique et non réglable). Les sept derniers ont exigé deux corrections du diagnostic lui-même : les noms manquants tombaient après le plafond de l'annotation, puis sortaient sans leur chiffre — un motif écrit sans son nombre s'écrit de mémoire. Chaque vide sans motif sort désormais sur sa propre ligne avec ses cadrages, son vide maximal et son cadrage, et la liste entière part dans le **résumé d'étape**, qui n'a pas ce plafond. L'écriture a révélé que cinq des sept ont la même forme arithmétique et que deux tiennent à un écart entre le registre et la cascade (`.document-grid` 2 déclarées → 3 reçues, `.ai-metric-grid` 4 → 3). **B1** : le glyphe ✦ de « Les Mondes » reste à 2,66:1 — décoratif déclaré (`aria-hidden`), hors du champ de WCAG 1.4.11 — et un cas de `test_cadrages.py` refuse la suite si la déclaration disparaît ou si la couleur change : la décision a une condition de révision qui se vérifie. **C1** : les quatre écarts de colonnes inférieurs au pixel restent comptés, parce qu'absorber un écart le rendrait indistinguable d'un écart absent.

**Preuves dans le dépôt :**

- `docs/rd/cadrages.toml`
- `outils/cadrages.py`
- `outils/test_cadrages.py`
- `.github/workflows/verification.yml`
- `docs/rd/formats-affichage.md`
- `docs/rd/journal.md`
- `outils/planches-rd.py`

**Contrôle qui la maintient :** `python3 outils/cadrages.py --orphelins /tmp/plan.json /tmp/rapport.json && python3 outils/test_cadrages.py`

**Limite — ce que cela ne prouve pas.** Les seize motifs décrivent ce que la mesure permet de dire : le nombre de cartes vient du registre des grilles, le nombre de colonnes du relevé. Pour `.link-grid`, qui déclare de 1 à 7 liens, le motif couvre la plage entière et pas un cas. Deux couples portent un motif qui pointe un **désaccord** entre registre et cascade plutôt qu'un choix de dessin : c'est un fait relevé, pas une justification — si la cascade changeait, ces deux motifs seraient à réécrire. Les motifs s'appuient sur le nombre de cartes du registre des grilles ; pour `.link-grid`, qui déclare de 1 à 7 liens, le motif couvre la plage entière et pas un cas. Pour B1, la décision ne tient que si le glyphe reste sans signification : le contrôle vérifie `aria-hidden`, pas l'intention — un futur lot qui lui donnerait un sens devrait relire l'entrée. Pour C1, quatre divergences font quatre lignes de bruit par rapport ; au-delà de six, la décision sera réexaminée.

**Suite.** Écrire les sept motifs restants sur la liste entière du résumé d'étape, puis vérifier que l'annotation et le résumé ne divergent jamais : deux listes qui se contredisent valent moins qu'une seule.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `une-planche-qui-repond-lit-le-registre` — Une planche qui répond lit le registre — sinon l'image et le contrôle finissent par se contredire

*Consignée le 2026-11-04.*

**Constat.** Le 4 novembre 2026, les trois planches déposées au Drive ont été rouvertes pour la personne responsable, et la question est revenue : les trois cas semblaient être les mêmes demandes. Elle avait raison, et ce n'était pas une question de contenu : **A2, B1 et C1 étaient tranchées**, écrites dans le registre, appliquées par le code, vertes en CI. C'était la pièce qui mentait — `Planche-3-decisions-en-attente.png` annonce « Trois décisions qui t'attendent — rien n'est tranché ici » —, et une image dans un dossier de preuves qui pose une question déjà répondue fait croire qu'on redemande.

**Ce que cela change.** Une quatrième planche, **`Planche-4-les-trois-reponses.png`**, reprend les trois cas avec leur réponse, ce que le code en fait et la condition qui les réviserait. Elle ne recopie rien : `planches-rd.py` **lit** `docs/rd/cadrages.toml` — les seize motifs, le sélecteur, la couleur et le rapport du glyphe, la liste et le seuil des écarts — au lieu de les écrire en dur. Un verdict retiré du registre la fait basculer en « EN ATTENTE » ; une décision sans condition de révision est nommée « RESTE OUVERT, faute de condition de révision » ; un registre illisible ne produit aucune planche et sort en code 2 plutôt que d'inventer une réponse. La planche 3 reste **telle qu'elle a été montrée**, et ses empreintes comme celles des planches 1 et 2 sont **inchangées** (`e409eb67…`, `dbe2228…`, `5518357…`) : une pièce datée ne se réécrit pas après coup, elle reçoit sa réponse à côté. La lecture a révélé une asymétrie : B1 et C1 portaient une `condition_de_revision` écrite, **A2 non** — elle a été écrite dans `[rangees]` comme conséquence mécanique (un motif vaut pour un nombre de cartes et un nombre de colonnes mesurés), pas comme une décision nouvelle.

**Preuves dans le dépôt :**

- `outils/planches-rd.py`
- `docs/rd/cadrages.toml`
- `docs/rd/journal.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/planches-rd.py --sortie /tmp/planches && md5sum /tmp/planches/*.png && python3 outils/test_cadrages.py`

**Limite — ce que cela ne prouve pas.** La planche des réponses ne peut pas tourner en CI : elle exige Pillow et les polices DejaVu, absents de l'image de vérification, et elle reste donc `hors-portee` dans l'inventaire. Sa reproductibilité est vérifiée à la main, deux exécutions donnant la même empreinte, et ses nombres viennent du registre — mais rien n'empêche mécaniquement un futur lot de recopier une valeur en dur dans le dessin. Elle ne juge pas non plus la qualité de la décision : elle en montre l'état.

**Suite.** Faire lire au dessin la liste nominative des seize motifs plutôt que leur seul nombre, pour qu'un couple ajouté au registre apparaisse sur la planche sans retoucher le code.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `cinq-domaines-points-entree` — Cinq domaines sans point d’entrée reçoivent leur première fiche

*Consignée le 2026-11-05.*

**Constat.** Le lot précédent avait servi le domaine le mieux planifié, pas les plus minces : géographie, histoire, citoyenneté et santé comptaient quatre fiches chacune, les démarches deux, et aucune de ces fiches n’ouvrait les thèmes qui manquaient — projection cartographique, cote d’archive, lecture d’un sondage, prévention des chutes à domicile, acte d’état civil. Un domaine qui n’a pas de point d’entrée n’est pas servi, quel que soit son compteur.

**Ce que cela change.** Cinq fiches ont été rédigées, une par domaine, chacune avec une situation concrète, une démarche en six ou sept gestes, un exercice corrigé, une analogie et sa limite, une source institutionnelle précise ouverte le 5 novembre 2026 et une note de statut datée : lire une projection et savoir ce qu’elle déforme ; décomposer une cote d’archive avant de commander ; vérifier les huit mentions obligatoires d’un sondage avant de retenir le chiffre ; aménager un logement pour limiter les chutes sans se substituer au médecin traitant ; demander un acte de naissance à la bonne mairie, dans la bonne forme. Cinq sujets du référentiel sont créés en `partiel` et nomment leur fiche ; le catalogue passe de 99 à 104 fiches, dont 26 du corpus initial et 78 prototypes. Le registre des grilles suit dans le même changement, et le motif de rangée incomplète du catalogue est réécrit avec le chiffre du relevé de CI — 941,20 px sur 29 cadrages, au cadrage « Compacte » à 75 % sur 1 440 px avec six colonnes — après qu’une déduction de 284,04 px, écrite avant la mesure, s’est révélée fausse de cadrage.

**Preuves dans le dépôt :**

- `docs/apprentissage/catalogue.toml`
- `docs/apprentissage/referentiel.toml`
- `docs/apprentissage/audit-automatique.md`
- `docs/rd/carte-lacunes.md`
- `docs/rd/grilles-dynamiques.toml`
- `docs/rd/cadrages.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/auditer-prototypes.py --verifier && python3 outils/construire-carte-lacunes.py --verifier && python3 outils/modele-grilles.py --verifier && python3 outils/test_cadrages.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-integration.py`

**Limite — ce que cela ne prouve pas.** Une fiche ouvre un point d’entrée, elle ne couvre pas un domaine : cinq domaines restent à quatre ou cinq fiches sur des cibles de plusieurs dizaines. Les sources ont été lues le 5 novembre 2026 et peuvent changer — résolution onusienne, loi, recommandation de prévention. Aucune relecture humaine n’est consignée, et la fiche sur les chutes dit explicitement qu’elle ne pose aucun diagnostic. Le chiffre du motif vient du relevé de CI du 5 novembre 2026 ; une déduction antérieure l’avait manqué de cadrage, et le banc lit désormais le total dans le catalogue au lieu de recopier une mesure. Le classement du plus grand vide (1 136,16 px) reste celui de ce relevé : un catalogue qui bouge le déplacera.

**Suite.** Lire l’annotation de cadrages de la CI, y remplacer la déduction par la mesure et le classement par le relevé, puis ouvrir un lot sur les domaines encore à quatre fiches en commençant par les arts et les langues.

Initiatives liées : `cartographier-les-lacunes`, `veille-savoirs-evolutifs`, `coherence-textes-publics`.

### `onze-champs-iscdf-ouverts` — Onze champs ISCED-F ouverts : le domaine le mieux planifié était le plus vide

*Consignée le 2026-11-05.*

**Constat.** Le domaine « études supérieures, spécialités et recherche » comptait quatre fiches, et ses onze sujets ISCED-F (`iscdf-00-generique` à `iscdf-10-services`) en comptaient zéro, tous marqués `a-creer`. Le plan de travail lui alloue pourtant 75 fiches et l’objectif de 1 000 entrées le décrivait comme la porte des études supérieures. Les domaines les plus minces en nombre — santé, méthodes, démarches, deux fiches chacun — attiraient l’œil ; le trou le plus large était ailleurs : un domaine qui existait, avec sa carte complète, et aucun contenu derrière ses onze entrées déclarées.

**Ce que cela change.** Onze fiches ont été rédigées, une par champ ISCED-F, chacune prolongée par une situation concrète et un geste vérifiable : lire une fiche RNCP et repérer certificateur, niveau et période d’enregistrement ; se tester au lieu de relire ; relier les métiers d’un générique de film aux choix visibles ; vérifier un chiffre public par son périmètre, son unité et son producteur ; lire un devis de travaux ligne par ligne ; convertir un cumul de pluie en litres ; préparer une sauvegarde que l’on sait restaurer ; distinguer R et U sur une fiche d’isolation ; séparer AOP, IGP, STG et Label rouge ; décrire un dépistage organisé sans en faire une ordonnance ; préparer un trajet entre horaires théoriques et temps réel. Chaque fiche déclare une source institutionnelle précise, ouverte le 5 novembre 2026, et une note de statut datée ; les onze sujets du référentiel passent de `a-creer` à `partiel`, avec leur fiche nommée. Le catalogue passe de 85 à 96 fiches et de 59 à 70 prototypes. La page `objectif-1000.md`, la carte des lacunes, l’audit automatique, la file de relecture et les paquets sont régénérés depuis les sources, jamais recopiés. Le registre des grilles déclarait 85 cartes pour `.learning-catalogue-grid` : la capacité suit désormais le catalogue, et le motif de rangée incomplète a été réécrit avec le chiffre mesuré par la CI — 1 136,16 px sur 9 cadrages, contre 1 176,50 px auparavant, parce que 96 = 19 × 5 + 1 ne laisse pas le vide au même cadrage.

**Preuves dans le dépôt :**

- `docs/apprentissage/catalogue.toml`
- `docs/apprentissage/referentiel.toml`
- `docs/apprentissage/audit-automatique.md`
- `docs/rd/carte-lacunes.md`
- `apprendre.html`
- `docs/rd/journal.md`
- `outils/test_mutations_integration.py`

**Contrôle qui la maintient :** `python3 outils/auditer-prototypes.py --verifier && python3 outils/construire-carte-lacunes.py --verifier && python3 outils/modele-grilles.py --verifier && python3 outils/test_cadrages.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-integration.py && python3 outils/test_mutations_integration.py`

**Limite — ce que cela ne prouve pas.** Une fiche par champ ISCED-F ouvre un point d’entrée, elle ne couvre pas une discipline : les onze sujets restent `partiel`, et le domaine garde 71 fiches d’écart sur sa cible de 75. Les sources ont été lues le 5 novembre 2026 et peuvent changer — cahiers des charges, programmes, recommandations de dépistage. Aucune relecture spécialisée n’a eu lieu, et les fiches de santé, de droit de la consommation et de sécurité informatique gardent un statut de prototype explicite. La page du portail EESR a répondu 503 deux fois : elle n’est citée nulle part et le sujet 00 s’appuie sur le vademecum de France Compétences. Les trois domaines les plus minces en nombre de fiches n’ont pas été servis par ce lot : le vide le plus large n’était pas le plus visible.

**Suite.** Ouvrir un deuxième lot par domaine mince plutôt que par champ disciplinaire, en commençant par santé, méthodes et démarches ; vérifier au passage si le nombre d’entrées par champ ISCED-F mérite un quota propre dans `plan-1000.toml`.

Initiatives liées : `cartographier-les-lacunes`, `veille-savoirs-evolutifs`, `coherence-textes-publics`.

### `un-choix-nest-pas-un-defaut-recalculable` — Un choix explicite n'est pas un défaut recalculable — le mode réduit sautait au clic dans le menu

*Consignée le 2026-11-05.*

**Constat.** Retour d’usage : en vue ordinateur, le mode réduit sautait au clic sur un élément du menu. Mesuré en Chromium headless sur l'aperçu local : à 1 440 × 900, l'en-tête passe de 198 px à 49 px quand la personne clique « Réduire », reste à 49 px le menu ouvert, puis repasse à **198 px** sur la page chargée par l'entrée du menu ; à 980 × 440 (aperçu ordinateur d'un smartphone), 194 → 49 → **194 px**. Le libellé, `aria-expanded` et `html.entete-compacte` repartent tous en arrière. La cause n'est ni le panneau ni la cascade CSS : `setHeaderCompact(Boolean(compactViewport?.matches))` était la seule vérité au chargement, et chaque entrée du menu est un lien vers une autre page. Une décision du 16 octobre (« ne persiste pas de préférence ») protégeait le compactage automatique sans distinguer le **défaut**, recalculable, du **choix**, qui ne l'est pas.

**Ce que cela change.** La préférence `mrsc-entete-compacte` (`oui` / `non`) rejoint les réglages locaux : lue au chargement, écrite par la bascule « Réduire » / « Agrandir », suivie d'un onglet à l'autre par `storage`, et **prioritaire** sur les changements de format — une rotation ou la barre d'adresse d'un téléphone ne doivent pas défaire un choix. Sans préférence écrite, le format redevient le seul décideur : l'automaticité d'octobre est conservée pour une première visite. `setHeaderCompact` reste l'unique endroit qui pose les classes, le libellé, le focus et le replacement des panneaux. Le douzième essai navigateur rejoue le geste aux deux formats et dans les deux sens de la bascule ; `verifier-affichages.py` gagne un dix-septième garde-fou et trois mutations du banc retirent séparément la lecture, l'écriture et l'application à la page d'arrivée.

**Preuves dans le dépôt :**

- `assets/js/site.js`
- `outils/test-experience.cjs`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `docs/rd/formats-affichage.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && node outils/test_test_experience.mjs && node outils/test-experience.cjs`

**Limite — ce que cela ne prouve pas.** La préférence est locale à l'appareil et au navigateur : un stockage effacé ou bloqué reprend le format de fenêtre, et la bascule ne reste alors utilisable que pendant la visite — l'essai navigateur avec stockage bloqué le vérifie, mais la page suivante y perd encore le mode réduit. `site.js` est chargé avec `defer` : la classe est posée à 74,8 ms pour une première peinture à 448,6 ms sur ce Chromium et ce réseau local, donc pas d'éclair d'en-tête agrandi ici, mais un réseau très lent pourrait peindre avant lui ; une garantie absolue demanderait un script en ligne dans les 117 pages. Aucune vérification humaine sur l'appareil de la personne n'a eu lieu, et la correction n'a pas été publiée à ce stade.

**Suite.** Confirmer à l'écran, sur le site publié, le clic dans le menu à 1 440 px et en aperçu ordinateur ; puis relire le relevé `graphismes` de la CI. Si un éclair d'en-tête agrandi est vu sur un réseau lent, mesurer la première peinture avant d'envisager un script en ligne.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `unifier-les-panneaux-ne-rend-pas-les-boutons-identiques` — Unifier les panneaux ne rend pas les boutons identiques — les styles calculés l'ont dit

*Consignée le 2026-11-05.*

**Constat.** Le retour d’usage sur l’écart de rendu entre le bouton « Menu » et celui de « Personnalisation » restait ouvert après trois lots : géométrie commune, habillage commun des panneaux, puis déploiement et fraîcheur des octets servis. Chaque lot répondait à une partie du signal, et les garde-fous étaient verts. Un relevé de `getComputedStyle` dans Chromium, sur cinq configurations (390 × 844, 980 × 440, 1 440 × 900 à 130 %, mouvement normal et réduit) et quatre états, a montré pourquoi : les deux **commandes** n'avaient jamais été comparées. À 100 % de texte, « Menu » avait 14 px de police, 16,8 px d'interligne, 10,4 px de gouttière, `white-space: nowrap`, `min-width: auto` et une transition de 0,18 s ; « Personnalisation » avait 12,8 px, 15,36 px, 10 px, `normal`, 44 px et 0,15 s. À 130 % et en en-tête compact, deux paliers asymétriques ajoutaient 18 px contre 16,64 px et `min-width: 0` contre 44 px.

**Ce que cela change.** Une seule règle `.nav-toggle, .customize-settings > summary` porte les vingt propriétés communes, et une seule règle l'allumage au survol comme à l'ouverture ; les règles propres ne gardent que `display`/`flex` et `list-style`. Trois paliers qui ne nommaient qu'un bouton sont alignés. Le nouveau garde-fou n'impose aucune valeur : il refuse qu'une règle propre reprenne une propriété commune — un dessin peut changer librement, mais pas d'un seul côté. Trois mutations rejouent les trois façons de refaire diverger, et un treizième essai navigateur relit 27 styles calculés, fermé à fermé puis ouvert à ouvert, parce qu'un seul panneau peut être ouvert à la fois. `versionner-css-ia.py` suit le changement de feuille.

**Preuves dans le dépôt :**

- `assets/css/site.css`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `outils/test-experience.cjs`
- `outils/verifier-integration.py`
- `docs/rd/formats-affichage.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && python3 outils/versionner-css-ia.py --verifier && node outils/test_test_experience.mjs && node outils/test-experience.cjs`

**Limite — ce que cela ne prouve pas.** Le relevé compare des styles calculés, pas une perception : aucune validation humaine côte à côte n'a eu lieu. Les lignes à l'intérieur des deux panneaux gardent des écarts mesurés (`min-width`, `line-height`, allumages au focus et sur la page courante) et l'icône hamburger reste un SVG de 20 px quand le chevron est un masque de 13 px — ce lot ne les unifie pas et ne le prétend pas. Trois couleurs relevées pendant la transition de 150 ms et une opacité d'animation restent des artefacts de mon propre banc, pas des divergences de source. Surtout, la feuille corrigée n'est pas publiée : le site en ligne sert encore l'ancienne empreinte, donc la fidélité visuelle publiée n'est pas établie.

**Suite.** Publier la feuille, relire les octets servis, puis décider si les lignes et les icônes doivent converger aussi ; une comparaison humaine des états fermé, ouvert, survol, focus, actif et page courante reste à faire.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `remesurer-avant-de-conclure-quun-defaut-est-la` — Un relevé qui ne reproduit pas un défaut ne prouve pas qu'il a été corrigé

*Consignée le 2026-11-06.*

**Constat.** Le 6 novembre 2026, la page Transparence avait été publiée sans navigateur : un relevé A/B y notait un débordement horizontal préexistant de 24 px à `320-130`, attribué à `.section-heading` et `.licence-callout`, et la trace demandait de remesurer les six configurations. Chromium 153 a été rétabli hors du dépôt (`@sparticuz/chromium` 153.0.0, `puppeteer-core` 25.16.0, bibliothèques `al2023.tar.br`).

**Ce que cela change.** Trois relevés datés, sans aucune modification du site : 2 470 mesures de `outils/auditer-affichages.mjs` (10 modes × 13 pages × 19 formats), 272 mesures ciblées à 320 px avec 100/130 % de texte, six présentations, contraste et espacement renforcés, et 144 mesures d'A/B entre `transparence.html` d'avant #281 (45 759 o, récupérée par l'API GitHub) et d'après (50 876 o) avec les mêmes CSS/JS. Défilement horizontal maximal 0 px, zéro élément hors cadre, zéro texte rogné, zéro cible sous 24 px ; `outils/test-experience.cjs` repasse 13/13 avec `serveur-local.py`. Le débordement de 24 px n'est reproduit nulle part. Le relevé est consigné dans `docs/rd/releve-affichages-2026-11-06.md` et son résumé machine, et les entrées plus anciennes gardent leur date : aucune conclusion « corrigé » n'est tirée, puisqu'aucune règle CSS n'a changé et que le réglage exact du harnais A/B d'origine n'a pas été reconstitué.

**Preuves dans le dépôt :**

- `docs/rd/releve-affichages-2026-11-06.md`
- `docs/rd/releve-affichages-2026-11-06.json`
- `outils/auditer-affichages.mjs`
- `outils/test-experience.cjs`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-rd-continue.py && python3 outils/verifier-integration.py && node outils/test_auditer_affichages.mjs && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier`

**Limite — ce que cela ne prouve pas.** La mesure a aussi révélé deux limites qu'elle ne résout pas. L'auditeur sort en code 1 sur les 2 470 mesures à cause d'un faux positif : `span.customize-settings-chevron`, décor `aria-hidden` dessiné par masque avec `font-size: 0`, est compté comme « texte sous 12 px » ; le banc actuel remplace le navigateur par un faux qui renvoie directement les compteurs et ne peut donc pas éprouver un filtre. Dix mesures réelles montrent l'emblème bitmap de l'accueil agrandi 1,50× à 844 px en densité 3× (2 094 pixels d'appareil pour 1 400 de source), tandis qu'un commentaire CSS le dit encore « vectoriel » ; réintroduire un plafond de densité est un arbitrage de dessin laissé à l'association. Un seul navigateur, aucun lecteur d'écran, aucune personne, aucun zoom natif, aucune mesure de contraste : ces compteurs ne disent rien de la lisibilité réelle ni de la fidélité visuelle des deux commandes de l'en-tête.

**Suite.** Corriger la sonde en écartant les décors `aria-hidden` à corps nul, avec un banc qui exécute réellement le filtre ; soumettre à l'association l'arbitrage netteté / taille de l'emblème avant toute règle de densité ; conserver la mesure `320-130` comme relevé daté sans la présenter comme un défaut constaté sur la version publiée.

Initiatives liées : `optimisation-du-site`, `poids-et-sobriete-numerique`, `coherence-textes-publics`.

### `un-controle-humain-ne-vaut-que-pour-ce-quil-a-regarde` — Un contrôle humain ne vaut que pour ce qu'il a regardé — le bouton Menu est confirmé sur le comportement

*Consignée le 2026-11-06.*

**Constat.** Depuis le 5 novembre 2026, trois lots avaient aligné les panneaux, mesuré 27 styles calculés en Chromium et vérifié les octets servis, sans qu'aucune personne n'ait confirmé le résultat à l'écran. Le 6 novembre 2026, la personne utilisatrice a confirmé par écrit le comportement du bouton « Menu » et de son panneau, sans décrochage du mode réduit vers le mode agrandi. C'est le premier contrôle humain consigné sur ce bouton, et il porte sur deux choses précises : le comportement du bouton et de son panneau, et l'absence du saut du mode réduit vers le mode agrandi au clic.

**Ce que cela change.** Le résultat est consigné tel quel dans le journal et le portefeuille, sans le gonfler : il valide le comportement constaté et la disparition du décrochage, pas une comparaison côte à côte des 27 styles calculés, ni les lignes et icônes restées non unifiées, ni un essai multi-navigateurs ou lecteur d'écran. Aucun nouveau contrôle technique n'est lancé au nom de ce signal : la chaîne CI/déploiement/fraîcheur du lot #279 reste la preuve technique, et le procès-verbal humain s'y ajoute sans s'y substituer. La convergence des lignes et des icônes reste une décision ouverte, non une conséquence de cette confirmation.

**Preuves dans le dépôt :**

- `docs/rd/journal.md`
- `docs/rd/portefeuille.toml`
- `outils/verifier-rd-continue.py`

**Contrôle qui la maintient :** `python3 outils/verifier-rd-continue.py && python3 outils/verifier-integration.py && python3 outils/verifier-feuille-servie.py --verifier`

**Limite — ce que cela ne prouve pas.** Un contrôle sur un appareil et un navigateur ne vaut pas essai multi-navigateurs, ni lecture avec lecteur d'écran, ni validation de la parité visuelle publiée des deux commandes. Les mesures Chromium du 5 novembre portaient sur les styles calculés, pas sur une perception. Ce procès-verbal ne clôt ni la relecture humaine du texte de Transparence, ni la décision d'atelier sur la citation signée, ni le débordement préexistant à 320 px et 130 % de texte.

**Suite.** Proposer, sans l'imposer, une comparaison côte à côte des états fermé, ouvert, survol, focus et page courante ; si la personne s'en tient à son contrôle, consigner que les lignes et icônes restent telles quelles et clore l'initiative de convergence sans la déclarer validée visuellement.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`.

### `une-formule-ancienne-nest-pas-une-explication` — Une formule ancienne n'est pas une explication — la page Transparence parle aux citoyennes et aux citoyens

*Consignée le 2026-11-06.*

**Constat.** Retour d’usage sur la page « Transparence, sources & licence » : la formule ancienne devait être remplacée pour plus de clarté et d’ancrage dans la réalité de la société, en parlant de citoyennes et citoyens plutôt que de reprendre de vieilles paroles. Le titre n'était pas seul : l'encadré mis en avant citait « par le peuple et pour le peuple » sous la signature « par la voix de son fondateur », et la note de traçabilité de la page attribuait elle aussi la prise de parole à cette voix. Trois endroits disaient la même formule, et aucun contrôle du dépôt ne la lisait.

**Ce que cela change.** Le titre devient « Un outil au service des citoyennes et des citoyens ». Une phrase courte ouvre la section sur ce que les gens voient réellement — un loyer, un trajet, une feuille de soins — avant de dire à quoi sert la page : chaque chiffre a une source que l'on peut vérifier. L'encadré n'est plus une citation entre guillemets : « Pas de formule à reprendre : des faits sourcés, des méthodes lisibles et des résultats à vérifier, discuter et corriger. » La signature devient collective, « — L'association M.R.S.C », parce qu'on ne peut pas laisser une citation signée sur des mots réécrits ; la note de traçabilité dit la révision du 6 novembre 2026. Un garde-fou de `verifier-integration.py` exige le titre, l'ancrage et les citoyennes et citoyens, et refuse le retour des trois anciennes formulations. Trois mutations du banc d'intégration plantent séparément l'ancien titre, la formule citée et la disparition de l'ancrage : les 7 cas du banc passent. Mesure Chromium sur six configurations, de 320 à 1 440 px et jusqu'à 130 % de texte : l'encadré et ses six enfants ne débordent jamais, et les deux nouveaux textes sont raccourcis après une première passe qui ajoutait 11 lignes à un bloc déjà long à 320 px. À 320 px et 130 %, la page garde un débordement horizontal de 24 px — identique avant et après, comparé en A/B sur la version `main` : il vient de `.section-heading` et `.licence-callout`, pas de ce lot.

**Preuves dans le dépôt :**

- `transparence.html`
- `outils/verifier-integration.py`
- `outils/test_mutations_integration.py`
- `docs/rd/inventaire-controles.md`
- `docs/rd/journal.md`
- `outils/verifier-budgets-visuels.py`

**Contrôle qui la maintient :** `python3 outils/verifier-integration.py && python3 outils/test_mutations_integration.py && python3 outils/verifier-inventaire-controles.py && python3 outils/verifier-site-statique.py && python3 outils/test_protocole_editorial.py`

**Limite — ce que cela ne prouve pas.** Le garde-fou lit des mots, pas une compréhension : il ne prouve ni que la nouvelle formulation est claire pour une personne, ni qu'elle est accessible à toutes et tous, ni qu'elle colle à ce que vivent les gens aujourd'hui. La formule reste dans l'adresse du dépôt tiers du simulateur (`D-mocratie-et-politique-du-peuple-pour-le-peuple-par-le-peuple`), dans le titre du simulateur et dans `README.md` : ce sont des noms propres et des citations, pas la parole de cette page, et ils n'ont pas été réécrits. Les deux longs paragraphes préexistants de l'encadré restent tels quels : à 320 px le bloc fait encore une soixantaine de lignes. Aucune relecture par une personne de l'association n'est consignée, et aucun lecteur d'écran ni autre navigateur n'a été essayé.

**Suite.** Faire relire la nouvelle formulation par une personne de l'association et par des lecteurs et lectrices extérieurs ; raccourcir les deux paragraphes préexistants si la longueur à 320 px gêne ; décider ensuite, séparément, du titre du simulateur et de la citation juridique qu'il reprend.

Initiatives liées : `coherence-textes-publics`, `co-conception-et-essais`.

### `une-lacune-qualifiee-nest-pas-un-compteur` — Une lacune qualifiée n'est pas un compteur — le relevé prospectif ne doit pas vieillir en silence

*Consignée le 2026-11-06.*

**Constat.** Le portefeuille R&D annonçait encore « Dix-sept sujets restent sans aucune fiche » alors que la carte générée en comptait six, et le brief prospectif du 5 novembre 2026 portait des chiffres recopiés à la main (104 fiches, 78 prototypes, 233 Kio mobile, 8 essais navigateur) sans qu'aucune porte ne les relie au catalogue. La carte des lacunes dit elle-même que le manque des sujets `partiel` reste « à qualifier sujet par sujet » : elle nommait les absences, pas les épaisseurs. Trois fiches sur 104 portaient le repère 4 — une seule avant ce lot — et 89 sujets n'avaient qu'une fiche. Ajouter des fiches pour rendre le compteur plus flatteur n'aurait rien appris, et combler les six sujets sensibles sans relecture compétente aurait enfreint `AGENTS.md`.

**Ce que cela change.** Trois fiches originales de repère 3 ou 4 complètent trois sujets qui n'en avaient qu'une (`argumentation`, `probabilites-incertitude`, `tests-debogage`) : distinguer fait, interprétation et recommandation ; comparer deux relevés fictifs par moyenne, médiane et étendue ; lire une trace d'erreur fictive et isoler la plus petite modification. Exemples, calculs et corrections sont vérifiables à la main et restent au statut « Prototype à relire ». Quatre pages externes ont été ouvertes et lues le 6 novembre 2026, déclarées en `reference-factuelle` sans aucun extrait reproduit ; la quatrième (controlflow) a été écartée d'une fiche faute de lacune démontrée. Le nouveau `construire-couverture-sujets.py` qualifie les 106 sujets du référentiel par nombre de fiches, repères couverts, carte de sujet, statut et exigence de relecture spécialisée, et injecte un relevé chiffré entre deux bornes dans `prospective-lacunes-2027.md`. `test_mutations_couverture_sujets.py` plante 11 fautes dans une copie complète du dépôt ; `test_reproductibilite_artefacts.py` rejoue la porte à +0, +37 et +400 jours. La prose périmée du portefeuille est corrigée sans effacer la date de la revue d'octobre, et les repères publics (107 fiches, 81 prototypes, 122 pages) sont régénérés avec les sorties.

**Preuves dans le dépôt :**

- `docs/apprentissage/catalogue.toml`
- `docs/apprentissage/referentiel.toml`
- `outils/construire-couverture-sujets.py`
- `outils/test_mutations_couverture_sujets.py`
- `docs/rd/couverture-sujets.md`
- `docs/rd/prospective-lacunes-2027.md`
- `docs/rd/portefeuille.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/construire-couverture-sujets.py --verifier && python3 outils/test_mutations_couverture_sujets.py && python3 outils/verifier-decision-prospective.py && python3 outils/verifier-rd-continue.py && python3 outils/verifier-inventaire-controles.py && python3 outils/test_reproductibilite_artefacts.py`

**Limite — ce que cela ne prouve pas.** Le générateur compte des cases, il ne lit pas les fiches : il ne juge ni l'exactitude, ni la clarté, ni l'accessibilité, et il ne fournit aucune source. Le tri de la « file de travail » porte sur le nombre de manques mesurés, pas sur l'importance d'un domaine ou d'une personne ; ce n'est pas une priorité éditoriale. Les six sujets sans fiche — dont trois `revue-experte` — restent sans fiche et exigent une carte, des sources primaires datées et une relecture compétente. Aucune relecture humaine n'est consignée, aucune validation de contenu n'a eu lieu, aucune donnée d'usage n'a été collectée. Le décalage entre la version épinglée `v3.14.0` déjà citée dans le corpus et la documentation vivante affichée 3.15.2 le 6 novembre 2026 est relevé sans être tranché. Les scénarios A/B/C sont des conséquences arithmétiques, pas des prévisions : le cap de 1 000 reste une hypothèse de planification. La note de prospective est un document de travail, non une décision de l'association.

**Suite.** Faire relire les trois fiches par des personnes compétentes en français, en statistique et en programmation ; faire relire les cartes de `securite-sciences` et `revenus-salaire-impots` ; trancher, ou non, le décalage de versions Python ; puis laisser l'association décider entre consolider, étendre et tenir le cap du nombre. Ne rien publier sur les six sujets sensibles sans relecture consignée.

Initiatives liées : `cartographier-les-lacunes`, `veille-savoirs-evolutifs`, `documentation-rd-eva`.

### `une-page-de-transparence-se-lit-dans-un-ordre` — Une page ne se rend pas lisible en ajoutant des paragraphes — la Transparence est remise en contexte

*Consignée le 2026-11-06.*

**Constat.** Après la reformulation du 6 novembre 2026, la personne utilisatrice signale que la page transparence.html mélange les sujets et reste incompréhensible. Le diagnostic est structurel : le registre de traçabilité — la réponse concrète à « d'où vient ce chiffre ? » — arrivait en sixième section, après un bloc R&D unique de cinquante lignes qui enchaînait six règles de méthode, la transmission entre agents, l'état du catalogue, quatre scénarios prospectifs, la sobriété numérique et neuf paragraphes d'accessibilité. Aucun sommaire, aucun repère de partie, aucun sous-titre dans les notes denses : les sujets se succédaient sans dire pourquoi ils étaient là.

**Ce que cela change.** Les textes de fond ne sont pas réécrits : ils sont déplacés et contextualisés. Un sommaire de six questions ouvre la page, dit ce qu'elle contient, ce qu'elle ne contient pas et que les relevés chiffrés sont datés. Sept parties numérotées s'enchaînent : projet, méthode, registre des sources, licence, entretien du site et contrôles, prospective en débat, relevés mesurés. Le registre remonte avant la licence et la R&D ; prospective, sobriété et accessibilité forment deux sections distinctes. Chaque partie reçoit une phrase de contexte, et les notes denses reçoivent des sous-titres. `verifier-integration.py` gagne `structure_transparence()` : neuf repères, résolution des ancres, sept libellés, ordre des parties et séparation des trois familles de travaux. Quatre mutations de plus dans le banc d'intégration prouvent que la porte refuse un sommaire retiré, un registre à nouveau enterré, un repère effacé et une ancre morte ; le banc passe à 11 cas. Aucune feuille CSS ni script modifié.

**Preuves dans le dépôt :**

- `transparence.html`
- `outils/verifier-integration.py`
- `outils/test_mutations_integration.py`
- `docs/rd/inventaire-controles.md`
- `docs/rd/poids-pages.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-integration.py && python3 outils/test_mutations_integration.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-rd-continue.py && python3 outils/verifier-budgets-visuels.py`

**Limite — ce que cela ne prouve pas.** Le contrôle vérifie l'ordre, les ancres et les libellés, pas la compréhension : aucune personne n'a relu la page restructurée, alors que le signal venait d'une lecture humaine. Chromium n'était plus disponible dans cet atelier : aucune mesure nouvelle à 320 px ou à 130 % de texte n'a été faite, et le débordement horizontal préexistant de 24 px à `320-130` n'est ni aggravé mesuré ni corrigé. Les chiffres, dates et formulations restent ceux des lots précédents ; seule la disposition change. La relecture humaine du titre, de la citation collective et de la signature du 6 novembre reste ouverte.

**Suite.** Faire relire la page restructurée à l'écran, sur téléphone et à fort zoom ; remesurer les six configurations dès qu'un navigateur est disponible ; traiter séparément le débordement préexistant, sans le mettre sur le compte de cette restructuration.

Initiatives liées : `coherence-textes-publics`, `co-conception-et-essais`.

### `une-structure-qui-convient-nest-pas-un-texte-relu` — Valider la structure ne vaut pas relecture du fond des textes

*Consignée le 2026-11-06.*

**Constat.** Le 6 novembre 2026, la personne utilisatrice avait signalé que `transparence.html` mélangeait les sujets et était incompréhensible. La page a été restructurée en sept parties numérotées, puis publiée (PR #281, déploiement `42262076783`, en-têtes `42263372965`, post-fusion `42262076779`) et relue dans le HTML réellement servi. La structure publiée a ensuite été confirmée conforme à l’attendu. C'est la seconde validation humaine consignée ce jour, après celle du bouton « Menu ».

**Ce que cela change.** La confirmation est enregistrée dans le journal et le portefeuille avec son périmètre exact : la structure publiée correspond à la demande. Aucun statut éditorial n'est promu, aucune entrée n'est ajoutée à `relectures.toml`, aucun texte de fond n'est déclaré relu. La distinction est écrite noir sur blanc entre « la page se lit dans le bon ordre » et « les informations qu'elle contient ont été vérifiées par une personne compétente ». Aucun nouveau contrôle technique n'est lancé au nom de cette réponse : la chaîne CI/déploiement déjà verte reste la preuve technique, et la porte documentaire est simplement relancée après la trace.

**Preuves dans le dépôt :**

- `docs/rd/journal.md`
- `docs/rd/portefeuille.toml`
- `transparence.html`
- `outils/verifier-integration.py`

**Contrôle qui la maintient :** `python3 outils/verifier-integration.py && python3 outils/verifier-rd-continue.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier`

**Limite — ce que cela ne prouve pas.** Cette confirmation ne répond qu’à la lisibilité de la structure sur un appareil et un navigateur : ni essai multi-navigateurs, ni lecteur d'écran, ni mesure à 320 px / 130 % de texte. Le débordement horizontal préexistant de 24 px à `320-130` reste ouvert. Les trois fiches du lot R&D, la note de prospective non tranchée, la décision d'atelier sur la citation signée et les lignes/icônes des deux boutons restent sans relecture humaine consignée. Une confirmation ne transforme pas un prototype en contenu validé.

**Suite.** Faire relire le fond des textes par une personne compétente, puis consigner cette relecture dans `relectures.toml` pour les fiches concernées ; remesurer les six configurations dès qu'un navigateur est disponible ; traiter séparément `320-130`.

Initiatives liées : `coherence-textes-publics`, `co-conception-et-essais`.

### `la-relecture-de-contenu-est-une-etape-executable-pas-une-lecture-a-faire-valider` — Relire n'est pas faire valider : l'étape de vérification change de main

*Consignée le 2026-11-07.*

**Constat.** Le 7 novembre 2026, après la publication des six apparences, la consigne a été explicite : la relecture doit être faite par l'agent dans une nouvelle étape de vérification avec des sources sûres, parce que la personne n’a pas à lire des milliers de lignes ; elle peut en revanche valider à l'oeil un placement, un style, une construction. Le dépôt savait compter les contrôles et refuser un jeton de couleur oublié, mais rien n'y prenait en charge la lecture de contenu : `outils/registre-relecture.py` ne relit rien, ne note rien, ne valide rien, et `outils/confronter-sources.py` restait un prototype hors porte de publication, avec un taux d'erreur non mesuré.

**Ce que cela change.** Création d'une étape exécutable distincte : `outils/verifier-relecture-contenus.py` câblé en CI, `outils/test_mutations_relecture_contenus.py` (19 fautes plantées, copie intacte verte), un registre daté `docs/rd/relecture-contenus.toml` et un rapport `docs/rd/relecture-apparences-2026-11-07.md`. Huit sources primaires consultées le 7 novembre 2026 (MDN color-scheme, prefers-color-scheme, forced-colors, prefers-reduced-motion, theme-color ; W3C/WAI 1.4.3 et 1.4.11 ; définition W3C de la luminance relative) ; 25 affirmations rattachées ; les 20 chaînes publiques du lot couvertes une à une et confrontées littéralement au fichier cité. Trois natures : fait-source, mesure-interne, proposition — cette dernière doit dire « aucun fait externe ». La confrontation a produit trois corrections réelles, pas une relecture décorative : seuil de luminance 0,03928 → 0,04045 (WCAG 2.2, mai 2021), tolérance de 0,01 sur les seuils de contraste → comparaison sans arrondi (4,499:1 échoue), et retrait de l'allégation de fréquence « les plus utilisés sur le net » que MDN ne permet pas d'affirmer. Le protocole éditorial reçoit une section sur la frontière : la personne garde le rendu à l'oeil, l'agent porte la lecture, et `relectures.toml` reste vide.

**Preuves dans le dépôt :**

- `docs/rd/relecture-contenus.toml`
- `docs/rd/relecture-apparences-2026-11-07.md`
- `outils/verifier-relecture-contenus.py`
- `outils/test_mutations_relecture_contenus.py`
- `outils/verifier-apparences.py`
- `docs/protocole-editorial.md`
- `.github/workflows/verification.yml`

**Contrôle qui la maintient :** `python3 outils/verifier-relecture-contenus.py && python3 outils/test_mutations_relecture_contenus.py && python3 outils/verifier-apparences.py && python3 outils/verifier-inventaire-controles.py && python3 outils/registre-relecture.py`

**Limite — ce que cela ne prouve pas.** La porte éprouve la discipline de la relecture et la couverture des chaînes, pas la vérité du Web : la lecture effective est consignée dans un rapport daté, et un domaine non primaire, une date absente, une limite trop courte ou une chaîne non couverte font échouer la CI. Le périmètre est le seul lot des apparences : les 107 fiches, les 81 prototypes, le fond de `transparence.html`, la prospective et la citation signée ne sont pas relus, et aucune fiche n'est promue. Ce n'est ni une validation humaine, ni une expertise de domaine, ni un avis juridique : trois recherches Web sur les noms inventés ne remplacent pas une consultation INPI/EUIPO. Aucun lecteur d'écran, aucun autre navigateur que Chromium 153, aucun essai avec des personnes et aucune validation visuelle nouvelle. La porte ne vérifie pas non plus que la source n'a pas changé depuis le 7 novembre 2026.

**Suite.** Étendre le même mécanisme à un prochain lot de contenu en ajoutant ses affirmations au registre, sans jamais le pré-remplir au nom d'une personne ; garder les sources primaires datées et réévaluer leur fraîcheur lors d'une revue ; laisser la personne valider à l'oeil le placement, le style et la construction si elle le souhaite, sans lui demander de lire les registres.

Initiatives liées : `coherence-textes-publics`, `coordination-de-tous-les-agents`, `direction-artistique-motion`.

### `un-theme-est-une-promesse-sur-toutes-les-surfaces` — Un thème n'est pas un accent : promettre toutes les surfaces à la fois

*Consignée le 2026-11-07.*

**Constat.** Le 7 novembre 2026, la demande était de proposer plusieurs apparences dans « Personnalisation », en commençant par les réglages les plus courants puis en ajoutant des palettes inspirées d'ambiances de série, de rétro-futurisme et d'arcade, mais nommées différemment. Le dépôt avait 108 jetons de couleur dans `:root` et un panneau construit une seule fois par `site.js` pour les 13 pages et les fiches.

**Ce que cela change.** Six thèmes livrés : « Suivre l'appareil », « Papier clair », « Nuit sobre », puis « Bobine nocturne », « Cap horizon » et « Salle d'arcade ». Deux attributs sur `<html>` séparent le choix nominal (accents, décor) du fond résolu ; un seul bloc de 108 jetons sombres porte les quatre variantes foncées, généré depuis `:root` pour qu'aucune surface ne reste claire sous un texte clair. Les décors sont des dégradés statiques : aucune animation, donc rien à contourner avec `prefers-reduced-motion`. Préférence locale avec repli sans stockage, synchronisation entre onglets et vers l'iframe, bouton de retour, `theme-color` mis à jour. Aucun nom d'œuvre ni de marque dans le produit ; « les plus utilisés sur le net » est repris de la demande sans être présenté comme une statistique.

**Preuves dans le dépôt :**

- `docs/rd/apparences-themes.md`
- `docs/rd/releve-apparences-2026-11-07.md`
- `assets/css/site.css`
- `assets/js/site.js`
- `outils/verifier-apparences.py`
- `outils/test_mutations_apparences.py`

**Contrôle qui la maintient :** `python3 outils/test_mutations_apparences.py && python3 outils/verifier-apparences.py && python3 outils/versionner-css-ia.py --verifier && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le premier relevé navigateur a mesuré 1,48:1 à 2,03:1 sur le texte des boutons en fond sombre : le bloc de jetons généré réécrivait `--on-accent` en blanc après la surcharge. Corrigé puis remesuré à 9,20:1 – 12,64:1 ; le minimum de toutes les paires mesurées est 6,97:1. La porte vérifie les paires de jetons déclarées et le relevé quelques styles calculés sur l'accueil, pas les 13 pages dans tous leurs états. Un seul navigateur, aucun lecteur d'écran, aucune personne : les noms, palettes et libellés restent une proposition d'agent à faire relire. L'iframe du simulateur garde sa feuille générée, et `site.js` en `defer` laisse un bref rendu clair avant un thème sombre mémorisé. La charte de l'association et la décision sur la citation signée restent deux choix distincts, toujours ouverts.

**Suite.** Faire relire les six choix par l'association ; étendre les thèmes au simulateur via son générateur si le choix est retenu ; arbitrer un script de démarrage en en-tête ; corriger la sonde d'affichage avec un banc qui exécute réellement le filtre des décors.

Initiatives liées : `direction-artistique-motion`, `optimisation-du-site`.

### `la-presentation-de-lassociation-devient-un-parcours` — La présentation de l’association devient un parcours

*Consignée le 2026-11-09.*

**Constat.** Le 9 novembre 2026, la section « L’association » de l’accueil restait un bloc de neuf paragraphes : 1 215 px de haut à 1 440 px, 1 944 px à 390 px, dix phrases découpées en blocs par `site.js` et trois cartes sans aucun lien. La page Documents, pourtant destination du bouton « Découvrir l’association », répétait deux fois la même notice et n’expliquait aucune de ses quatre pièces. Le défaut était de composition et de hiérarchie, pas une coquille.

**Ce que cela change.** L’accueil présente désormais une introduction courte, un lien explicite vers les statuts, quatre repères vérifiables (régime loi 1901, version des statuts, siège, accès sans compte) et trois portes d’entrée réellement liées vers les fiches, le dossier IA et le simulateur. La page Documents reçoit un bandeau « L’association en bref », quatre notices distinctes fondées sur les statuts et les bulletins du dépôt, et une section « Par où continuer ? ». `site.js` exempte ce parcours du découpage en phrases. Un 20e garde-fou dans `verifier-affichages.py` tient les repères, les liens, l’exemption et l’unicité des notices ; quatre mutations supplémentaires (31 au total) prouvent qu’il mord.

**Preuves dans le dépôt :**

- `index.html`
- `documents.html`
- `assets/css/site.css`
- `assets/js/site.js`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && python3 outils/relire-contenus.py`

**Limite — ce que cela ne prouve pas.** Ce n’est ni une validation humaine du texte ou du rendu, ni une expertise de domaine, ni un avis juridique, ni un essai avec des personnes. Les repères sont repris des statuts et des bulletins conservés dans le dépôt ; leur validité juridique actuelle n’a pas été vérifiée auprès d’une source externe, et la page renvoie au texte statutaire. Le garde-fou est statique : il vérifie des chaînes et une structure, pas la vérité des faits ni l’esthétique. Mesures sur Chromium 153 uniquement ; un seul moteur. La dette de relecture de fond du corpus reste consignée et `relectures.toml` reste vide.

**Suite.** Laisser la personne juger le rendu publié ; ne pas étendre l’exemption du découpage en phrases à d’autres pages sans mesure préalable ; résorber la dette de relecture par lots datés.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `un-collage-a-la-copie-est-un-defaut-de-rendu-pas-une-coquille` — Un collage à la copie est un défaut de rendu, pas une coquille

*Consignée le 2026-11-09.*

**Constat.** Le 9 novembre 2026, la présentation de l’ouverture de l’accueil a été jugée « pas vraiment profesionnel », avec trois collages cités : « compréhensibles.Ce », « différent :**des fiches**pour » et « publique.Vous ». Le réflexe aurait été de corriger le HTML. La mesure dans Chromium 153 a montré trois causes distinctes : `main p > strong:first-child { display: block; }` s’applique aussi quand une phrase commence par du texte avant son gras ; le découpage en `<span class="phrase">` de `site.js` remplace les paragraphes sans conserver l’espace entre phrases ; et une grille `auto-fit` à 190 px laisse le troisième repère chiffré seul dans une demi-carte. S’y ajoutaient un H1 sur six lignes (80 px, `max-width: 20ch`), une colonne de 1 791 px et des graisses `550`/`650` arrondies en gras par la police système.

**Ce que cela change.** L’ouverture est reprise : association loi 1901 en introduction courte, trois ressources en liste aérée, documents officiels et contact en phrases distinctes, label « Repères recalculés depuis les registres », H2 « Trois ressources et un chantier en cours. » (quatre entrées conservées dans l’encadré). Le titre passe à `26ch` et `clamp(2.2rem, 3.8vw, 3.5rem)` : 542 → 247 px de haut, six → quatre lignes réelles. Le gras est remis dans la ligne pour le seul hero, les graisses redescendent à 400, l’encadré s’aligne en haut et les trois repères forment une bande `flex-wrap` sans carte orpheline, avec une règle explicite pour le mode « Lecture ». `site.js` exempte `.home-hero-civic` du découpage en phrases, sans toucher au reste du site. Un 19e garde-fou dans `verifier-affichages.py` tient les trois corrections et trois mutations de plus dans son banc prouvent qu’il mord. Quatre unités sont signées par la sentinelle de relecture, nature `mesure-interne`.

**Preuves dans le dépôt :**

- `index.html`
- `assets/css/site.css`
- `assets/js/site.js`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `docs/rd/editions-relecture.toml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-budgets-visuels.py && python3 outils/relire-contenus.py`

**Limite — ce que cela ne prouve pas.** Ce n’est ni une validation humaine du texte ni du rendu, ni une expertise de domaine, ni un avis juridique, ni un essai avec des personnes : la personne s’est réservé le jugement du rendu à l’oeil. Les mesures couvrent cinq largeurs et huit réglages sur Chromium 153 seulement ; aucun autre navigateur, aucun lecteur d’écran. Les faits (107 fiches, 15 domaines, 26 + 81, 100+ leviers, 5 échelons, 20 domaines, zéro compte) sont recalculés depuis les registres, pas relus dans leur fond ; la dette de relecture initiale du corpus reste consignée. Le grand visuel garde son plafond de 700 px contrôlé par la porte d’affichage, et un vide subsiste sous l’encadré à droite : deux choix de composition non tranchés. Rien n’est publié : la branche de travail et sa proposition de contrôle ne modifient pas le site en ligne.

**Suite.** Laisser la personne juger le rendu à l’oeil ; si elle le demande, arbitrer la place du grand visuel et le vide sous l’encadré, puis seulement publier. Ne pas étendre l’exemption du découpage en phrases à d’autres pages sans mesure préalable.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `une-edition-non-relue-ne-peut-plus-etre-publiee` — Une édition non relue ne peut plus être publiée

*Consignée le 2026-11-09.*

**Constat.** Le 7 novembre 2026, la relecture de contenu était devenue une étape exécutable, mais elle restait bornée au seul lot des six apparences : `outils/verifier-relecture-contenus.py` vérifiait 8 sources et 25 affirmations, sans rien savoir d’une modification apportée ailleurs. Le 9 novembre, la consigne a été de rendre la chose automatique à chaque édition, pour un contenu toujours propre, professionnel, sourcé et sans erreurs. Un programme ne peut pas décider qu’une phrase est vraie ; il peut empêcher qu’une phrase change sans passer par la lecture de l’agent.

**Ce que cela change.** Sentinelle `outils/relire-contenus.py` : SHA-256 des 494 fichiers texte du dépôt dans `docs/rd/empreintes-contenus.toml`, `[[edition]]` datée et attribuée à l’agent dans `docs/rd/editions-relecture.toml`, et `--appliquer` qui refuse de signer si une URL externe nouvelle n’est pas couverte par une source primaire enregistrée, si une apostrophe droite apparaît ou si une autre porte est en faute. Trois déclencheurs : workflow dédié sur chaque push de toutes les branches et chaque proposition, étape ajoutée à la CI principale, crochet `pre-commit` activé. Huit extraits de sources primaires déposés dans `docs/rd/sources-primaires/` avec URL, date et empreinte du corps : à chaque lancement, l’ancre du registre est confrontée au texte réel, un extrait modifié est refusé et une consultation de plus de 366 jours est signalée. Batterie rejouée sur tout le corpus : ancres et liens locaux des 122 pages HTML, TOML lisibles, brouillons, conflits, typographie, câblage, registre humain vide et porte du lot. `outils/test_mutations_relire_contenus.py` plante 17 fautes et exige leur refus nommé.

**Preuves dans le dépôt :**

- `docs/rd/relecture-automatique.md`
- `docs/rd/empreintes-contenus.toml`
- `docs/rd/editions-relecture.toml`
- `docs/rd/relecture-contenus.toml`
- `outils/relire-contenus.py`
- `outils/test_mutations_relire_contenus.py`
- `.github/workflows/relecture-contenus.yml`
- `.githooks/pre-commit`
- `docs/protocole-editorial.md`

**Contrôle qui la maintient :** `python3 outils/relire-contenus.py && python3 outils/test_mutations_relire_contenus.py && python3 outils/verifier-relecture-contenus.py && python3 outils/verifier-inventaire-controles.py && python3 outils/verifier-workflows.py && python3 outils/verifier-fusions.py`

**Limite — ce que cela ne prouve pas.** L’automatisation ne juge pas la vérité d’une phrase, ne fabrique ni relecture humaine, ni expertise de domaine, ni avis juridique, ni essai avec des personnes, ni validation visuelle. Les 494 empreintes du 9 novembre sont une référence de départ : `limite_reference` consigne que la relecture de fond du corpus existant (107 fiches, 81 prototypes, fond de `transparence.html`, prospective, citation signée) reste une dette visible, pas un contenu déclaré validé. Le crochet local est contournable par `--no-verify` ; la CI ne l’est pas. `relectures.toml` reste vide et `confronter-sources.py` reste hors porte de publication. Une URL seule ne suffisait plus : huit extraits sont vérifiés, mais une page source peut changer après sa consultation, et la fraîcheur ne remplace pas une nouvelle lecture.

**Suite.** À chaque édition, relire le delta, confronter les faits aux sources primaires datées, consigner la `[[edition]]` avec ses limites, puis laisser la personne juger le rendu à l’oeil ; réévaluer la fraîcheur des extraits en revue ; résorber la dette de relecture de fond par lots, sans promouvoir de statut.

Initiatives liées : `coherence-textes-publics`, `coordination-de-tous-les-agents`, `optimisation-du-site`.

### `plan-complet-rd-innovation-prospective` — Plan complet de R&D, d’innovation et de prospective

*Consignée le 2026-11-10.*

**Constat.** Le 10 novembre 2026, la personne a demandé de faire toute la R&D, l’innovation et la prospective avec un plan complet sur l’ensemble du projet. Le dépôt avait 19 initiatives, 102 avancées, une note prospective 2027–2030, un brief A/B/C non tranché et un plan ÉVA à 12 phases, mais aucune carte unique ne reliait ces pièces, leurs états, leurs portes humaines et leurs dettes. Une demande aussi large ne peut pas être exécutée par un seul agent : l’expertise compétente, des essais volontaires, un avis juridique, un CNAME et une décision associative restent des actes de personnes. La relecture de contenu et la vérification des sources, elles, sont à la charge de l’agent et font l’objet de l’avancée suivante.

**Ce que cela change.** Un plan daté cartographie les 19 initiatives en sept chantiers, cinq horizons et sept portes de décision, avec un état mesuré recalculé depuis les registres. `outils/verifier-plan-complet.py` refuse qu’une initiative, une section, un chemin local ou un repère disparaisse, et interdit toute formulation qui déclarerait la R&D terminée ou validée par une personne ; `outils/test_mutations_plan_complet.py` plante six fautes dans une copie jetable. L’inventaire des contrôles, ses comptes, le journal et la mémoire ÉVA sont tenus à jour. Aucune source de vérité, aucune page publique et aucun statut éditorial ne change.

**Preuves dans le dépôt :**

- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/portefeuille.toml`
- `docs/rd/journal.md`
- `outils/verifier-plan-complet.py`
- `outils/test_mutations_plan_complet.py`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/verifier-plan-complet.py && python3 outils/test_mutations_plan_complet.py && python3 outils/verifier-inventaire-controles.py && python3 outils/verifier-rd-continue.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier`

**Limite — ce que cela ne prouve pas.** Ce lot ne relit aucun des 81 prototypes, ne tranche aucune option A/B/C, ne modifie aucune page HTML, CSS ou JavaScript, ne déplace pas la date de revue du portefeuille, ne pose pas de CNAME, ne met pas à jour le moteur du simulateur et ne collecte aucune donnée. Il n’est ni une validation humaine du texte ou du rendu, ni une expertise de domaine, ni un avis juridique, ni un essai avec des personnes. Les chiffres du plan sont un instantané du 10 novembre 2026, à recalculer avec `outils/etat-rd.py` ; `docs/apprentissage/relectures.toml` reste vide et la dette de relecture de fond reste consignée.

**Suite.** Choisir une seule porte à ouvrir entre la revue du 2026-11-19 et la décision prospective avant le 31 janvier 2027, puis consigner ce choix dans le journal. Ne pas franchir ces portes à la place de l’association, et ne pas lui renvoyer la lecture du contenu.

Initiatives liées : `coordination-de-tous-les-agents`, `prospective-apprentissages-2030`.

### `relecture-de-contenu-des-81-prototypes` — Relecture de contenu des 81 prototypes par l’agent

*Consignée le 2026-11-10.*

**Constat.** Le 10 novembre 2026, la personne a corrigé la réponse R&D : la relecture de contenu doit être faite par l’agent. Le plan complet et la réponse précédente présentaient à tort les 81 prototypes comme une porte de relecture humaine à ouvrir et suggéraient d’attribuer des rôles de relecture. `docs/protocole-editorial.md` et `docs/rd/relecture-automatique.md` disent le contraire depuis le 7 novembre : l’agent lit le contenu et vérifie les sources, la personne garde le rendu à l’œil. Le registre des relectures humaines était vide, la sentinelle gardait 499 unités dont 473 en `reference-initiale`, et aucun constat de lecture n’existait pour les fiches.

**Ce que cela change.** L’agent lit les 11 champs éditoriaux de chacun des 81 prototypes de `docs/apprentissage/catalogue.toml`, recalcule 20 égalités arithmétiques simples sans écart, ouvre 17 pages de source déclarées et confronte énoncés, aides et corrections. Il consigne 81 entrées datées dans `docs/rd/relecture-agent-prototypes.toml` (41 sans écart détecté, 40 à trancher) et le rapport `docs/rd/relecture-agent-prototypes-2026-11-10.md`. `outils/relecture-agent-prototypes.py` vérifie la couverture, les constats, les limites et l’absence de validation inventée ; son banc de 10 mutations exige l’échec nommé. Les 81 pages passent de `reference-initiale` à `relu-par-agent` avec une `[[edition]]` datée chacune. Le plan, la note de méthode, la grille, le journal et l’inventaire sont amendés pour ne plus renvoyer la lecture à la personne. Aucune fiche, aucun catalogue, aucun statut, aucune page publique et aucune URL externe nouvelle.

**Preuves dans le dépôt :**

- `docs/rd/relecture-agent-prototypes.toml`
- `docs/rd/relecture-agent-prototypes-2026-11-10.md`
- `outils/relecture-agent-prototypes.py`
- `outils/test_mutations_relecture_agent_prototypes.py`
- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/empreintes-contenus.toml`

**Contrôle qui la maintient :** `python3 outils/relecture-agent-prototypes.py --verifier && python3 outils/test_mutations_relecture_agent_prototypes.py && python3 outils/auditer-prototypes.py --verifier && python3 outils/construire-apprentissages.py --verifier && python3 outils/verifier-plan-complet.py && python3 outils/relire-contenus.py && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Cette passe n’ouvre pas les 89 adresses uniques de source restantes, ne juge pas la vérité du monde et ne remplace pas une expertise compétente sur les 14 fiches de domaines sensibles. Elle n’est ni un avis juridique, ni un essai avec des personnes, ni une validation du rendu à l’œil, ni une promotion de statut : `docs/apprentissage/relectures.toml` reste vide et les 81 fiches gardent « Prototype à relire ». Le verdict `relue-sans-ecart` ne signifie pas « conforme ». Les 20 calculs portent sur des égalités simples ; 32 chaînes de réécriture et expressions algébriques en ont été écartées. La dette de relecture de fond des 391 autres unités reste consignée. Les chiffres sont un instantané du 10 novembre 2026.

**Suite.** Poursuivre la relecture de contenu par agent sur les adresses non ouvertes, puis laisser l’association trancher une seule décision : revue du 2026-11-19 ou décision prospective avant le 31 janvier 2027. Ne demander à la personne ni de relire ce texte ni de valider ce registre.

Initiatives liées : `relire-les-44-prototypes`, `coordination-de-tous-les-agents`, `confronter-une-affirmation-a-sa-source`.

### `retraits-demandes-sur-la-presentation-publiee` — Deux retraits demandés sur la présentation publiée

*Consignée le 2026-11-10.*

**Constat.** Le 10 novembre 2026, après la publication du parcours de présentation de l’association, la personne a demandé de supprimer deux éléments visibles sur l’accueil : la phrase « Ce résumé n’est pas un appel aux dons. » dans le paragraphe ÉVA et la carte « Siège » des repères. Le site contenait encore quatre repères, dont un extrait de l’article 1.3 des statuts, et une phrase de mise en garde que la personne ne souhaitait plus voir. Il ne s’agissait pas d’une coquille mais d’un arbitrage éditorial sur ce qui doit rester affiché.

**Ce que cela change.** `index.html` perd la phrase finale du paragraphe ÉVA et la carte `<dt>Siège</dt>` ; il reste trois repères (régime, statuts, accès au site). `verifier-integration.py` retire la phrase de ses chaînes verrouillées et refuse désormais sa réapparition comme celle de la carte. Le 20e garde-fou de `verifier-affichages.py` passe de quatre à trois repères et nomme le retour de la carte. Une mutation de plus dans le banc d’affichages (32 au total), deux cas de plus dans le banc d’intégration (13 au total). Aucun CSS, aucun JS, aucune URL externe, aucun fait nouveau : la dette de paliers reste inchangée. Journal, inventaire, 102e avancée et mémoire ÉVA régénérés ; éditions signées par la sentinelle.

**Preuves dans le dépôt :**

- `index.html`
- `outils/verifier-integration.py`
- `outils/test_mutations_integration.py`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `docs/rd/journal.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && python3 outils/test_mutations_integration.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier`

**Limite — ce que cela ne prouve pas.** Ce n’est ni une validation humaine du texte ni du rendu, ni une expertise de domaine, ni un avis juridique, ni un essai avec des personnes. Les repères restants viennent des copies locales des statuts ; leur validité juridique actuelle n’a pas été vérifiée auprès d’une source externe, et la page renvoie au texte statutaire. Le retrait du siège ne dit pas que l’information est fausse : il dit qu’elle n’est plus affichée à la demande de la personne. Un seul moteur de rendu, aucun lecteur d’écran. La dette de relecture de fond du corpus reste consignée, `relectures.toml` reste vide. Le jugement du rendu publié reste à l’œil.

**Suite.** Après fusion, suivre le déploiement Pages, relire les octets servis avec un paramètre de cache, régénérer les captures et laisser la personne juger le rendu ; ne pas étendre le retrait à d’autres pages sans demande.

Initiatives liées : `coherence-textes-publics`, `optimisation-du-site`.

### `accueil-d-apres-les-statuts-2026-11-11` — L’accueil ne représentait pas l’association : il est réécrit d’après les statuts, lus en entier

*Consignée le 2026-11-11.*

**Constat.** La personne a jugé que l’ouverture de l’accueil ne représentait pas l’association et demandé de relire les statuts pour écrire une formulation conforme. Le H1 « Apprendre, vérifier et débattre des sujets qui nous concernent » décrivait une fonction de site. Lecture faite de assets/documents/statuts-2020.pdf — 25 pages, empreinte sha256 identique à celle de docs/rd/statuts-matrice-tracabilite.toml, PDF chiffré en AES à mot de passe vide extrait par pypdf après installation de cryptography, 31862 caractères —, sept repères statutaires manquaient à l’ouverture : le slogan « La force citoyenne » (article 1), l’objet entier avec l’histoire, les traditions, la culture et l’avenir (article 2), l’organisation par territoires de vie et assemblées territoriales (préambule, 11.1, 11.6), la règle de vote des membres concernés ou impactés (3 et 5), la pépinière d’idées et les outils de formation (2), les phases du fonctionnement (11.9) et le format d’une proposition (11.8). La lede de la présentation tronquait en plus l’objet aux seuls « intérêts des personnes ».

**Ce que cela change.** index.html : H1 « Préserver, défendre et représenter la société civile. » (53 caractères), titre de page, og:title et noms JSON-LD WebSite et WebPage alignés (63 caractères), descriptions meta et JSON-LD réécrites et égales. Ouverture : slogan cité avec l’article 1, définition du territoire de vie, assemblée où les membres s’informent, se conseillent, partagent, débattent et décident ensemble, règle de vote, pépinière d’idées et outils de l’article 2, puis « Ce site est un de ces outils » avant les trois ressources inchangées. Présentation : objet complet écrit une seule fois, valeurs de l’article 3, phases de l’article 11.9, format des propositions de l’article 11.8, repère « Statuts » devenu « Décision », trois angles de lecture ancrés chacun dans un article, mention « une lecture datée, pas une interprétation juridique ». llms.txt, docs/rd-coherence-visuelle-editoriale.md et docs/protocole-editorial.md suivent. Une redite a été trouvée par les bancs et retirée : l’énumération de l’objet était écrite deux fois. Gardes amendées pour exiger ces repères : verifier-integration.py (163 contrôles, deux réécrits), verifier-plan-site.py (11 repères d’accueil ajoutés), verifier-budgets-visuels.py (plafonds abaissés : titre 73 → 63, H1 63/6/4 → 53/5/3). Bancs enrichis : test_mutations_integration.py 16 cas dont 3 nouveaux, test_mutations_plan_site.py 14 cas dont 1 nouveau. Les dix compteurs de redondance sont remesurés : neuf inchangés, sources de 16 à 15 avec son seuil abaissé. Ne sont publiés ni les noms de personnes de l’article 1, ni l’adresse du siège de l’article 1.3, ni une activité économique de l’article 2.

**Preuves dans le dépôt :**

- `index.html`
- `assets/documents/statuts-2020.pdf`
- `docs/rd/statuts-matrice-tracabilite.toml`
- `docs/rd/statuts-revue-juridique.md`
- `docs/rd/plan-site-complet-2026-11-11.md`
- `docs/rd/plan-site-complet-2026-11-11.toml`
- `outils/verifier-integration.py`
- `outils/verifier-plan-site.py`
- `outils/verifier-budgets-visuels.py`
- `outils/test_mutations_integration.py`
- `outils/test_mutations_plan_site.py`
- `docs/rd-coherence-visuelle-editoriale.md`
- `docs/protocole-editorial.md`
- `llms.txt`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-integration.py && python3 outils/verifier-plan-site.py && python3 outils/test_mutations_plan_site.py && python3 outils/test_mutations_integration.py && python3 outils/verifier-budgets-visuels.py && python3 outils/test_mutations_budgets_visuels.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-affichages.py --verifier && python3 outils/auditer-selecteurs-morts.py --verifier && python3 outils/verifier-poids-pages.py && python3 outils/test_protocole_editorial.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** La page cite les statuts, elle ne les interprète pas : aucune interprétation juridique, aucun avis de droit, aucune expertise, aucune relecture humaine de la nouvelle formulation, aucune approbation éditoriale, aucun statut promu. Aucun navigateur lancé, donc ni rendu à l’œil, ni essai de lisibilité à 320 px, ni mesure de compréhension, ni lecture d’écran ; les longueurs et les nombres de lignes restent des estimations hors ligne. Les statuts sont a-faire-relire dans la matrice de traçabilité et leur revue juridique liste quinze points de sécurité juridique à vérifier, dont les critères objectifs du corps électoral et l’absence des articles 17 et 18 : présenter le fonctionnement tel qu’il est écrit ne dit pas qu’il est en vigueur. Aucune page Web externe ouverte et www.ign.fr/ reste en HTTP 403.

**Suite.** La personne regarde la page rendue et dit si les mots des statuts sont bien ceux qu’elle veut en ouverture ; toute correction devient une édition datée avec son constat et sa limite. La publication suit la règle posée par la personne à 18 h 55 UTC — commit sur la branche de session, poussage, demande de fusion vers main, contrôles attendus, fusion, puis lecture de l’état du déploiement sur l’API du dépôt. Tenir la carte du site et les plafonds d’affichage à jour après chaque modification de l’ouverture.

Initiatives liées : `confronter-une-affirmation-a-sa-source`, `documentation-rd-eva`, `coordination-de-tous-les-agents`.

### `passe-sources-89-adresses-2026-11-11` — Les 89 adresses de source encore non ouvertes, tentées par l’agent

*Consignée le 2026-11-11.*

**Constat.** Le 10 novembre 2026, la relecture de contenu des 81 prototypes par l’agent avait ouvert 17 pages de source et laissé 89 adresses uniques non ouvertes. Le 11 novembre 2026, la personne a demandé de continuer. La charge de lecture et de vérification des sources appartient à l’agent, sans texte à relire de son côté. Le catalogue portait 105 adresses uniques pour 138 déclarations ; une ouverture de page ne prouve ni la vérité du monde, ni une expertise de domaine, ni des droits, ni une validation de personne.

**Ce que cela change.** L’agent tente les 89 adresses une à une : 83 premières tranches avec contenu, 3 pages d’erreur servies et 3 erreurs de récupération, soit 105 / 105 adresses du catalogue désormais tentées. `docs/rd/sources-ouvertes-2026-11-11.toml` et `docs/rd/sources-ouvertes-2026-11-11.md` consignent chaque référence sans schéma, les titres, les fiches, le statut, la tranche lue et un repère court. `docs/rd/relecture-agent-prototypes.toml` ajoute `passe_sources = 2026-11-11`, 102 rattachements supplémentaires, 7 déclarations sans contenu confrontable et des constats, limites et suites amendés pour les 81 fiches. `outils/verifier-sources-ouvertes.py` et son banc de 7 cas gardent les comptes et refusent une page d’erreur racontée comme un contenu. Plan, note de méthode, grille, inventaire, journal et rapport du 10 novembre sont amendés ; avancées et mémoire ÉVA régénérées. Aucune fiche, aucun statut, aucune page publique et aucune URL externe nouvelle.

**Preuves dans le dépôt :**

- `docs/rd/sources-ouvertes-2026-11-11.toml`
- `docs/rd/sources-ouvertes-2026-11-11.md`
- `docs/rd/relecture-agent-prototypes.toml`
- `outils/verifier-sources-ouvertes.py`
- `outils/test_mutations_sources_ouvertes.py`
- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/verifier-sources-ouvertes.py && python3 outils/test_mutations_sources_ouvertes.py && python3 outils/relecture-agent-prototypes.py --verifier && python3 outils/relire-contenus.py && python3 outils/verifier-plan-complet.py && python3 outils/verifier-inventaire-controles.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier`

**Limite — ce que cela ne prouve pas.** Cette passe ne transforme pas une première tranche lue en page entière validée, ni un portail en passage précis. Les 6 adresses sans contenu confrontable restent nommées : 3 pages d’erreur servies et 3 erreurs de récupération, 7 déclarations de source. Les 28 constats de source-portail, les 3 alias Python mouvants, la redirection Santé publique France, l’adéquation INRS, le constat mécanique et les 14 fiches de domaines sensibles restent ouverts. Ce lot n’est ni une expertise compétente, ni un avis juridique, ni un essai avec des personnes, ni une validation du rendu à l’œil, ni une promotion de statut. `docs/apprentissage/relectures.toml` reste vide, la dette initiale des 391 autres unités reste consignée et aucune publication, aucun poussage, aucune fusion ou certification n’est effectuée.

**Suite.** Retenter à une date écrite les 3 erreurs de récupération, chercher une page officielle de remplacement pour les 3 pages d’erreur servies, puis consigner tout nouvel extrait avant de modifier une fiche. Ne demander à la personne ni lecture de contenu ni vérification de sources.

Initiatives liées : `relire-les-44-prototypes`, `coordination-de-tous-les-agents`, `confronter-une-affirmation-a-sa-source`.

### `plan-projet-complet-2026-11-11` — Plan complet du projet : 575 fichiers, 4 cartes de cadrage et matrice de 39 actions

*Consignée le 2026-11-11.*

**Constat.** Le plan de R&D, d’innovation et de prospective existant cartographiait 19 initiatives, sept chantiers, cinq horizons et sept portes, mais aucun contrôle ne recalculait la totalité de l’arbre du dépôt : une zone pouvait disparaître de la carte sans que rien ne le dise. Par ailleurs, docs/rd/couverture-sujets.md relevait encore 4 sujets sans carte de cadrage sur les 6 sujets sans fiche du référentiel. La demande demandait de poursuivre toute la R&D, l’innovation et la prospective avec un plan complet sur l’ensemble du projet, sans renvoyer la lecture de contenu à la personne.

**Ce que cela change.** Quatre cartes de cadrage internes sont écrites pour securite-electricite, droits-travail, premiers-secours et activite-corps-securite, sans fiche, sans source externe, sans URL et sans porte franchie ; carte-lacunes.md, couverture-sujets.md et prospective-lacunes-2027.md sont régénérés. docs/rd/plan-projet-complet-2026-11-11.md et sa matrice TOML couvrent 575 fichiers présents en 11 zones, 19 initiatives, 39 actions en quatre états, 9 portes humaines ouvertes et 5 horizons, avec les 10 décisions prospectives sans regret et les concepts d’innovation bornés. outils/verifier-plan-projet.py recalcule les compteurs depuis le système de fichiers et refuse qu’une porte humaine soit racontée comme franchie ; son banc de 12 cas est câblé dans le workflow de vérification et recensé dans l’inventaire des contrôles. Plan de R&D (section 11), note de méthode, grille de relecture, journal, avancées et mémoire ÉVA sont tenus à jour ; 8 nouvelles unités sont signées par la sentinelle. Aucune URL externe nouvelle dans les livrables.

**Preuves dans le dépôt :**

- `docs/rd/plan-projet-complet-2026-11-11.md`
- `docs/rd/plan-projet-complet-2026-11-11.toml`
- `docs/rd/sujet-securite-electricite.md`
- `docs/rd/sujet-droits-travail.md`
- `docs/rd/sujet-premiers-secours.md`
- `docs/rd/sujet-activite-corps-securite.md`
- `docs/rd/carte-lacunes.md`
- `docs/rd/couverture-sujets.md`
- `docs/rd/prospective-lacunes-2027.md`
- `outils/verifier-plan-projet.py`
- `outils/test_mutations_plan_projet.py`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`
- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-plan-projet.py && python3 outils/test_mutations_plan_projet.py && python3 outils/verifier-plan-complet.py && python3 outils/verifier-inventaire-controles.py && PYTHONPATH=/tmp/pyyaml python3 outils/verifier-workflows.py && python3 outils/construire-carte-lacunes.py --verifier && python3 outils/construire-couverture-sujets.py --verifier && python3 outils/verifier-sources-ouvertes.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** L’accueil www.ign.fr/ reste en HTTP 403 et la retentative à une date ultérieure reste ouverte : l’horloge du 11 novembre 2026 n’a pas changé, aucune date n’est simulée. Les 4 cartes sont des cadrages internes sans source primaire de domaine et les 3 sujets en revue-experte gardent leur porte ; les 6 sujets restent sans fiche. Une couverture de 575 fichiers ne couvre ni tous les besoins, ni la qualité éditoriale, ni l’effet d’apprentissage, ni la vérité du monde. 387 unités restent en dette initiale consignée, 14 fiches attendent une expertise compétente, 0 relecture humaine est consignée, la décision A/B/C reste vide. Ce lot n’est ni une expertise de domaine, ni un avis juridique, ni un essai avec des personnes, ni une validation du rendu à l’œil, ni une promotion de statut, ni une publication. Aucun commit, poussage, fusion, déploiement ou certification.

**Suite.** Retenter www.ign.fr/ à une date ultérieure, reconfirmer les sources sensibles à 90 ou 180 jours, puis préparer sans les franchir les dossiers des 9 portes humaines et les 3 actions encore mécaniquement ouvertes. La revue du 2026-11-19 et la décision prospective avant le 31 janvier 2027 restent à l’association.

Initiatives liées : `coordination-de-tous-les-agents`, `cartographier-les-lacunes`, `confronter-une-affirmation-a-sa-source`, `prospective-apprentissages-2030`, `documentation-rd-eva`.

### `plan-site-complet-2026-11-11` — Plan complet du site, dix reprises mesurées et accueil refondu en une seule passe

*Consignée le 2026-11-11.*

**Constat.** En relisant l’accueil, la personne a relevé que les mêmes informations étaient reprises plusieurs fois, avec des formulations différentes : les trois mêmes ressources étaient décrites dans cinq sections différentes, la promesse de sources apparaissait 26 fois dans le <main>, l’absence de compte 5 fois, la mise au point sur le simulateur 3 fois et la réserve sur l’absence de position votée 4 fois. Le chantier ÉVA arrivait avant les ressources et deux sections distinctes invitaient à écrire à l’association. Aucune carte ne recalculait ces reprises et aucune ne disait où chaque information devait habiter.

**Ce que cela change.** docs/rd/plan-site-complet-2026-11-11.md et sa matrice TOML couvrent 19 surfaces du site, consignent 10 compteurs de redondance avant/après, trois options de brainstorming dont « ne rien construire », la théorie du changement de l’option retenue, six sections avec une information chacune et une carte de quatre portes distinctes. Le <main> de index.html passe de 8 à 6 sections et de 21 310 à 18 112 caractères : une seule description des ressources dans l’ouverture, un orienteur par questions, trois principes à la place des trois portes redondantes, quatre gestes à la place des cartes de ressources, ÉVA déplacé après les ressources, contact et partage fusionnés, une seule liste de sources. outils/verifier-plan-site.py recalcule les reprises, l’ordre des sections, les portes, les 19 surfaces et les 110 classes CSS conservées ; son banc de 13 cas est câblé dans le workflow et recensé dans l’inventaire (73 outils, 42 bancs). Le plan du projet est recalculé à 579 fichiers et sa phrase sur les pages HTML est datée ; la sentinelle garde 523 unités sous empreinte, 136 relues par agent et 387 en dette initiale consignée, la mémoire ÉVA 508 entrées et le registre 109 avancées. Aucune URL externe nouvelle dans les livrables.

**Preuves dans le dépôt :**

- `docs/rd/plan-site-complet-2026-11-11.md`
- `docs/rd/plan-site-complet-2026-11-11.toml`
- `index.html`
- `outils/verifier-plan-site.py`
- `outils/test_mutations_plan_site.py`
- `.github/workflows/verification.yml`
- `docs/rd/inventaire-controles.md`
- `docs/rd/plan-projet-complet-2026-11-11.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-plan-site.py && python3 outils/test_mutations_plan_site.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-integration.py && python3 outils/auditer-selecteurs-morts.py --verifier && python3 outils/verifier-plan-projet.py && python3 outils/verifier-inventaire-controles.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** Cette passe ne prouve ni qu’un visiteur trouve plus vite, ni que le ton des quatre questions convient, ni que le rendu plaît : aucun essai avec des personnes, aucun regard sur téléphone, clavier, zoom ou lecteur d’écran, aucune expertise de domaine, aucun avis juridique, aucune validation humaine du texte ou du rendu, aucune promotion de statut. Les 81 prototypes restent à relire par une personne compétente et docs/apprentissage/relectures.toml reste vide. Aucune page Web n’est ouverte pour ce lot : www.ign.fr/ reste en HTTP 403, la retentative à une date ultérieure reste ouverte et l’horloge du 11 novembre 2026 n’a pas changé. Aucun commit, poussage, fusion, déploiement ou certification.

**Suite.** Présenter la page refondue pour le regard à l’œil, sans renvoyer la lecture du texte à la personne ; consigner tout ajustement de rendu comme une édition datée avec constat et limite ; tenir la carte du site à jour après toute modification des pages ou de la navigation.

Initiatives liées : `coordination-de-tous-les-agents`, `cartographier-les-lacunes`, `confronter-une-affirmation-a-sa-source`, `documentation-rd-eva`.

### `publication-lot-site-2026-11-11` — Publication demandée : le lot site est commité, poussé et proposé en fusion vers main

*Consignée le 2026-11-11.*

**Constat.** Jusqu’au 11 novembre 2026, chaque lot de cette session restait dans l’arbre de travail sans commit ni poussage, et l’accueil refondu n’était visible que dans les fichiers du dépôt. La personne a demandé la publication du lot pour le voir directement sur le site : c’est la première demande explicite de publication de la session, et le besoin porte sur le rendu dans un navigateur à l’adresse publique du dépôt, pas sur une validation du texte.

**Ce que cela change.** Le lot site — index.html refondu, plan complet du site et sa matrice, verifier-plan-site.py et son banc de 13 cas, câblage dans verification.yml, inventaire à 73 outils, plan du projet recalculé à 579 fichiers, deux bancs de mutations réalignés, journal, 109e avancée, mémoire ÉVA et signatures — est commité sur la branche de session arena/4b418466-mrsc, poussé sur origin puis proposé en fusion vers main par une demande de fusion ouverte depuis cette branche, la fusion étant exécutée dans la même passe. Aucune autre branche n’est créée, poussée ni fusionnée. Les phrases « aucun commit, poussage, fusion, déploiement » du plan du site et du plan du projet sont remplacées par le fait de publication daté, et une entrée de journal décrit la chaîne deploy-pages.yml : poussée vers main, gardes rejouées, _site servi sur l’adresse publique, source Pages laissée sur « GitHub Actions » pour que docs/, outils/, api/, README.md et AGENTS.md ne soient pas publiés.

**Preuves dans le dépôt :**

- `docs/rd/journal.md`
- `docs/rd/plan-site-complet-2026-11-11.md`
- `docs/rd/plan-projet-complet-2026-11-11.md`
- `.github/workflows/deploy-pages.yml`
- `index.html`
- `docs/rd/avancees.toml`

**Contrôle qui la maintient :** `python3 outils/verifier-plan-site.py && python3 outils/test_mutations_plan_site.py && python3 outils/verifier-site-statique.py && python3 outils/verifier-integration.py && python3 outils/verifier-publication-locale.py && python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-securite.py && python3 outils/verifier-poids-pages.py && python3 outils/verifier-fichiers-servis.py && python3 outils/auditer-prototypes.py --verifier && python3 outils/registre-relecture.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && python3 outils/relire-contenus.py && git diff --check`

**Limite — ce que cela ne prouve pas.** Une fusion et un déploiement ne valident ni le texte ni le rendu : aucun essai avec des personnes, aucun regard sur téléphone, clavier, zoom ou lecteur d’écran, aucune expertise de domaine, aucun avis juridique, aucune relecture humaine consignée, aucun statut promu. docs/apprentissage/relectures.toml reste vide et les 81 prototypes restent à relire. L’état réel de la fusion, du run de publication et de l’adresse servie est lu après coup sur l’API du dépôt et rapporté, sans certification ; toute divergence fait l’objet d’une entrée suivante. Le site publié reste une proposition à relire. Aucune page Web externe n’est ouverte pour ce lot et www.ign.fr/ reste en HTTP 403, l’horloge du 11 novembre 2026 n’ayant pas changé.

**Suite.** Lire l’état du run de publication et de la source Pages après la fusion, rapporter l’adresse publique à la personne pour le regard à l’œil, puis consigner tout ajustement de rendu comme une édition datée avec son constat et sa limite. Tenir la carte du site à jour après toute modification des pages ou de la navigation.

Initiatives liées : `documentation-rd-eva`, `coordination-de-tous-les-agents`.

### `sources-complement-2026-11-11` — Complément du 11 novembre 2026 : six adresses de source sans contenu reprises

*Consignée le 2026-11-11.*

**Constat.** Le 11 novembre 2026, la passe des 89 adresses avait laissé 6 adresses sans contenu confrontable, soit 3 pages d’erreur servies et 3 erreurs de récupération, pour 7 déclarations de source. La réponse livrée annonçait l’action suivante sans la renvoyer à la personne : retenter les erreurs à une date écrite, chercher une page officielle de remplacement lue pour les pages d’erreur, puis consigner tout nouvel extrait avant de modifier une fiche. Un résultat de recherche décrivant un PDF ou une page bloquée ne vaut pas une lecture ; une page d’accueil ne suffit pas à déclarer une source-portail résolue. L’enjeu était de ne pas transformer ces remplacements en vérités ajoutées au catalogue.

**Ce que cela change.** Seconde passe datée du 11 novembre 2026 : 3 erreurs de récupération retentées en deux tranches avec paramètre de relecture puis sans paramètre, et 3 pages d’erreur servies traitées par la lecture de pages officielles. `docs/rd/sources-complement-2026-11-11.toml` et `docs/rd/sources-complement-2026-11-11.md` consignent 6 dossiers, 16 lectures datées et rattachées, 2 remplacements exacts (Assurance Maladie, Hcéres/Ofis), 2 remplacements partiels (portail et trois pages de signes INAO, page Éduscol 5712 et PDF du programme de mathématiques du cycle 3), 1 contexte officiel (MDN Endianness, Base64, TypedArray) et 1 adresse sans aucune page lue (IGN, HTTP 403). `outils/verifier-sources-ouvertes.py` confronte aussi ce complément : comptes, références sans schéma, fiches du catalogue, absence d’adresse de remplacement dans le catalogue, interdiction de raconter un accueil comme une source résolue ; son banc passe de 7 à 9 cas. Plan, journal, inventaire, grille, note de méthode, rapports des 10 et 11 novembre et mémoire ÉVA sont tenus à jour. Aucune URL externe nouvelle dans les livrables, aucune fiche modifiée, aucun statut promu, aucune écriture dans `docs/apprentissage/relectures.toml`.

**Preuves dans le dépôt :**

- `docs/rd/sources-complement-2026-11-11.toml`
- `docs/rd/sources-complement-2026-11-11.md`
- `docs/rd/sources-ouvertes-2026-11-11.md`
- `outils/verifier-sources-ouvertes.py`
- `outils/test_mutations_sources_ouvertes.py`
- `docs/rd/journal.md`
- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/verifier-sources-ouvertes.py && python3 outils/test_mutations_sources_ouvertes.py && python3 outils/relecture-agent-prototypes.py --verifier && python3 outils/relire-contenus.py && python3 outils/verifier-plan-complet.py && python3 outils/test_mutations_plan_complet.py && python3 outils/verifier-inventaire-controles.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** Cette seconde passe ne rend pas les adresses d’origine lisibles : la plaquette INAO répond toujours HTTP 500, `media/199172` reste en échec de récupération et sa variante Éduscol affiche « Page non trouvée », l’accueil IGN reste en HTTP 403 sur toutes les variantes tentées. Les pages lues à la place ne sont pas attachées aux fiches et n’ajoutent aucune adresse au catalogue. L’entrée de glossaire MDN « Byte » n’a pas d’équivalent lu, seulement trois pages de contexte. Une piste Hcéres « Des jalons fondateurs » a aussi répondu 404 et n’est pas comptée. Les extraits issus des résultats de recherche ne sont pas des lectures et ne sont pas consignés. Ce n’est ni une expertise compétente, ni un avis juridique, ni un essai avec des personnes, ni une validation du rendu à l’œil, ni une promotion de statut, ni une preuve de la vérité du monde. Les 391 unités en dette initiale restent consignées, le registre humain reste vide et aucune publication, aucun poussage, aucune fusion, aucun déploiement ni certification n’a eu lieu.

**Suite.** Retenter l’accueil IGN à une date ultérieure ; si une page de l’Institut devient lisible, la consigner avec sa date et son repère avant de modifier l’une des deux fiches de géographie. Ne pas inventer de rattachement pour la plaquette INAO, le fichier `media/199172` ou le glossaire MDN « Byte ». Laisser l’association trancher la revue du 2026-11-19 ou la décision prospective avant le 31 janvier 2027.

Initiatives liées : `relire-les-44-prototypes`, `coordination-de-tous-les-agents`, `confronter-une-affirmation-a-sa-source`.

### `sources-ign-2026-11-11` — Troisième passe du 11 novembre 2026 : accueil IGN retenté et services officiels de l’IGN lus

*Consignée le 2026-11-11.*

**Constat.** Le complément de la seconde passe du 11 novembre 2026 avait laissé l’accueil www.ign.fr/ sans aucune page lue : toutes les variantes tentées répondaient HTTP 403. Les deux fiches geo-decrire-paysage et geo-lire-legende-carte déclaraient cette source-portail comme indisponible, avec une source Éduscol déjà ouverte chacune. L’action annoncée était de retenter l’accueil, puis de consigner toute page de l’Institut réellement lue avant de modifier l’une de ces fiches. Un extrait de recherche décrivant un dossier pédagogique de l’IGN ne vaut pas une lecture, et l’ouverture d’un autre domaine officiel ne règle pas l’adresse déclarée.

**Ce que cela change.** Troisième passe datée du 11 novembre 2026 à 16 h 14 UTC : 17 tentatives consignées, dont 13 réponses HTTP 403, 1 redirection de l’ancien Géoportail, 1 page d’erreur servie à la racine de data.geopf.fr/ et 2 contenus génériques pour des fiches de données non servies. Dix pages officielles de l’IGN sont réellement lues, datées et confrontées sur cartes.gouv.fr et data.geopf.fr : fermeture du Géoportail le 30 septembre 2026, évolution de la légende du SCAN 25 du 26 janvier 2026, généralités du visualiseur du 7 octobre 2026, OCS GE du 16 décembre 2025, Plan IGN HD du 9 juillet 2026, catalogue de couches, pages Découvrir, légende OACI 2026 et tableau de composition des cartes IGN du 20 octobre 2026. docs/rd/sources-ign-2026-11-11.toml et docs/rd/sources-ign-2026-11-11.md consignent 2 confrontations avec les fiches de géographie avant toute modification : aucune fiche, aucune adresse du catalogue, aucun rattachement d’agent, aucun statut. outils/verifier-sources-ouvertes.py garde les trois passes et refuse qu’un accueil IGN soit raconté comme une page lue ou qu’un HTTP 403 soit embelli ; son banc passe de 9 à 11 cas. Plan, journal, inventaire, grille, note de méthode, rapports des 10 et 11 novembre et mémoire ÉVA sont tenus à jour. Aucune URL externe nouvelle dans les livrables et aucune écriture dans docs/apprentissage/relectures.toml.

**Preuves dans le dépôt :**

- `docs/rd/sources-ign-2026-11-11.toml`
- `docs/rd/sources-ign-2026-11-11.md`
- `docs/rd/sources-complement-2026-11-11.md`
- `docs/rd/sources-ouvertes-2026-11-11.md`
- `outils/verifier-sources-ouvertes.py`
- `outils/test_mutations_sources_ouvertes.py`
- `docs/rd/journal.md`
- `docs/rd/plan-complet-rd-innovation-prospective.md`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/verifier-sources-ouvertes.py && python3 outils/test_mutations_sources_ouvertes.py && python3 outils/relecture-agent-prototypes.py --verifier && python3 outils/relire-contenus.py && python3 outils/verifier-plan-complet.py && python3 outils/test_mutations_plan_complet.py && python3 outils/verifier-inventaire-controles.py && python3 outils/construire-avancees.py --verifier && python3 outils/memoire-eva.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** L’adresse déclarée www.ign.fr/ reste en HTTP 403 après trois passes le même jour ; les pages lues sur d’autres domaines officiels de l’IGN ne la rendent pas lisible et aucune source-portail n’est déclarée résolue. L’environnement de travail date encore du 11 novembre 2026 : la retentative à une date ultérieure annoncée dans le complément reste ouverte et cette passe ne la remplace pas. Les dossiers du magazine IGN, le livret pédagogique et la page Statut et missions n’ont pas été lus ; seuls des extraits de recherche existent. Deux fiches de données de cartes.gouv.fr ne servent qu’un bandeau générique et la légende OACI 2026 appartient au domaine aéronautique, pas à une carte fictive d’apprentissage. Les 10 pages lues donnent un contexte officiel daté, elles ne valident pas le contenu pédagogique des fiches. Ce n’est ni une expertise compétente, ni un avis juridique, ni un essai avec des personnes, ni une validation du rendu à l’œil, ni une promotion de statut, ni une preuve de la vérité du monde. Les 391 unités en dette initiale restent consignées, le registre humain reste vide et aucune publication, aucun poussage, aucune fusion, aucun déploiement ni certification n’a eu lieu.

**Suite.** Retenter www.ign.fr/ à une date ultérieure ; si une page de l’Institut devient lisible, la consigner avec sa date et son repère avant de modifier l’une des deux fiches de géographie. Ne pas importer les couleurs de la légende OACI dans la fiche de lecture de légende. Laisser l’association trancher la revue du 2026-11-19 ou la décision prospective avant le 31 janvier 2027.

Initiatives liées : `relire-les-44-prototypes`, `coordination-de-tous-les-agents`, `confronter-une-affirmation-a-sa-source`.

### `accessibilite-modules-originaux-2026-11-12` — Un module d’accessibilité se juge sur l’effet mesuré, et un produit propriétaire n’est qu’une liste de besoins

*Consignée le 2026-11-12.*

**Constat.** La demande citait deux exemples : Lisio, une surcouche d’accessibilité, et le téléservice MDPH en ligne de la CNSA. Vérification faite le jour même, Lisio est un logiciel **propriétaire et payant** : aucune licence libre, aucun code réutilisable. Le site possédait pourtant déjà six réglages (taille, contraste, espacement WCAG 1.4.12, six apparences, six présentations, lecture vocale), et trois besoins documentés n’étaient couverts par aucun : lire avec des lettres plus distinctes, supprimer les mouvements quand le système ne le demande pas, et voir les repères clavier sans les découvrir au focus. Un module ajouté sans mesure d’effet aurait ressemblé à une case cochée : trois boutons de plus, aucune preuve qu’ils changent quelque chose.

**Ce que cela change.** Trois modules originaux dans le panneau « Personnalisation » : `aide-lecture` (Verdana/Trebuchet, interlettrage 0,035 em, interligne 1,75, texte désjustifié), `mouvement-attenue` (durées à 0,001 ms, défilement non animé) et `reperes-visibles` (lien d’évitement ramené à l’écran, contour de focus à 4 px). Aucun texte, code, icône ni mise en page n’est repris des deux sites cités : une icône a été dessinée en SVG pour ce site, et les polices sont celles du système, donc sans téléchargement ni licence. Chaque module est une classe sur `<html>`, mémorisée en `localStorage`, annoncée en `role=status`, et **mesurée en navigateur** : police calculée, durée de transition calculée, `transform` du lien d’évitement, persistance entre pages, ordre des Échap. Un vingt-deuxième garde-fou lit la feuille et le script, et sept mutations prouvent qu’il mord.

**Preuves dans le dépôt :**

- `assets/js/site.js`
- `assets/css/site.css`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `outils/test-experience.cjs`
- `outils/verifier-integration.py`
- `docs/rd/accessibilite-modules-2026-11-12.md`
- `docs/rd/relecture-contenus.toml`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `MRSC_BROWSER_NODE_MODULES=/tmp/mrsc-browser/node_modules node outils/test-experience.cjs && python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && python3 outils/verifier-integration.py && python3 outils/relire-contenus.py && python3 outils/verifier-relecture-contenus.py && python3 outils/verifier-poids-pages.py`

**Limite — ce que cela ne prouve pas.** Aucun essai avec des personnes handicapées, aucune validation RGAA ou WCAG, aucune expertise orthophonique : les trois modules répondent à des besoins documentés, pas à des besoins observés sur ce site. La police « lecture facilitée » n’est pas une police conçue pour la dyslexie, seulement une police à formes distinctes, disponible partout. Le contenu n’est pas traduit en FALC — un module d’affichage ne remplace pas une réécriture. Les mesures de contraste et de débordement sont celles de Chromium sans interface sur quatre largeurs, pas d’un panel d’appareils. Le poids partagé augmente de 3,3 Kio gzip : `apprendre.html` passe de 244 à 250 Kio mobile, sous le budget de 300 Kio mais plus près.

**Suite.** Faire essayer les trois modules à des personnes concernées — dyslexie, troubles vestibulaires, navigation au clavier — et à une personne utilisant un lecteur d’écran, puis décider de garder, renommer ou retirer. Si un besoin réel apparaît, ouvrir un chantier FALC sur un petit lot de fiches plutôt que d’ajouter un quatrième module d’affichage.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`.

### `declarer-fraude-demarches-distinctes-2026-11-12` — Déclarer n’est pas un réflexe de plus : quatre démarches, quatre interlocuteurs, et une source primaire pour chacune

*Consignée le 2026-11-12.*

**Constat.** La section `#fraudes-ia` traitait la prévention, la vérification et le signalement, mais la déclaration tenait en une phrase et quatre canaux. Le mot « déclarer » n’apparaissait qu’une fois dans la page. Or les quatre démarches que le public confond — signaler à une plateforme, déclarer à sa banque, prévenir l’organisme imité, porter plainte — n’ont ni le même destinataire, ni le même effet, ni le même ordre : une opposition précède toujours une déclaration Perceval, et aucune ne vaut plainte. Le registre des sources primaires ne contenait aucune source fraude : huit domaines seulement, tous de documentation web (MDN, W3C). Citer les pages officielles françaises était donc impossible sans élargir une porte fermée.

**Ce que cela change.** Un bloc `.ai-fraud-declare` distinct dans `ia-societe.html` : six étapes ordonnées (faire le point, la banque, la déclaration en ligne, les preuves, l’organisme imité, la plainte), un tableau des sept canaux avec leur usage propre, et une mise en garde qui dit ce qu’aucune démarche ne garantit. La phrase de renvoi annonce le bloc au lieu de le résumer. Une fiche autonome `numerique-declarer-fraude` (108e du catalogue, revue à 90 jours, 8 sources documentaires) porte la même chaîne sous forme d’exercice. `relire-contenus.py` et `verifier-relecture-contenus.py` acceptent quatre éditeurs publics de plus (`service-public.gouv.fr`, `cybermalveillance.gouv.fr`, `signal-spam.fr`, `33700.fr`), nommés un par un, sans relâcher aucune exigence d’extrait, d’ancre, de « permet » ni de « limites ». La porte de relecture lit désormais **plusieurs** rapports datés, et `dates_lots` permet d’ajouter un lot sans réécrire la date du 7 novembre. Huit extraits sont mis en cache dans `docs/rd/sources-primaires/`, recopiés à la main depuis les pages lues, avec l’empreinte de leur corps.

**Preuves dans le dépôt :**

- `ia-societe.html`
- `assets/css/site.css`
- `liens-utiles.html`
- `docs/apprentissage/catalogue.toml`
- `docs/apprentissage/referentiel.toml`
- `docs/rd-ia-usages-fraudes.md`
- `docs/rd/relecture-contenus.toml`
- `docs/rd/sources-primaires/`
- `docs/rd/relecture-fraudes-declaration-2026-11-12.md`
- `outils/relire-contenus.py`
- `outils/verifier-relecture-contenus.py`
- `outils/construire-paquets-relecture.py`
- `apprendre/fiches/numerique-declarer-fraude.html`

**Contrôle qui la maintient :** `python3 outils/verifier-relecture-contenus.py && python3 outils/test_mutations_relecture_contenus.py && python3 outils/test_mutations_relire_contenus.py && python3 outils/relire-contenus.py && python3 outils/construire-apprentissages.py --verifier && python3 outils/verifier-site-statique.py && python3 outils/verifier-integration.py && python3 outils/compter-paliers.py && git diff --check`

**Limite — ce que cela ne prouve pas.** Relecture d’agent, pas d’expertise juridique : aucune qualification de faits réels, aucune opportunité de plainte tranchée, rien sur la procédure propre aux mineurs ni sur les situations transfrontalières. Les extraits sont des recopies manuelles, pas des captures automatiques : l’outil de vérification n’a pas d’accès réseau, donc l’empreinte prouve que l’extrait n’a pas bougé depuis la lecture, pas qu’il reproduit la page à l’octet près. Aucun essai avec des personnes, aucune mesure d’accessibilité réelle du nouveau bloc, aucun rendu vérifié sous 360 px. Les numéros et horaires sont datés du 12 novembre 2026 et peuvent changer. La fiche reste « Prototype à relire », aucune relecture humaine consignée, aucune publication.

**Suite.** Faire relire la fiche par une personne compétente en droit pénal ou en accompagnement des victimes, en particulier la pré-plainte THESEE et le courrier au procureur, puis vérifier à l’œil le bloc « déclarer » aux largeurs étroites. Ensuite seulement, envisager une promotion de statut — la sienne, pas celle des cinq fiches fraudes existantes.

Initiatives liées : `veille-savoirs-evolutifs`, `coherence-textes-publics`.

### `filtre-decor-aria-hidden-2026-11-12` — Un décor sans texte lisible n’est pas un texte trop petit — et le banc exécute enfin le filtre

*Consignée le 2026-11-12.*

**Constat.** Le relevé d’affichage du 6 novembre 2026 avait trouvé un faux positif : les 2 470 mesures comptaient chacune un « texte sous 12 px » qui était toujours `span.customize-settings-chevron`, un masque SVG à `font-size: 0` porteur du caractère `⌄` et déclaré `aria-hidden`. L’auditeur sortait donc en code 1 sur un site sain. Le relevé nommait la suite — « écarter les éléments aria-hidden dont le corps est nul, et nommer cet écart » — et disait pourquoi elle n’était pas faite : « elle demande un banc qui exécute réellement le filtre, alors que le banc actuel remplace le navigateur par un faux qui renvoie directement les compteurs ». Pendant ce temps, la correction la plus simple — élargir le filtre à tout `aria-hidden` — aurait tu un vrai texte visible trop petit masqué aux lecteurs d’écran.

**Ce que cela change.** `outils/auditer-affichages.mjs` écarte un élément seulement quand les trois conditions tiennent : corps nul, texte présent, **et** `aria-hidden="true"`. L’écart n’est pas silencieux : chaque mesure le publie (`decorsEcartes`, `nbDecorsEcartes`) et le bilan de fin l’annonce avec son compte. Un `aria-hidden` visible et trop petit reste compté ; un élément vide ne compte ni comme défaut ni comme écart, pour que le chiffre ne mesure pas une non-mesure. `outils/test_auditer_affichages.mjs` passe de 3 à 7 cas : aux trois modes du faux navigateur s’ajoutent quatre DOM témoins — le décor à écarter, un vrai texte de 11 px à conserver, un `aria-hidden` visible de 11 px à conserver, un `aria-hidden` vide qui ne compte ni comme défaut ni comme écart — sur lesquels le banc exécute **le code du dépôt lui-même**, en extrayant par ancres exactes la fonction de mesure que le script envoie au navigateur. `outils/verifier-affichages.py` reçoit une 21e garde, `controler_filtre_texte_fin`, et `outils/test_mutations_affichages.py` trois mutations dont une fait mordre chacun des trois pièges. L’inventaire des contrôles, `docs/rd/formats-affichage.md` et le relevé du 6 novembre reçoivent la suite datée, sans réécrire le constat d’origine.

**Preuves dans le dépôt :**

- `outils/auditer-affichages.mjs`
- `outils/test_auditer_affichages.mjs`
- `outils/verifier-affichages.py`
- `outils/test_mutations_affichages.py`
- `docs/rd/formats-affichage.md`
- `docs/rd/releve-affichages-2026-11-06.md`
- `docs/rd/inventaire-controles.md`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-affichages.py && python3 outils/test_mutations_affichages.py && node outils/test_auditer_affichages.mjs && python3 outils/verifier-inventaire-controles.py && python3 outils/relire-contenus.py && python3 outils/construire-avancees.py --verifier && git diff --check`

**Limite — ce que cela ne prouve pas.** Aucun navigateur n’a été lancé : les 2 470 mesures réelles ne sont pas rejouées, aucun rendu, aucun zoom, aucun lecteur d’écran, aucune mesure de contraste. Le banc exécute le filtre sur trois témoins écrits à la main, avec une géométrie et une cascade simulées : il prouve la règle et les trois pièges, pas la justesse d’une mesure réelle. La correction ne dit pas que le site est exempt de texte trop petit — elle retire un faux positif et laisse le critère s’appliquer à tout le reste. Aucun statut promu, aucune relecture humaine consignée, aucune publication.

**Suite.** Rejouer les 2 470 mesures dans un vrai Chromium dès qu’un navigateur est disponible, confronter le total de « texte sous 12 px » au chiffre du 6 novembre et consigner le relevé daté. Puis traiter la seconde limite du même relevé, l’emblème d’accueil agrandi 1,50× à 844 px en densité 3×, qui reste un arbitrage de dessin laissé à l’association.

Initiatives liées : `optimisation-du-site`, `poids-et-sobriete-numerique`.

### `arbre-accessibilite-2026-11-13` — Ce qu’un lecteur d’écran reçoit ne se lit pas dans le HTML : 397 listes muettes trouvées dans l’arbre

*Consignée le 2026-11-13.*

**Constat.** Le dépôt mesurait les contrastes, l’indicateur de focus, la taille des cibles, l’espacement du texte et les violations d’axe-core. Aucune de ces mesures ne dit ce que le navigateur **expose** aux technologies d’assistance : une cible peut être nommée dans le HTML et annoncée sans nom, une image `alt=""` peut rester exposée, une liste peut perdre sa sémantique. Le 13 novembre 2026, l’arbre d’accessibilité de Chromium a été lu sur les 122 pages publiées : 397 listes sans puces et sans `role="list"` sur 121 pages, dont les trois listes du pied de page présentes partout. Chromium garde la sémantique malgré `list-style: none` ; WebKit la retire — le défaut était donc invisible dans toutes les mesures du dépôt, et réel pour qui navigue avec VoiceOver.

**Ce que cela change.** Sonde `outils/mesurer-arbre-accessibilite.cjs` (CDP `Accessibility.getFullAXTree`, ordre des titres relu dans le DOM) et verdict `outils/arbre-accessibilite.py` (treize règles : langue, titre unique de niveau 1, niveaux non sautés, un `main`, repères distingués par leur nom, cibles nommées, `alt` et images décoratives retirées de l’arbre, cadres nommés, zones vivantes non masquées, listes). Correction : `role="list"` sur les 1 085 balises `ul`/`ol` du site, portées par les deux générateurs (pages Apprendre et fiches, simulateur) pour que la régénération ne défasse rien. Deux contrôles qui lisaient la balise d’ouverture mot pour mot lisent désormais la classe par expression régulière. Le relevé est câblé dans le job `graphismes`, seul job qui installe Chromium, avec annotations d’échec lisibles par l’API.

**Preuves dans le dépôt :**

- `outils/mesurer-arbre-accessibilite.cjs`
- `outils/arbre-accessibilite.py`
- `outils/test_arbre_accessibilite.py`
- `docs/rd/arbre-accessibilite-2026-11-13.md`
- `outils/construire-apprentissages.py`
- `simulateur/interface.py`
- `docs/rd/inventaire-controles.md`

**Contrôle qui la maintient :** `python3 outils/test_arbre_accessibilite.py && python3 outils/arbre-accessibilite.py --plan /tmp/arbre.json && MRSC_BROWSER_NODE_MODULES=/tmp/mrsc-browser/node_modules node outils/mesurer-arbre-accessibilite.cjs /tmp/arbre.json /tmp/rapport.json && python3 outils/arbre-accessibilite.py --controler /tmp/rapport.json && python3 outils/construire-apprentissages.py --verifier && python3 outils/construire-simulateur.py --verifier && python3 outils/verifier-workflows.py`

**Limite — ce que cela ne prouve pas.** Chromium seulement, à une largeur et sur un état par page : panneaux, menus et `<details>` fermés ne sont pas dans l’arbre. La règle des listes est **préventive** — elle protège WebKit, que ce dépôt ne peut pas mesurer — et c’est écrit dans l’outil. L’ordre des titres a d’abord produit deux faux positifs, l’arbre ne rendant pas ses nœuds dans l’ordre du document : corrigé, mais cela rappelle que la sonde elle-même n’est pas éprouvée par un banc. Un nom accessible présent peut rester incompréhensible : ce relevé ne juge pas la qualité du nom. L’iframe du simulateur n’a pas été exposée à la mesure, donc la règle « cadre nommé » n’a rien eu à juger. Aucune personne experte, aucun lecteur d’écran réel, aucune personne utilisatrice.

**Suite.** Faire relire le relevé par une personne compétente en accessibilité et faire une passe au lecteur d’écran avec une personne qui l’utilise. Ensuite : mesurer les états interactifs (panneau d’accessibilité ouvert, menu ouvert, `<details>` dépliés), éprouver l’iframe du simulateur, puis Firefox et Safari si un poste le permet.

Initiatives liées : `optimisation-du-site`, `coherence-textes-publics`.

### `une-absence-de-donnee-doit-dire-pourquoi` — Sur une carte de données publiques, le travail n’est pas la carte : c’est la case vide

*Consignée le 2026-11-14.*

**Constat.** Un simulateur de coût de la vie ne se juge pas à ce qu’il affiche quand la donnée existe, mais à ce qu’il dit quand elle manque. Sur la carte des prix de vente, une commune peut être vide pour trois raisons qui n’ont rien à voir : aucune vente enregistrée dans le fichier, commune d’Alsace-Moselle hors du champ de DVF (livre foncier), ou collecte qui n’a pas encore tourné. Une seule phrase « pas de données » confond un fait mesuré, une limite légale et une panne d’atelier ; et un total agrégé « coût de la vie » masquerait les trois en donnant un chiffre là où aucune source ne mesure rien. La tentation du chiffre unique est d’autant plus forte que la demande formulée portait sur les coûts réels de la vie.

**Ce que cela change.** Le modèle retenu n’additionne rien : population (geo.api), prix médian au m² des ventes réelles (DVF/DGFiP, Lov2) et nombre de ventes ; une médiane sous cinq ventes n’est pas publiée, et chaque absence est écrite avec sa cause. Le collecteur n’écrit **rien** si une source manque, si la licence n’est pas libre, si la couverture tombe sous 30 000 communes, si une colonne disparaît, si la médiane nationale sort de 800 à 12 000 €/m² ou si un prix apparaît en 57/67/68/976 : il sort en erreur et laisse les données précédentes avec leur date. Le fond de carte est fabriqué et vérifié (96 départements, 118 Kio, Licence Ouverte, empreinte recalculée), la page est assemblée depuis un fragment et refuse un rendu retouché à la main. Les absences sont donc des états testés, pas des accidents d’affichage.

**Preuves dans le dépôt :**

- `docs/rd/vie-chere-carte-2026-11-13.md`
- `docs/rd/sources-vie-chere.toml`
- `outils/collecter-vie-chere.py`
- `outils/test_collecte_vie_chere.py`
- `outils/preparer-fond-de-carte.py`
- `outils/construire-page-couts.py`
- `couts-vie-chere/contenu.txt`
- `couts-vie-chere.html`
- `assets/js/carte-vie-chere.js`
- `.github/workflows/collecte-vie-chere.yml`

**Contrôle qui la maintient :** `python3 outils/test_collecte_vie_chere.py && python3 outils/preparer-fond-de-carte.py --verifier && python3 outils/construire-page-couts.py --verifier && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Aucune donnée réelle n’a encore été collectée : l’atelier de l’agent n’atteint ni data.gouv.fr, ni geo.api.gouv.fr, ni l’IGN, et la collecte est déléguée au workflow, qui n’a pas encore tourné. Les cas du banc jouent la panne contre un serveur local : ils prouvent que le collecteur refuse, pas que les chiffres qu’il produira seront justes. Les contours sont ceux de 2018 et les communes sont des points, pas des polygones : « jusqu’à la ville » vaut pour la sélection et la fiche. Les loyers et les revenus manquent ; la page n’est pas dans le menu principal et le dit. Rien n’a été essayé avec une personne, ni dans Firefox ou Safari.

**Suite.** Lancer `collecte-vie-chere.yml` à la main, puis relire les médianes de Paris, de Lyon et d’un village contre les fichiers DVF publiés avant d’écrire que la carte affiche des prix réels. Ensuite seulement : trancher le lien de navigation, automatiser les revenus FiLoSoFi ou y renoncer, puis faire relire le modèle par une personne compétente en statistique publique.

Initiatives liées : `cout-de-la-vie-et-carte`, `poids-et-sobriete-numerique`, `sources-fermees-et-registre-des-refus`.

### `une-maille-qu-on-ne-peut-pas-tenir-ne-se-simule-pas` — Une maille qu’on ne peut pas tenir ne se simule pas — les loyers entrent, par agglomération

*Consignée le 2026-11-14.*

**Constat.** Trois postes de dépense sont mesurés, publiés et libres : le prix d’achat, le carburant, le loyer. Le troisième était resté dehors, avec une raison écrite — « les observatoires locaux des loyers publient par agglomération, la collecte n’est pas faite ». Cette raison protégeait d’un raccourci tentant : la source ne publie pas par commune, et la page est une carte de communes. La facilité aurait été de rattacher chaque agglomération à ses communes par le nom, ou de lire le département dans le code d’observatoire (`B1300`, `B2B00`). Les deux auraient produit une correspondance plausible, non publiée par la source : un chiffre inventé qui ne dit pas son nom, exactement ce que ce chantier s’interdit.

**Ce que cela change.** La page publie les loyers observés en 2025 par le réseau des observatoires locaux des loyers, sous Licence Ouverte 2.0 : loyer médian au m², loyer médian mensuel, surface moyenne et nombre de logements, pour chaque agglomération observée, avec le code de l’observatoire. La section écrit que la maille est l’agglomération et que la liste n’est pas un calque de la carte. `outils/collecter-loyers.py` trouve la ressource de l’année la plus récente par l’API de la fiche — l’adresse du fichier change à chaque millésime — et lit les lignes par l’API tabulaire de data.gouv.fr, qui donne le format au lieu de le faire deviner dans un CSV dont le séparateur dépend de la langue de l’export. `outils/construire-page-couts.py` rend le tableau depuis le fichier collecté, et refuse une page qui n’aurait pas été reconstruite après la collecte.

**Preuves dans le dépôt :**

- `outils/collecter-loyers.py`
- `outils/test_collecte_loyers.py`
- `outils/construire-page-couts.py`
- `couts-vie-chere/contenu.txt`
- `.github/workflows/collecte-vie-chere.yml`
- `docs/rd/sources-primaires/data-gouv-loyers-api.txt`
- `docs/rd/sources-primaires/data-gouv-loyers-fiche.txt`

**Contrôle qui la maintient :** `python3 outils/test_collecte_loyers.py && python3 outils/test_collecte_vie_chere.py && python3 outils/construire-page-couts.py --verifier && python3 outils/verifier-inventaire-controles.py`

**Limite — ce que cela ne prouve pas.** Le banc exerce vingt et un refus contre un serveur local, avec des fixtures qui reprennent les types servis par l’API — pas la source elle-même, et c’est la relecture des données qui a trouvé deux défauts que les fixtures ignoraient : aucun fichier n’a été téléchargé depuis l’atelier, et la stabilité du service n’est pas prouvée. Les médianes ne sont pas recoupées avec un observatoire local, et rien ne dit qu’un loyer médian décrive le logement qu’un ménage trouvera. La couverture dépend des territoires observés, qui ne sont pas tous les territoires habités.

**Suite.** La collecte a ensuite tourné pour de vrai, et la relecture de ses données a fait fermer sa première proposition de fusion sans fusion : le champ `nombre_logements` de la source vaut 4 pour les quatre lignes parisiennes, et une ligne s’appelle `L7500`. La colonne « logements » est retirée au profit des seules observations, la ligne est écartée et comptée. Reste à relire la nouvelle proposition de fusion, à confronter deux ou trois agglomérations à leur observatoire local, puis à passer aux revenus FiLoSoFi, dont les fichiers passent par des pages sans adresse stable.

Initiatives liées : `cout-de-la-vie-et-carte`, `sources-fermees-et-registre-des-refus`.

### `une-page-qu-on-ne-trouve-pas-n-existe-pas` — Une page qu’on ne trouve pas n’existe pas — même quand elle est juste

*Consignée le 2026-11-14.*

**Constat.** La page des coûts de la vie était en ligne, sourcée, vérifiée par quatorze contrôles… et absente du menu. Elle n’était atteignable que par le catalogue des documents et par le sitemap. Un site n’est pas un dépôt : une page qu’on ne croise pas n’existe pas pour qui ne la cherche pas déjà, et la meilleure preuve de rigueur ne sert à rien si elle reste derrière une porte qu’on n’ouvre pas. La première version l’assumait — « pas de lien dans le menu » était consigné comme dette —, ce qui était honnête et insuffisant.

**Ce que cela change.** La page entre au menu principal et au pied de page de **toutes** les pages publiques (13 pages racine, 108 fiches d’apprentissage, l’interface du simulateur), entre « Simulateur » et « Documents », sous le libellé « Coût de la vie ». Elle devient la **cinquième porte** de l’orienteur d’accueil (« Situer le coût de la vie »), figure dans le sommaire `llms.txt`, et deux contrôles empêchent la rechute : `verifier-integration.py` exige le lien de navigation sur chaque page publique et dans `llms.txt` ; `verifier-plan-site.py` lit désormais le nombre de portes dans son registre au lieu de le figer à quatre, et `verifier-site-statique.py` vérifie que les cinq propositions de l’accueil pointent vers leurs destinations. La navigation des fiches est générée : une seule liste, deux modifications, 108 pages réalignées.

**Preuves dans le dépôt :**

- `index.html`
- `llms.txt`
- `outils/construire-apprentissages.py`
- `outils/verifier-integration.py`
- `outils/verifier-plan-site.py`
- `outils/verifier-site-statique.py`
- `docs/rd/plan-site-complet-2026-11-11.toml`

**Contrôle qui la maintient :** `python3 outils/verifier-integration.py && python3 outils/verifier-plan-site.py && python3 outils/verifier-site-statique.py && python3 outils/construire-apprentissages.py --verifier && python3 outils/test_mutations_plan_site.py`

**Limite — ce que cela ne prouve pas.** L’entrée de menu est un dixième lien dans une rangée d’en-tête déjà chargée : le repli et le passage sur deux lignes n’ont pas été regardés dans un navigateur ici, seul le comptage des cadrages en intégration continue le dira. Aucun essai avec une personne n’a vérifié que « Coût de la vie » est le mot qu’un visiteur cherche — le libellé est un choix, pas une mesure. Le lien n’a pas été ajouté aux pages externes du simulateur ni aux documents PDF.

**Suite.** Lire les cadrages de l’en-tête à 360, 390 et 1440 px après publication, et faire trancher le libellé (« Coût de la vie », « Prix et loyers », « Vivre ici ») par une personne qui ne connaît pas le chantier.

Initiatives liées : `cout-de-la-vie-et-carte`, `coherence-textes-publics`.

### `chercher-une-ville-et-zoomer-jusqu-a-elle` — Chercher une ville, et zoomer jusqu’à elle : trois pannes que les chiffres ne montraient pas

*Consignée le 2026-11-15.*

**Constat.** La page promettait « une carte de France qu’on agrandit jusqu’à la ville » et un champ « Chercher une commune du département ouvert ». Ni l’un ni l’autre n’était tenu. Le zoom s’arrêtait à 1,5 degré, environ 165 km : à cette échelle une ville est un point confondu avec ses voisines, donc on ne zoomait pas jusqu’à la ville, on zoomait jusqu’au département. La recherche ne répondait rien tant qu’aucun département n’était ouvert, et ne regardait qu’un département à la fois ; elle comparait les chaînes telles quelles, si bien que « saint etienne » ne trouvait pas Saint-Étienne, et elle classait par ordre alphabétique, si bien que « lyon » proposait d’abord « Beauficel-en-Lyons ». Aucun de ces trois défauts n’était visible dans une mesure : la page se chargeait, le compte des communes était juste, les prix étaient bons.

**Ce que cela change.** Le zoom descend à 0,03 degré (environ 3 km), la vue ne sort plus de la France, et le rayon des points est calculé en pixels d’écran puis reconverti à chaque vue : un point reste cliquable au fond de zoom. Choisir une commune — par la recherche, par un clic sur la carte ou par un lien partagé — cadre la vue sur elle et pose un anneau autour d’elle. La recherche porte d’abord sur le département ouvert, puis sur toute la France métropolitaine, plie les accents, les majuscules, les apostrophes et les tirets, classe le nom exact avant les noms qui le contiennent, accepte le code INSEE seul, et se pilote au clavier avec `aria-activedescendant` et une annonce du nombre de résultats. L’adresse garde la commune (`?commune=69123`). L’index national est un dérivé de la collecte : `outils/construire-index-communes.py` l’écrit depuis les fichiers de département et refuse un code rangé ailleurs, un code en double, un nom qui est un code et un index périmé ; il ne contient que les noms et les codes, 854 Kio bruts et 266 Kio compressés, chargés au premier besoin et annoncés avant de partir. Trois essais navigateur (recherche par nom, accents et code, choix au clavier, zoom jusqu’à la ville et lien partagé) et neuf cas de banc accompagnent le tout.

**Preuves dans le dépôt :**

- `assets/js/carte-vie-chere.js`
- `outils/construire-index-communes.py`
- `outils/test_construire_index_communes.py`
- `assets/data/vie-chere/communes-index.json`
- `outils/test-experience.cjs`
- `.github/workflows/collecte-vie-chere.yml`
- `docs/rd/vie-chere-carte-2026-11-13.md`

**Contrôle qui la maintient :** `python3 outils/test_construire_index_communes.py && python3 outils/construire-index-communes.py --verifier && MRSC_BROWSER_NODE_MODULES=... node outils/test-experience.cjs && python3 outils/verifier-plan-projet.py`

**Limite — ce que cela ne prouve pas.** Les essais navigateur tournent dans un Chromium sans interface, avec un clavier simulé : ils ne remplacent ni une personne devant l’écran, ni un lecteur d’écran, ni Firefox ou Safari. La recherche ne va pas par rue ni par code postal — aucune source de la carte ne publie ces champs — et ne couvre pas l’outre-mer, absent du fond de carte. L’index est un dérivé : s’il n’est pas reconstruit après une collecte, la recherche répond juste sur les noms mais peut ignorer une commune nouvelle ; la garde le refuse, elle ne le répare pas. Les points restent des points : « jusqu’à la ville » vaut pour la sélection et la fiche, pas pour un contour communal.

**Suite.** Mesurer la recherche avec une personne qui ne connaît pas le chantier et lui demander de trouver sa commune sans consigne. Ajouter, si le budget de poids le permet, un contour communal au fond de zoom. Éprouver la carte dans Firefox et Safari, et avec un lecteur d’écran, avant de dire que la recherche fonctionne pour tout le monde.

Initiatives liées : `cout-de-la-vie-et-carte`, `coherence-textes-publics`.

### `cinquante-deux-agglomerations-un-code-ecarte` — Cinquante-deux agglomérations publiées, un code écarté, un champ qui n’est pas un compte

*Consignée le 2026-11-15.*

**Constat.** La collecte des loyers a fini par produire des chiffres réels, et ces chiffres ont dû passer une relecture avant publication : c’est elle, et non la collecte, qui a décidé de ce que la page montrerait. Deux champs de la source ne pouvaient pas être publiés tels quels. `nombre_logements` vaut 4 pour les quatre lignes parisiennes qui portent 3 879 à 10 817 observations : ce n’est pas un décompte de logements, et le publier aurait donné à lire un chiffre faux dans une colonne juste. Une ligne de la base nationale s’appelle `L7500` : un code d’observatoire à la place d’un nom de lieu, qui aurait affiché un territoire inexistant.

**Ce que cela change.** La page publie 52 agglomérations observées en 2025, sous Licence Ouverte 2.0 : loyer médian au m², loyer médian mensuel, surface moyenne et nombre d’observations, avec le code de l’observatoire. La colonne « Observations » remplace celle des logements, la ligne nommée `L7500` est écartée et la page le dit en toutes lettres, et une note de bas de tableau explique que le nombre de logements de la source n’est pas repris. Le collecteur refuse désormais un nom de territoire qui est un code, et son vérificateur refuse tout champ `logements`. Les chiffres eux-mêmes sont publiés en clair dans `assets/data/vie-chere/loyers.json`, cité par la page : un chiffre qu’on affiche sans publier sa source collectée n’est vérifiable par personne. Le plan complet du projet est resynchronisé à 738 fichiers.

**Preuves dans le dépôt :**

- `outils/collecter-loyers.py`
- `outils/test_collecte_loyers.py`
- `outils/construire-page-couts.py`
- `assets/data/vie-chere/loyers.json`
- `couts-vie-chere.html`
- `docs/rd/vie-chere-carte-2026-11-13.md`

**Contrôle qui la maintient :** `python3 outils/test_collecte_loyers.py && python3 outils/test_collecte_vie_chere.py && python3 outils/construire-page-couts.py --verifier && python3 outils/verifier-integration.py && python3 outils/verifier-plan-projet.py`

**Limite — ce que cela ne prouve pas.** La relecture a porté sur ce que la source publie et sur ce que la page en montre, pas sur la justesse des médianes : aucun loyer n’a été recoupé avec un observatoire local, et rien ne dit qu’un loyer médian décrive le logement qu’un ménage trouvera. La signification exacte de `nombre_logements` reste inconnue — le descriptif des variables est dans une archive que l’atelier n’a pas ouverte. La couverture dépend des territoires observés, qui ne sont pas tous les territoires habités, et la maille reste l’agglomération : la carte par commune ne reçoit toujours pas de loyer.

**Suite.** Confronter deux ou trois agglomérations à leur observatoire local, puis passer aux revenus et salaires, dont la source FiLoSoFi se sert en pages sans adresse stable. Un loyer publié par agglomération ne dispense pas de dire, sur la fiche communale, qu’aucune source ne le publie à cette maille.

Initiatives liées : `cout-de-la-vie-et-carte`, `sources-fermees-et-registre-des-refus`.

### `section-et-conteneur-deux-reperes-region-de-meme-nom` — Une section et son conteneur défilant ne doivent pas porter le même nom de repère

*Consignée le 2026-12-24.*

**Constat.** Le tableau synoptique ÉVA publié le 24 décembre 2026 enveloppait son conteneur défilant dans une section nommée par le même titre (« Résultats ÉVA en un coup d’œil ») : les deux portaient le même nom accessible. La mesure Chromium de l’arbre d’accessibilité de la page ÉVA seule voyait deux repères `region` de même nom et refusait la page, alors que le HTML semblait correct et que le banc logique de l’arbre (24 cas) passait — il ne mesure aucune page réelle. L’annotation publique du job ne portait que la sortie générique du processus : sans reproduction locale page par page, la cause restait une hypothèse.

**Ce que cela change.** Le conteneur défilant est nommé par la légende du tableau, avec son identifiant propre, distinct du titre de la section qui l’enveloppe. Règle réutilisable : un conteneur défilant nommé (rôle `region` et `aria-labelledby`) reçoit le nom de ce qui défile, jamais celui de la section qui l’enveloppe ; et un refus de l’arbre d’accessibilité se reproduit en local sur la seule page suspecte avant toute correction. Après correction, la mesure locale rend 0 refus et le job `graphismes` complet passe ensuite sur les 123 pages.

**Preuves dans le dépôt :**

- `eva.html`
- `outils/arbre-accessibilite.py`
- `outils/mesurer-arbre-accessibilite.cjs`
- `docs/rd/arbre-accessibilite-2026-11-13.md`
- `outils/test_arbre_accessibilite.py`

**Contrôle qui la maintient :** `python3 outils/test_arbre_accessibilite.py`

**Limite — ce que cela ne prouve pas.** La mesure locale qui a isolé la cause ne portait que sur la page ÉVA à 1280 px ; seul le job complet tranche pour les 123 pages et les autres largeurs. Le banc logique prouve que le contrôleur sait refuser un doublon, pas que les pages réelles sont conformes. Nommer le conteneur par sa légende donne un repère plus long à écouter qu’un nom court, et aucun essai avec un lecteur d’écran réel n’a été fait : leur distinction est mesurée, leur confort d’écoute ne l’est pas.

**Suite.** Appliquer la même vigilance aux conteneurs défilants nommés existants (simulateur, tableaux d’audit) : vérifier, page par page, qu’aucun repère `region` ne partage le nom accessible de la section qui l’enveloppe — ou, à défaut, consigner l’exception avec sa raison.

Initiatives liées : `documentation-rd-eva`, `optimisation-du-site`.

### `actions-ci-montees-en-version-et-signees` — Un robot peut proposer une version d’action ; seule la relecture signée peut l’appliquer

*Consignée le 2026-12-25.*

**Constat.** Cinq propositions dependabot (`setup-python`, `upload-artifact`, `cache`, `setup-node`, `upload-pages-artifact`) restaient rouges à la même étape : la sentinelle de relecture refuse toute édition de workflow non signée, et un robot de dépendances ne consigne aucune relecture. Les versions proposées n’étaient pas en cause — les jobs arrivaient jusqu’à l’étape de relecture avant d’échouer.

**Ce que cela change.** Les cinq montées de version sont appliquées avec leurs empreintes SHA complètes relevées sur les dépôts amont : `setup-python` v7.1.0 (8 workflows), `setup-node` v7.2.0, `cache` v6.1.0, `upload-artifact` v7.0.2 et `upload-pages-artifact` v5.0.1, soit 13 occurrences dans 8 fichiers, usages inchangés. Les workflows sont signés en mesure-interne : ce qu’un robot propose, la porte l’exige relu avant application. Les cinq propositions supplantées sont fermées en citant ce lot.

**Preuves dans le dépôt :**

- `.github/workflows/verification.yml`
- `.github/workflows/deploy-pages.yml`
- `.github/workflows/relecture-contenus.yml`
- `docs/rd/journal.md`

**Contrôle qui la maintient :** `python3 outils/verifier-workflows.py && python3 outils/verifier-rd-continue.py`

**Limite — ce que cela ne prouve pas.** En local, `verifier-workflows.py` juge la structure des fichiers, pas le comportement des actions montées de version : seules la CI sur des runners réels et la publication qui suit la fusion éprouvent `setup-node` v7, `cache` v6 et `upload-artifact` v7. Un retour arrière, le cas échéant, est un diff de treize empreintes.

**Suite.** À chaque nouvelle proposition dependabot sur les workflows, appliquer la montée ici avec sa signature de relecture plutôt que fusionner la proposition du robot ; fermer la proposition supplantée en citant le lot qui l’a remplacée.

Initiatives liées : `coordination-de-tous-les-agents`.

### `code-insee-repete-ne-gardait-que-le-dernier-arrondissement` — « code_insee » répété ne garde que la dernière valeur : le regroupement Paris ne lisait que le 20e arrondissement

*Consignée le 2026-12-25.*

**Constat.** La relecture des médianes relevées en direct compare Marboz, Paris et Lyon à la collecte du dépôt. À Marboz, commune à code unique, les médianes convergent (maisons 1 808 €/m² des deux côtés, appartements 2 506 contre 2 462). Mais toutes les lignes « Paris » portent le code 75120 et celles de Lyon le 69389 : les totaux le prouvent — 75120 seul annonce 3 021 mutations d’appartements, exactement la requête répétée sur vingt arrondissements, tandis que « 75101,75120 » joint par une virgule annonce 3 494, somme des deux comptes séparés (473 + 3 021). Le paramètre répété ne garde que la dernière valeur, et le banc du relais, qui cherchait les codes dans la chaîne d’URL, laissait passer la répétition.

**Ce que cela change.** Les codes sont joints par des virgules dans un seul paramètre « code_insee », dans le script de la carte comme dans le relais ; le banc analyse la requête construite et exige un seul paramètre portant la liste des vingt arrondissements parisiens. L’extrait de source est amendé d’un addendum daté qui corrige sa phrase sur la répétition, le rapport daté consigne les médianes relues (Marboz 2 506 et 1 808 €/m², Paris 20e 10 220 €/m² en maisons, Lyon 9e 4 888 €/m²), et l’inventaire des contrôles est resynchronisé (674 unités sous empreinte). Les médianes « Paris » et « Lyon » relevées avant la correction ne valaient que pour le dernier arrondissement.

**Preuves dans le dépôt :**

- `assets/js/carte-vie-chere.js`
- `api/prix-vente-live.py`
- `outils/test_prix_vente_live.py`
- `docs/rd/relecture-mediane-carte-2026-12-25.md`
- `docs/rd/sources-primaires/cerema-api-dvf-mutations.txt`

**Contrôle qui la maintient :** `python3 outils/test_prix_vente_live.py && python3 outils/verifier-relecture-contenus.py`

**Limite — ce que cela ne prouve pas.** Les lignes ont été transcrites depuis l’outil de lecture web de l’atelier puis recalculées en machine : une erreur de transcription reste possible, bornée aux lignes citées. Les médianes regroupées d’appartements de Paris et de Lyon n’ont pas été relues — la requête corrigée à vingt codes a été refusée deux fois par l’outil de lecture — et l’en-tête CORS de l’API depuis un navigateur reste non isolé.

**Suite.** Relire les médianes regroupées d’appartements de Paris et de Lyon par le relais déployé sur son hébergeur ou par un essai navigateur qui pagine la requête corrigée ; vérifier que le volume regroupé de Paris emprunte le relais plutôt que le plafond du relevé direct.

Initiatives liées : `cout-de-la-vie-et-carte`.

### `medianes-regroupees-relevees-en-ci-code-par-code` — Les médianes regroupées se relèvent en CI, code par code — et Paris regroupé dépasse les plafonds du relais

*Consignée le 2026-12-25.*

**Constat.** La suite du lot du 25 décembre demandait les médianes regroupées d’appartements de Paris et de Lyon, que la requête corrigée à vingt codes joints n’avait pas livrées (refusée deux fois par l’outil de lecture) et que le volume de Paris semblait devoir refuser au relais. Le calcul du relais tourne maintenant en CI avec réseau : chaque code INSEE est interrogé séparément, les lignes sont réunies et le même `calculer` inchangé produit les médianes — Paris appartements 9 697 €/m² sur 45 165 ventes comptées (46 294 lignes serveur), maisons 12 859 €/m² ; Lyon appartements 4 419 €/m² (10 094 ventes, 10 393 lignes), maisons 5 273 €/m² ; Marseille appartements 3 163 €/m² (16 324 ventes, 16 578 lignes), maisons 4 653 €/m². Trois obstacles d’accès sont prouvés par sondes depuis les runners : urllib refusé en 403 dès la première page, une liste de vingt codes joints refusée en 403 quand un et cinq codes joints répondent 200, des pages de 500 lignes trop lentes pour le délai de 15 s du relais.

**Ce que cela change.** Le lanceur `outils/relever-medianes-groupees.py` (banc de 4 cas) et le job `.github/workflows/releve-medianes.yml` relèvent Paris, Lyon et Marseille code par code par curl, pages de 200 lignes, et commitent le JSON daté du relevé sur la branche du lot ; le relais de production n’est pas modifié. Le rapport daté consigne les médianes, les volumes serveur et les trois constats d’accès. Le relevé tranche le périmètre de la fiche : Paris regroupé (46 513 lignes serveur) dépasse les plafonds du relais (20 000 par type, 40 000 au total) et celui du direct navigateur (12 000 lignes), donc la fiche de Paris retombe sur la collecte datée ; Lyon (10 663 lignes au total) et Marseille (18 682) tiendraient les plafonds du relais si les listes de neuf et seize codes joints passent sur l’hébergement servi.

**Preuves dans le dépôt :**

- `outils/relever-medianes-groupees.py`
- `outils/test_relever_medianes_groupees.py`
- `.github/workflows/releve-medianes.yml`
- `docs/rd/releve-medianes-groupees.json`
- `docs/rd/releve-medianes-groupees-2026-12-25.md`

**Contrôle qui la maintient :** `python3 outils/test_relever_medianes_groupees.py && python3 outils/test_prix_vente_live.py && python3 outils/verifier-workflows.py && python3 outils/verifier-relecture-contenus.py`

**Limite — ce que cela ne prouve pas.** Le relevé est exécuté par curl depuis des runners CI, jamais depuis un navigateur réel : l’en-tête CORS de l’API depuis un navigateur reste non isolé. Le refus des longues listes de codes joints est prouvé depuis les runners (20 codes refusés, 1 et 5 acceptés) ; le seuil entre 5 et 20 codes n’est pas connu et le comportement du relais joint-codes sur l’hébergement servi reste à éprouver pour Lyon (9 codes) et Marseille (16). DVF est une édition semestrielle : fenêtre relevée du 2 janvier 2025 au 30 juin 2026, dernières ventes publiées et non prix du jour.

**Suite.** Éprouver le relais déployé sur son hébergement servi (Lyon à neuf codes joints, Marseille à seize) ; pour Paris regroupé, décider en connaissance des 46 294 lignes serveur d’appartements entre un relais code par code aux plafonds relevés et une collecte datée assumée dans la fiche ; relancer le relevé à l’édition DVF suivante.

Initiatives liées : `cout-de-la-vie-et-carte`.

### `prix-de-vente-releves-a-chaque-affichage` — Les prix de vente se relèvent à chaque affichage, et un panneau aux couleurs en dur devient invisible en thème sombre

*Consignée le 2026-12-25.*

**Constat.** La fiche communale affichait les médianes d’une collecte figée du 15 novembre 2026 comme si elles étaient le prix du moment, et le bloc de styles `.couts-*` écrivait ses panneaux en couleurs claires en dur pendant que les valeurs héritaient de `--ink` : en apparence sombre, le texte devenait presque blanc sur fond resté blanc. Les deux défauts étaient invisibles aux contrôles existants, qui vérifiaient les comptes de la collecte et les jetons du thème, jamais la rencontre entre les deux.

**Ce que cela change.** À chaque affichage, la fiche relève l’API Données foncières du Cerema (DVF+ open data) par code INSEE et recalcule les médianes avec les gardes du collecteur, seuil de cinq ventes compris ; un relais du site (`api/prix-vente-live.py`, cache d’une heure) prend le relais pour les gros volumes, et la collecte datée ne sert plus que de repli nommé. DVF étant semestriel, le relevé donne les dernières ventes publiées, avec leurs dates extrêmes affichées. Le bloc `.couts-*` est recâblé sur les jetons du thème et les remplissages de la carte sont des voiles de `--blue` posés par la feuille : plus aucune couleur claire en dur ne peut rencontrer un texte de thème sombre.

**Preuves dans le dépôt :**

- `api/prix-vente-live.py`
- `outils/test_prix_vente_live.py`
- `assets/js/carte-vie-chere.js`
- `assets/css/site.css`
- `couts-vie-chere/contenu.txt`
- `couts-vie-chere.html`
- `docs/rd/prix-vente-direct-2026-12-25.md`

**Contrôle qui la maintient :** `python3 outils/test_prix_vente_live.py && python3 outils/construire-page-couts.py --verifier && python3 outils/verifier-apparences.py && python3 outils/verifier-integration.py`

**Limite — ce que cela ne prouve pas.** Aucun essai navigateur n’a été fait dans ce lot : le CORS du relevé direct depuis un navigateur et le rendu réel en apparence sombre restent à éprouver, et les bancs tournent sur des fixtures plutôt que sur la source réelle de bout en bout. Le relevé en direct ne rend pas DVF quotidien : la base reste une édition semestrielle de la DGFiP, et une médiane relevée peut différer de celle de la collecte parce que DVF+ compte une ligne par mutation là où le fichier brut compte par ligne de lot.

**Suite.** Éprouver la fiche dans un navigateur réel, en clair et en sombre, puis relire les médianes relevées de Paris, Lyon et d’une commune rurale contre les fichiers DVF publiés ; si le CORS direct est refusé partout, documenter le relais comme le chemin nominal sur l’hébergement qui le sert.

Initiatives liées : `cout-de-la-vie-et-carte`.

### `collecte-mensuelle-fusionnee-les-chiffres-a-jour-en-permanence` — La collecte mensuelle tournait depuis novembre, mais personne ne fusionnait sa proposition : les chiffres rentrent dans main

*Consignée le 2026-12-26.*

**Constat.** L’audit de fraîcheur du 26 décembre 2026 confronte chaque famille affichée à sa source : DVF édition d’octobre 2026, loyers millésime 2025 (le 2026 n’est pas publié), FiLoSoFi millésime 2023 (édition INSEE du 6 août 2026), carburants en flux direct. Les mécaniques existent et tournent : le job de collecte est planifié le 1er du mois, découvre le dernier millésime publié, signe lui-même la provenance des fichiers produits et ouvre une proposition de fusion. Mais cette proposition n’était jamais fusionnée : celle du 2 décembre 2026 (#321) est restée ouverte 24 jours. Conséquence visible côté site : du 15 novembre au 26 décembre 2026, les données servies dataient du 15 novembre et les revenus communaux — pourtant demandés par la carte à chaque affichage — étaient absents du dépôt, leurs fichiers dormant dans la proposition ouverte.

**Ce que cela change.** La collecte du 26 décembre 2026 (run 51976772558) a produit la proposition #338 — DVF recollecté, loyers 2025, revenus FiLoSoFi 2023 entrés (98 fichiers), carburants du jour, index refait — vérifiée sur ses millésimes puis fusionnée dans main ; #321 est fermée comme supplantée. Le job de relevé des médianes regroupées reçoit la même permanence : planification le 5 de chaque mois (les éditions DVF paraissent en avril et octobre), provenance auto-signée et proposition de fusion pour les exécutions depuis main. Les endpoints carburants et prix de vente en direct, eux, n’ont jamais dépendu d’une collecte.

**Preuves dans le dépôt :**

- `.github/workflows/releve-medianes.yml`
- `docs/rd/fraicheur-des-chiffres-2026-12-26.md`
- `assets/data/vie-chere/revenus/_etat.json`
- `assets/data/vie-chere/_etat.json`

**Contrôle qui la maintient :** `python3 outils/verifier-workflows.py && python3 outils/test_verifier_workflows.py && python3 outils/verifier-relecture-contenus.py`

**Limite — ce que cela ne prouve pas.** La permanence des fichiers datés tient à un geste mensuel — fusionner la proposition de collecte, dont la signature est déjà portée par le job ; sans lui, les fichiers vieillissent (cas du 15 novembre au 26 décembre 2026). L’amont fait la loi des millésimes : loyers 2026 attendus début 2027, DVF 2026 complet en avril 2027, FiLoSoFi 2024 à la prochaine édition INSEE (la précédente date du 6 août 2026). Les contours du fond de carte restent l’édition 2018, vérifiés chaque mois sans être régénérés ; le relevé direct navigateur reste conditionné au CORS non isolé, et Paris regroupé retombe sur la collecte datée.

**Suite.** Fusionner chaque mois la proposition de collecte — fermer l’ancienne comme supplantée quand deux propositions s’empilent ; vérifier au 1er février 2027 que les loyers 2026 sont entrés par la collecte mensuelle ; relancer le relevé des médianes à l’édition DVF d’avril 2027 ; éprouver le relais déployé pour Lyon (neuf codes joints) et Marseille (seize).

Initiatives liées : `cout-de-la-vie-et-carte`, `coordination-de-tous-les-agents`.

### `veille-hebdomadaire-millesimes-sources` — Une édition publiée plus récente que le snapshot devient un échec hebdomadaire visible au lieu d’un silence

*Consignée le 2026-12-27.*

**Constat.** L’audit du 27 décembre 2026 confronte chaque famille affichée à son mode réel : prix de vente et carburants sont déjà relevés en direct (navigateur, puis relais, puis snapshot daté affiché comme tel) ; les loyers sont un snapshot annuel porté par une sonde d’affichage ; les revenus FiLoSoFi 2023 sont un snapshot sans aucune sonde. Entre deux collectes mensuelles, une édition plus récente publiée par une source — FiLoSoFi 2024, loyers 2026, DVF d’avril — ne produisait aucun signal : la page continuait d’afficher l’ancien millésime. Les liens externes de la page de liens n’étaient pas davantage sondés.

**Ce que cela change.** Le job veille-fraicheur-sources (lundi 6 h 40 UTC, lecture seule) sonde les trois fiches sources officielles — mêmes adresses et mêmes lectures que les collecteurs et la carte : année la plus récente des ressources des loyers, produit CSV FR du catalogue Mélodi, ressources DVF modifiées après la collecte — et les compare aux snapshots servis (_etat.json, data-loyers-annee). Code 0 à jour, 1 dérive (échec du job, notification GitHub, conduite : lancer la collecte en avance), 2 sonde impossible nommée. Les liens externes de liens-utiles.html sont sondés en avertissement non bloquant. Banc de 13 cas sur fixtures inscrit à la porte complète.

**Preuves dans le dépôt :**

- `outils/verifier-fraicheur-sources.py`
- `outils/test_fraicheur_sources.py`
- `.github/workflows/veille-fraicheur-sources.yml`
- `docs/rd/synchronisation-figures-live-2026-12-27.md`
- `assets/data/vie-chere/_etat.json`
- `assets/data/vie-chere/revenus/_etat.json`

**Contrôle qui la maintient :** `python3 outils/test_fraicheur_sources.py && python3 outils/verifier-workflows.py`

**Limite — ce que cela ne prouve pas.** La veille signale, elle ne fusionne pas : la proposition mensuelle de collecte reste un geste humain (décision du 26 décembre), désormais rendu visible par le rouge hebdomadaire. Le signal DVF repose sur la date de modification d’une ressource (une retouche de fiche peut signaler à tort) ; les liens tiers ne sont constatés qu’en réponse HTTP ; le relevé unitaire des revenus en direct n’est pas implémenté (sonde de découverte SDMX en CI d’abord) et le relais déployé Lyon/Marseille reste à éprouver sur le site servi.

**Suite.** Sonde de découverte CI de la requête unitaire Mélodi par commune, puis relais revenus avec repli daté ; éprouver le relais déployé (Lyon neuf codes, Marseille seize) ; laisser la veille capter loyers 2026, DVF avril 2027 et FiLoSoFi 2024 dès publication.

Initiatives liées : `cout-de-la-vie-et-carte`, `coordination-de-tous-les-agents`.

## 3. Ce que ce registre ne dit pas

- Il ne dit pas qu'une fiche est relue, juste ou publiable : la relecture humaine reste dans `docs/apprentissage/relectures.toml`.
- Il ne remplace pas le journal : le journal garde l'ordre des décisions, ce registre garde ce qui reste vrai après elles.
- Il ne détecte pas une avancée devenue fausse : seule une personne qui relit le registre peut retirer une entrée.
- Il ne mesure ni usage, ni qualité, ni apprentissage : aucun chiffre d'audience n'y entre.

## 4. Ajouter une avancée

1. Vérifier que l'apprentissage reste vrai au-delà du lot : sinon, c'est une note de journal.
2. Écrire l'entrée dans `docs/rd/avancees.toml` : constat, changement, deux preuves locales au moins, contrôle exécutable, limite d'au moins 120 caractères, suite, initiative du portefeuille.
3. Régénérer avec `python3 outils/construire-avancees.py`, puis lancer `python3 outils/test_avancees.py`.
4. Retirer sans regret une entrée devenue fausse : la mémoire du projet n'est pas un palmarès.

Généré depuis `docs/rd/avancees.toml` ; vérifier avec `--verifier`.

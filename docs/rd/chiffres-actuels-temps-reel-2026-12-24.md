# Des chiffres actuels, relevés à chaque affichage

**Document de travail, daté du 24 décembre 2026.** Point traité : un chiffre
présenté comme actuel ne doit pas dater — soit il est relevé au moment de
l’affichage, soit il porte visiblement sa période et sa date de collecte.
L’audit du site a distingué quatre cas, traités différemment parce que les
sources n’ont pas la même nature.

## Carburants : relevés en direct, à chaque affichage

Le flux des prix des carburants de la DGCCRF (Licence Ouverte 2.0) est
rafraîchi toutes les dix minutes, station par station. La page « Coût de la
vie » n’en gardait que les médianes départementales d’une collecte du
15 novembre 2026 : présentées sans autre date que celle de la collecte, elles
pouvaient passer pour les prix du jour plusieurs semaines plus tard.

La page relève désormais le flux à chaque affichage, par ordre de préférence :

1. **en direct depuis le navigateur**, page par page (1 000 lignes, plafond de
   15 pages, 8 secondes par requête), en suivant `total_count` annoncé par la
   source ; les médianes sont calculées dans la page avec les mêmes gardes que
   le collecteur du dépôt (prix plausibles entre 0,50 et 3,50 €/L, au moins
   3 000 stations actives et 50 départements couverts) ;
2. **via le relais du site** `api/carburants-live` (fonction propre au site,
   déclarée dans `outils/generer-fonctions-api.py`), qui fait le même relevé
   côté serveur et le garde dix minutes en cache — la cadence de la source
   elle-même ; il répond 502 sans aucun prix si la source ne répond pas ou si
   le relevé est trop incomplet ;
3. **à défaut, la dernière collecte du site** (`carburants.json`), en le disant
   noir sur blanc : « ce ne sont pas les prix du jour », avec sa date.

Dans les deux premiers cas, la note affichée donne la date **et l’heure** du
relevé et le nombre de stations. Le banc `outils/test_carburants_live.py`
(8 cas, serveur HTTP local) éprouve la pagination, les médianes, les refus
nommés (flux tronqué, prix invraisemblables) et les réponses du gestionnaire
(200 horodaté et caché dix minutes, 502 sans prix, HEAD sans corps) ; il est
lancé par la porte courante de la CI.

## Loyers : une édition annuelle, jamais « les loyers d’aujourd’hui »

Les loyers publiés sont l’édition 2025 des observatoires locaux (réseau OLL
animé par l’ANIL). Vérification faite le 24 décembre 2026 sur l’API publique
de data.gouv.fr : aucune édition 2026 n’est publiée à ce jour. Le tableau
porte donc son millésime, la date de la ressource et celle de la collecte —
et la page interroge désormais, à chaque affichage, la fiche du jeu de
données : si une édition plus récente paraît, un bandeau annonce son titre et
sa date de modification, en rappelant que le tableau reste celui de l’édition
collectée tant que la collecte du site ne l’a pas reprise.

Même traitement, à son échelle, pour les prix de vente DVF (fichiers 2025 et
premier semestre 2026) : la bannière « Collecte du … » déjà affichée dit la
date, et rien dans la page ne les présente comme les prix du jour — il n’existe
pas de flux temps réel par commune.

## Simulateur : le relevé automatique à l’ouverture

Le simulateur avait déjà sa couche de données en direct, mais elle ne se
déclenchait qu’au clic sur « Rafraîchir les données » : à l’ouverture, le
moteur démarrait sur le contexte servi, y compris son cliché daté. La couche
d’intégration du site (`SCRIPT_LIVE` dans `outils/construire-simulateur.py`,
sans toucher à la copie du moteur ni à sa provenance) déclenche ce même
relevé, en fond, dès que le contexte initial est rendu : un seul appel, sans
bloquer l’ouverture. Le badge du moteur continue de dire le mode réellement
obtenu (live, mixte ou référence datée) avec son horodatage. Les cotations de
marchés, elles, étaient déjà relevées automatiquement au démarrage par le
moteur, et leur pastille « aucune promesse de temps réel » est conservée.

## Ce que ce lot ne prouve pas

- Le relevé direct depuis le navigateur vers `data.economie.gouv.fr` n’a pas
  pu être éprouvé depuis l’environnement de banc (pas de réseau navigateur) :
  il est borné et doublé du relais, puis du fichier daté, mais la confirmation
  du CORS sur le site publié reste à faire en conditions réelles.
- Sur GitHub Pages, où `/api` n’existe pas, le chemin « relais » répond
  simplement en erreur et le repli daté prend le relais ; le déploiement de la
  nouvelle fonction sur Vercel restera à éprouver après mise en ligne.
- Les médianes en direct sont éprouvées sur fixtures (mêmes gardes que le
  collecteur), pas sur le flux réel complet : la cohérence entre le calcul du
  navigateur, celui du relais et celui du collecteur file est une lecture, pas
  une mesure de bout en bout.
- La section revenus n’affiche rien : aucune collecte FiLoSoFi n’est présente
  dans le dépôt à ce jour (`assets/data/vie-chere/revenus/` n’existe pas), donc
  aucun chiffre de revenu n’est présenté — l’absence est dite, comme avant.

## Sources confrontées pour ce lot

- `data-economie-carburants-records` — DGCCRF / data.economie.gouv.fr,
  enregistrements des prix des carburants (API explore v2.1) :
  https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records
  (réponse du 24 décembre 2026 mise en cache dans
  `docs/rd/sources-primaires/data-economie-carburants-records.txt`).
- `data-gouv-loyers-api` — data.gouv.fr, réponse de l’API du jeu de données
  des loyers, reconfirmée le 24 décembre 2026 :
  https://www.data.gouv.fr/api/1/datasets/resultats-nationaux-des-observatoires-locaux-des-loyers/
- `data-economie-carburants-api` et `data-gouv-carburants` — fiches et export
  du même flux DGCCRF, déjà au registre.

## Source consultée le même jour pour le bilan ÉVA du site

- `amont-extension-eva` — thejmimiia-code, extension ÉVA du dépôt amont du
  simulateur (manifeste, protocole 4.2.3) :
  https://github.com/thejmimiia-code/D-mocratie-et-politique-du-peuple-pour-le-peuple-par-le-peuple/blob/HEAD/extension_eva/manifest.json
  (extrait daté du 24 décembre 2026 dans
  `docs/rd/sources-primaires/amont-extension-eva.txt`). C’est la source du
  paragraphe « extension ÉVA » ajouté le même jour à la section bilan de
  `eva.html`.

## Source complémentaire du même jour : entraînement EVA (fork nanoGPT)

- `amont-nanogpt-eva` — thejmimiia-code, configuration d’entraînement EVA du
  fork nanoGPT (course 4, Corpus_R4) :
  https://github.com/thejmimiia-code/nanoGPT/blob/master/config/train_eva_r4_course4.py
  (extrait daté du 24 décembre 2026 dans
  `docs/rd/sources-primaires/amont-nanogpt-eva.txt`). C’est la source des
  paragraphes « entraînement EVA » ajoutés le même jour à la section bilan
  de `eva.html` — l’inventaire complet des dépôts du compte (trois dépôts,
  tous publics, aucune organisation) a été refait à cette occasion.

## Source consultée le même jour pour le matériel validé (fiche NVIDIA DGX Spark)

- `nvidia-dgx-spark` — NVIDIA, fiche constructeur et spécifications officielles du DGX Spark, consultées le 24 décembre 2026 : https://www.nvidia.com/en-us/products/workstations/dgx-spark/ (extrait daté du 24 décembre 2026 dans `docs/rd/sources-primaires/nvidia-dgx-spark.txt`). C’est la source des caractéristiques constructeur citées dans la section matériel de `eva.html` (mémoire unifiée jusqu’à 128 Go, bande passante mémoire de 273 Go/s, alimentation de 240 watts). Les enveloppes maximales publiées (11 000 €, 9 000 €, 1 500 €, total 21 500 € TTC) sont une décision interne validée le même jour par Jean, fondateur, qui supervise les parties techniques et financières — pas des prix relevés dans cette fiche, qui n’en donne pas de prix européen applicable.

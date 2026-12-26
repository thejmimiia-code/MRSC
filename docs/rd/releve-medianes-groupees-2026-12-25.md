# Relevé des médianes regroupées en direct — Paris, Lyon, Marseille (25 décembre 2026)

Le lot du 25 décembre 2026 (`relecture-mediane-carte-2026-12-25.md`) a corrigé le relevé direct des prix de vente : le paramètre `code_insee` répété ne gardait que le dernier arrondissement, et les médianes « Paris » et « Lyon » lues en direct ne valaient que pour 75120 et 69389. Restait non relu le périmètre regroupé lui-même : la requête corrigée à vingt codes joints avait été refusée deux fois par l’outil de lecture web de l’atelier, et le réseau en ligne de commande de l’atelier n’atteint pas l’API. Ce rapport consigne le relevé regroupé obtenu en faisant tourner le calcul du relais en CI, avec réseau, un code INSEE à la fois. Le relevé brut est `docs/rd/releve-medianes-groupees.json`, commité sur la branche du lot par le robot du dépôt le 25 décembre 2026 à 23 h 22 UTC (run 51861767455, 23:06:38 → 23:22:49 UTC).

## Source

La source `cerema-api-dvf-mutations` (extrait `docs/rd/sources-primaires/cerema-api-dvf-mutations.txt`, consultée le 25 décembre 2026) est l’API Données foncières du Cerema, à l’adresse https://apidf.cerema.dev/dvf_opendata/mutations/ . La fiche du jeu de données est à l’adresse https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres . Les filtres sont ceux de la fiche communale : `anneemut_min=2025`, `codtypbien` 11 (appartements) ou 12 (maisons), `idnatmut=1`, `sbati_min=9`, `valeurfonc_min=1000`.

## Méthode

- Le lanceur `outils/relever-medianes-groupees.py` charge `api/prix-vente-live.py` tel quel — le relais n’est pas modifié par ce lot — et appelle son `calculer` inchangé : mêmes gardes ligne par ligne, même fenêtre depuis 2025, même refus sous cinq ventes comptées.
- Chaque commune est interrogée code par code : 20 codes pour Paris (75056 → 75101…75120), 9 pour Lyon (69123 → 69381…69389), 16 pour Marseille (13055 → 13201…13216). Les lignes des codes sont réunies avant calcul ; le lanceur consigne les codes interrogés et le total `count` renvoyé par le serveur par type (`lignes_serveur`).
- Transport : `curl` avec pages de 200 lignes, délai de 180 s et trois essais par page ; plafond propre du lanceur fixé à 250 000 lignes, refus nommé au-delà. Le banc `outils/test_relever_medianes_groupees.py` (4 cas) éprouve l’agrégation de deux codes, la construction réelle de la commande `curl`, le refus après échecs répétés et le refus d’une page sans total.
- Le job `.github/workflows/releve-medianes.yml` lance les bancs du lanceur et du relais, puis le relevé, et commite le JSON sur la branche du lot (jamais sur `main` : depuis `main`, il ouvre la branche `releve/medianes-groupees`).

## Résultats

Fenêtre des ventes comptées : du 2 janvier 2025 au 30 juin 2026 pour les trois communes. DVF est une édition semestrielle : ce sont les dernières ventes publiées, jamais des prix du jour.

| Commune | Type | Médiane (€/m²) | Ventes comptées | Lignes serveur |
| --- | --- | --- | --- | --- |
| Paris (75056) | Appartements | 9 697 | 45 165 | 46 294 |
| Paris (75056) | Maisons | 12 859 | 206 | 219 |
| Lyon (69123) | Appartements | 4 419 | 10 094 | 10 393 |
| Lyon (69123) | Maisons | 5 273 | 267 | 270 |
| Marseille (13055) | Appartements | 3 163 | 16 324 | 16 578 |
| Marseille (13055) | Maisons | 4 653 | 2 088 | 2 104 |

L’écart entre les ventes comptées et les lignes serveur est fait des lignes que les gardes écartent (ventes en l’état futur d’achèvement, mutations sur plusieurs communes, surfaces ou valeurs hors champ).

## Comparaison avec la collecte datée du dépôt

La collecte du 15 novembre 2026 (`assets/data/vie-chere/`, fichiers DVF 2025 et 2026 premier semestre) regroupe déjà Paris, Lyon et Marseille par arrondissement :

- Paris, maisons : collecte regroupée 13 229 €/m² sur 232 ventes, relevé direct 12 859 €/m² sur 206 ventes comptées — même ordre de grandeur, écart d’édition et de comptage.
- Lyon, maisons : collecte 5 518 €/m² sur 317 ventes, relevé direct 5 273 €/m² sur 267 ventes.
- Appartements regroupés : 9 697 €/m² à Paris, 4 419 €/m² à Lyon et 3 163 €/m² à Marseille sont la première lecture directe relue au périmètre regroupé ; avant la correction du 25 décembre, le direct ne lisait que le dernier arrondissement (75120 seul : 3 021 lignes d’appartements sur le serveur).

Aucune de ces médianes n’est publiée seule dans la fiche : la fiche communale relève l’API à chaque affichage et, si le direct et le relais ne répondent pas, retombe sur la collecte datée en la nommant comme telle.

## Ce que le relevé tranche pour la fiche

- Le relevé direct depuis le navigateur s’arrête à un plafond de volume (`PLAFOND_DIRECT_PRIX`, 12 000 lignes dans `assets/js/carte-vie-chere.js`). Paris (46 294 lignes d’appartements) et Marseille (16 578) le dépassent ; Lyon (10 393) y tient côté volume.
- Le relais `api/prix-vente-live.py` refuse au-delà de 20 000 lignes par type et de 40 000 lignes au total. Paris regroupé les dépasse (46 513 lignes serveur au total) : le relais refuse Paris regroupé, et la fiche de Paris retombe alors sur la collecte datée. C’est un constat de périmètre, pas une panne : le run du 25 décembre 2026 a d’abord paginé tout Paris code par code avant d’être refusé à ce plafond (run 51859888871).
- Lyon (10 663 lignes serveur au total) et Marseille (18 682) tiendraient les plafonds du relais. Reste inconnu le seuil à partir duquel l’API refuse une longue liste de codes joints : prouvé depuis les runners, 20 codes joints sont refusés quand 1 et 5 codes joints répondent 200 ; 9 codes (Lyon) et 16 codes (Marseille) n’ont pas été éprouvés sur l’hébergement servi.

## Constats d’accès depuis les runners CI (25 décembre 2026)

Trois obstacles ont été établis par les sondes du job, puis contournés dans le lanceur :

1. `urllib` est refusé en 403 dès la première page depuis les runners, avec l’agent utilisateur descriptif du relais puis avec un agent de navigateur, virgules codées `%2C` puis littérales (runs 51858776929 et 51858878562). Le lanceur passe donc par `curl`, qui répond 200 sur les mêmes cas courts depuis le même runner.
2. Une liste de vingt codes joints par des virgules dans un seul paramètre `code_insee` est refusée en 403 quand un seul code et cinq codes joints répondent 200, à filtres, taille de page et en-têtes identiques (run 51859343202). Le relevé interroge donc chaque code séparément ; le relais de production, qui joint les codes, prendra vraisemblablement le même refus pour Paris sur son hébergement — à éprouver sur l’hébergement servi.
3. Des pages de 500 lignes atteignent le délai de 15 s du relais à environ 38 Ko sur 245 Ko (run 51859526729, `curl` code 28). Le lanceur pagine par 200 lignes avec 180 s et trois essais ; le run complet a paginé Paris code par code en environ quinze minutes.

## Limites

- Le relevé a été exécuté par `curl` depuis des runners CI, jamais depuis un navigateur réel : l’en-tête CORS de l’API depuis un navigateur reste non isolé, comme aux lots précédents, et seul un essai navigateur ou l’hébergement servi peut le trancher.
- Le comportement du relais de production, qui joint les codes en un seul paramètre, reste à éprouver sur son hébergement : le refus des listes longues est prouvé depuis les runners, pas sur l’hébergement servi.
- Les médianes sont calculées par le code du relais inchangé, éprouvé par ses bancs (`outils/test_prix_vente_live.py`, 12 cas) et par le banc du lanceur ; aucun recalcul manuel n’a été fait sur les lignes.
- Le JSON est un relevé daté du 25 décembre 2026 : il vieillira avec l’édition DVF suivante. Le job se relance par `workflow_dispatch` ou `repository_dispatch` (type `releve-medianes`), ou au prochain push touchant le lanceur.

## Suite

- Éprouver le relais déployé sur son hébergement servi pour Lyon (neuf codes joints) et Marseille (seize codes joints).
- Pour Paris regroupé, décider en connaissance des 46 294 lignes serveur d’appartements : faire interroger le relais code par code avec des plafonds relevés en connaissance de cause, ou assumer la collecte datée dans la fiche de Paris en la nommant comme telle.
- Relancer le relevé à l’édition DVF suivante pour rafraîchir les médianes regroupées.

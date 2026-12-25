# Relecture des médianes relevées en direct — Marboz, Paris (20e), Lyon (9e) (25 décembre 2026)

## Ce qui a été lu

La source `cerema-api-dvf-mutations` (extrait `docs/rd/sources-primaires/cerema-api-dvf-mutations.txt`, consultée le 25 décembre 2026) est l’API Données foncières du Cerema, à l’adresse https://apidf.cerema.dev/dvf_opendata/mutations/ . Les appels ci-dessous ont été faits le 25 décembre 2026 avec les filtres de la fiche communale depuis le 1er janvier 2025 (`anneemut_min=2025`, `codtypbien` 11 ou 12, `idnatmut=1`, `sbati_min=9`, `valeurfonc_min=1000`, pages de 500). Les lignes reçues ont été filtrées avec les gardes exactes de `calculerPrixVente` dans `assets/js/carte-vie-chere.js` : `libnatmut` égal à « Vente » (les ventes en l’état futur d’achèvement sont écartées), préfixe `codtypbien` 11 ou 12, une seule commune dans `l_codinsee` et commune acceptée, valeur d’au moins 1 000 €, surface d’au moins 9 m², prix au m² entre 300 et 30 000 € ; la médiane est arrondie comme le fait le script, et les couples (valeur, surface) transcrits ont été recalculés en machine. Les médianes de comparaison sont celles de la collecte du dépôt du 15 novembre 2026 (`assets/data/vie-chere/`, fichiers DVF 2025 et 2026 premier semestre).

## Résultats

| Commune et type | Lignes lues | Ventes comptées | Médiane en direct | Médiane de la collecte |
| --- | --- | --- | --- | --- |
| Marboz (01232), appartements | 15 | 14 (1 vente en l’état futur écartée) | 2 506 €/m², ventes du 24 janvier 2025 au 24 février 2026 | 2 462 €/m², 17 ventes |
| Marboz (01232), maisons | 28 | 27 (1 mutation sur deux communes écartée) | 1 808 €/m², ventes du 3 mars 2025 au 30 avril 2026 | 1 808 €/m², 33 ventes |
| Paris, maisons — voir la limite ci-dessous | 33 | 31 (2 ventes en l’état futur écartées) | 10 220 €/m² | 13 229 €/m², 232 ventes (Paris regroupé) |
| Lyon, maisons — voir la limite ci-dessous | 31 | 31 | 4 888 €/m² | 5 518 €/m², 317 ventes (Lyon regroupé) |

Pour une commune à code unique, le relevé direct converge avec la collecte : à Marboz, la médiane des maisons est identique au euro près (1 808 €/m² des deux côtés) et celle des appartements diffère de 44 €/m² (2 506 contre 2 462), dans l’écart que créent la fenêtre (le direct court depuis le 1er janvier 2025 sans borne haute, la collecte s’arrête aux fichiers 2025 et 2026 premier semestre) et l’objet compté (une mutation dans DVF+, une ligne dans le fichier brut). La fenêtre jointe que la fiche affiche pour Marboz serait du 24 janvier 2025 au 30 avril 2026.

## Le défaut trouvé : le paramètre « code_insee » répété ne garde que la dernière valeur

Les lignes « Paris » lues pour les maisons portent toutes le code 75120, et celles de Lyon toutes le code 69389 : la requête à codes répétés ne couvre pas les arrondissements demandés. La preuve, par les totaux `count` lus le même jour avec les mêmes filtres :

- `code_insee=75120` seul annonce 3 021 mutations d’appartements ; la requête répétée sur les vingt arrondissements annonce exactement 3 021 ;
- `code_insee=75101` seul annonce 473 ;
- `code_insee=75101,75120` (un seul paramètre, joint par une virgule) annonce 3 494, somme des deux comptes séparés (473 + 3 021).

Le paramètre répété ne garde donc que sa dernière valeur. Avant la correction de ce lot, les fiches de Paris, Lyon et Marseille en relevé direct comme au relais ne couvraient que le dernier arrondissement (75120, 69389, 13216) : les médianes « Paris » et « Lyon » du tableau ci-dessus ne valent que pour le 20e arrondissement de Paris et le 9e de Lyon — les ensembles regroupés de la collecte (232 et 317 ventes de maisons) ne sont pas comparables, et les volumes d’appartements annoncés plus tôt le même jour (3 021 pour Paris, 995 pour Lyon) valaient eux aussi pour le seul dernier arrondissement. Les communes à un seul code (Marboz, Bourg-en-Bresse) n’étaient pas touchées.

La correction tient en un paramètre : les codes sont joints par des virgules dans un seul `code_insee`, dans `assets/js/carte-vie-chere.js` comme dans `api/prix-vente-live.py`. Le banc du relais analyse désormais la requête construite et exige un seul paramètre `code_insee` portant la liste jointe des vingt arrondissements parisiens — le banc précédent, qui cherchait les codes dans la chaîne, laissait passer la répétition. L’extrait de source est amendé d’un addendum daté qui corrige sa phrase sur la répétition, et le rapport de lecture du même jour qui la reprenait est supplanté sur ce point par celui-ci.

## Limites de cette relecture

- Les lignes ont été lues page par page dans l’outil de lecture web de l’atelier, sans réseau sortant en ligne de commande : les couples (valeur, surface) ont été transcrits puis recalculés en machine depuis la transcription. Une erreur de transcription reste possible sur une ligne ; les comptes de lignes et de rejets sont revérifiables par les totaux `count` et les listes de lignes écartées nommées ci-dessus (ventes en l’état futur, mutation sur deux communes).
- Les médianes regroupées d’appartements de Paris et de Lyon n’ont pas été relues : avant correction, les volumes annoncés (3 021 et 995) ne couvraient que le dernier arrondissement, et la requête corrigée à vingt codes a été refusée deux fois par l’outil de lecture. Le navigateur et le relais paginent par 500 et bornent le volume ; la logique est couverte par le banc du relais sur fixtures, pas par une pagination réelle relue ici.
- L’en-tête CORS de l’API depuis un navigateur reste non isolé, comme dans le lot précédent : si le direct est refusé, la fiche retombe sur le relais puis sur la collecte datée, et le dit.
- Après correction, le volume regroupé de Paris dépassera vraisemblablement le plafond du relevé direct dans le navigateur et passera par le relais ; sur l’hébergement qui ne sert pas le relais, la fiche retombera sur la collecte regroupée, qui est le périmètre historique.

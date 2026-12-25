# Prix de vente relevés à chaque affichage — lecture de la source (25 décembre 2026)

## Ce qui a été lu

La source `cerema-api-dvf-mutations` (extrait `docs/rd/sources-primaires/cerema-api-dvf-mutations.txt`, consultée le 25 décembre 2026) est l’API Données foncières du Cerema, à l’adresse https://apidf.cerema.dev/dvf_opendata/mutations/ . Elle sert la base DVF+ open data : les demandes de valeurs foncières de la DGFiP retraitées en mutations, une ligne par transaction.

Les appels de lecture ont établi, le 25 décembre 2026 :

- la forme JSON paginée : `count`, `next`, `previous`, `results` ;
- les champs utilisés par la fiche communale : `libnatmut`, `valeurfonc`, `sbati`, `codtypbien`, `libtypbien`, `l_codinsee`, `datemut`, `anneemut` ;
- les filtres par commune (`code_insee`, répétable), par année de mutation (`anneemut_min`), par type de bien (`codtypbien` : préfixe 11 pour les maisons, 12 pour les appartements), par nature (`idnatmut=1` pour les ventes), par surface (`sbati_min`) et par valeur (`valeurfonc_min`) ;
- les volumes annoncés pour Bourg-en-Bresse (01053) depuis 2025 : 690 mutations d’appartements et 169 mutations de maisons après les filtres ci-dessus ;
- le cas de Paris : `code_insee=75056` annonce 0 mutation, tandis que les codes d’arrondissement (75101, 75102…) répondent ; la commune est donc interrogée par ses vingt arrondissements et réunie, comme dans la collecte.

## Ce que la page en fait

À chaque affichage d’une fiche communale, la page relève cette API et recalcule les médianes au m² avec les gardes du collecteur : ventes seulement, un appartement ou une maison, une seule commune, surface d’au moins 9 m², prix au m² entre 300 et 30 000 €. Sous cinq ventes comptées, aucune médiane n’est publiée. Si le volume dépasse ce qu’un navigateur doit télécharger, le relais du site (`api/prix-vente-live.py`) calcule la même médiane. Si ni le direct ni le relais ne répondent, la fiche retombe sur la dernière collecte du dépôt, datée comme telle dans la note de la fiche.

## Limites de cette lecture

- Les appels de lecture étaient limités à une ou deux lignes : ils prouvent la forme et les totaux annoncés, pas la pagination complète de bout en bout.
- L’en-tête CORS de l’API n’a pas été observé depuis un navigateur : le relevé direct peut échouer selon les navigateurs, et le relais puis la collecte datée prennent alors le relais, ce que la fiche dit.
- Le paramètre `fields` demandé lors d’un appel test n’a pas réduit les enregistrements rendus : les pages sont lues entières, par 500.
- La fidélité du retraitement Cerema au fichier DGFiP n’est pas recoupée ici ; la licence et la fréquence semestrielle restent celles établies par la fiche DVF de data.gouv.fr.
- DVF est une édition semestrielle (avril et octobre) : le relevé donne les dernières ventes publiées, jamais les prix du jour. La note de la fiche affiche la date extrême des ventes comptées.

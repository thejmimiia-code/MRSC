# Synchronisation en direct des figures du site — audit et automatisation du 27 décembre 2026

Demande : faire la R&D et l’optimisation du site, mettre à jour les chiffres
et les liens qui doivent l’être, et automatiser les flux de synchronisation
en direct avec toutes les sources qui peuvent l’être, pour qu’aucune page ne
reste figée sur des données anciennes alors que les sources officielles
publient.

Méthode : audit du dépôt tel qu’il est (collecteurs, relais, carte, veille
existante), recomptage des volumes depuis les fichiers servis, et lecture des
gardes déjà en place. Aucune donnée externe nouvelle n’est prétendue ici :
l’environnement de travail n’a pas d’accès aux sources ; les sondes réelles
tournent en CI, où le réseau est disponible.

## Inventaire par famille de chiffres

| Famille | Source officielle | Mode constaté le 27/12/2026 | Risque de figement | Cible |
| --- | --- | --- | --- | --- |
| Prix de vente par commune | API Données foncières du Cerema, `https://apidf.cerema.dev/dvf_opendata/mutations/` | **En direct navigateur** (≤ 12 000 ventes comptées, gardes du collecteur revérifiées ligne à ligne, fenêtre depuis le 1er janvier de l’année précédente) ; au-delà, **relais du site** `api/prix-vente-live` (Paris, Lyon et Marseille réunis par arrondissements ; plafonds 20 000 lignes par type, 40 000 au total ; cache d’une heure) ; en dernier repli, snapshot de la collecte **affiché comme daté** | Faible : le snapshot ne sert que si direct et relais se taisent | Inchangé. Reste à éprouver le relais déployé tel que servi (Lyon à neuf codes joints, Marseille à seize) — non vérifiable depuis l’environnement de travail, à constater sur le site servi |
| Carburants | Flux instantané DGCCRF, `https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records` | **En direct navigateur**, puis relais `api/carburants-live`, puis instantané de la collecte mensuelle daté | Faible : deux couches en direct avant le snapshot | Inchangé |
| Loyers | Observatoires locaux des loyers, `https://www.data.gouv.fr/api/1/datasets/resultats-nationaux-des-observatoires-locaux-des-loyers/` | Snapshot annuel collecté (millésime 2025 affiché), **jamais présenté comme le loyer du jour** ; sonde d’affichage dans le navigateur qui compare l’année des titres de ressources à l’année affichée et le dit quand une édition plus récente existe | Jusqu’à un mois de retard après publication d’un nouveau millésime, le temps de la collecte mensuelle et de sa fusion | Veille CI hebdomadaire (ce lot) : la dérive devient un échec visible dès le lundi suivant. Le direct par requête est écarté : les ressources sont par observatoire (agglomération), sans mapping commune→ressource fiable, et la cadence annuelle rend le snapshot collecté adapté dès lors qu’il suit la publication |
| Revenus communaux | FiLoSoFi 2, catalogue INSEE Mélodi, `https://api.insee.fr/melodi/catalog/DS_FILOSOFI_CC` | Snapshot du millésime 2023 collecté (98 fichiers, provenance et SHA-256 dans `_etat.json`), affiché avec sa date de collecte ; **aucune sonde** ne signalait une édition 2024 | Une nouvelle édition INSEE resterait invisible jusqu’à la collecte mensuelle | Veille CI hebdomadaire (ce lot) : comparaison du millésime du catalogue à celui du snapshot. Le relevé unitaire en direct (requête SDMX Mélodi par commune) est le lot suivant : le collecteur actuel télécharge le CSV complet (5,3 Mo) et aucune requête unitaire n’est éprouvée dans le dépôt — elle se découvrira par une sonde CI avant tout code de production, jamais à l’aveugle |
| Prix de vente DVF (édition) | Fichiers semestriels DGFiP via data.gouv.fr, `https://www.data.gouv.fr/api/1/datasets/demandes-de-valeurs-foncieres/` | Snapshot de la collecte (édition d’octobre 2026, mutations au 30 juin 2026) ; les prix affichés sont relevés en direct dans la même base (voir première ligne) | Le snapshot de repli vieillit entre éditions (avril/octobre), mais les prix servis sont ceux du direct | Veille CI hebdomadaire (ce lot) : toute ressource DVF modifiée après la date de collecte est signalée pour jugement |
| Index des communes et contours | Géocodage officiel et fond IGN 2018, dérivés de la collecte | Fichiers régénérés à chaque collecte ; l’index national (945 Ko) n’est **pas** chargé avec la page : il arrive au premier besoin réel de recherche, une fois par visite | Suit le rythme de la collecte | Inchangé |
| Simulateur | Moteur copié d’un dépôt amont (provenance consignée), données publiques Eurostat/BCE/Banque mondiale/Opendatasoft pour les séries | Trois niveaux déjà : lecture réseau côté serveur, rafraîchissement par le navigateur, snapshot daté étiqueté hors ligne — le mode référence est toujours signalé à l’écran ; veille hebdomadaire existante qui rougit quand l’amont bouge | Le moteur embarqué vieillit entre copies, mais la veille le signale et la mise à jour reste une décision humaine en deux commandes | Inchangé dans ce lot |
| Pages éditoriales | Chiffres lus dans les données ou générés à la collecte | Recomptage du 27/12/2026 depuis les fichiers servis : 34 969 communes à l’index, 109 fichiers départementaux, 31 579 communes avec prix — conformes à `_etat.json` ; aucun chiffre en dur divergent trouvé dans les pages racine | Faible : les nombres suivent les fichiers | Inchangé |

Règle commune, déjà en place et conservée partout : un relevé en direct ou
via relais n’est publié que si sa forme et ses plages sont plausibles
(validation côté relais et côté navigateur, refus nommés) ; sinon, le repli
daté s’affiche **en le disant**. Aucune valeur n’est jamais inventée pour
remplir un trou.

## Ce que ce lot automatise

`outils/verifier-fraicheur-sources.py`, lancé chaque lundi à 6 h 40 UTC par
`.github/workflows/veille-fraicheur-sources.yml` (lecture seule, comme la
veille du simulateur) :

- **Sondes de millésimes** — loyers (année max des titres de ressources,
  même lecture que la carte), revenus (produit CSV FR du catalogue Mélodi,
  même choix que le collecteur), DVF (ressources semestrielles modifiées
  après la collecte, même filtre que le collecteur). Codes de sortie
  disjoints : 0 = à jour, 1 = **dérive** (édition plus récente publiée →
  échec du job, GitHub notifie, conduite : lancer la collecte en avance),
  2 = sonde impossible (la fraîcheur n’est pas prouvée, ce qui n’est pas
  « à jour »). Les sondes sont espacées d’une seconde : trois requêtes
  hebdomadaires, cadence humaine.
- **Liens externes** de `liens-utiles.html` : HEAD espacés de 0,3 s (repli
  GET partiel sur 405/501), morts listés dans le résumé de l’exécution, en
  avertissement non bloquant — la pourriture des liens tiers est fréquente
  et ne doit ni masquer une dérive ni rendre le rouge illisible.
- Banc de 13 cas sur fixtures (`outils/test_fraicheur_sources.py`), inscrit
  dans la porte complète : chaque dérive est plantée et exigée avec son
  message, une sonde impossible est prouvée sans masquer les autres
  familles.

La fusion mensuelle de la collecte reste le geste humain assumé (décision du
26 décembre) : la veille ne la remplace pas, elle la rend **visible** — une
page figée devient un échec daté dans les courriels de GitHub, plus un
silence de plusieurs semaines.

## Optimisation examinée

- **Index national paresseux** : déjà en place (chargement au premier besoin
  réel de recherche, coût annoncé avant le départ). Rien à changer.
- **Pagination des prix en direct séquentielle** : les pages de 500 lignes
  sont demandées une à une, type par type. Paralléliser serait exactement le
  trafic en rafale que les seuils de cadence humaine interdisent sur une API
  gratuite ; le relais met en cache son relevé une heure côté serveur. La
  lenteur des très grandes communes est le prix de cette politesse, et le
  plafond navigateur bascule vers le relais avant qu’elle ne morde.
- **Données d’apprentissage (`apprentissage-aventure-data.js`, 162 Ko)** :
  fichier généré, chargé par les pages d’apprentissage. Le différer ou le
  scinder exigerait de remesurer ces pages dans la porte graphique ; noté
  pour un lot dédié, pas touché ici.
- **Fond des départements (121 Ko)** : nécessaire au premier rendu de la
  carte, inchangé.

## Limites

- Les liens tiers ne sont constatés qu’en réponse HTTP : ni leur contenu, ni
  leur survie durable ne sont garantis par la sonde.
- Le signal DVF repose sur la date de modification d’une ressource : une
  retouche de fiche peut signaler à tort ; le message le dit et laisse le
  jugement à la personne.
- Une sonde impossible (source muette ou forme nouvelle) rougit aussi, avec
  un message distinct : ne pas la confondre avec une dérive, la relancer
  quand la source revient.
- Le relais prix de vente déployé (Lyon, Marseille joints) reste à éprouver
  sur le site tel que servi ; l’environnement de travail ne peut pas
  l’atteindre.

## Suites programmées

1. Sonde de découverte CI de la requête unitaire Mélodi (FiLoSoFi par
   commune), puis relais ou direct navigateur avec les mêmes gardes que les
   autres familles et le snapshot 2023 en repli daté.
2. Éprouver le relais déployé pour Lyon (neuf codes) et Marseille (seize)
   sur le site servi ; décider alors pour Paris regroupé (relais relevé
   code par code ou collecte datée assumée, déjà consigné).
3. Laisser la veille capter loyers 2026 (début 2027), DVF complet 2026
   (avril 2027) et FiLoSoFi 2024 (prochaine édition INSEE) dès publication,
   au lieu de les découvrir à la collecte suivante.

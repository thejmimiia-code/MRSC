/**
 * Carte des coûts : un fond départemental réel, des communes réelles, et des
 * chiffres seulement là où une collecte les a mesurés.
 *
 * Règles tenues par ce script :
 *  - aucun chiffre inventé : une commune sans prix n'affiche pas de prix, et la
 *    page dit pourquoi (département non collecté, hors champ de DVF, aucune
 *    vente enregistrée, ou moins de cinq ventes) ;
 *  - les prix de vente et les carburants sont relevés à chaque affichage sur
 *    leur source publique (API Données foncières du Cerema pour DVF+,
 *    flux DGCCRF pour les carburants), directement ou via le relais du site ;
 *    si la source ne répond pas, la dernière collecte du dépôt est affichée
 *    comme telle, datée — jamais présentée comme le prix du jour ;
 *  - le fond de carte, les communes et l’index viennent de fichiers du dépôt ;
 *  - la carte se pilote au clavier autant qu’à la souris.
 */
(function () {
  "use strict";

  var DOSSIER = "assets/data/vie-chere/";
  var SEUIL_VENTES = 5;
  var ECHELLE_X = Math.cos((46.5 * Math.PI) / 180);
  // Le zoom s'arrêtait à 1,5 degré, soit environ 165 km : la carte ne pouvait
  // pas descendre jusqu'à une ville, alors que la page promet « qu'on agrandit
  // jusqu'à la ville ». Le plancher est maintenant de 0,03 degré, environ 3 km,
  // et la vue ne peut plus sortir de la France.
  var LARGEUR_MIN = 0.03;
  var LARGEUR_MAX = 140;
  var LARGEUR_COMMUNE = 0.09;
  var LARGEUR_PREMIER_CLIC = 0.35;
  // Rayons en pixels d'écran, convertis à chaque vue : un point doit rester
  // cliquable au fond de zoom comme sur la carte de France.
  var RAYON_POINT_PX = 3.5;
  var RAYON_ACTIF_PX = 8;

  var racine = document.querySelector("[data-couts-vue]");
  if (!racine) return;

  var svg = racine.querySelector("[data-couts-svg]");
  var groupe = racine.querySelector("[data-couts-departements]");
  var message = racine.querySelector("[data-couts-message]");
  var etatCollecte = document.querySelector("[data-etat-collecte]");
  var choix = document.querySelector("[data-couts-departement]");
  var recherche = document.querySelector("[data-couts-recherche]");
  var listeResultats = document.querySelector("[data-couts-resultats]");
  var etatRecherche = document.querySelector("[data-couts-recherche-etat]");
  var panneau = document.querySelector("[data-couts-panneau]");
  var fiche = panneau.querySelector("[data-couts-fiche]");
  var vide = panneau.querySelector("[data-couts-vide]");
  var mensualite = document.querySelector("[data-couts-mensualite]");
  var taux = document.querySelector("[data-couts-taux]");
  var duree = document.querySelector("[data-couts-duree]");
  var resultat = document.querySelector("[data-couts-surface]");
  var blocCarburants = panneau.querySelector("[data-couts-carburants]");
  var blocRevenus = panneau.querySelector("[data-couts-revenus]");

  var fond = null;
  var carburants = null;
  var carburantsDemande = null;
  var etatRevenus = null;
  var etatRevenusDemande = null;
  var revenusParDep = {};
  var revenusDemandes = {};
  var departementOuvert = null;
  var donneesDepartement = null;
  var dateCollecteSafe = null;
  var prixAffiche = null;
  var prixEnCours = false;
  var communeChoisie = null;
  var vue = { x: 0, y: 0, largeur: 100 };
  var bornes = null;
  var indexNational = null;
  var indexDemande = null;
  var indexIndisponible = false;
  var resultats = [];
  var actif = -1;

  function dire(texte) {
    if (message) message.textContent = texte;
  }

  function euros(valeur) {
    return valeur.toLocaleString("fr-FR") + " €";
  }

  function nombre(valeur) {
    return valeur.toLocaleString("fr-FR");
  }

  /// Projection équirectangulaire corrigée en longitude : sans le cosinus de la
  /// latitude moyenne, la France paraît étirée d'un tiers vers l'est.
  function projeter(lon, lat) {
    return [lon * ECHELLE_X, -lat];
  }

  function chemin(anneaux) {
    var morceaux = [];
    for (var i = 0; i < anneaux.length; i++) {
      var anneau = anneaux[i];
      for (var j = 0; j < anneau.length; j++) {
        var point = projeter(anneau[j][0], anneau[j][1]);
        morceaux.push((j === 0 ? "M" : "L") + point[0].toFixed(3) + " " + point[1].toFixed(3));
      }
      morceaux.push("Z");
    }
    return morceaux.join("");
  }

  function appliquerVue() {
    var hauteur = vue.largeur * (racine.clientHeight / Math.max(racine.clientWidth, 1));
    svg.setAttribute("viewBox", vue.x + " " + vue.y + " " + vue.largeur + " " + hauteur);
    ajusterRayons();
  }

  /// Un rayon exprimé en pixels d'écran, ramené aux unités de la vue.
  function rayonPx(pixels) {
    return (pixels * vue.largeur) / Math.max(racine.clientWidth, 1);
  }

  function ajusterRayons() {
    var points = svg.querySelectorAll("[data-couts-communes] circle");
    var rayon = rayonPx(RAYON_POINT_PX);
    for (var i = 0; i < points.length; i++) {
      points[i].setAttribute("r", rayon.toFixed(4));
    }
    var anneau = svg.querySelector("[data-couts-choisie]");
    if (anneau) {
      anneau.setAttribute("r", rayonPx(RAYON_ACTIF_PX).toFixed(4));
      anneau.setAttribute("stroke-width", rayonPx(2).toFixed(4));
    }
    ajusterEtiquette();
  }

  /// La vue ne sort pas de la France : sans cette borne, deux flèches et l'on
  /// regardait l'Atlantique sans comprendre où l'on était.
  function bornerVue() {
    if (!bornes) return;
    var ratio = racine.clientHeight / Math.max(racine.clientWidth, 1);
    var demiX = vue.largeur / 2;
    var demiY = (vue.largeur * ratio) / 2;
    var marge = vue.largeur * 0.25;
    var centreX = vue.x + demiX;
    var centreY = vue.y + demiY;
    centreX = Math.min(Math.max(centreX, bornes.x1 - marge), bornes.x2 + marge);
    centreY = Math.min(Math.max(centreY, bornes.y1 - marge), bornes.y2 + marge);
    vue.x = centreX - demiX;
    vue.y = centreY - demiY;
  }

  function dessinerDepartements() {
    var morceau = document.createDocumentFragment();
    fond.departements.forEach(function (departement) {
      var trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
      trace.setAttribute("d", departement.p.map(chemin).join(""));
      trace.setAttribute("class", "couts-departement");
      trace.setAttribute("data-dep", departement.c);
      var titre = document.createElementNS("http://www.w3.org/2000/svg", "title");
      titre.textContent = departement.n + " (" + departement.c + ")";
      trace.appendChild(titre);
      trace.addEventListener("click", function () {
        ouvrirDepartement(departement.c);
      });
      morceau.appendChild(trace);
    });
    groupe.appendChild(morceau);
    fond.departements.forEach(function (departement) {
      var option = document.createElement("option");
      option.value = departement.c;
      option.textContent = departement.c + " — " + departement.n;
      choix.appendChild(option);
    });
  }

  function cadrer(x1, y1, x2, y2) {
    var a = projeter(x1, y1);
    var b = projeter(x2, y2);
    var largeur = Math.abs(b[0] - a[0]);
    var hauteur = Math.abs(b[1] - a[1]);
    var ratio = racine.clientHeight / Math.max(racine.clientWidth, 1);
    var besoin = Math.max(largeur, hauteur / Math.max(ratio, 0.0001));
    vue.largeur = Math.min(Math.max(besoin * 1.12, LARGEUR_MIN), LARGEUR_MAX);
    vue.x = (a[0] + b[0]) / 2 - vue.largeur / 2;
    vue.y = (a[1] + b[1]) / 2 - (vue.largeur * ratio) / 2;
    appliquerVue();
  }

  /// Cadre la carte sur une commune, sans jamais dépasser le plancher de zoom.
  function cadrerCommune(commune, largeur) {
    if (!commune) return;
    var point = projeter(commune.x, commune.y);
    var ratio = racine.clientHeight / Math.max(racine.clientWidth, 1);
    vue.largeur = Math.min(Math.max(largeur || LARGEUR_COMMUNE, LARGEUR_MIN), LARGEUR_MAX);
    vue.x = point[0] - vue.largeur / 2;
    vue.y = point[1] - (vue.largeur * ratio) / 2;
    bornerVue();
    appliquerVue();
  }

  function cadrerFrance() {
    if (!fond) return;
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    fond.departements.forEach(function (departement) {
      departement.p.forEach(function (polygone) {
        polygone.forEach(function (anneau) {
          anneau.forEach(function (point) {
            x1 = Math.min(x1, point[0]); x2 = Math.max(x2, point[0]);
            y1 = Math.min(y1, point[1]); y2 = Math.max(y2, point[1]);
          });
        });
      });
    });
    bornes = { x1: projeter(x1, y1)[0], y1: projeter(x1, y2)[1], x2: projeter(x2, y1)[0], y2: projeter(x1, y1)[1] };
    cadrer(x1, y1, x2, y2);
  }

  // Le remplissage des départements vit dans la feuille de style (voiles de
  // `--blue` par opacité) : le script ne fait que marquer le département
  // ouvert, et le thème clair comme sombre gardent leur contraste.
  function colorer() {
    var traces = groupe.querySelectorAll(".couts-departement");
    for (var i = 0; i < traces.length; i++) {
      var actif = traces[i].getAttribute("data-dep") === departementOuvert;
      traces[i].classList.toggle("est-ouvert", actif);
    }
  }

  function dateFr(iso) {
    if (!iso || iso.length < 10) return "date inconnue";
    return iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);
  }

  var LIBELLES_CARBURANTS = {
    gazole: "Gazole", sp95: "SP95", sp98: "SP98", e10: "SP95-E10", e85: "E85", gplc: "GPLc"
  };

  // Le flux des prix des carburants (DGCCRF) est rafraîchi toutes les dix
  // minutes : un fichier collecté il y a des semaines ne doit jamais être
  // présenté comme le prix du jour. À chaque affichage, la page relève donc
  // le flux en direct — ou via le relais du site quand il existe — et ne
  // retombe sur la dernière collecte que si la source ne répond pas, en la
  // datant comme telle. La pagination suit `total_count` annoncé par la
  // source, par pages de 1 000 lignes bornées en nombre et en délai, avec
  // les mêmes gardes que le collecteur du dépôt (prix plausibles entre
  // 0,50 et 3,50 €/L, au moins 3 000 stations et 50 départements couverts).
  var SOURCE_CARBURANTS = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records";
  var SOURCE_LOYERS_API = "https://www.data.gouv.fr/api/1/datasets/resultats-nationaux-des-observatoires-locaux-des-loyers/";
  var RELAIS_CARBURANTS = "api/carburants-live";
  var COLONNES_CARBURANTS = {
    gazole_prix: "gazole", sp95_prix: "sp95", sp98_prix: "sp98",
    e10_prix: "e10", e85_prix: "e85", gplc_prix: "gplc"
  };
  var PRIX_MIN = 0.5;
  var PRIX_MAX = 3.5;
  var MIN_STATIONS_DIRECT = 3000;
  var MIN_DEPARTEMENTS_DIRECT = 50;
  var PAGE_DIRECT = 1000;
  var MAX_PAGES_DIRECT = 15;
  var DELAI_DIRECT_MS = 8000;
  var carburantsMode = null;

  function requeteBornee(url, delaiMs) {
    if (typeof AbortController === "undefined") {
      return fetch(url).then(function (reponse) {
        if (!reponse.ok) throw new Error(String(reponse.status));
        return reponse.json();
      });
    }
    var controleur = new AbortController();
    var minuteur = setTimeout(function () { controleur.abort(); }, delaiMs || DELAI_DIRECT_MS);
    return fetch(url, { signal: controleur.signal })
      .then(function (reponse) {
        if (!reponse.ok) throw new Error(String(reponse.status));
        return reponse.json();
      })
      .then(
        function (donnees) { clearTimeout(minuteur); return donnees; },
        function (erreur) { clearTimeout(minuteur); throw erreur; }
      );
  }

  function heureFr(iso) {
    if (!iso || iso.length < 16) return "";
    return iso.slice(11, 16);
  }

  function medianesDirect(lignes) {
    var valeurs = {};
    var actives = 0;
    lignes.forEach(function (ligne) {
      if (!ligne || typeof ligne !== "object") return;
      var dep = String(ligne.code_departement || "").trim();
      if (!/^(\d{2}|2[AB])$/.test(dep)) return;
      var active = false;
      Object.keys(COLONNES_CARBURANTS).forEach(function (colonne) {
        var brut = ligne[colonne];
        if (typeof brut !== "number" || !isFinite(brut)) return;
        if (brut < PRIX_MIN || brut > PRIX_MAX) return;
        active = true;
        var nom = COLONNES_CARBURANTS[colonne];
        if (!valeurs[dep]) valeurs[dep] = {};
        if (!valeurs[dep][nom]) valeurs[dep][nom] = [];
        valeurs[dep][nom].push(brut);
      });
      if (active) actives += 1;
    });
    var departements = {};
    Object.keys(valeurs).forEach(function (dep) {
      Object.keys(valeurs[dep]).forEach(function (nom) {
        var prix = valeurs[dep][nom].slice().sort(function (a, b) { return a - b; });
        var milieu = Math.floor(prix.length / 2);
        var med = prix.length % 2 ? prix[milieu] : (prix[milieu - 1] + prix[milieu]) / 2;
        if (!departements[dep]) departements[dep] = {};
        departements[dep][nom] = {
          mediane: Math.round(med * 1000) / 1000,
          stations: prix.length
        };
      });
    });
    if (Object.keys(departements).length < MIN_DEPARTEMENTS_DIRECT) return null;
    return { departements: departements, stations: actives };
  }

  function releverCarburantsDirect() {
    var lignes = [];
    var total = null;
    function page(offset) {
      var url = SOURCE_CARBURANTS + "?limit=" + PAGE_DIRECT + "&offset=" + offset +
        "&order_by=code_departement&select=code_departement," +
        Object.keys(COLONNES_CARBURANTS).join(",");
      return requeteBornee(url).then(function (charge) {
        if (!charge || !Array.isArray(charge.results)) throw new Error("format inattendu");
        if (typeof charge.total_count === "number") total = charge.total_count;
        lignes = lignes.concat(charge.results);
        var suivant = offset + charge.results.length;
        if (!charge.results.length || (total !== null && suivant >= total)) return lignes;
        if (suivant / PAGE_DIRECT >= MAX_PAGES_DIRECT) throw new Error("flux trop long");
        return page(suivant);
      });
    }
    return page(0).then(function (toutes) {
      var calcul = medianesDirect(toutes);
      if (!calcul || calcul.stations < MIN_STATIONS_DIRECT) {
        throw new Error("relevé trop pauvre");
      }
      return {
        departements: calcul.departements,
        releve_le: new Date().toISOString(),
        source: { stations: calcul.stations }
      };
    });
  }

  function chargerCarburants() {
    if (!carburantsDemande) {
      carburantsDemande = releverCarburantsDirect()
        .then(function (donnees) { carburants = donnees; carburantsMode = "direct"; })
        .catch(function () {
          return requeteBornee(RELAIS_CARBURANTS).then(function (donnees) {
            if (!donnees || !donnees.departements || !donnees.releve_le) {
              throw new Error("relais sans relevé");
            }
            carburants = donnees; carburantsMode = "relais";
          });
        })
        .catch(function () {
          return charger(DOSSIER + "carburants.json").then(function (donnees) {
            carburants = donnees; carburantsMode = "collecte";
          });
        })
        .catch(function () { carburants = null; carburantsMode = null; });
    }
    return carburantsDemande;
  }

  function afficherCarburants() {
    if (!blocCarburants) return;
    var liste = blocCarburants.querySelector("[data-couts-carburants-liste]");
    var note = blocCarburants.querySelector("[data-couts-carburants-source]");
    blocCarburants.hidden = false;
    liste.textContent = "";
    var parDepartement = carburants && carburants.departements ? carburants.departements[departementOuvert] : null;
    if (!parDepartement) {
      note.textContent =
        "Aucun prix de carburant collecté pour ce département : la page ne l’estime pas et ne le remplace par aucune moyenne nationale.";
      return;
    }
    Object.keys(LIBELLES_CARBURANTS).forEach(function (cle) {
      if (!parDepartement[cle]) return;
      var ligne = document.createElement("div");
      var terme = document.createElement("dt");
      terme.textContent = LIBELLES_CARBURANTS[cle];
      var valeur = document.createElement("dd");
      valeur.textContent =
        parDepartement[cle].mediane.toFixed(3).replace(".", ",") + " €/L (" +
        nombre(parDepartement[cle].stations) + " stations)";
      ligne.appendChild(terme);
      ligne.appendChild(valeur);
      liste.appendChild(ligne);
    });
    if (carburantsMode === "direct" || carburantsMode === "relais") {
      var nStations = carburants.source && carburants.source.stations
        ? nombre(carburants.source.stations) : null;
      note.textContent =
        "Prix relevés à l’affichage de cette page, le " +
        dateFr(carburants.releve_le) + " à " + heureFr(carburants.releve_le) +
        " (flux DGCCRF, Licence Ouverte 2.0" +
        (nStations ? ", " + nStations + " stations" : "") +
        (carburantsMode === "relais" ? ", via le relais du site" : "") +
        ") : médiane des prix affichés par les stations du département. " +
        "Le prix payé dépend de la station choisie, pas du département.";
    } else {
      note.textContent =
        "La source en direct n’a pas répondu à cet affichage : médianes de la dernière collecte du site, le " +
        dateFr(carburants.collecte_le) + " — ce ne sont pas les prix du jour. " +
        "Le prix payé dépend de la station choisie, pas du département. (DGCCRF, Licence Ouverte 2.0)";
    }
  }

  // Les loyers publiés ici sont une édition annuelle : ils ne sont jamais
  // présentés comme les loyers d’aujourd’hui. Si la source en publie une
  // plus récente, la page le dit à chaque affichage plutôt que de laisser
  // croire que le tableau est à jour.
  function verifierNouveauteLoyers() {
    var bloc = document.querySelector("[data-loyers-annee]");
    var note = document.querySelector("[data-loyers-nouveaute]");
    if (!bloc || !note) return;
    var anneeAffichee = parseInt(bloc.getAttribute("data-loyers-annee"), 10);
    if (isNaN(anneeAffichee)) return;
    requeteBornee(SOURCE_LOYERS_API)
      .then(function (jeu) {
        var plusRecente = null;
        ((jeu && jeu.resources) || []).forEach(function (ressource) {
          var m = /(\d{4})/.exec(ressource.title || "");
          if (!m) return;
          var an = parseInt(m[1], 10);
          if (!plusRecente || an > plusRecente.annee) {
            plusRecente = { annee: an, titre: ressource.title, modifiee: ressource.last_modified };
          }
        });
        if (plusRecente && plusRecente.annee > anneeAffichee) {
          note.textContent =
            "Une édition plus récente est publiée par la source (« " + plusRecente.titre + " »" +
            (plusRecente.modifiee ? ", ressource modifiée le " + dateFr(plusRecente.modifiee) : "") +
            ") : le tableau ci-dessus reste celui de " + anneeAffichee +
            ", la collecte du site la reprendra à son prochain passage.";
          note.hidden = false;
        }
      })
      .catch(function () { /* Rien : le tableau daté reste affiché tel quel. */ });
  }

  // Les prix de vente relevés à chaque affichage — API Données foncières
  // du Cerema (DVF+ open data, DGFiP, Licence Ouverte 2.0).
  //
  // La collecte figée du dépôt (fichiers `d-*.json`, novembre 2026) reste le
  // fond de carte et le repli daté, mais elle ne doit plus passer pour le prix
  // du moment : à chaque fiche, la page interroge la même base DVF que celle
  // du collecteur, par code INSEE, puis recalcule les médianes au m² avec les
  // mêmes gardes que `outils/collecter-vie-chere.py` — ventes seulement
  // (`libnatmut` égal à « Vente » : les ventes en l’état futur d’achèvement
  // restent hors champ, comme dans la collecte), appartements et maisons
  // seulement (préfixes 12 et 11 du code de typologie `codtypbien`),
  // valeur d’au moins 1 000 €, surface bâtie d’au moins 9 m², prix au m²
  // plausible entre 300 et 30 000 €, mutation d’une seule commune. Une ligne
  // vaut une mutation : DVF+ agrège déjà les lots d’une même vente, donc la
  // surface est celle de la mutation entière. Sous cinq ventes comptées,
  // aucune médiane n’est publiée pour ce type.
  //
  // Fenêtre : toutes les mutations publiées depuis le 1er janvier de l’année
  // précédente. DVF est une édition semestrielle de la DGFiP (avril et
  // octobre) : le relevé donne les dernières ventes publiées, jamais des
  // prix du jour inventés à partir d’annonces. La date extrême des ventes
  // comptées est affichée dans la note de la fiche.
  //
  // Paris, Lyon et Marseille sont vendus par arrondissement dans DVF : leurs
  // codes sont interrogés ensemble et réunis sous la commune, comme le fait
  // le collecteur. Le direct navigateur suit la pagination annoncée
  // (`count`, pages de 500) bornée en pages ; au-delà du plafond direct, une
  // grande ville passe par le relais du site (`api/prix-vente-live`), qui
  // applique les mêmes gardes. Si ni le direct ni le relais ne répondent,
  // la fiche retombe sur la collecte du dépôt, datée comme telle.
  var SOURCE_PRIX_VENTE = "https://apidf.cerema.dev/dvf_opendata/mutations/";
  var RELAIS_PRIX_VENTE = "api/prix-vente-live";
  var PAGE_PRIX_VENTE = 500;
  var MAX_PAGES_PRIX_VENTE = 40;
  var PLAFOND_DIRECT_PRIX = 12000;
  var DELAI_RELAI_PRIX_MS = 45000;
  var PRIX_M2_MIN = 300;
  var PRIX_M2_MAX = 30000;
  var SURFACE_MIN_PRIX = 9;
  var VALEUR_MIN_PRIX = 1000;
  var prixDemandes = {};

  function codesRegionPour(code) {
    var codes = [];
    var debut = null;
    var fin = null;
    if (code === "75056") { debut = 75101; fin = 75120; }
    else if (code === "69123") { debut = 69381; fin = 69389; }
    else if (code === "13055") { debut = 13201; fin = 13216; }
    if (debut === null) return [code];
    for (var n = debut; n <= fin; n++) codes.push(String(n));
    return codes;
  }

  function urlPrixVente(codes, type, anneeMin, page) {
    // Un seul paramètre « code_insee » joint par des virgules : répété,
    // l’API ne garde que la dernière valeur — prouvé le 25 décembre 2026,
    // « code_insee=75101,75120 » annonce 3494, somme des deux comptes
    // séparés (473 + 3021), là où la répétition ne rendait que 75120.
    var morceaux = ["code_insee=" + codes.join(",")];
    morceaux.push("anneemut_min=" + anneeMin);
    morceaux.push("codtypbien=" + (type === "maisons" ? "11" : "12"));
    morceaux.push("idnatmut=1");
    morceaux.push("sbati_min=9");
    morceaux.push("valeurfonc_min=1000");
    morceaux.push("page_size=" + PAGE_PRIX_VENTE);
    morceaux.push("page=" + page);
    return SOURCE_PRIX_VENTE + "?" + morceaux.join("&");
  }

  function medianeDe(liste) {
    if (!liste.length) return null;
    var triee = liste.slice().sort(function (a, b) { return a - b; });
    var milieu = Math.floor(triee.length / 2);
    return triee.length % 2 ? triee[milieu] : (triee[milieu - 1] + triee[milieu]) / 2;
  }

  function calculerPrixVente(code, codes, lignesParType, anneeMin, releveLe, mode) {
    var acceptes = {};
    codes.forEach(function (c) { acceptes[c] = true; });
    var plusTot = null;
    var plusTard = null;
    var resultat = {
      commune: code,
      releve_le: releveLe,
      mode: mode,
      fenetre: { annee_min: anneeMin, du: null, au: null },
      appartements: null,
      maisons: null
    };
    ["appartements", "maisons"].forEach(function (type) {
      var prefixes = type === "appartements" ? "12" : "11";
      var prix = [];
      (lignesParType[type] || []).forEach(function (ligne) {
        if (!ligne || typeof ligne !== "object") return;
        if (String(ligne.libnatmut || "").toLowerCase() !== "vente") return;
        if (String(ligne.codtypbien || "").indexOf(prefixes) !== 0) return;
        var communesLigne = ligne.l_codinsee;
        if (!Array.isArray(communesLigne) || communesLigne.length !== 1) return;
        if (!acceptes[String(communesLigne[0])]) return;
        var valeur = parseFloat(ligne.valeurfonc);
        var surface = parseFloat(ligne.sbati);
        if (!isFinite(valeur) || !isFinite(surface)) return;
        if (valeur < VALEUR_MIN_PRIX || surface < SURFACE_MIN_PRIX) return;
        var prixM2 = valeur / surface;
        if (prixM2 < PRIX_M2_MIN || prixM2 > PRIX_M2_MAX) return;
        prix.push(prixM2);
        var jour = String(ligne.datemut || "");
        if (/^\d{4}-\d{2}-\d{2}$/.test(jour)) {
          if (!plusTot || jour < plusTot) plusTot = jour;
          if (!plusTard || jour > plusTard) plusTard = jour;
        }
      });
      var med = medianeDe(prix);
      resultat[type] = {
        mediane: med === null ? null : Math.round(med),
        ventes: prix.length
      };
    });
    resultat.fenetre.du = plusTot;
    resultat.fenetre.au = plusTard;
    return resultat;
  }

  function releverPrixVenteDirect(code) {
    var codes = codesRegionPour(code);
    var anneeMin = new Date().getFullYear() - 1;
    var lignesParType = { appartements: [], maisons: [] };
    var totaux = {};
    function chargeValidee(charge) {
      if (!charge || !Array.isArray(charge.results) || typeof charge.count !== "number") {
        throw new Error("format inattendu");
      }
      return charge;
    }
    function premierePage(type) {
      return requeteBornee(urlPrixVente(codes, type, anneeMin, 1)).then(function (charge) {
        chargeValidee(charge);
        totaux[type] = charge.count;
        lignesParType[type] = lignesParType[type].concat(charge.results);
      });
    }
    function pagesSuivantes(type) {
      var dernieres = Math.ceil((totaux[type] || 0) / PAGE_PRIX_VENTE);
      if (dernieres > MAX_PAGES_PRIX_VENTE) throw new Error("pagination trop longue");
      function page(numero) {
        if (numero > dernieres) return Promise.resolve();
        return requeteBornee(urlPrixVente(codes, type, anneeMin, numero))
          .then(function (charge) {
            chargeValidee(charge);
            lignesParType[type] = lignesParType[type].concat(charge.results);
            return page(numero + 1);
          });
      }
      return page(2);
    }
    // Les deux premières pages disent le volume total : une très grande
    // ville ne se télécharge pas ligne à ligne dans le navigateur, elle
    // passe par le relais, qui borne et met en cache son propre relevé.
    return premierePage("appartements")
      .then(function () { return premierePage("maisons"); })
      .then(function () {
        if ((totaux.appartements || 0) + (totaux.maisons || 0) > PLAFOND_DIRECT_PRIX) {
          throw new Error("volume trop grand pour le navigateur");
        }
        return pagesSuivantes("appartements");
      })
      .then(function () { return pagesSuivantes("maisons"); })
      .then(function () {
        return calculerPrixVente(
          code, codes, lignesParType, anneeMin, new Date().toISOString(), "direct"
        );
      });
  }

  function validerReleveRelai(charge, code) {
    if (!charge || charge.commune !== code || !charge.releve_le || !charge.fenetre) {
      throw new Error("relais sans relevé");
    }
    ["appartements", "maisons"].forEach(function (type) {
      var bloc = charge[type];
      if (!bloc || typeof bloc.ventes !== "number") throw new Error("relais incomplet");
      if (bloc.mediane !== null && typeof bloc.mediane !== "number") {
        throw new Error("relais incomplet");
      }
    });
    charge.mode = "relais";
    return charge;
  }

  function chargerPrixVente(code) {
    if (!prixDemandes[code]) {
      prixDemandes[code] = releverPrixVenteDirect(code)
        .catch(function () {
          return requeteBornee(RELAIS_PRIX_VENTE + "?commune=" + code, DELAI_RELAI_PRIX_MS)
            .then(function (charge) { return validerReleveRelai(charge, code); });
        })
        .catch(function () { return null; });
    }
    return prixDemandes[code];
  }

  function textePrixType(bloc, modeDirect) {
    if (!bloc) return modeDirect ? "relevé en direct…" : "aucune donnée publiée";
    if (!bloc.ventes) {
      return modeDirect ? "aucune vente comptée en direct" : "aucune donnée publiée";
    }
    if (bloc.mediane === null || bloc.ventes < SEUIL_VENTES) {
      return "médiane non publiée — " + nombre(bloc.ventes) + " vente(s)";
    }
    return euros(bloc.mediane) + " (" + nombre(bloc.ventes) + " ventes)";
  }

  function afficherPrixVente(commune, releve) {
    var celluleAppart = panneau.querySelector("[data-couts-appartements]");
    var celluleMaisons = panneau.querySelector("[data-couts-maisons]");
    var celluleVentes = panneau.querySelector("[data-couts-ventes]");
    var source = panneau.querySelector("[data-couts-source]");
    prixEnCours = false;
    if (releve) {
      prixAffiche = { appartements: releve.appartements, maisons: releve.maisons };
      celluleAppart.textContent = textePrixType(releve.appartements, true);
      celluleMaisons.textContent = textePrixType(releve.maisons, true);
      celluleVentes.textContent =
        nombre(releve.appartements.ventes + releve.maisons.ventes) + " vente(s) comptée(s) en direct";
      var fenetre = releve.fenetre || {};
      var periode = fenetre.du && fenetre.au
        ? "ventes du " + dateFr(fenetre.du) + " au " + dateFr(fenetre.au)
        : "ventes publiées depuis " + (fenetre.annee_min || "");
      source.textContent =
        "Prix relevés à l’affichage de cette page, le " + dateFr(releve.releve_le) +
        " à " + heureFr(releve.releve_le) +
        " (API Données foncières du Cerema, DVF+ open data d’après la DGFiP, Licence Ouverte 2.0" +
        (releve.mode === "relais" ? ", via le relais du site" : "") +
        ") : médiane des prix au m², " + periode +
        " — une ligne par mutation, ventes seulement, surfaces d’au moins 9 m². " +
        "Sous " + SEUIL_VENTES + " ventes comptées, aucune médiane n’est publiée. " +
        "DVF est une édition semestrielle de la DGFiP : ce sont les dernières ventes publiées, pas des prix du jour.";
    } else {
      // Repli : la collecte du dépôt, datée comme telle — jamais présentée
      // comme le prix du jour, et soumise au même seuil de cinq ventes.
      prixAffiche = {
        appartements: commune.pa ? { mediane: commune.pa, ventes: commune.na || 0 } : null,
        maisons: commune.pm ? { mediane: commune.pm, ventes: commune.nm || 0 } : null
      };
      celluleAppart.textContent = textePrixType(prixAffiche.appartements, false);
      celluleMaisons.textContent = textePrixType(prixAffiche.maisons, false);
      celluleVentes.textContent =
        nombre((commune.na || 0) + (commune.nm || 0)) + " vente(s) dans la dernière collecte";
      var dateCollecte = donneesDepartement && donneesDepartement.collecte
        ? dateFr(donneesDepartement.collecte)
        : (dateCollecteSafe ? dateFr(dateCollecteSafe) : "date inconnue");
      if (!commune.pa && !commune.pm) {
        source.textContent =
          "Aucun prix publié pour cette commune : la source en direct n’a pas répondu à cet affichage " +
          "et la dernière collecte du site (le " + dateCollecte + ") ne comptait aucune vente exploitable. " +
          "Le site ne comble pas ce trou par une estimation.";
      } else {
        source.textContent =
          "La source en direct n’a pas répondu à cet affichage : médianes de la dernière collecte du site, le " +
          dateCollecte + " — ce ne sont pas les prix du jour. (DVF, DGFiP, Licence Ouverte 2.0 ; " +
          "sous " + SEUIL_VENTES + " ventes, aucune médiane n’est publiée.)";
      }
    }
    calculerSurface();
  }

  function chargerEtatRevenus() {
    if (!etatRevenusDemande) {
      etatRevenusDemande = charger(DOSSIER + "revenus/_etat.json")
        .then(function (donnees) { etatRevenus = donnees; return donnees; })
        .catch(function () { etatRevenus = null; return null; });
    }
    return etatRevenusDemande;
  }

  function departementDeCommune(code) {
    return code.indexOf("97") === 0 || code.indexOf("98") === 0 ? code.slice(0, 3) : code.slice(0, 2);
  }

  function chargerRevenusDep(dep) {
    if (Object.prototype.hasOwnProperty.call(revenusParDep, dep)) {
      return Promise.resolve(revenusParDep[dep]);
    }
    if (!revenusDemandes[dep]) {
      revenusDemandes[dep] = charger(DOSSIER + "revenus/r-" + dep + ".json")
        .then(function (donnees) { revenusParDep[dep] = donnees; return donnees; })
        .catch(function () { revenusParDep[dep] = null; return null; });
    }
    return revenusDemandes[dep];
  }

  function ajouterLigneChiffre(liste, libelle, valeur) {
    var ligne = document.createElement("div");
    var terme = document.createElement("dt");
    terme.textContent = libelle;
    var definition = document.createElement("dd");
    definition.textContent = valeur;
    ligne.appendChild(terme);
    ligne.appendChild(definition);
    liste.appendChild(ligne);
  }

  function afficherRevenus(commune) {
    if (!blocRevenus || !commune) return;
    var liste = blocRevenus.querySelector("[data-couts-revenus-liste]");
    var note = blocRevenus.querySelector("[data-couts-revenus-source]");
    var cible = commune.c;
    blocRevenus.hidden = false;
    liste.textContent = "";
    note.textContent = "Chargement des revenus communaux…";
    chargerEtatRevenus().then(function (etat) {
      if (!communeChoisie || communeChoisie.c !== cible) return;
      if (!etat) {
        note.textContent =
          "Aucune collecte de revenus n’a encore été publiée : la page ne l’estime pas et n’affiche aucun chiffre.";
        return;
      }
      var dep = departementDeCommune(cible);
      chargerRevenusDep(dep).then(function (donneesDep) {
        if (!communeChoisie || communeChoisie.c !== cible) return;
        liste.textContent = "";
        var valeurs = donneesDep && donneesDep.communes ? donneesDep.communes[cible] : null;
        if (!valeurs) {
          note.textContent =
            "Aucun niveau de vie médian publié pour cette commune dans FiLoSoFi " +
            (etat.millesime || "") +
            " (secret statistique ou commune intégrée à une commune nouvelle). La page n’estime aucun chiffre.";
          return;
        }
        ajouterLigneChiffre(liste, "Niveau de vie médian", euros(valeurs[0]) + " / an par UC");
        ajouterLigneChiffre(
          liste,
          "Taux de pauvreté (seuil 60 %)",
          valeurs[1] != null ? valeurs[1].toFixed(1).replace(".", ",") + " %" : "non publié (secret statistique)"
        );
        var ref = etat.reference_nationale;
        if (ref && ref.mediane != null) {
          ajouterLigneChiffre(
            liste,
            "Repère — France métropolitaine",
            euros(ref.mediane) + " / an" +
            (ref.taux_pauvrete != null ? " (" + ref.taux_pauvrete.toFixed(1).replace(".", ",") + " %)" : "")
          );
        }
        note.textContent =
          "INSEE, FiLoSoFi " + (etat.millesime || "") + " (géographie " + dateFr(etat.geographie) +
          ", Licence Ouverte 2.0), collecte du " + dateFr(etat.collecte_le) +
          ". Ménages fiscaux à revenu disponible positif ou nul ; par unité de consommation.";
      });
    });
  }

  function charger(chemin) {
    return fetch(chemin).then(function (reponse) {
      if (!reponse.ok) throw new Error(String(reponse.status));
      return reponse.json();
    });
  }

  function ouvrirDepartement(code, communeVisee) {
    if (!code || !fond) return;
    var departement = fond.departements.filter(function (d) { return d.c === code; })[0];
    if (!departement) return;
    departementOuvert = code;
    donneesDepartement = null;
    communeChoisie = null;
    choix.value = code;
    colorer();
    viderFiche();
    if (!communeVisee) adressePartageable(null, code);
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    departement.p.forEach(function (polygone) {
      polygone.forEach(function (anneau) {
        anneau.forEach(function (point) {
          x1 = Math.min(x1, point[0]); x2 = Math.max(x2, point[0]);
          y1 = Math.min(y1, point[1]); y2 = Math.max(y2, point[1]);
        });
      });
    });
    cadrer(x1, y1, x2, y2);
    dessinerCommunes([]);
    dire("Département " + departement.n + " : chargement des communes…");
    charger(DOSSIER + "d-" + code + ".json")
      .then(function (donnees) {
        donneesDepartement = donnees;
        dessinerCommunes(donnees.communes);
        var avecPrix = donnees.communes.filter(function (c) { return c.pa || c.pm; }).length;
        dire(
          departement.n + " : " + nombre(donnees.communes.length) + " commune(s), " +
          nombre(avecPrix) + " avec un prix de vente publié."
        );
        if (!avecPrix) {
          dire(
            departement.n + " : " + nombre(donnees.communes.length) + " commune(s), aucune avec un prix publié. " +
            (code === "67" || code === "68" || code === "57"
              ? "Ce département est hors du champ de DVF (livre foncier d’Alsace-Moselle)."
              : "Aucune vente exploitable dans la collecte.")
          );
        }
        if (communeVisee) {
          var visee = donnees.communes.filter(function (c) { return c.c === communeVisee; })[0];
          if (visee) {
            choisirCommune(visee, { cadrer: true, largeur: LARGEUR_COMMUNE, focus: true });
            dire(visee.n + " (" + departement.n + ") : " + (visee.pa || visee.pm
              ? "prix publié, fiche à droite."
              : "aucun prix publié pour cette commune — la fiche dit pourquoi."));
          } else {
            dire(
              "La commune " + communeVisee + " n’est pas dans la collecte du département " +
              departement.n + " : la carte n’invente pas sa fiche."
            );
          }
        }
      })
      .catch(function () {
        dire(
          departement.n + " : aucune donnée collectée pour ce département. " +
          "La page n’affiche donc aucun chiffre — il faut lancer la collecte décrite dans « D’où viennent les chiffres »."
        );
      });
  }

  function dessinerCommunes(communes) {
    var ancien = svg.querySelector("[data-couts-communes]");
    if (ancien) ancien.remove();
    if (!communes || !communes.length) return;
    var groupeCommunes = document.createElementNS("http://www.w3.org/2000/svg", "g");
    groupeCommunes.setAttribute("data-couts-communes", "");
    communes.forEach(function (commune) {
      var point = projeter(commune.x, commune.y);
      var cercle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      cercle.setAttribute("cx", point[0]);
      cercle.setAttribute("cy", point[1]);
      cercle.setAttribute("r", rayonPx(RAYON_POINT_PX).toFixed(4));
      cercle.setAttribute("class", "couts-commune" + (commune.pa || commune.pm ? " a-un-prix" : ""));
      var titre = document.createElementNS("http://www.w3.org/2000/svg", "title");
      titre.textContent = commune.n + (commune.pa || commune.pm ? " — prix publié" : " — sans prix publié");
      cercle.appendChild(titre);
      cercle.addEventListener("click", function () {
        // Le premier clic sur un point cadre déjà sur la ville : c'est ce que
        // « agrandir jusqu'à la ville » veut dire, sans avoir à chercher le
        // bouton « + » une dizaine de fois.
        choisirCommune(commune, { cadrer: true, largeur: LARGEUR_PREMIER_CLIC });
      });
      groupeCommunes.appendChild(cercle);
    });
    svg.appendChild(groupeCommunes);
    dessinerChoix();
  }

  /// L'anneau de la commune choisie. Sans lui, au fond de zoom, rien ne dit
  /// laquelle des dizaines de points est celle dont la fiche parle.
  function dessinerChoix() {
    var ancien = svg.querySelector("[data-couts-choisie]");
    if (ancien) ancien.remove();
    if (!communeChoisie) return;
    var point = projeter(communeChoisie.x, communeChoisie.y);
    var anneau = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    anneau.setAttribute("data-couts-choisie", "");
    anneau.setAttribute("class", "couts-choisie");
    anneau.setAttribute("aria-hidden", "true");
    anneau.setAttribute("cx", point[0]);
    anneau.setAttribute("cy", point[1]);
    anneau.setAttribute("r", rayonPx(RAYON_ACTIF_PX).toFixed(4));
    anneau.setAttribute("stroke-width", rayonPx(2).toFixed(4));
    svg.appendChild(anneau);
    var etiquette = document.createElementNS("http://www.w3.org/2000/svg", "text");
    etiquette.setAttribute("data-couts-etiquette", "");
    etiquette.setAttribute("class", "couts-etiquette");
    etiquette.setAttribute("aria-hidden", "true");
    etiquette.setAttribute("x", point[0] + rayonPx(RAYON_ACTIF_PX) * 1.4);
    etiquette.setAttribute("y", point[1] + rayonPx(4));
    etiquette.textContent = communeChoisie.n;
    // Sans cette remise à l'échelle immédiate, le texte garde la taille par
    // défaut du SVG — 16 unités de carte, soit plusieurs milliers de pixels à
    // ce niveau de zoom — et son liseré blanc recouvre la carte entière.
    // Constaté à l'écran : la carte devenait blanche dès qu'on choisissait une
    // ville.
    rendreEtiquetteLisible(etiquette);
    svg.appendChild(etiquette);
  }

  function rendreEtiquetteLisible(etiquette) {
    var visible = vue.largeur <= 0.6;
    etiquette.style.display = visible ? "" : "none";
    if (!visible) return;
    etiquette.setAttribute("font-size", rayonPx(13).toFixed(5));
    etiquette.setAttribute("stroke-width", rayonPx(3).toFixed(5));
  }

  /// Au fond de zoom, le nom de la commune choisie est écrit à côté d'elle :
  /// des points sans nom ne disent pas où l'on est. Le nom disparaît quand la
  /// vue s'élargit, où il masquerait les autres communes.
  function ajusterEtiquette() {
    var etiquette = svg.querySelector("[data-couts-etiquette]");
    if (etiquette) rendreEtiquetteLisible(etiquette);
  }

  function viderFiche() {
    fiche.hidden = true;
    vide.hidden = false;
    prixAffiche = null;
    prixEnCours = false;
    resultat.textContent = "—";
  }

  function choisirCommune(commune, options) {
    var reglages = options || {};
    communeChoisie = commune;
    vide.hidden = true;
    fiche.hidden = false;
    panneau.querySelector("[data-couts-nom]").textContent = commune.n + " (" + commune.c + ")";
    panneau.querySelector("[data-couts-population]").textContent =
      commune.p ? nombre(commune.p) + " habitants" : "non communiquée";
    // Les prix de la fiche ne viennent plus du fichier collecté : ils sont
    // relevés en direct à cet affichage (voir `chargerPrixVente`). En
    // attendant la réponse, la fiche le dit au lieu de montrer un ancien
    // chiffre comme s’il venait d’être lu.
    prixAffiche = null;
    prixEnCours = true;
    panneau.querySelector("[data-couts-appartements]").textContent = "relevé en direct…";
    panneau.querySelector("[data-couts-maisons]").textContent = "relevé en direct…";
    panneau.querySelector("[data-couts-ventes]").textContent = "relevé en direct…";
    panneau.querySelector("[data-couts-source]").textContent =
      "Relevé des prix de vente en direct (API Données foncières du Cerema, DVF+)…";
    calculerSurface();
    chargerPrixVente(commune.c).then(function (releve) {
      if (!communeChoisie || communeChoisie.c !== commune.c) return;
      afficherPrixVente(commune, releve);
    });
    chargerCarburants().then(afficherCarburants);
    afficherRevenus(commune);
    if (reglages.cadrer !== false && commune.x != null && commune.y != null) {
      cadrerCommune(commune, reglages.largeur);
    }
    dessinerChoix();
    adressePartageable(commune.c);
    viderResultats();
    if (reglages.focus) {
      // Le panneau est la réponse : un lecteur d'écran doit l'annoncer sans
      // que la personne ait à chercher où le texte a changé.
      panneau.setAttribute("tabindex", "-1");
      panneau.focus({ preventScroll: false });
    }
  }

  /// L'adresse garde la commune ou le département choisi : « ?commune=69123 »
  /// ou « ?dep=69 » se partage, se met en favori et se rouvre sur la bonne vue.
  function adressePartageable(code, departement) {
    if (!window.history || !window.history.replaceState) return;
    var url = new URL(window.location.href);
    if (code) {
      url.searchParams.set("commune", code);
      url.searchParams.delete("dep");
    } else if (departement) {
      url.searchParams.delete("commune");
      url.searchParams.set("dep", departement);
    } else {
      url.searchParams.delete("commune");
      url.searchParams.delete("dep");
    }
    window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
  }

  function nombreSaisi(element) {
    if (!element || element.value == null || String(element.value).trim() === "") return NaN;
    return Number(element.value);
  }

  function prixPourSurface() {
    if (!prixAffiche) return null;
    var types = [["appartements", prixAffiche.appartements], ["maisons", prixAffiche.maisons]];
    for (var i = 0; i < types.length; i++) {
      var bloc = types[i][1];
      if (bloc && bloc.mediane !== null && bloc.mediane !== undefined &&
          bloc.ventes >= SEUIL_VENTES) {
        return { prix: bloc.mediane, type: types[i][0] };
      }
    }
    return null;
  }

  function calculerSurface() {
    if (!communeChoisie) return;
    if (prixEnCours) {
      resultat.textContent = "Le prix de vente est relevé en direct : la surface se calculera sur la médiane relevée.";
      return;
    }
    var choixPrix = prixPourSurface();
    if (!choixPrix) {
      resultat.textContent = "Pas de prix publié ici : aucune surface ne peut être calculée sans inventer un prix.";
      return;
    }
    var prix = choixPrix.prix;
    var mensualiteSaisie = nombreSaisi(mensualite);
    var tauxSaisi = nombreSaisi(taux);
    var dureeSaisie = nombreSaisi(duree);
    if (isNaN(mensualiteSaisie) || mensualiteSaisie <= 0) {
      resultat.textContent = "Saisissez une mensualité pour obtenir une surface.";
      return;
    }
    if (isNaN(dureeSaisie) || dureeSaisie <= 0) {
      resultat.textContent = "Saisissez une durée d’emprunt (en années) pour obtenir une surface.";
      return;
    }
    if (isNaN(tauxSaisi) || tauxSaisi < 0) {
      resultat.textContent = "Saisissez un taux d’intérêt annuel pour obtenir une surface.";
      return;
    }
    // Une mensualité seule ne donne pas une surface : il faut d'abord la
    // convertir en capacité d'emprunt (montant total emprunté), puis diviser
    // par le prix au m². Sans durée, « 3 450 € par mois » divisé par
    // « 3 007 € le m² » donnait « 1 m² » : des euros par mois divisés par
    // des euros tout court ne font pas des m². Formule d'annuité constante,
    // inverse de celle du simulateur : capacité = mensualité ×
    // (1 − (1 + r)^−n) / r, avec r = taux annuel en % / 1200 et n = durée en mois.
    // À taux nul, la capacité vaut simplement mensualité × n.
    var tauxMensuel = tauxSaisi / 1200;
    var nombreMois = Math.round(dureeSaisie * 12);
    var capacite = tauxMensuel === 0
      ? mensualiteSaisie * nombreMois
      : mensualiteSaisie * (1 - Math.pow(1 + tauxMensuel, -nombreMois)) / tauxMensuel;
    var surface = Math.floor(capacite / prix);
    var type = choixPrix.type;
    var surfaceTexte = surface > 0 ? "environ " + surface + " m²" : "moins de 1 m²";
    resultat.textContent =
      "Avec " + mensualiteSaisie.toLocaleString("fr-FR") + " € par mois pendant " +
      dureeSaisie.toLocaleString("fr-FR") + " ans à " + tauxSaisi.toLocaleString("fr-FR") +
      " %, la capacité d’emprunt est d’environ " + Math.round(capacite).toLocaleString("fr-FR") +
      " €, soit " + surfaceTexte + " au prix médian des " + type + " (" + euros(prix) + " le m²), " +
      "avant frais, charges, assurance et impôts.";
  }

  /// « Saint-Étienne », « saint etienne » et « SAINT-ETIENNE » désignent la même
  /// commune. La première version comparait les chaînes telles quelles : une
  /// majuscule, un accent ou une apostrophe suffisaient à répondre « aucune
  /// commune », alors que la commune existait et que la carte savait la montrer.
  function normaliser(texte) {
    var plie = String(texte == null ? "" : texte);
    if (plie.normalize) {
      plie = plie.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return plie
      .toLowerCase()
      .replace(/['’‘`´\-–—_.]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function direRecherche(texte) {
    if (etatRecherche) etatRecherche.textContent = texte;
  }

  /// L'index national n'est pas chargé avec la page : il pèse plus que la page
  /// elle-même. Il arrive au premier besoin réel, une fois pour la visite, et
  /// son coût est annoncé dans l'état de la recherche avant qu'il ne parte.
  function chargerIndex() {
    if (indexNational) return Promise.resolve(indexNational);
    if (indexIndisponible) return Promise.resolve(null);
    if (!indexDemande) {
      direRecherche("Recherche dans toute la France : chargement de l’index des noms de communes…");
      indexDemande = charger(DOSSIER + "communes-index.json")
        .then(function (donnees) {
          indexNational = donnees.communes || [];
          return indexNational;
        })
        .catch(function () {
          indexIndisponible = true;
          indexDemande = null;
          direRecherche(
            "L’index de recherche n’a pas pu être chargé : la recherche reste limitée au " +
            "département ouvert, et la page le dit plutôt que de répondre « aucune commune »."
          );
          return null;
        });
    }
    return indexDemande;
  }

  function viderResultats() {
    resultats = [];
    actif = -1;
    if (listeResultats) {
      listeResultats.textContent = "";
      listeResultats.hidden = true;
    }
    if (recherche) recherche.setAttribute("aria-expanded", "false");
    if (recherche) recherche.removeAttribute("aria-activedescendant");
  }

  /// Le classement compte : en tapant « lyon », sept communes contiennent ces
  /// lettres, et la première version les rendait par ordre alphabétique —
  /// « Beauficel-en-Lyons » arrivait avant « Lyon ». Le code exact ou le nom
  /// exact d'abord, puis ce qui commence par le terme, puis le reste.
  function rangDe(candidat, plie) {
    var code = candidat.code.toLowerCase();
    if (code === plie) return 0;
    var plieNom = normaliser(candidat.nom);
    if (plieNom === plie) return 0;
    if (code.indexOf(plie) === 0 || plieNom.indexOf(plie) === 0) return 1;
    return 2;
  }

  function trier(candidats, plie) {
    return candidats
      .map(function (candidat, ordre) {
        return { candidat: candidat, rang: rangDe(candidat, plie), code: candidat.code, ordre: ordre };
      })
      .sort(function (a, b) {
        if (a.rang !== b.rang) return a.rang - b.rang;
        if (a.candidat.nom.toLowerCase() !== b.candidat.nom.toLowerCase()) {
          return a.candidat.nom.toLowerCase() < b.candidat.nom.toLowerCase() ? -1 : 1;
        }
        return a.ordre - b.ordre;
      })
      .map(function (entree) { return entree.candidat; });
  }

  function libelleDepartement(code) {
    var trouve = fond && fond.departements.filter(function (d) { return d.c === code; })[0];
    return trouve ? trouve.n : code;
  }

  function afficherResultats(liste, portee) {
    resultats = liste;
    actif = -1;
    if (!listeResultats) return;
    listeResultats.textContent = "";
    if (!liste.length) {
      listeResultats.hidden = true;
      recherche.setAttribute("aria-expanded", "false");
      return;
    }
    liste.slice(0, 12).forEach(function (candidat, position) {
      // Un `li` sous `role="option"` aurait gardé la puce d'une liste dont le
      // rôle est ailleurs : la mesure de l'arbre d'accessibilité refusait cette
      // liste sans puces, et elle avait raison de se méfier de `ul` sans
      // `role="list"` (WebKit retire alors la sémantique). Une liste de
      // suggestions n'est pas une liste de lecture : des `div` portent le rôle.
      var ligne = document.createElement("div");
      ligne.setAttribute("role", "option");
      ligne.id = "couts-resultat-" + candidat.code;
      ligne.setAttribute("aria-selected", "false");
      ligne.className = "couts-suggestion";
      ligne.setAttribute("data-position", String(position));
      var nom = document.createElement("span");
      nom.className = "couts-resultat-nom";
      nom.textContent = candidat.nom;
      var complement = document.createElement("span");
      complement.className = "couts-resultat-complement";
      complement.textContent = (candidat.departement ? libelleDepartement(candidat.departement) + " — " : "") + candidat.code;
      var prix = document.createElement("span");
      prix.className = "couts-suggestion-prix";
      prix.textContent = candidat.prix ? "prix publié" : "sans prix publié";
      ligne.appendChild(nom);
      ligne.appendChild(complement);
      ligne.appendChild(prix);
      ligne.addEventListener("mousedown", function (evenement) {
        evenement.preventDefault();
        choisirResultat(position);
      });
      listeResultats.appendChild(ligne);
    });
    listeResultats.hidden = false;
    recherche.setAttribute("aria-expanded", "true");
    var annonce = liste.length === 1
      ? "1 commune trouvée"
      : Math.min(liste.length, 12) + " communes trouvées";
    direRecherche(
      annonce + (portee === "france" ? " dans toute la France" : " dans ce département") +
      ". Flèches pour choisir, Entrée pour ouvrir."
    );
  }

  function choisirResultat(position) {
    var candidat = resultats[position];
    if (!candidat) return;
    recherche.value = candidat.nom;
    viderResultats();
    // Pas de `dire()` ici : le message de la carte et le déplacement du focus
    // sur la fiche disent déjà ce qui vient de se passer. Deux zones vivantes
    // qui annoncent la même chose font répéter le lecteur d'écran.
    if (candidat.commune) {
      choisirCommune(candidat.commune, { cadrer: true, focus: true });
      return;
    }
    if (candidat.departement === departementOuvert && donneesDepartement) {
      var locale = donneesDepartement.communes.filter(function (c) { return c.c === candidat.code; })[0];
      if (locale) {
        choisirCommune(locale, { cadrer: true, focus: true });
        return;
      }
    }
    ouvrirDepartement(candidat.departement, candidat.code);
  }

  function surlignerResultat(position) {
    if (!listeResultats) return;
    actif = position;
    var lignes = listeResultats.querySelectorAll(".couts-suggestion");
    for (var i = 0; i < lignes.length; i++) {
      var choisi = i === position;
      lignes[i].setAttribute("aria-selected", choisi ? "true" : "false");
      lignes[i].classList.toggle("est-actif", choisi);
      if (choisi) {
        recherche.setAttribute("aria-activedescendant", lignes[i].id);
        if (lignes[i].scrollIntoView) lignes[i].scrollIntoView({ block: "nearest" });
      }
    }
    if (position < 0) recherche.removeAttribute("aria-activedescendant");
  }

  function chercher(terme) {
    var plie = normaliser(terme);
    if (!plie) {
      viderResultats();
      direRecherche("");
      return;
    }
    var locaux = [];
    if (donneesDepartement && donneesDepartement.communes) {
      // Le tri précède le découpage à 40 : sinon, dans un département riche en
      // noms composés (« Ville » dans l'Oise, « Y » dans la Somme), le nom
      // exact est rejeté au-delà de la quarantième place avant même d'être classé.
      locaux = donneesDepartement.communes
        .filter(function (commune) {
          return normaliser(commune.n).indexOf(plie) !== -1 || commune.c.toLowerCase().indexOf(plie) === 0;
        })
        .map(function (commune) {
          return {
            nom: commune.n,
            code: commune.c,
            departement: departementOuvert,
            commune: commune,
            prix: Boolean(commune.pa || commune.pm)
          };
        });
    }
    if (locaux.length) {
      afficherResultats(trier(locaux, plie).slice(0, 40), "departement");
      return;
    }
    direRecherche("Aucune commune du département ouvert ne correspond. Recherche dans toute la France…");
    chargerIndex().then(function (index) {
      if (!index) return;
      if (normaliser(recherche.value) !== plie) return; // la frappe a continué
      var trouves = [];
      var parCode = /^(\d|2[ab])/.test(plie) && plie.length >= 2;
      // L'index entier est parcouru, sans arrêt au quarantième résultat : un
      // arrêt sur l'ordre alphabétique ferait manquer le nom exact (« Saint-
      // Étienne » derrière quarante « Saint-… »).
      for (var i = 0; i < index.length; i++) {
        var nom = index[i][0];
        var code = index[i][1];
        var codePlie = code.toLowerCase();
        var entree = {
          nom: nom,
          code: code,
          departement: code.slice(0, 2),
          commune: null,
          prix: index[i][2] === 1
        };
        if (codePlie === plie || (parCode && codePlie.indexOf(plie) === 0)) {
          trouves.unshift(entree);
          continue;
        }
        if (normaliser(nom).indexOf(plie) === -1) continue;
        trouves.push(entree);
      }
      trouves = trier(trouves, plie).slice(0, 40);
      if (!trouves.length) {
        viderResultats();
        direRecherche(
          "Aucune commune de France métropolitaine ne commence par « " + recherche.value +
          " ». La carte ne s’étend pas aux départements d’outre-mer."
        );
        return;
      }
      afficherResultats(trouves, "france");
    });
  }

  /// Ouvre une commune depuis son code seul : c'est le chemin du lien partagé
  /// et de la recherche par code INSEE.
  function ouvrirCommuneParCode(code) {
    var normalise = String(code || "").trim().toUpperCase();
    if (!/^(\d{2}|2[AB])\d{3}$/.test(normalise)) {
      dire("Le code « " + code + " » n’est pas un code de commune : la carte n’ouvre rien.");
      return;
    }
    var departement = normalise.slice(0, 2);
    var connu = fond && fond.departements.filter(function (d) { return d.c === departement; })[0];
    if (!connu) {
      dire(
        "La commune " + normalise + " appartient au département " + departement +
        ", absent de cette carte : elle ne couvre que la métropole."
      );
      return;
    }
    ouvrirDepartement(departement, normalise);
  }

  /// Ouvre un département depuis un lien partagé « ?dep=75 ».
  function ouvrirDepartementParCode(code) {
    var normalise = String(code || "").trim().toUpperCase();
    var connu = fond && fond.departements.filter(function (d) { return d.c === normalise; })[0];
    if (!connu) {
      dire(
        "Le département « " + code + " » est absent de cette carte : elle ne couvre que la métropole."
      );
      return;
    }
    ouvrirDepartement(normalise);
  }

  function zoomer(facteur) {
    var centreX = vue.x + vue.largeur / 2;
    var ratio = racine.clientHeight / Math.max(racine.clientWidth, 1);
    var centreY = vue.y + (vue.largeur * ratio) / 2;
    vue.largeur = Math.min(Math.max(vue.largeur * facteur, LARGEUR_MIN), LARGEUR_MAX);
    vue.x = centreX - vue.largeur / 2;
    vue.y = centreY - (vue.largeur * ratio) / 2;
    bornerVue();
    appliquerVue();
  }

  function brancher() {
    choix.addEventListener("change", function () { ouvrirDepartement(choix.value); });
    recherche.addEventListener("input", function () { chercher(recherche.value); });
    recherche.addEventListener("keydown", function (evenement) {
      if (evenement.key === "ArrowDown") {
        if (!resultats.length) return;
        evenement.preventDefault();
        surlignerResultat(Math.min(actif + 1, resultats.length - 1));
      } else if (evenement.key === "ArrowUp") {
        if (!resultats.length) return;
        evenement.preventDefault();
        surlignerResultat(Math.max(actif - 1, 0));
      } else if (evenement.key === "Enter") {
        if (!resultats.length) return;
        evenement.preventDefault();
        choisirResultat(actif >= 0 ? actif : 0);
      } else if (evenement.key === "Escape") {
        recherche.value = "";
        viderResultats();
        direRecherche("");
      } else if (evenement.key === "Tab") {
        // Fermer la liste avant le déplacement du focus : sinon, la boîte
        // défilante de suggestions capte Tab dans Chromium et aria-expanded
        // reste à true alors qu'on a quitté la recherche.
        viderResultats();
      }
    });
    var zoneRecherche = recherche.closest ? recherche.closest(".couts-recherche-zone") : null;
    if (zoneRecherche) {
      zoneRecherche.addEventListener("focusout", function (evenement) {
        if (evenement.relatedTarget && zoneRecherche.contains(evenement.relatedTarget)) return;
        viderResultats();
      });
    }
    mensualite.addEventListener("input", calculerSurface);
    taux.addEventListener("input", calculerSurface);
    duree.addEventListener("input", calculerSurface);
    Array.prototype.forEach.call(document.querySelectorAll("[data-couts-zoom]"), function (bouton) {
      bouton.addEventListener("click", function () {
        zoomer(bouton.getAttribute("data-couts-zoom") === "plus" ? 0.7 : 1.45);
      });
    });
    document.querySelector("[data-couts-recentrer]").addEventListener("click", function () {
      departementOuvert = null;
      donneesDepartement = null;
      communeChoisie = null;
      choix.value = "";
      recherche.value = "";
      viderResultats();
      direRecherche("");
      colorer();
      dessinerCommunes([]);
      viderFiche();
      adressePartageable(null);
      cadrerFrance();
      dire("Vue d’ensemble de la métropole. Choisissez un département ou cherchez une commune.");
    });
    racine.addEventListener("keydown", function (evenement) {
      var pas = vue.largeur / 12;
      if (evenement.key === "ArrowLeft") { vue.x -= pas; }
      else if (evenement.key === "ArrowRight") { vue.x += pas; }
      else if (evenement.key === "ArrowUp") { vue.y -= pas; }
      else if (evenement.key === "ArrowDown") { vue.y += pas; }
      else if (evenement.key === "+" || evenement.key === "=") { zoomer(0.7); }
      else if (evenement.key === "-") { zoomer(1.45); }
      else { return; }
      evenement.preventDefault();
      bornerVue();
      appliquerVue();
    });
    var glissement = null;
    var ignorerProchainClic = false;
    svg.addEventListener("pointerdown", function (evenement) {
      if (evenement.button !== 0 || (evenement.isPrimary === false)) return;
      glissement = {
        id: evenement.pointerId,
        x: evenement.clientX,
        y: evenement.clientY,
        vueX: vue.x,
        vueY: vue.y,
        glisse: false
      };
    });
    window.addEventListener("pointermove", function (evenement) {
      if (!glissement || evenement.pointerId !== glissement.id) return;
      var dx = evenement.clientX - glissement.x;
      var dy = evenement.clientY - glissement.y;
      if (!glissement.glisse && (dx * dx + dy * dy) > 25) glissement.glisse = true;
      if (!glissement.glisse) return;
      var echelle = vue.largeur / Math.max(racine.clientWidth, 1);
      vue.x = glissement.vueX - dx * echelle;
      vue.y = glissement.vueY - dy * echelle;
      bornerVue();
      appliquerVue();
    });
    function terminerGlissement(evenement) {
      if (!glissement || evenement.pointerId !== glissement.id) return;
      if (glissement.glisse) {
        ignorerProchainClic = true;
        setTimeout(function () { ignorerProchainClic = false; }, 0);
      }
      glissement = null;
    }
    window.addEventListener("pointerup", terminerGlissement);
    window.addEventListener("pointercancel", terminerGlissement);
    svg.addEventListener("dragstart", function (evenement) {
      evenement.preventDefault();
    });
    svg.addEventListener("click", function (evenement) {
      if (!ignorerProchainClic) return;
      ignorerProchainClic = false;
      evenement.stopPropagation();
      evenement.preventDefault();
    }, true);
    svg.addEventListener("dblclick", function (evenement) {
      if (evenement.target && evenement.target.closest && evenement.target.closest(".couts-departement")) return;
      // Le double-clic complète le clavier et la molette : agrandir sans viser
      // le bouton « + », qui reste le chemin accessible.
      zoomer(0.6);
    });
    racine.addEventListener("wheel", function (evenement) {
      if (!evenement.ctrlKey) return; // le zoom natif de la page reste prioritaire
      evenement.preventDefault();
      zoomer(evenement.deltaY > 0 ? 1.2 : 0.85);
    }, { passive: false });
  }

  function etatDeLaCollecte() {
    return charger(DOSSIER + "_etat.json")
      .then(function (etat) {
        dateCollecteSafe = etat.collecte;
        var couverture = etat.couverture || {};
        etatCollecte.textContent =
          "Collecte du " + etat.collecte + " : " + nombre(couverture.communes || 0) +
          " communes, dont " + nombre(couverture.communes_avec_prix || 0) +
          " avec un prix de vente publié. Sources : DVF (DGFiP) et découpage administratif de l’État. " +
          "Les points de la carte marquent cette collecte ; la fiche de chaque commune relève les prix " +
          "en direct à l’affichage, et dit quand elle retombe sur cette collecte datée.";
      })
      .catch(function () {
        etatCollecte.textContent =
          "Aucune collecte n’a encore été faite : la carte se dessine, mais aucun prix n’est publié. " +
          "Le site préfère ne rien afficher plutôt qu’un chiffre inventé.";
      });
  }

  charger(DOSSIER + "fond-departements.json")
    .then(function (contenu) {
      fond = contenu;
      dessinerDepartements();
      brancher();
      cadrerFrance();
      dire("Carte de la métropole prête. Choisissez un département ou cherchez une commune.");
      var vise = null;
      var depVise = null;
      try {
        var params = new URL(window.location.href).searchParams;
        vise = params.get("commune");
        depVise = params.get("dep");
      } catch (_erreur) {
        vise = null;
        depVise = null;
      }
      if (vise) ouvrirCommuneParCode(vise);
      else if (depVise) ouvrirDepartementParCode(depVise);
      return etatDeLaCollecte();
    })
    .catch(function () {
      dire("Le fond de carte n’a pas pu être chargé : aucune carte n’est affichée plutôt qu’une carte fausse.");
      if (etatCollecte) {
        etatCollecte.textContent = "Fond de carte indisponible : " + DOSSIER + "fond-departements.json";
      }
    });
})();

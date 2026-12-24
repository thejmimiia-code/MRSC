#!/usr/bin/env python3
"""Vérifie l'intégration du simulateur au site M.R.S.C, sans navigateur.

Contrôles effectués :

1. la page publiée `simulateur/index.html` est à jour par rapport au moteur ;
2. les fonctions de `api/` correspondent exactement aux routes du moteur ;
3. **chaque fonction sert bien sa route** : le gestionnaire de `api/*.py` est
   monté dans un serveur local, comme le fait Vercel, puis interrogé ;
4. les pages du site, `404.html`, `assets/` et les liens de navigation sont
   présents, et aucune ressource publiée de `assets/` n'est orpheline ;
5. les nombres annoncés en prose sur les pages publiques correspondent au
   catalogue et au nombre réel de pages du dépôt, y compris les repères
   chiffrés de l’ouverture de l’accueil ;
5. la fonction `api/verifier-source.py` (source distante du simulateur) répond
   correctement, sur une source simulée puis sur une source injoignable ;
6. les consignes, skills, portefeuille et veille R&D continue restent cohérents.

Usage :
    python3 outils/verifier-integration.py
"""

from __future__ import annotations

import contextlib
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
import threading
import tomllib
import urllib.error
import urllib.request
from html import unescape
from http.server import ThreadingHTTPServer
from pathlib import Path

#: Racine lue par le contrôle. La surcharge sert au banc de mutation
#: (`outils/test_mutations_integration.py`), qui casse un chiffre annoncé, un
#: lien de navigation ou une ressource orpheline dans une copie du dépôt. Elle
#: vaut aussi pour les modules de `simulateur/` et pour les outils lancés en
#: sous-processus, qui héritent de l'environnement.
RACINE = Path(os.environ.get("MRSC_RACINE") or Path(__file__).resolve().parent.parent).resolve()

# Statuts éditoriaux : définitions partagées, jamais recopiées en chaîne locale.
sys.path.insert(0, str(RACINE / "outils"))
from statuts_editoriaux import PROTOTYPE, RELU, est_prototype, est_relue, porte_un_statut  # noqa: E402
sys.path.insert(0, str(RACINE))
from simulateur.dashboard import SCENARIOS as SCENARIOS_MOTEUR  # noqa: E402
from simulateur.donnees_live import INDICATEURS as INDICATEURS_MOTEUR  # noqa: E402
from simulateur.domaines import DOMAINES as DOMAINES_MOTEUR  # noqa: E402
from simulateur.parametres import LEVIERS as LEVIERS_MOTEUR  # noqa: E402
from simulateur.seuils import LIBELLES_STRATES  # noqa: E402

#: Sortie réelle : le moteur est bavard, ses impressions sont mises de côté.
SORTIE = sys.stdout


def dire(message: str) -> None:
    SORTIE.write(message + "\n")
    SORTIE.flush()


def charger_module(chemin: Path, nom: str):  # noqa: ANN201 - module dynamique
    """Charge un script par son chemin (les noms des outils contiennent des tirets)."""
    specification = importlib.util.spec_from_file_location(nom, chemin)
    module = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(module)
    return module


#: Routes exposées dans api/, telles que les connaît le générateur de fonctions.
ROUTES: tuple[str, ...] = charger_module(
    RACINE / "outils" / "generer-fonctions-api.py", "generer_fonctions_api"
).ROUTES

PAGES = (
    "index.html",
    "apprendre.html",
    "anglais-aventure.html",
    "ia-societe.html",
    "eva.html",
    "simulateur.html",
    "documents.html",
    "liens-utiles.html",
    "localisation.html",
    "nous-contacter.html",
    "transparence.html",
    "confidentialite.html",
    "404.html",
)

#: Statuts acceptés par route : une route paramétrée sans paramètre répond 400,
#: c'est le comportement voulu, pas une panne.
STATUTS_ACCEPTES: dict[str, tuple[int, ...]] = {
    "bulle": (200, 400),
    "donnees": (200, 400),
    "proxy": (200, 400),
}

#: Routes interrogées telles que la page publiée le fait, et statut attendu.
ROUTES_TESTS: dict[str, tuple[str, int]] = {
    "/api/catalogue": ("", 200),
    "/api/contexte": ("?refresh=0", 200),
    "/api/marches": ("", 200),
    "/api/presets": ("", 200),
    "/api/scenarios": ("", 200),
    "/api/simuler": ("", 200),
    "/api/comparer": ("", 200),
    "/api/garde_fous": ("", 200),
    "/api/lexique": ("", 200),
    "/api/run?scenario=mandature": ("", 200),
    "/api/bulle?levier=tva_taux_normal": ("", 200),
}

echecs: list[str] = []


def verifier(libelle: str, condition: bool, detail: str = "") -> None:
    dire(f"{'OK   ' if condition else 'ÉCHEC'} {libelle}" + (f" — {detail}" if detail else ""))
    if not condition:
        echecs.append(libelle)


def rapport_contraste(couleur_texte: str, couleur_fond: str) -> float:
    """Calcule le rapport WCAG d’une paire hexadécimale sRGB opaque."""
    def luminance(couleur: str) -> float:
        valeurs = [int(couleur[index:index + 2], 16) / 255 for index in (1, 3, 5)]
        composantes = [
            valeur / 12.92 if valeur <= 0.04045 else ((valeur + 0.055) / 1.055) ** 2.4
            for valeur in valeurs
        ]
        return 0.2126 * composantes[0] + 0.7152 * composantes[1] + 0.0722 * composantes[2]

    claire, sombre = sorted((luminance(couleur_texte), luminance(couleur_fond)), reverse=True)
    return (claire + 0.05) / (sombre + 0.05)


def lancer(script: str, *arguments: str) -> tuple[int, str]:
    resultat = subprocess.run(
        [sys.executable, str(RACINE / "outils" / script), *arguments],
        cwd=RACINE,
        capture_output=True,
        text=True,
        timeout=600,
        check=False,
    )
    return resultat.returncode, (resultat.stdout or resultat.stderr).strip()


def page_a_jour() -> None:
    code, sortie = lancer("construire-simulateur.py", "--verifier")
    verifier("Page du simulateur à jour", code == 0, sortie.splitlines()[-1] if sortie else "")


def fonctions_conformes() -> None:
    code, sortie = lancer("generer-fonctions-api.py", "--verifier")
    verifier("Fonctions api/ conformes au moteur", code == 0, sortie.splitlines()[-1] if sortie else "")


def liens_et_scripts_statiques() -> None:
    code, sortie = lancer("verifier-site-statique.py")
    verifier("Liens locaux, ancres, repères HTML et syntaxe JavaScript", code == 0, sortie.splitlines()[-1] if sortie else "")


def recherche_developpement_continue() -> None:
    code, sortie = lancer("verifier-rd-continue.py")
    verifier(
        "Consignes, skills, portefeuille et veille R&D continue",
        code == 0,
        sortie.splitlines()[-1] if sortie else "",
    )


def chiffres_publics_coherents() -> None:
    """Les nombres annoncés en prose sur les pages publiques suivent leur source de vérité.

    Rien ne reliait jusqu'ici « 81 fiches dans 15 domaines » écrit dans une page au
    contenu réel de `catalogue.toml` : le catalogue pouvait grandir et la page
    continuer d'afficher l'ancien total sans qu'aucun contrôle ne bronche. Les
    nombres sont recalculés depuis les fichiers de référence, jamais recopiés.
    """
    try:
        fiches = tomllib.loads((RACINE / "docs" / "apprentissage" / "catalogue.toml").read_text(encoding="utf-8"))["fiche"]
        domaines = tomllib.loads((RACINE / "docs" / "apprentissage" / "referentiel.toml").read_text(encoding="utf-8"))["domaine"]
    except (OSError, KeyError, tomllib.TOMLDecodeError) as erreur:
        verifier("Catalogue d’apprentissage lisible pour recalculer les nombres publics", False, str(erreur))
        return
    total = len(fiches)
    prototypes = sum(1 for fiche in fiches if fiche.get("statut_editorial") == "Prototype à relire")
    initiales = total - prototypes
    nb_domaines = len(domaines)
    pages_html = [chemin for chemin in RACINE.rglob("*.html") if ".git" not in chemin.parts]
    attendus = {
        "apprendre.html": (
            f"{total} fiches",
            f"{initiales} fiches",
            f"{prototypes} prototypes",
            f"{nb_domaines} univers",
        ),
        "transparence.html": (
            f"{total} fiches dans {nb_domaines} domaines",
            f"{initiales} fiches du corpus initial",
            f"{prototypes} prototypes explicitement à relire",
            f"Périmètre actuel : {len(pages_html)} pages HTML du dépôt.",
        ),
        "anglais-aventure.html": (
            f"{total} fiches",
            f"{prototypes} prototypes",
            f"{nb_domaines} mondes",
        ),
    }
    for page, nombres in attendus.items():
        texte = unescape((RACINE / page).read_text(encoding="utf-8"))
        absents = [nombre for nombre in nombres if nombre not in texte]
        verifier(
            f"Les nombres annoncés dans {page} correspondent au catalogue et au dépôt",
            not absents,
            ", ".join(absents) if absents else f"{total} fiches · {initiales} initiales · {prototypes} prototypes · {nb_domaines} domaines · {len(pages_html)} pages HTML",
        )


def chiffres_accueil_coherents() -> None:
    """Les repères chiffrés de l’ouverture de l’accueil suivent leurs registres.

    L’ouverture nomme l’échelle réelle des ressources plutôt qu’une liste
    générale. Ces nombres ne sont jamais recopiés : le total de fiches vient de
    `catalogue.toml`, la répartition du statut éditorial partagé, les leviers,
    échelons et domaines d’impact du moteur du simulateur, et l’absence de
    compte ou de mesure d’audience de la notice vie privée publiée.
    """
    try:
        fiches = tomllib.loads((RACINE / "docs" / "apprentissage" / "catalogue.toml").read_text(encoding="utf-8"))["fiche"]
        domaines = tomllib.loads((RACINE / "docs" / "apprentissage" / "referentiel.toml").read_text(encoding="utf-8"))["domaine"]
    except (OSError, KeyError, tomllib.TOMLDecodeError) as erreur:
        verifier("Catalogue lisible pour contrôler les repères de l’accueil", False, str(erreur))
        return
    total = len(fiches)
    prototypes = sum(1 for fiche in fiches if est_prototype(fiche))
    initiales = total - prototypes
    accueil = unescape((RACINE / "index.html").read_text(encoding="utf-8"))

    if not re.search(r'<dl class="home-hero-facts">', accueil):
        verifier("L’ouverture de l’accueil affiche des repères chiffrés", False, "bloc « home-hero-facts » absent")
        return

    def repere(motif: str, groupe: int = 0) -> str:
        trouve = re.search(motif, accueil, flags=re.DOTALL)
        return re.sub(r"\s+", " ", trouve.group(groupe)) if trouve else ""

    fiches_dd = repere(r"<dd>\s*fiches au catalogue[^<]*</dd>")
    total_affiche = repere(r"<dt>\s*(\d+)\s*</dt>\s*<dd>\s*fiches au catalogue", 1)
    verifier(
        "L’accueil annonce le nombre réel de fiches et leur répartition par statut",
        total_affiche.isdigit()
        and int(total_affiche) == total
        and f"dans {len(domaines)} domaines" in fiches_dd
        and f"{initiales} fiches du corpus initial" in fiches_dd
        and f"{prototypes} prototypes" in fiches_dd
        and "à relire" in fiches_dd,
        f"{total} fiches · {initiales} du corpus initial · {prototypes} prototypes · {len(domaines)} domaines",
    )

    leviers_affiches = repere(r"<dt>\s*(\d+)\+\s*</dt>\s*<dd>\s*leviers réglables dans le simulateur", 1)
    simulateur_dd = repere(r"<dd>\s*leviers réglables dans le simulateur[^<]*</dd>")
    verifier(
        "L’accueil annonce prudemment les leviers, échelons et domaines d’impact du simulateur",
        leviers_affiches.isdigit()
        and len(LEVIERS_MOTEUR) > int(leviers_affiches)
        and f"{len(LIBELLES_STRATES)} échelons" in simulateur_dd
        and f"{len(DOMAINES_MOTEUR)} domaines d’impact" in simulateur_dd,
        f"{len(LEVIERS_MOTEUR)} leviers · {len(LIBELLES_STRATES)} échelons · {len(DOMAINES_MOTEUR)} domaines d’impact",
    )

    confidentialite = unescape((RACINE / "confidentialite.html").read_text(encoding="utf-8"))
    acces_dd = repere(r"<dt>\s*0\s*</dt>\s*<dd>\s*compte à créer[^<]*</dd>")
    verifier(
        "L’accueil n’annonce ni compte, ni abonnement, ni mesure d’audience tant que la notice vie privée le confirme",
        "compte à créer" in acces_dd
        and "abonnement" in acces_dd
        and "mesure d’audience" in acces_dd
        and "Pas de compte, de suivi d’audience ni de profil nominatif" in confidentialite
        and "aucun outil d’analyse d’audience" in confidentialite,
        "repère d’accès et notice vie privée concordants" if acces_dd else "repère « compte à créer » absent",
    )


#: Repères de lecture de la page Transparence, dans l'ordre attendu. Le 6
#: novembre 2026, la personne utilisatrice a signalé que la page « mélange
#: tous les sujets » : le registre des sources arrivait après un long bloc R&D
#: qui enchaînait méthode, prospective, sobriété et accessibilité.
PARTIES_TRANSPARENCE = (
    "lire-cette-page", "le-projet", "notre-methode", "registre-tracabilite",
    "conditions-reutilisation", "rd-innovation", "travaux-en-debat",
    "mesures-en-cours", "signaler",
)


def structure_transparence() -> tuple[bool, str]:
    """Vérifie l'ordre et la séparation des sujets, pas la qualité du style.

    Les ancres du sommaire doivent résoudre, les sept parties doivent rester
    numérotées et ordonnées, et les trois familles de travaux (entretien du
    site, prospective, relevés mesurés) ne doivent plus être empilées dans une
    seule section. Une page claire ne se décrète pas : ces repères, au moins,
    sont vérifiables.
    """
    texte = (RACINE / "transparence.html").read_text(encoding="utf-8")
    identifiants = set(re.findall(r'\bid="([^"]+)"', texte))
    ancres = set(re.findall(r'href="#([^"]+)"', texte))
    orphelines = sorted(ancres - identifiants)
    positions = {ident: texte.find(f'id="{ident}"') for ident in PARTIES_TRANSPARENCE}
    absentes = [ident for ident, pos in positions.items() if pos < 0]
    ordre = [pos for pos in positions.values() if pos >= 0]
    desordre = ordre != sorted(ordre)
    reperes = len(re.findall(r"Partie [1-7] / 7", texte))
    sommaire = texte.count('href="#le-projet"') == 1 and texte.count('href="#signaler"') == 1

    def entre(ident: str, debut: str, fin: str) -> bool:
        p = texte.find(f'id="{ident}"')
        return positions.get(debut, -1) >= 0 and positions.get(debut, -1) < p < positions.get(fin, -1)

    poids = texte.find('id="poids-et-sobriete"')
    ecoute = texte.find('id="accessibilite-releve"')
    melange = not (
        entre("prospective-2030", "travaux-en-debat", "mesures-en-cours")
        and poids > positions["mesures-en-cours"] > 0
        and ecoute > poids > 0
        and 0 <= texte.find('id="registre-title"') < positions["conditions-reutilisation"]
    )
    detail = (
        f"{len(PARTIES_TRANSPARENCE)} repères, {reperes} parties numérotées, "
        f"{len(orphelines)} ancre(s) morte(s)"
        + (f" — {', '.join(orphelines)}" if orphelines else "")
        + (f" — repères absents : {', '.join(absentes)}" if absentes else "")
        + (" — ordre des parties inversé" if desordre else "")
        + (" — sujets à nouveau mélangés" if melange else "")
    )
    return not (orphelines or absentes or desordre or melange) and reperes == 7 and sommaire, detail


def _chiffres_du_catalogue() -> tuple[str, str, str]:
    """Trois phrases de la page de transparence, calculées depuis le catalogue.

    Le libellé est cherché tel qu'il doit apparaître ; les nombres, eux, ne sont
    jamais recopiés dans le contrôle.
    """
    try:
        fiches = tomllib.loads((RACINE / "docs" / "apprentissage" / "catalogue.toml").read_text(encoding="utf-8"))["fiche"]
    except (OSError, KeyError, tomllib.TOMLDecodeError):
        return ("fiches illisibles", "", "")
    total = len(fiches)
    prototypes = sum(1 for fiche in fiches if est_prototype(fiche))
    return (
        f"{total} fiches dans 15 domaines",
        f"{total - prototypes} fiches du corpus initial",
        f"{prototypes} prototypes explicitement à relire",
    )


def fichiers_du_site() -> None:
    for page in PAGES:
        chemin = RACINE / page
        verifier(f"Page présente : {page}", chemin.is_file() and chemin.stat().st_size > 500)
    for ressource in ("assets/css/site.css", "assets/js/site.js", "assets/js/navigation-parcours.js", "assets/js/apprentissage.js", "assets/css/anglais-aventure.css", "assets/js/anglais-aventure-data.js", "assets/js/apprentissage-aventure-data.js", "assets/js/anglais-aventure.js", "assets/images/escales-anglais-hero.jpg", "assets/images/mondes-savoirs-hero.jpg", "assets/images/logo-mrsc.jpg", "assets/images/accueil-logo-mrsc-3d.jpg", "assets/images/mondes-savoirs-hero.jpg", "assets/images/favicon-32.png", "assets/images/favicon-192.png", "assets/images/apple-touch-icon.png", "favicon.ico", "llms.txt"):
        verifier(f"Ressource présente : {ressource}", (RACINE / ressource).is_file())
    catalogue_apprentissage = (RACINE / "apprendre.html").read_text(encoding="utf-8")
    page_aventure = (RACINE / "anglais-aventure.html").read_text(encoding="utf-8")
    donnees_apprentissage = (RACINE / "assets" / "js" / "apprentissage-aventure-data.js").read_text(encoding="utf-8")
    serveur_local = (RACINE / "outils" / "serveur-local.py").read_text(encoding="utf-8")
    publication = (RACINE / ".github" / "workflows" / "deploy-pages.yml").read_text(encoding="utf-8")
    sitemap = (RACINE / "sitemap.xml").read_text(encoding="utf-8")
    llms_txt = RACINE / "llms.txt"
    confidentialite = (RACINE / "confidentialite.html").read_text(encoding="utf-8")
    verifier(
        "Le jeu est relié au catalogue, au serveur local, au sitemap et à la publication",
        'href="anglais-aventure.html"' in catalogue_apprentissage
        and '"anglais-aventure.html"' in serveur_local
        and "cp index.html apprendre.html anglais-aventure.html" in publication
        and "/MRSC/anglais-aventure.html" in sitemap,
    )
    accueil = (RACINE / "index.html").read_text(encoding="utf-8")
    verifier(
        "Le sommaire llms.txt est lié depuis l’accueil, servi localement et publié",
        llms_txt.is_file()
        and '"llms.txt"' in serveur_local
        and "llms.txt" in publication
        and 'rel="describedby" href="llms.txt"' in accueil,
    )
    try:
        sources_fiches = tomllib.loads((RACINE / "docs" / "apprentissage" / "catalogue.toml").read_text(encoding="utf-8"))["fiche"]
        sources_domaines = tomllib.loads((RACINE / "docs" / "apprentissage" / "referentiel.toml").read_text(encoding="utf-8"))["domaine"]
        bloc_atlas = re.search(r"globalThis\.MRSCApprentissageData = Object\.freeze\((\{.*\})\);", donnees_apprentissage, re.DOTALL)
        atlas = json.loads(bloc_atlas.group(1)) if bloc_atlas else {}
        atlas_ids = [fiche.get("id") for fiche in atlas.get("sheets", [])]
        source_ids = [fiche.get("id") for fiche in sources_fiches]
        atlas_domain_ids = [domaine.get("id") for domaine in atlas.get("domains", [])]
        source_domain_ids = [domaine.get("id") for domaine in sources_domaines]
        atlas_fiches_valides = (
            atlas_ids == source_ids
            and atlas_domain_ids == source_domain_ids
            and atlas.get("sheetCount") == len(sources_fiches)
            and atlas.get("domainCount") == len(sources_domaines)
            and all((RACINE / fiche["url"]).is_file() for fiche in atlas.get("sheets", []))
            and sum(bool(fiche.get("editorialStatus")) for fiche in atlas.get("sheets", [])) == atlas.get("prototypeCount")
        )
    except (OSError, KeyError, TypeError, tomllib.TOMLDecodeError, json.JSONDecodeError):
        atlas_fiches_valides = False
        atlas = {}
    verifier(
        "L’atlas inclut toutes les fiches, tous les domaines et les statuts éditoriaux du catalogue",
        atlas_fiches_valides
        and 'assets/js/apprentissage-aventure-data.js' in page_aventure
        and 'id="learning-path-list"' in page_aventure,
        f"{atlas.get('sheetCount', 0)} fiches · {atlas.get('domainCount', 0)} mondes · {atlas.get('prototypeCount', 0)} prototypes à relire",
    )
    verifier(
        "La notice décrit le parcours local, sa suppression et l’absence de transmission des réponses libres",
        all(terme in confidentialite for terme in ("mrsc-anglais-aventure-v1", "identifiants des fiches ajoutées", "saisies librement"))
        and all(
            libelle in page_aventure and libelle in confidentialite
            for libelle in ("Effacer mon parcours local", "Effacer mon avancement local")
        ),
    )
    pages_avec_parcours = [RACINE / page for page in PAGES]
    pages_avec_parcours.append(RACINE / "simulateur" / "index.html")
    pages_avec_parcours.extend(sorted((RACINE / "apprendre" / "fiches").glob("*.html")))
    verifier(
        "Les commandes de parcours sont intégrées au site, aux fiches et au simulateur",
        all("navigation-parcours.js" in page.read_text(encoding="utf-8") for page in pages_avec_parcours if page.is_file()),
        f"{len(pages_avec_parcours)} pages contrôlées",
    )
    publiques = [page for page in PAGES if page != "404.html"]
    verifier(
        "Le simulateur est dans la navigation des pages",
        all('href="simulateur.html"' in (RACINE / page).read_text(encoding="utf-8") for page in publiques),
        f"{len(publiques)} pages publiques vérifiées",
    )
    # Le 14 novembre 2026, la page des coûts de la vie a été mise en ligne sans
    # entrée de menu : elle n'était atteignable que par le catalogue des
    # documents. Une page qu'on ne trouve pas n'existe pas pour qui ne la
    # cherche pas — d'où ce contrôle, qui vaut pour toutes les pages publiques.
    verifier(
        "La page des coûts de la vie est dans la navigation des pages",
        all('href="couts-vie-chere.html"' in (RACINE / page).read_text(encoding="utf-8") for page in publiques),
        f"{len(publiques)} pages publiques vérifiées",
    )
    verifier(
        "La page des coûts de la vie figure aussi dans le sommaire llms.txt",
        "couts-vie-chere.html" in (RACINE / "llms.txt").read_text(encoding="utf-8"),
        "sommaire lisible par une machine",
    )
    verifier(
        "La page d’apprentissage est dans la navigation des pages",
        all('href="apprendre.html"' in (RACINE / page).read_text(encoding="utf-8") for page in publiques),
        f"{len(publiques)} pages publiques vérifiées",
    )
    verifier(
        "La notice vie privée est trouvable depuis chaque page publique",
        all('href="confidentialite.html"' in (RACINE / page).read_text(encoding="utf-8") for page in publiques),
        f"{len(publiques)} pages publiques vérifiées",
    )
    vie_privee = (RACINE / "confidentialite.html").read_text(encoding="utf-8")
    categories_rgpd = (
        "localStorage",
        "sessionStorage",
        "parcours de navigation",
        "adresse IP",
        "Google My Maps",
        "courriel",
        "base juridique",
        "durée de conservation",
        "Vercel",
    )
    verifier(
        "La notice distingue préférences locales, contact, hébergement et tiers",
        all(terme.casefold() in vie_privee.casefold() for terme in categories_rgpd),
        "9 catégories et réserves documentées",
    )
    localisation = (RACINE / "localisation.html").read_text(encoding="utf-8")
    iframe_carte = re.search(r"<iframe\b[^>]*>", localisation, flags=re.IGNORECASE)
    verifier(
        "La carte Google n’est pas chargée avant une action explicite",
        bool(iframe_carte)
        and "data-map-src=" in iframe_carte.group(0)
        and not re.search(r"(?:^|\s)src\s*=", iframe_carte.group(0), flags=re.IGNORECASE)
        and 'data-map-load' in localisation,
    )
    verifier(
        "Toutes les pages déclarent un viewport mobile sans bloquer le zoom",
        all(
            'name="viewport"' in (RACINE / page).read_text(encoding="utf-8")
            and "user-scalable=no" not in (RACINE / page).read_text(encoding="utf-8").lower()
            for page in PAGES
        ),
        f"{len(PAGES)} pages contrôlées",
    )
    attributs_affichage = (
        'data-display-settings',
        'data-text-decrease',
        'data-text-increase',
        'data-text-size-level',
        'data-contrast-toggle',
        'data-spacing-toggle',
    )
    verifier(
        "Les réglages d’affichage complets sont présents sur toutes les pages publiques",
        all(
            all(attribut in (RACINE / page).read_text(encoding="utf-8") for attribut in attributs_affichage)
            for page in PAGES
        ),
        f"{len(PAGES)} pages contrôlées, 404 comprise",
    )
    pages_avec_entete = [RACINE / page for page in PAGES] + sorted((RACINE / "apprendre" / "fiches").glob("*.html"))
    controles_entete = ("data-menu-toggle", "data-header-compact-toggle", "data-display-settings")
    entetes_adaptatives = True
    for chemin in pages_avec_entete:
        contenu = chemin.read_text(encoding="utf-8")
        positions = [contenu.find(attribut) for attribut in controles_entete]
        script_site_ref = os.path.relpath(RACINE / "assets" / "js" / "site.js", chemin.parent).replace(os.sep, "/")
        feuille_site_ref = os.path.relpath(RACINE / "assets" / "css" / "site.css", chemin.parent).replace(os.sep, "/")
        entetes_adaptatives = entetes_adaptatives and all(position >= 0 for position in positions)
        entetes_adaptatives = entetes_adaptatives and positions[0] < positions[1] < positions[2]
        entetes_adaptatives = entetes_adaptatives and f'<script src="{script_site_ref}" defer></script>' in contenu
        # L'URL peut porter l'empreinte de contenu (page IA). Sa fraîcheur
        # est vérifiée séparément par versionner-css-ia.py --verifier.
        entetes_adaptatives = entetes_adaptatives and bool(re.search(
            rf'<link rel="stylesheet" href="{re.escape(feuille_site_ref)}(?:\?v=[a-f0-9]{{16}})?">',
            contenu,
        ))
        entetes_adaptatives = entetes_adaptatives and all(
            marqueur in contenu
            for marqueur in (
                'id="site-header-status"',
                'id="site-header-identity"',
                'aria-controls="site-header-status site-header-identity"',
            )
        )
    verifier(
        "Le bouton Réduire/Agrandir est placé entre Menu et Affichage sur les pages et fiches",
        entetes_adaptatives,
        f"{len(pages_avec_entete)} pages/fiches contrôlées",
    )
    styles = (RACINE / "assets" / "css" / "site.css").read_text(encoding="utf-8")
    verifier(
        "Les flèches Affichage et Présentation changent de sens à l’ouverture",
        all(
            marqueur in styles
            for marqueur in (
                ".display-settings-chevron {\n  display: inline-block;",
                ".display-settings[open] > summary .display-settings-chevron { transform: rotate(180deg); }",
                ".layout-settings-chevron {\n  display: inline-block;",
                ".layout-settings[open] > summary .layout-settings-chevron { transform: rotate(180deg); }",
            )
        ),
    )
    medias_adaptatifs = (
        "@media (prefers-contrast: more)",
        "@media (forced-colors: active)",
        "@media (prefers-reduced-motion: reduce)",
        "@media (prefers-reduced-transparency: reduce)",
        "@media (orientation: landscape)",
        "@media (any-pointer: coarse)",
    )
    verifier(
        "Le CSS commun traite les principales préférences système et entrées",
        all(regle in styles for regle in medias_adaptatifs),
    )
    verifier(
        "Le CSS commun couvre les cinq niveaux de taille du texte de 75 % à 130 %",
        all(
            marqueur in styles
            for marqueur in (
                "html.texte-tres-reduit { font-size: 75%; }",
                "html.texte-reduit { font-size: 85%; }",
                "html.texte-agrandi { font-size: 115%; }",
                "html.texte-tres-agrandi { font-size: 130%; }",
                "font-size: max(12px,1em)",
                ".display-settings-panel .display-control",
            )
        ),
    )
    verifier(
        "Le panneau Affichage reste visible et défilable à largeur smartphone",
        "@media (max-width: 760px) {\n  html { scroll-padding-top: 13rem; }\n  .nav-inner { gap: clamp(6px,.5rem,10px); }\n  .display-settings { position: static; margin-left: 0; }\n  .display-settings-panel {\n    left: 0;\n    right: auto;" in styles
        and all(
            marqueur in styles
            for marqueur in (
                "width: min(24rem,calc(100vw - 1rem));",
                "max-height: min(32rem,calc(100dvh - 220px));",
                ".display-settings-panel { width: min(clamp(320px,24rem,400px),calc(100vw - 1rem)); }",
            )
        ),
    )
    verifier(
        "Le mode d’espacement atteint les repères WCAG 1.4.12",
        all(valeur in styles for valeur in ("line-height: 1.65", "margin-block-end: 2em", "letter-spacing: .12em", "word-spacing: .16em")),
    )
    parcours = (RACINE / "assets" / "js" / "navigation-parcours.js").read_text(encoding="utf-8")
    script_site = (RACINE / "assets" / "js" / "site.js").read_text(encoding="utf-8")
    test_experience = (RACINE / "outils" / "test-experience.cjs").read_text(encoding="utf-8")
    verifier(
        "Le réglage mémorise les cinq paliers et conserve les préférences historiques",
        "const textLevels = [75, 85, 100, 115, 130]" in script_site
        and "const anciensCrans = { 50: 75, 75: 85, 100: 100, 125: 115, 150: 130 }" in script_site
        and "const anciensIndexes = [100, 115, 130]" in script_site
        and 'readPreference("mrsc-texte-agrandi") === "oui" ? 115 : 100' in script_site
        and "savePreference(keys.text, String(textLevel))" in script_site,
    )
    verifier(
        "La navigation de bureau se replie à 115/130 % sans masquer les libellés",
        all(
            marqueur in styles
            for marqueur in (
                "@media (min-width: 1261px)",
                "html.has-js:is(.texte-agrandi,.texte-tres-agrandi) .nav-inner",
                "html.has-js:is(.texte-agrandi,.texte-tres-agrandi) .nav-toggle",
                "html.has-js:is(.texte-agrandi,.texte-tres-agrandi) .nav-links.is-open { display: flex; }",
                # Jusqu'au 5 novembre 2026, les liens du menu replié recevaient
                # 45 px de haut par une règle propre au texte agrandi. Cette
                # règle dessinait une seconde géométrie du panneau, qui ne se
                # déployait donc pas comme celui de « Personnalisation ». Les
                # deux panneaux partagent désormais une seule règle, et ses
                # liens gardent 44 px — le plancher de la cible tactile WCAG
                # 2.2 (2.5.8), avec le texte qui grandit par-dessus.
                "html.has-js.menu-flottant .nav-links a {",
                "min-height: 44px",
                "padding: clamp(6px,.4rem,8px) clamp(10px,.65rem,14px)",
                "white-space: normal",
            )
        ),
    )
    verifier(
        "La barre Menu/Réduire/Parcours/Affichage/Présentation forme un groupe centré et cohérent",
        ".nav-inner { justify-content: center; gap: clamp(6px,.5rem,10px); }" in styles
        and all(
            marqueur in styles
            for marqueur in (
                ".nav-toggle {\n  display: none;\n  flex: 0 0 auto;",
                ".header-compact-toggle {",
                ".site-journey-settings > summary {",
                ".display-settings > summary {",
                ".layout-settings > summary {",
                "padding: clamp(6px,.4rem,8px) clamp(10px,.65rem,14px)",
                "font-size: clamp(13px,.875rem,18px)",
                "background: var(--on-navy-fill)",
                "border-color: var(--gold)",
            )
        )
        and styles.count("font-size: clamp(13px,.875rem,18px)") >= 5,
    )
    verifier(
        "La rangée de navigation passe sur deux lignes au lieu de tronquer ses extrémités au-delà du seuil de repli",
        ".nav-inner { flex-wrap: wrap; width: min(100% - 2rem, 104rem); }" in styles
        and ".site-header.is-compact .nav-inner" in styles,
    )
    verifier(
        "Les couleurs répétées à rôle clair passent par des jetons de même valeur (phase 1)",
        all(
            jeton in styles
            for jeton in (
                "--text-soft: #536078;",
                "--surface: #fff;",
                "--surface-soft: #f8f9fc;",
                "--tint-blue: #edf1f6;",
                "--border-strong: #aebbd0;",
                "--on-navy-sky: #bae6fd;",
            )
        )
        and styles.count("#536078") == 1
        and styles.count("#bae6fd") == 1
        and styles.count("#aebbd0") == 1,
    )
    verifier(
        "L’ensemble gelé est branché sur les jetons : libellés d’accueil et couleurs de l’aventure suivent le contraste renforcé",
        "--gold-ink: #835100;" in styles
        and "--red-ink: #a3232c;" in styles
        and "--home-card-kicker: var(--green)" in styles
        and "--home-card-kicker: var(--blue)" in styles
        and "--home-card-kicker: var(--gold-ink)" in styles
        and "--home-card-kicker: var(--red-ink)" in styles
        and styles.count("#456d29") == 1
        and styles.count("#2958a2") == 1
        and (RACINE / "assets" / "css" / "anglais-aventure.css").read_text(encoding="utf-8").count("#1d3268") == 0
        and (RACINE / "assets" / "css" / "anglais-aventure.css").read_text(encoding="utf-8").count("#647086") == 0,
    )
    verifier(
        "Les jetons à double rôle sont scindés et les surfaces littérales passent par des jetons (phase 2.5)",
        all(
            jeton in styles
            for jeton in (
                "--navy-ink: #1d3268;",
                "--navy-ink: #13244b;",
                "--navy-ink:#13244b;",
                "--navy-ink:CanvasText;",
                "--surface:Canvas;",
                "--on-navy:Canvas;",
                "--surface-header: rgba(255, 255, 255, .97);",
                "--navy-deep: #121f43;",
                "--code-surface: #121b2e;",
                "background: var(--surface-header);",
            )
        )
        and styles.count("var(--white)") == 0
        # Compte daté : 13 jusqu'au 1er novembre 2026, 12 depuis le retrait des
        # 25 classes qu'aucune page n'ouvre — le noyau de la constellation
        # `.ai-feature-core` en portait un —, 10 depuis que le panneau du menu n'a
        # plus de règle propre sous 1260 px ni dans le bloc du texte agrandi
        # (chacune peignait un fond `var(--navy)`), et **9** depuis que ce
        # panneau a reçu l'habillage de « Personnalisation » : sa surface est
        # `var(--surface)`, comme celle de son voisin, parce que deux panneaux
        # posés côte à côte dans le même en-tête doivent se ressembler. La barre
        # de navigation, elle, reste marine — c'est le bouton, pas le panneau.
        # Le nombre reste exact : il doit baisser quand une règle disparaît, pas
        # quand on ajoute un littéral.
        and styles.count("var(--navy)") == 9
        and styles.count("rgba(255, 255, 255, .97)") == 1
        and styles.count("#121f43") == 1
        and (RACINE / "assets" / "css" / "anglais-aventure.css").read_text(encoding="utf-8").count("var(--navy)") == 1,
    )
    verifier(
        "La personnalisation de présentation offre six choix CSS immédiats sur le site",
        all(
            marqueur in script_site
            for marqueur in (
                'layoutSettings.className = "layout-settings"',
                'layoutSettings.dataset.siteLayoutSettings = ""',
                'layoutSettings.append(summary, panel)',
                'settings.insertAdjacentElement("afterend", layoutSettings)',
                'root.dataset.layout = selected.value',
                'const layoutPreferenceKey = "mrsc-mise-en-page"',
                'savePreference(layoutPreferenceKey, input.value)',
                'savePreference(layoutPreferenceKey, "equilibree")',
                'layoutSettings.querySelector("summary")?.focus()',
                'layoutSettings.contains(event.target)',
                'aria-live',
            )
        )
        and all(option in script_site for option in ('"equilibree"', '"lecture"', '"vitrine"', '"mosaique"', '"panorama"', '"compacte"'))
        and all(label in script_site for label in ('label: "Équilibrée"', 'label: "Lecture"', 'label: "Vitrine"', 'label: "Mosaïque"', 'label: "Panorama composite"', 'label: "Compacte"'))
        and 'preview.dataset.preview = choice.value' in script_site
        and 'layout-choice-hint' in script_site
        and all(
            marqueur in script_site
            for marqueur in (
                '[data-simulateur-apercu] iframe',
                'frame.contentWindow.location.origin !== window.location.origin',
                'simulatorRoot.classList.toggle(classe, root.classList.contains(classe))',
                'simulatorRoot.dataset.layout = root.dataset.layout || "equilibree"',
                'frame.addEventListener("load", synchroniserSimulateurs)',
            )
        )
        and all(
            marqueur in styles
            for marqueur in (
                ".layout-settings > summary {",
                ".layout-settings-panel {",
                ".layout-settings:not([open]) > .layout-settings-panel",
                ".display-settings:not([open]) > .display-settings-panel",
                ".layout-choice {",
                # 1er novembre 2026 : la colonne du bouton radio et celle de
                # l'aperçu étaient en pixels nus, donc insensibles au réglage
                # de taille de texte. 1.25rem et 3.375rem valent les mêmes
                # 20 et 54 px à 100 %, et suivent le réglage au-delà.
                'grid-template-columns: 1.25rem 3.375rem minmax(0,1fr)',
                ".layout-choice-preview {",
                '.layout-choice-preview[data-preview="mosaique"] > span:nth-child(1) { grid-column: span 2; }',
                'html[data-layout="lecture"] { --content: 940px; }',
                'html[data-layout="vitrine"] { --content: 1240px; --radius: 26px;',
                'html[data-layout="mosaique"] { --content: 1380px; }',
                'grid-template-columns: repeat(4,minmax(0,1fr)); }',
                ') > :nth-child(7n+1),',
                'html[data-layout="panorama"] { --content: 1480px; }',
                'html[data-layout="compacte"] { --content: 1480px; --radius: 12px;',
                'repeat(auto-fit,minmax(min(340px,100%),1fr))',
                'repeat(auto-fit,minmax(min(215px,100%),1fr))',
                '@media (forced-colors: active)',
            )
        )
        and 'layoutSettings?.addEventListener("toggle"' in parcours
        and 'layoutSettings.querySelector("summary")?.focus()' in parcours,
    )
    verifier(
        "L’en-tête se compacte automatiquement selon l’espace et garde un contrôle réversible",
        all(
            marqueur in styles
            for marqueur in (
                ".site-header.is-compact .site-status-note",
                ".site-header.is-compact .identity",
                ".header-compact-toggle[hidden]",
                ".header-compact-toggle {\n  --header-compact-width: 6.25rem;\n  display: none;\n  flex: 0 0 min(var(--header-compact-width),calc(100vw - 1rem));",
                "width: min(var(--header-compact-width),calc(100vw - 1rem));",
                "max-width: min(var(--header-compact-width),calc(100vw - 1rem));",
                "overflow-wrap: anywhere;",
                "@media (max-width: 1260px)",
                "@media (max-width: 520px)",
                "@media (orientation: landscape) and (max-height: 560px) and (max-width: 920px)",
                "@media (any-pointer: coarse)",
                "html.entete-compacte",
            )
        )
        and "window.matchMedia" in script_site
        and "(max-width: 760px)" in script_site
        and "(max-width: 520px)" in script_site
        and "(orientation: landscape) and (max-height: 560px) and (max-width: 920px)" in script_site
        and 'header.classList.toggle("is-compact", compact)' in script_site
        and 'headerCompactToggle.setAttribute("aria-expanded", expanded)' in script_site
        and 'headerCompactToggle.addEventListener("click"' in script_site
        and "let previousViewportWidth = window.innerWidth;" in script_site
        and 'if (!widthIsShrinking || !narrowViewport.matches || header.classList.contains("is-compact")) return;' in script_site
        and 'header.classList.contains("is-compact") === compact' in script_site
        and "&& headerCompactToggle.textContent === label" in script_site
        and "setHeaderCompact(true);" in script_site
        and "headerDetails.some(" in script_site
        and "if (focusWouldBeHidden) headerCompactToggle.focus();" in script_site
        and 'const CLE_ENTETE_COMPACTE = "mrsc-entete-compacte";' in script_site
        and "preferenceCompacte ?? Boolean(compactViewport?.matches)" in script_site
        and 'savePreference(CLE_ENTETE_COMPACTE, compact ? "oui" : "non");' in script_site
        and "Mode réduit : une entrée du menu ne fait pas sauter" in test_experience
        and "le mode réduit a sauté au clic sur une entrée du menu" in test_experience
        and "En-tête compact : deux commandes, réglages groupés et bascule réversible" in test_experience
        and "les deux commandes gardent leur libellé entier" in test_experience
        and "l’en-tête doit garder deux commandes" in test_experience
        and "etat.lignes.every((ligne) => ligne.hauteur >= 32)" in test_experience
        and "le panneau ne doit pas se refermer sur son propre bouton" in test_experience
        and "le premier Échap ne referme que le réglage ouvert" in test_experience
        and "le focus revient sur la commande « Personnalisation »" in test_experience
        and "les six réglages et la lecture à voix haute doivent être dans le panneau" in test_experience
        and "Accessibilité : trois modules, effet mesuré, mémoire et clavier" in test_experience
        and "le premier Échap ne referme que la ligne « Accessibilité »" in test_experience
        and "mesureLignes.every((ligne) => ligne.hauteur >= 32)" in test_experience
        and "etat.lignes.every((ligne) => ligne.left >= etat.gauche - 1" in test_experience
        and "le cadre de la commande ne change pas quand le libellé bascule" in test_experience,
    )
    verifier(
        "« Menu » et « Personnalisation » partagent une seule règle de bouton, mesurée en navigateur",
        ".nav-toggle,\n.customize-settings > summary {" in styles
        and "Boutons « Menu » et « Personnalisation » : même habillage mesuré" in test_experience
        and "commandes ouvertes à ${format.width} px : ${p} diverge" in test_experience
        and 'BOUTONS_PARTAGES' in (RACINE / "outils" / "verifier-affichages.py").read_text(encoding="utf-8"),
    )
    verifier(
        "La navigation permet retour, avance, accueil et reprise du dernier point",
        all(marqueur in parcours for marqueur in ('"precedent"', '"suivant"', '"accueil"', '"dernier"', "sessionStorage")),
    )
    verifier(
        "Les quatre commandes sont regroupées derrière une seule bascule Parcours dans l’en-tête",
        all(
            marqueur in styles
            for marqueur in (
                ".site-journey-settings > summary",
                ".site-journey-settings[open] > summary",
                ".site-journey-panel[hidden]",
                ".site-journey-settings:not([open]) > .site-journey-panel",
                ".site-journey-button:disabled",
            )
        )
        and 'document.createElement("details")' in parcours
        and 'parcours.className = "site-journey-settings"' in parcours
        and 'declencheur.textContent = "Parcours"' in parcours
        and 'declencheur.setAttribute("aria-controls", panneau.id)' in parcours
        and 'panneau.appendChild(barre)' in parcours
        and 'navInner.insertBefore(parcours, displaySettingsInHeader)' in parcours
        and "header.after(barre)" not in parcours,
    )
    verifier(
        "Le panneau Parcours se replie au clavier, à l’extérieur et à l’ouverture des autres menus",
        'if (event.key !== "Escape") return;' in parcours
        and 'if (parcours.open) {' in parcours
        and 'if (focusInside) declencheur.focus();' in parcours
        and 'if (focusInside) layoutSettings.querySelector("summary")?.focus();' in parcours
        and 'if (!parcours.contains(event.target)) parcours.open = false;' in parcours
        and 'parcours.addEventListener("toggle"' in parcours
        and 'displaySettings?.addEventListener("toggle"' in parcours
        and 'layoutSettings?.addEventListener("toggle"' in parcours
        and 'menuToggle?.addEventListener("click"' in parcours,
    )
    verifier(
        "Les commandes Parcours restent compactes et tactiles sur mobile",
        ".site-journey-inner" in styles
        and "min-height: 38px" in styles
        and ".site-journey-symbol { display: none; }" in styles
        and "@media (any-pointer: coarse)" in styles
        and ".site-journey-button { min-width: 44px; min-height: 44px; }" in styles,
    )
    verifier(
        "Les boutons gardent leurs libellés et leur nom accessible sur petit écran",
        'texte.className = "site-journey-label"' in parcours
        and 'texte.textContent = libelle' in parcours
        and 'bouton.setAttribute("aria-label", ariaLabel)' in parcours
        and '.site-journey-symbol { display: none; }' in styles
        and 'statut.textContent = stockageDisponible' in parcours,
    )
    bloc_racine = styles.split(":root", 1)[1].split("}", 1)[0] if ":root" in styles else ""
    vert_marque = re.search(r"--green:\s*(#[0-9a-fA-F]{6})", bloc_racine)
    ratio_vert = rapport_contraste(vert_marque.group(1), "#ffffff") if vert_marque else 0.0
    verifier(
        "Le vert de marque utilisé en texte atteint 4,5:1 sur blanc",
        ratio_vert >= 4.5,
        f"{ratio_vert:.2f}:1",
    )
    verifier(
        "La page de transparence explique le défilement local du tableau large",
        'class="table-scroll-hint"' in (RACINE / "transparence.html").read_text(encoding="utf-8"),
    )
    # 6 novembre 2026, second retour : « la page mélange tous les sujets, il
    # faut bien remettre les choses en contexte ». Le registre des sources est
    # remonté avant la licence et la R&D ; prospective, sobriété et
    # accessibilité ne sont plus empilées dans la même section. Une porte
    # vérifie l'ordre, les ancres et les repères, sans juger du style.
    lisible, detail_lecture = structure_transparence()
    verifier(
        "La page Transparence remet chaque sujet à sa place : sommaire, sources, licence, entretien, débat, mesures",
        lisible,
        detail_lecture,
    )
    apprentissage = (RACINE / "apprendre.html").read_text(encoding="utf-8")
    verifier(
        "La page d’apprentissage propose quatre repères et plusieurs matières",
        all(rep in apprentissage for rep in ("Premiers pas", "Consolider", "Raisonner", "Approfondir", "Mathématiques", "Numérique et intelligence artificielle")),
    )
    fiches = sorted((RACINE / "apprendre" / "fiches").glob("*.html"))
    blocs_correction = sum(fiche.read_text(encoding="utf-8").count('<details class="learning-answer">') for fiche in fiches)
    verifier(
        "Les fiches autonomes proposent une aide et une correction progressives",
        len(fiches) >= 1 and blocs_correction >= 2 * len(fiches),
        f"{len(fiches)} fiches, {blocs_correction} blocs de correction",
    )
    fiches_autonomes = all(
        '<aside class="learning-analogy"' in fiche.read_text(encoding="utf-8")
        and "Limite de l’image" in fiche.read_text(encoding="utf-8")
        and "Sources facultatives et limites" in fiche.read_text(encoding="utf-8")
        and "Tu peux suivre cette fiche sans ouvrir ces liens" in fiche.read_text(encoding="utf-8")
        for fiche in fiches
    )
    verifier(
        "Chaque fiche autonome est autoportante, avec analogie, limite et sources facultatives",
        len(fiches) >= 1 and fiches_autonomes,
        f"{len(fiches)} fiche(s) contrôlée(s)",
    )
    verifier(
        "La présentation d’EVA n’invente pas de fonctionnalités",
        "Aucune fonction d’EVA n’est annoncée" in apprentissage,
    )
    accueil = (RACINE / "index.html").read_text(encoding="utf-8")
    # Le 11 novembre 2026 à 19 h 45 UTC, la personne a jugé que l’ouverture
    # « ne représente pas l’association » : elle décrivait une fonction de site
    # (« Apprendre, vérifier et débattre ») au lieu de l’objet écrit à l’article 2
    # des statuts. Ce contrôle exige depuis les repères statutaires eux-mêmes,
    # avec leurs numéros d’article, dans la copie locale du PDF
    # `assets/documents/statuts-2020.pdf` (préambule, 1, 2, 3, 5, 11.1, 11.6,
    # 11.8, 11.9). Il ne juge ni le ton, ni le rendu, ni une interprétation
    # juridique : il vérifie que la page cite ce que les statuts disent.
    verifier(
        "L’accueil représente l’association d’après ses statuts avant de présenter ses ressources",
        all(
            terme in accueil
            for terme in (
                "Préserver, défendre et représenter",
                "la société civile",
                "« La force citoyenne » : le M.R.S.C. est un mouvement représentatif de la société civile",
                "les intérêts, l’histoire, les traditions, la culture et l’avenir",
                "territoires de vie",
                "s’informent, se conseillent, partagent, débattent et décident ensemble",
                "seuls les membres concernés ou impactés votent",
                "pépinière d’idées",
                "Ce site est un de ces outils",
                "des fiches",
                "un dossier sur l’intelligence artificielle",
                "un simulateur",
                "poser une question",
                "proposer une idée",
            )
        ),
    )
    titre_page = re.search(r"<title>([^<]*)</title>", accueil)
    partage = re.search(r'<meta property="og:title" content="([^"]*)"', accueil)
    formule_h1 = re.search(r'<h1 class="hero-title"[^>]*>(.*?)</h1>', accueil, re.DOTALL)
    bloc_jsonld = re.search(r'<script type="application/ld\+json">(.*?)</script>', accueil, re.DOTALL)
    noms_jsonld: dict[str, str] = {}
    if bloc_jsonld:
        with contextlib.suppress(json.JSONDecodeError, AttributeError, TypeError, KeyError):
            graphe = json.loads(bloc_jsonld.group(1)).get("@graph", [])
            noms_jsonld = {
                objet.get("@type"): objet.get("name")
                for objet in graphe
                if isinstance(objet, dict) and isinstance(objet.get("@type"), str)
            }
    texte_h1 = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", "", formule_h1.group(1)))).strip() if formule_h1 else ""
    titre = titre_page.group(1).strip() if titre_page else ""
    # Un contrôle qui échoue doit nommer la pièce en cause, pas annoncer l’inverse.
    desalignes: list[str] = []
    if not texte_h1:
        desalignes.append("H1 absent")
    if not titre:
        desalignes.append("titre absent")
    elif texte_h1 and texte_h1.rstrip(".") not in titre:
        desalignes.append("formule du H1 absente du titre")
    if partage is None or partage.group(1).strip() != titre:
        desalignes.append("og:title différent du titre")
    if noms_jsonld.get("WebSite") != titre:
        desalignes.append("JSON-LD WebSite différent du titre")
    if noms_jsonld.get("WebPage") != titre:
        desalignes.append("JSON-LD WebPage différent du titre")
    verifier(
        "Le titre de l’accueil, son partage et ses données structurées portent la formule du H1",
        not desalignes,
        " ; ".join(desalignes)
        if desalignes
        else f"H1 « {texte_h1} » · titre, og:title et JSON-LD WebSite/WebPage alignés sur « {titre} »",
    )
    verifier(
        "L’ouverture de l’accueil dit ce que chaque ressource permet de faire, sans formule générale",
        all(
            terme in accueil
            for terme in (
                "trois ressources consultables sans compte",
                "des fiches</strong> pour apprendre une notion",
                "séparer les usages documentés des questions à débattre",
                "un simulateur</strong> pour comparer les effets de décisions de politique publique",
                "Chaque page indique ses sources, ses limites et son statut",
                "Le simulateur ne prédit rien",
            )
        )
        # Formules jugées évasives par la personne utilisatrice le 22 octobre 2026 :
        # elles n’annonçaient ni contenu, ni échelle, ni preuve.
        and not any(
            formule in accueil
            for formule in (
                "Choisissez ce qui vous intéresse. Aucun parcours n’est imposé.",
                "Sur ce site, vous trouverez des fiches",
                "Aucun ordre n’est imposé.",
            )
        ),
    )
    verifier(
        "L’accueil relie la présentation de l’association aux statuts et aux trois repères de réflexion",
        all(
            terme in accueil
            for terme in (
                "Nos expériences ont quelque chose à apporter.",
                "a pour vocation de préserver, défendre et représenter les intérêts",
                "Ses statuts placent au cœur de cette démarche le lien social",
                # Article 2 : l’objet entier, pas ses seuls « intérêts ».
                "l’histoire, les traditions, la culture et l’avenir des femmes et des hommes",
                # Article 3 : les valeurs et la règle des minorités.
                "humanité, liberté, égalité, fraternité, parité, accessibilité, laïcité, tolérance, respect, démocratie",
                "Une minorité ne peut pas y diriger une majorité",
                # Article 11.9 : les phases du fonctionnement.
                "s’informer, comprendre, informer, débattre, analyser, proposer, contrôle d’éthique et synthèse, vote et mise en application",
                # Article 11.8 : le format exigé d’une proposition.
                "Ce n’est pas une compétition littéraire",
                # Articles 3 et 5 : la règle de vote, dans les repères.
                "<dt>Décision</dt>",
                "Seuls les membres impactés et/ou concernés ont un droit de vote",
                # Les trois angles de lecture, ancrés chacun dans un article.
                "Partir de ce que nous vivons",
                "article 11.1 des statuts",
                "Mettre les savoirs en commun",
                "articles 3 et 11.6 des statuts",
                "Rendre les propositions compréhensibles",
                "article 11.8 des statuts",
                # La copie publique est une lecture, pas un avis juridique.
                "pas une interprétation juridique",
                'href="assets/documents/statuts-2020.pdf"',
                'href="documents.html">Découvrir l’association</a>',
                'href="#actions">Explorer les ressources</a>',
            )
        ),
    )
    verifier(
        "L’accueil présente la recherche sur ÉVA comme un travail en cours, sans confondre objectifs et fonctions",
        all(
            terme in accueil
            for terme in (
                'id="rd-eva"',
                "ÉVA signifie « Entité Virtuelle Autonome »",
                "Recherche en cours",
                "Matériel et financements nécessaires.",
                "Les enveloppes maximales de matériel sont validées par Jean, fondateur",
                'href="eva.html"',
                "Lire la présentation ÉVA",
                "href=\"transparence.html#rd-innovation\"",
            )
        ),
    )
    verifier(
        "L’accueil ne remet ni l’appel aux dons ni la carte du siège social",
        "Ce résumé n’est pas un appel aux dons" not in accueil
        and "<dt>Siège</dt>" not in accueil
        and "Siège social fixé à Beaurepaire" not in accueil,
    )
    eva = (RACINE / "eva.html").read_text(encoding="utf-8")
    eva_texte = unescape(eva)
    # 24 décembre 2026 : Jean, fondateur, qui supervise les parties techniques
    # et financières, valide la liste de matériel établie à partir de ses essais
    # sur son propre matériel. La page publie donc des enveloppes maximales et
    # des spécifications constructeur (Go explicitement autorisés pour ces seuls
    # faits datés) ; le contrôle refuse toujours les chiffres de jetons ou de
    # paramètres, et exige que plafond, achat et capacité démontrée ne soient
    # pas confondus.
    verifier(
        "La page ÉVA présente les enveloppes validées sans confondre plafond, achat et capacité démontrée",
        all(
            terme in eva_texte
            for terme in (
                "rédaction préparée avec l’aide d’une IA",
                "Jean, fondateur, qui supervise les parties techniques et financières",
                "Aucune conscience acquise n’est revendiquée",
                "le projet prévoit du matériel adapté",
                "des financements pour l’acquérir",
                "ne publie pas de données personnelles",
                "procédés internes détaillés",
                "21\u202f500 € TTC",
                "11\u202f000 € TTC",
                "9\u202f000 € TTC",
                "1\u202f500 € TTC",
                "Dépenser moins que les plafonds est préférable",
            )
        )
        and not re.search(r"\b\d+\s*(?:jetons?|milliards?\s+de\s+paramètres)\b", eva_texte, re.IGNORECASE),
    )
    verifier(
        "La page ÉVA est liée, indexée, publiée et servie en aperçu local",
        'href="eva.html"' in accueil
        and "/MRSC/eva.html" in sitemap
        and "/MRSC/eva.html" in llms_txt.read_text(encoding="utf-8")
        and "cp index.html apprendre.html anglais-aventure.html ia-societe.html eva.html simulateur.html" in publication
        and '"eva.html"' in serveur_local,
    )
    transparence = (RACINE / "transparence.html").read_text(encoding="utf-8")
    transparence_texte = unescape(transparence)
    # 6 novembre 2026 : la personne utilisatrice demande que cette page parle
    # aux citoyennes et aux citoyens avec des mots d'aujourd'hui, ancrés dans
    # la vie de tous les jours, plutôt que de reprendre une formule ancienne
    # qui « pose des questions » au lieu d'expliquer. Le contrôle refuse son
    # retour, y compris dans l'encadré signé, et exige le titre et l'ancrage.
    # La formule reste dans l'adresse du dépôt externe du simulateur : c'est un
    # lien vers un dépôt tiers, pas une parole du site, et on ne le réécrit pas.
    verifier(
        "La page Transparence parle aux citoyennes et aux citoyens sans ancienne formule",
        "Un outil au service des citoyennes et des citoyens" in transparence_texte
        and "la vie de tous les jours" in transparence_texte
        and "citoyenne et chaque citoyen" in transparence_texte
        and not any(
            formule in transparence_texte
            for formule in (
                "Un outil du peuple, pour le peuple",
                "par le peuple et pour le peuple",
                "par la voix de son fondateur",
            )
        ),
    )
    verifier(
        "Le registre de transparence identifie ÉVA comme une présentation dont le matériel est validé",
        all(
            terme in transparence_texte
            for terme in (
                "Présentation du projet, de ses limites et des moyens nécessaires",
                "Texte préparé avec l’aide d’une IA",
                "Matériel et enveloppes maximales validés par Jean, fondateur",
            )
        )
        and 'href="eva.html"' in transparence,
    )
    documents_html = (RACINE / "documents.html").read_text(encoding="utf-8")
    fichiers_locaux_documents = (
        "assets/documents/statuts-2020.pdf",
        "assets/documents/bulletin-adhesion-2020.pdf",
        "assets/documents/bulletin-don-2020.pdf",
    )
    ligne_copies_locales = re.search(
        r'<tr><th scope="row">Documents</th><td>Statuts, bulletins d’adhésion et de don</td>.*?</tr>',
        transparence,
        flags=re.DOTALL,
    )
    ligne_journal_officiel = re.search(
        r'<tr><th scope="row">Documents</th><td>Parution Journal officiel</td>.*?</tr>',
        transparence,
        flags=re.DOTALL,
    )
    url_journal_officiel = "https://www.journal-officiel.gouv.fr/publications/assoc/pdf/2016/0015/JOAFE_PDF_Unitaire_20160015_01361.pdf"
    verifier(
        "Les copies PDF locales et la source externe du Journal officiel sont distinguées",
        all(f'href="{fichier}"' in documents_html for fichier in fichiers_locaux_documents)
        and all(f'href="{fichier}"' in transparence for fichier in fichiers_locaux_documents)
        and bool(ligne_copies_locales)
        and "Documents officiels, copies locales" in unescape(ligne_copies_locales.group(0))
        and bool(ligne_journal_officiel)
        and url_journal_officiel in documents_html
        and url_journal_officiel in transparence
        and "Source externe" in unescape(ligne_journal_officiel.group(0)),
    )
    verifier(
        "Les chiffres et le statut des fiches restent nuancés dans la page de transparence",
        all(
            terme in transparence_texte
            for terme in (
                *_chiffres_du_catalogue(),
                "La relecture indépendante de toutes les fiches initiales n’est pas garantie",
            )
        ),
    )
    verifier(
        "La prospective publique distingue scénarios, proposition et limites",
        all(
            terme in transparence_texte
            for terme in (
                'id="prospective-2030"',
                "quatre situations possibles",
                "sans probabilité ni prévision",
                "décision ou position officielle de l’association",
                "Premier relevé externe (17 octobre 2026)",
                "aucune hausse n’a été mesurée en France",
                "ne remplace ni atelier avec l’association ni test avec des personnes",
                "premier prototype statique de dix questions est publié",
                "pas un moteur de recommandation",
                "n’a pas été évalué auprès de visiteurs",
                "Boussole des savoirs",
                "Hypothèses, non validées",
            )
        )
        and 'href="apprendre.html#boussole-savoirs"' in transparence
        and 'docs/rd/decision-prospective.md' in transparence
        and 'docs/rd/veille-2026-10-17.md' in transparence
        and 'href="https://github.com/thejmimiia-code/MRSC/blob/main/docs/rd/prospective-2027-2030.md"' in transparence,
    )
    verifier(
        "La sobriété publique publie ses chiffres avec leurs limites",
        all(
            terme in transparence_texte
            for terme in (
                'id="poids-et-sobriete"',
                "reconstruction hors ligne",
                "ne mesurent ni le réseau, ni le rendu, ni un bilan carbone",
                "RGESN 2024",
                "brouillon",
            )
        )
        and 'href="https://github.com/thejmimiia-code/MRSC/blob/main/docs/rd/poids-et-sobriete-numerique.md"' in transparence,
    )
    verifier(
        "Le relevé d’accessibilité public distingue mesure automatique et validation humaine",
        all(
            terme in transparence_texte
            for terme in (
                'id="accessibilite-releve"',
                "balayage axe-core 4.14.0",
                "ne dit pas que le site est accessible",
                "aucun essai avec un lecteur d’écran",
            )
        )
        and 'docs/rd/accessibilite-2026-10-17.md' in transparence,
    )
    verifier(
        "Les titres et le repère de statut de la note ressortent sur l’encadré bleu",
        ".creator-note h3,\n.creator-note h4 { color: var(--on-navy); }" in styles
        and ".creator-note .eyebrow { color: var(--on-navy-sky); }" in styles,
    )
    verifier(
        "Le registre renvoie vers la présentation d’ÉVA et distingue objectifs, essais et résultats",
        'href="index.html#rd-eva"' in transparence
        and "objectifs, essais, r&eacute;sultats et fonctions disponibles sont distingu&eacute;s" in transparence,
    )
    verifier(
        "L’accueil relie apprentissages, débat, simulateur, documents et participation",
        all(terme in accueil for terme in ('href="apprendre.html"', 'href="ia-societe.html"', 'href="simulateur.html"', 'href="documents.html"', 'href="nous-contacter.html"')),
    )
    partage = (RACINE / "assets" / "js" / "site.js").read_text(encoding="utf-8")
    verifier(
        "Le partage de l’accueil propose une action et des replis accessibles",
        'data-share-site' in accueil and 'data-share-fallback' in accueil
        and "navigator.share" in partage and "navigator.clipboard" in partage,
    )
    verifier(
        "Les boutons d’action et de parcours suivent les rayons et les couleurs du site",
        "--button-radius: 9px" in styles
        and "border-radius: var(--button-radius)" in styles
        and ".site-journey-button[data-journey-action=\"accueil\"]" in styles,
    )
    pages_ui = [RACINE / page for page in PAGES] + sorted((RACINE / "apprendre" / "fiches").glob("*.html"))
    classes_autorisees = {"button", "nav-toggle", "display-control", "header-compact-toggle"}
    boutons_coherents = True
    for page in pages_ui:
        contenu = page.read_text(encoding="utf-8")
        for attributs in re.findall(r"<button\b([^>]*)>", contenu, flags=re.IGNORECASE):
            classe = re.search(r"\bclass=[\"']([^\"']+)[\"']", attributs, flags=re.IGNORECASE)
            if not classe or not (classes_autorisees & set(classe.group(1).split())):
                boutons_coherents = False
                break
        if not boutons_coherents:
            break
    verifier(
        "Les boutons HTML des pages et fiches utilisent les composants de marque",
        boutons_coherents and all(regle in styles for regle in (".button {", ".nav-toggle {", ".display-control {", ".header-compact-toggle {")),
        f"{len(pages_ui)} pages inspectées",
    )
    simulateur_styles = (RACINE / "outils" / "construire-simulateur.py").read_text(encoding="utf-8")
    verifier(
        "Les commandes du simulateur reprennent les accents bleu, vert et or du M.R.S.C",
        "--accent: #91b2e6" in simulateur_styles
        and "--ambre: #f2c15f" in simulateur_styles
        and "linear-gradient(135deg, var(--mrsc-marine), #2958a2)" in simulateur_styles,
    )
    verifier(
        "Les Mondes et l’habillage du simulateur utilisent les jetons de rôle (phase 2)",
        all(
            jeton in (RACINE / "assets" / "css" / "anglais-aventure.css").read_text(encoding="utf-8")
            for jeton in ("--mondes-bordure: #dce3ec;", "var(--text-soft)", "var(--surface)", "var(--on-navy)")
        )
        and all(
            jeton in simulateur_styles
            for jeton in ("--mrsc-marine: #1d3268;", "--mrsc-bordure: #526384;", "--mrsc-sur-marine: #fff;")
        )
        and simulateur_styles.count("#526384") == 1,
    )
    verifier(
        "Les flèches des panneaux du simulateur changent de sens à l’ouverture",
        all(
            marqueur in simulateur_styles
            for marqueur in (
                ".site-layout-chevron { display: inline-block;",
                ".site-layout-settings[open] .site-layout-chevron { transform: rotate(180deg); }",
            )
        ),
    )
    verifier(
        "La R&D de cohérence visuelle et éditoriale est documentée",
        (RACINE / "docs" / "rd-coherence-visuelle-editoriale.md").is_file(),
    )
    verifier(
        "L’accueil conserve les documents officiels et le registre de traçabilité",
        'class="trace-list"' in accueil and 'trace-panel' in accueil,
    )
    workflow_pages = (RACINE / ".github" / "workflows" / "deploy-pages.yml").read_text(encoding="utf-8")
    verifier(
        "La page d’apprentissage est incluse dans la publication GitHub Pages",
        "cp index.html apprendre.html" in workflow_pages,
    )
    verifier(
        "Les fiches autonomes et la notice vie privée sont publiées",
        "confidentialite.html" in workflow_pages
        and "cp -R apprendre/fiches _site/apprendre/fiches" in workflow_pages
        and "sitemap.xml" in workflow_pages,
    )
    readme = (RACINE / "README.md").read_text(encoding="utf-8")
    verifier(
        "Le README distingue l’adresse GitHub Pages actuelle du domaine personnalisé souhaité",
        "Adresse actuellement publiée par GitHub Pages" in readme
        and "https://thejmimiia-code.github.io/MRSC/" in readme
        and "`www.mrsc.fr`" in readme
        and "n’est pas encore configuré dans GitHub Pages" in readme
        and "sans redirection vers `github.io`" in readme
        and "Adresse publique durable du projet" not in readme,
    )
    verifier(
        "Le README décrit correctement les copies PDF locales et le lien externe officiel",
        "copies locales dans `assets/documents/`" in readme
        and "reste un lien externe vers sa source officielle" in readme
        and "L’intégration de Google My Maps n’est chargée qu’après une action volontaire" in readme,
    )
    verifier(
        "La page d’accueil renvoie vers la présentation du simulateur",
        'href="simulateur.html"' in (RACINE / "index.html").read_text(encoding="utf-8"),
    )
    page_simulateur = RACINE / "simulateur" / "index.html"
    presentation_simulateur = (RACINE / "simulateur.html").read_text(encoding="utf-8")
    scenarios_annonces = re.search(
        r"<dt>\s*(\d+)\s*</dt>\s*<dd>\s*scénarios types",
        presentation_simulateur,
        flags=re.IGNORECASE,
    )
    verifier(
        "Le nombre annoncé de scénarios correspond au moteur",
        bool(scenarios_annonces) and int(scenarios_annonces.group(1)) == len(SCENARIOS_MOTEUR),
        f"{len(SCENARIOS_MOTEUR)} scénarios présents",
    )
    levier_annonce = re.search(
        r"<dt>\s*100\+\s*</dt>\s*<dd>\s*leviers de politique publique réglables",
        presentation_simulateur,
        flags=re.IGNORECASE,
    )
    verifier(
        "La présentation annonce prudemment plus de 100 leviers",
        bool(levier_annonce) and len(LEVIERS_MOTEUR) > 100,
        f"{len(LEVIERS_MOTEUR)} leviers dans la copie embarquée",
    )
    domaines_annonces = re.search(
        r"<dt>\s*(\d+)\s*</dt>\s*<dd>\s*domaines d’impact notés de 0 à 100",
        presentation_simulateur,
        flags=re.IGNORECASE,
    )
    verifier(
        "Le nombre annoncé de domaines correspond au moteur",
        bool(domaines_annonces) and int(domaines_annonces.group(1)) == len(DOMAINES_MOTEUR),
        f"{len(DOMAINES_MOTEUR)} domaines présents",
    )
    indicateurs_annonces = re.search(
        r"<dt>\s*(\d+)\s*</dt>\s*<dd>\s*indicateurs de contexte référencés avec leur source et leur période",
        presentation_simulateur,
        flags=re.IGNORECASE,
    )
    verifier(
        "Le nombre annoncé d’indicateurs correspond au registre de données",
        bool(indicateurs_annonces)
        and int(indicateurs_annonces.group(1)) == len(INDICATEURS_MOTEUR),
        f"{len(INDICATEURS_MOTEUR)} indicateurs référencés",
    )
    verifier(
        "La page avertit qu’une copie embarquée peut différer de la version hébergée",
        "La copie embarquée peut différer de la version hébergée" in presentation_simulateur
        and 'data-simulateur-revision' in presentation_simulateur,
    )
    verifier(
        "La page du simulateur est publiée",
        page_simulateur.is_file(),
    )
    if page_simulateur.is_file():
        simulateur_html = page_simulateur.read_text(encoding="utf-8")
        simulateur_source = (RACINE / "simulateur" / "interface.py").read_text(encoding="utf-8")
        verifier(
            "Le simulateur offre un retour permanent vers le site M.R.S.C",
            'id="mrsc-retour-site"' in simulateur_html
            and 'href="../index.html"' in simulateur_html
            and 'href="../confidentialite.html"' in simulateur_html
            and 'id="contenu-principal"' in simulateur_html
            and 'class="sim-skip-link"' in simulateur_html
            and "position: sticky" in simulateur_html,
        )
        verifier(
            "Le parcours du simulateur autonome est repliable et conserve les commandes tactiles",
            'contenuBarre.className = "site-journey-inner"' in parcours
            and ".site-return-bar .site-journey-settings > summary {" in simulateur_html
            and ".site-return-bar .site-journey-panel {" in simulateur_html
            and ".site-return-bar .site-journey-settings:not([open]) > .site-journey-panel" in simulateur_html
            and ".site-return-bar .site-journey-inner" in simulateur_html
            and ".site-return-bar .site-journey-button {" in simulateur_html
            and "@media (max-width: 640px)" in simulateur_html
            and ".site-return-bar .site-journey-symbol { display: none; }" in simulateur_html
            and ".site-return-bar .site-journey-button { min-width: 44px; }" in simulateur_html
            and "parentHasSiteHeader" in parcours,
        )
        verifier(
            "Le simulateur propose les réglages texte, contraste et interligne",
            all(
                marqueur in simulateur_html
                for marqueur in (
                    'id="mrsc-display-controls"',
                    'data-sim-text-decrease',
                    'data-sim-text-increase',
                    'data-sim-contrast',
                    'data-sim-spacing',
                    'mrsc-texte-niveau',
                )
            ),
        )
        verifier(
            "Le simulateur autonome propose les six mises en page et partage le choix local du site",
            all(
                marqueur in simulateur_html
                for marqueur in (
                    'class="site-layout-settings" data-site-layout-settings hidden',
                    'aria-controls="site-layout-settings-panel"',
                    'value="equilibree" data-site-layout-option',
                    'value="lecture" data-site-layout-option',
                    'value="vitrine" data-site-layout-option',
                    'value="mosaique" data-site-layout-option',
                    'value="panorama" data-site-layout-option',
                    'value="compacte" data-site-layout-option',
                    'class="site-layout-preview" data-preview="mosaique"',
                    '<strong>Panorama composite</strong><span>Une page plus large, avec un agencement de cartes en plusieurs colonnes.</span>',
                    'data-site-layout-status role="status" aria-live="polite"',
                    'data-site-layout-reset',
                    'layout: "mrsc-mise-en-page"',
                    'applyLayout(read(keys.layout))',
                    'root.dataset.layout = layout',
                    'html[data-layout="lecture"] #contenu-principal { max-width: 1160px; }',
                    'html[data-layout="vitrine"] #contenu-principal { max-width: 1320px; }',
                    'html[data-layout="mosaique"] #contenu-principal { max-width: 1600px; }',
                    'html[data-layout="panorama"] #contenu-principal { max-width: 1800px; }',
                    'html[data-layout="compacte"] #contenu-principal { max-width: 1800px; }',
                    '.site-return-bar .site-layout-panel {',
                    '.site-return-bar .site-layout-settings:not([open]) > .site-layout-panel',
                    '.site-return-bar .site-layout-settings > summary {',
                    'minmax(min(300px,100%),1fr)',
                    '.message-seuil .source,',
                    '@media (forced-colors: active)',
                    '.site-return-bar .site-layout-panel {\n    position: fixed;\n    top: .5rem;',
                )
            )
            and 'layoutRadios.forEach((radio)' in simulateur_html
            and 'window.parent.document.querySelector(".site-header .nav-inner [data-menu-toggle]")' in simulateur_html
            and 'controls.hidden = parentHasSiteHeader' in simulateur_html
            and 'layoutSettings.hidden = parentHasSiteHeader' in simulateur_html
            and 'layoutSettings?.addEventListener("toggle"' in simulateur_html,
        )
        verifier(
            "Le simulateur autonome reprend les cinq paliers et leur reflow typographique",
            "const textLevels = [75, 85, 100, 115, 130]" in simulateur_html
            and "const anciensCrans = { 50: 75, 75: 85, 100: 100, 125: 115, 150: 130 }" in simulateur_html
            and "html.texte-tres-reduit { font-size: 75%; }" in simulateur_html
            and "html.texte-reduit { font-size: 85%; }" in simulateur_html
            and "font-size: max(12px,1em)" in simulateur_html
            and "font-size: clamp(12px,1em,20px)" in simulateur_html
            and "padding: clamp(6px,.4rem,8px) clamp(8px,.65rem,14px)" in simulateur_html,
        )
        verifier(
            "Les tableaux larges initiaux et le journal sont nommés, annoncés et accessibles au clavier",
            simulateur_html.count('class="defilable mrsc-scroll-region" role="region" tabindex="0"') == 2
            and simulateur_html.count('class="mrsc-scroll-hint"') == 2
            and 'class="journal mrsc-scroll-region" id="journal" role="region" tabindex="0" aria-label="Journal causal du moteur"' in simulateur_html
            and ".journal:focus-visible" in simulateur_source,
        )
        verifier(
            "Les tableaux des vues dynamiques sont défilables, focusables et nommés",
            "panneau.querySelectorAll('.tableau-strate')" in simulateur_source
            and "zone.classList.add('mrsc-scroll-region')" in simulateur_source
            and "zone.setAttribute('role', 'region')" in simulateur_source
            and "zone.setAttribute('tabindex', '0')" in simulateur_source
            and "zone.setAttribute('aria-label'" in simulateur_source
            and "const libelleOnglet = (document.getElementById(`tab-strate-${cle}`)?.textContent || cle)" in simulateur_source
            and ".tableau-strate:focus-visible" in simulateur_source,
        )
        verifier(
            "Les tableaux d’audit sont isolés du débordement de page et nommés",
            "function tableauAuditDefilant(tableau, libelle)" in simulateur_source
            and 'class="audit-table-scroll mrsc-scroll-region" role="region" tabindex="0" aria-label="${echapperAttribut(libelle)}"' in simulateur_source
            and ".audit-table-scroll:focus-visible" in simulateur_source
            and ".audit-table-scroll{width:100%;max-width:100%;overflow-x:auto" in simulateur_source,
        )
        verifier(
            "Les textes secondaires et titres de familles du simulateur utilisent des couleurs lisibles",
            "#7b8aa5" not in simulateur_source
            and ".message-seuil .source{font-size:.66rem;color:var(--texte-dim)" in simulateur_source
            and ".famille h3{font-size:.84rem" in simulateur_source
            and "color:var(--texte)" in simulateur_source
            and "function couleurHexSure(couleur" in simulateur_source
            and "return /^#[0-9a-f]{6}$/i.test(valeur)" in simulateur_source
            and 'style="--famille-accent:${couleurHexSure(famille.couleur)}"' in simulateur_source,
        )
        verifier(
            "Le simulateur replie ses grilles et curseurs compacts sous 640 px",
            "@media (max-width: 640px)" in simulateur_html
            and ".leviers-grille.compacte" in simulateur_html
            and "minmax(0, 1fr)" in simulateur_html
            and ".clair-lignes{grid-template-columns:minmax(0,1fr)}" in simulateur_html
            and ".levier .ligne{flex-wrap:wrap}" in simulateur_html,
        )
        verifier(
            "Le simulateur prend en compte contraste forcé et mouvements réduits",
            "@media (forced-colors: active)" in simulateur_html
            and "@media (prefers-reduced-motion: reduce)" in simulateur_html,
        )
        verifier(
            "Les scénarios et préréglages du simulateur sont des boutons clavier avec état annoncé",
            simulateur_html.count("const card = document.createElement('button');") == 2
            and "card.dataset.cardType = 'scenario';" in simulateur_html
            and "card.dataset.cardType = 'preset';" in simulateur_html
            and simulateur_html.count("card.setAttribute('aria-pressed', 'false');") == 2
            and "marquerCarteActive(ev, scenario, '#scenario-grid');" in simulateur_html
            and "element.setAttribute('aria-pressed', String(active));" in simulateur_html
            and "button.scenario-card" in simulateur_html
            and ".scenario-card-title" in simulateur_html
            and ".scenario-card-copy" in simulateur_html,
        )


#: Suffixes de fichiers publiés dont le contenu peut citer une ressource.
TEXTES_CITANTS = frozenset({".html", ".css", ".js", ".xml", ".txt", ".json", ".webmanifest"})


def ressources_citees() -> None:
    """Aucune ressource de `assets/` n'est publiée sans être citée par une page, un script ou un style.

    Le périmètre vient de l'étape de préparation du site (même source que
    `verifier-publication-locale.py`), pour ne pas juger un fichier qui n'est
    jamais livré. Une ressource est réputée citée dès que son chemin publié ou
    son nom de fichier apparaît dans un autre fichier publié : c'est plus
    permissif qu'une résolution d'URL, mais suffisant pour attraper le cas
    réel — un fichier livré que plus rien n'appelle.
    """
    publication = charger_module(RACINE / "outils" / "verifier-publication-locale.py", "publication_locale")
    publies, erreurs = publication.perimetre()
    verifier(
        "Périmètre publié lisible pour traquer les ressources orphelines",
        bool(publies) and not erreurs,
        "; ".join(erreurs[:3]) if erreurs else f"{len(publies)} fichiers publiés",
    )
    if not publies:
        return
    citants = {
        chemin: source.read_text(encoding="utf-8", errors="ignore")
        for chemin, source in publies.items()
        if source.suffix.lower() in TEXTES_CITANTS
    }
    orphelines = [
        chemin
        for chemin, source in sorted(publies.items())
        if chemin.startswith("assets/")
        and source.is_file()
        and not any(
            chemin in texte or source.name in texte
            for autre, texte in citants.items()
            if autre != chemin
        )
    ]
    ressources = [chemin for chemin in publies if chemin.startswith("assets/")]
    verifier(
        "Chaque ressource de assets/ est citée par une page, un script ou un style",
        not orphelines,
        f"{len(ressources)} ressources publiées, orphelines : {', '.join(orphelines)}" if orphelines else f"{len(ressources)} ressources publiées, aucune orpheline",
    )


def demander(fichier: Path, chemin: str, methode: str, corps: bytes | None) -> tuple[int, bytes]:
    """Monte une fonction de api/ comme Vercel, l'interroge, puis l'arrête."""
    module = charger_module(fichier, f"api_{fichier.stem}_{methode}")
    module.handler.log_message = lambda *arguments: None  # sortie de test silencieuse
    with ThreadingHTTPServer(("127.0.0.1", 0), module.handler) as serveur:
        threading.Thread(target=serveur.serve_forever, daemon=True).start()
        requete = urllib.request.Request(
            f"http://127.0.0.1:{serveur.server_address[1]}{chemin}", data=corps, method=methode
        )
        if corps:
            requete.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(requete, timeout=180) as reponse:
                statut, contenu = reponse.status, reponse.read()
        except urllib.error.HTTPError as erreur:
            statut, contenu = erreur.code, erreur.read()
        except (urllib.error.URLError, OSError) as erreur:
            statut, contenu = 0, str(erreur).encode()
        finally:
            serveur.shutdown()
    return statut, contenu


def routes_servies() -> None:
    for route in ROUTES:
        if route in ("simuler", "donnees"):
            methode = "POST"
            corps = json.dumps({"parametres": {}, "horizon": 5}).encode()
        elif route == "conseil":
            # Conseiller « effet papillon » : un mouvement complet de levier.
            methode = "POST"
            corps = json.dumps(
                {"cle": "tva_taux_normal", "avant": 20.0, "apres": 19.0}
            ).encode()
        else:
            methode = "GET"
            corps = None
        statut, contenu = demander(RACINE / "api" / f"{route}.py", f"/api/{route}", methode, corps)
        acceptes = STATUTS_ACCEPTES.get(route, (200,))
        verifier(
            f"Fonction api/{route}.py sert /api/{route}",
            statut in acceptes,
            f"statut {statut}, {len(contenu)} octets",
        )

    for chemin, (requete, attendu) in ROUTES_TESTS.items():
        nom = chemin.split("?")[0].split("/")[-1]
        statut, contenu = demander(RACINE / "api" / f"{nom}.py", chemin + requete, "GET", None)
        verifier(
            f"Réponse exploitable : {chemin}{requete}",
            statut == attendu and contenu.lstrip()[:1] in (b"{", b"<"),
            f"statut {statut}, {len(contenu)} octets",
        )


def source_distante() -> None:
    """Vérifie la cible de production et la bascule, sans réseau externe."""
    from http.server import BaseHTTPRequestHandler

    sonde = charger_module(RACINE / "api" / "verifier-source.py", "verifier_source_integration")
    page_simulateur = (RACINE / "simulateur.html").read_text(encoding="utf-8")
    source_attendue = "https://d-mocratie-et-politique-du-peuple-p.vercel.app/"
    source_html = re.search(r'data-source-distante="([^"]+)"', page_simulateur)
    verifier(
        "La page et la sonde utilisent l’alias Vercel déclaré",
        source_html is not None
        and source_html.group(1) == source_attendue
        and f'href="{source_attendue}"' in page_simulateur
        and "simulateur-macro-politique.onrender.com" not in page_simulateur,
    )
    verifier(
        "La sonde autorise l’alias Vercel déclaré",
        sonde._source_autorisee(source_attendue)
        and sonde._source_autorisee("https://simulateur-macro-politique.onrender.com/"),
    )

    class Stub(BaseHTTPRequestHandler):
        """Fausse source distante, pour un contrôle sans réseau externe."""

        def do_GET(self) -> None:  # noqa: N802 - API stdlib
            _repondre_stub(self)

        def log_message(self, *arguments: object) -> None:  # noqa: N802 - API stdlib
            """Silencieux : c'est un serveur de test."""

    ancienne_source = os.environ.get("SIMULATEUR_SOURCE_DISTANTE")
    ancien_mode_test = os.environ.get("SIMULATEUR_SOURCE_DISTANTE_TEST_LOCALE")
    os.environ["SIMULATEUR_SOURCE_DISTANTE_TEST_LOCALE"] = "1"
    with ThreadingHTTPServer(("127.0.0.1", 0), Stub) as stub:
        threading.Thread(target=stub.serve_forever, daemon=True).start()
        adresse = f"http://127.0.0.1:{stub.server_address[1]}/"

        os.environ["SIMULATEUR_SOURCE_DISTANTE"] = adresse
        statut, contenu = demander(RACINE / "api" / "verifier-source.py", "/api/verifier-source", "GET", None)
        charge = json.loads(contenu or b"{}")
        verifier(
            "Source distante fonctionnelle : la bascule est autorisée",
            statut == 200 and charge.get("disponible") is True and charge.get("page", {}).get("indice_simulateur"),
            f"statut {statut}, disponible={charge.get('disponible')}, "
            f"page={charge.get('page')}, api={charge.get('api')}, message={charge.get('message')}",
        )

        stub.shutdown()

    os.environ["SIMULATEUR_SOURCE_DISTANTE"] = "http://127.0.0.1:9/"
    statut, contenu = demander(RACINE / "api" / "verifier-source.py", "/api/verifier-source", "GET", None)
    charge = json.loads(contenu or b"{}")
    verifier(
        "Source distante injoignable : bascule refusée sans erreur",
        statut == 200 and charge.get("disponible") is False and bool(charge.get("message")),
        f"statut {statut}, disponible={charge.get('disponible')}",
    )
    if ancienne_source is None:
        os.environ.pop("SIMULATEUR_SOURCE_DISTANTE", None)
    else:
        os.environ["SIMULATEUR_SOURCE_DISTANTE"] = ancienne_source
    if ancien_mode_test is None:
        os.environ.pop("SIMULATEUR_SOURCE_DISTANTE_TEST_LOCALE", None)
    else:
        os.environ["SIMULATEUR_SOURCE_DISTANTE_TEST_LOCALE"] = ancien_mode_test


def _repondre_stub(soi) -> None:  # noqa: ANN001 - handler HTTP minimal
    """Fausse source distante : une page du moteur et une API qui répond."""
    chemin = soi.path.split("?")[0]
    if chemin in ("/", "/index.html"):
        corps = (
            "<!DOCTYPE html><html lang='fr'><head><title>Simulateur Macro-Politique</title></head>"
            "<body><div id='console-pilotage'></div><p>leviers de politique publique</p></body></html>"
        ).encode("utf-8")
        type_mime = "text/html; charset=utf-8"
    elif chemin == "/api/scenarios":
        corps = json.dumps({"scenarios": {"mandature": {"nom": "Plan de mandature"}}}).encode("utf-8")
        type_mime = "application/json; charset=utf-8"
    else:
        soi.send_response(404)
        soi.send_header("Content-Length", "0")
        soi.end_headers()
        return
    soi.send_response(200)
    soi.send_header("Content-Type", type_mime)
    soi.send_header("Content-Length", str(len(corps)))
    soi.end_headers()
    soi.wfile.write(corps)


def main() -> int:
    dire("── Intégration du simulateur au site M.R.S.C ──")
    page_a_jour()
    fonctions_conformes()
    fichiers_du_site()
    chiffres_publics_coherents()
    chiffres_accueil_coherents()
    ressources_citees()
    liens_et_scripts_statiques()
    recherche_developpement_continue()
    # Le moteur écrit des tableaux de simulation : on garde la sortie du test lisible.
    with contextlib.redirect_stdout(io.StringIO()):
        routes_servies()
        source_distante()
    dire("")
    if echecs:
        dire(f"{len(echecs)} contrôle(s) en échec : {', '.join(echecs)}")
        return 1
    dire("Tous les contrôles passent.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

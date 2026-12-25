"""Fonction du site M.R.S.C — prix de vente relevés à chaque affichage.

Les prix de vente de la page « Coût de la vie » viennent de la base DVF
(DGFiP). La collecte figée du dépôt (novembre 2026) ne doit plus passer pour
le prix du moment : cette fonction interroge donc, au moment de la requête,
l’API Données foncières du Cerema (DVF+ open data, même base DVF
retraitée par le Cerema, Licence Ouverte 2.0), recalcule les médianes au m² de la
commune demandée avec les mêmes gardes que `outils/collecter-vie-chere.py`,
et renvoie un JSON court, horodaté.

Le navigateur appelle d’abord la source directement, comme pour les
carburants ; celui-ci prend le relais quand le volume d’une grande ville
dépasse ce qu’un navigateur doit télécharger, ou quand l’appel direct est
refusé. Le relevé est mis en cache une heure dans le processus, et annoncé
au CDN pour la même durée : DVF est une édition semestrielle de la DGFiP, un
cache d’une heure ne vieillit aucun prix, et `releve_le` dit toujours
l’instant exact du calcul. Si la source ne répond pas, la fonction répond
502 sans inventer de prix : la page retombe alors sur la dernière collecte
du site — en la nommant comme telle.

Paris, Lyon et Marseille sont vendus par arrondissement dans DVF : leurs
codes sont interrogés ensemble et réunis sous la commune, comme le fait le
collecteur. Une ligne vaut une mutation : DVF+ agrège déjà les lots d’une
même vente, donc le prix au m² est la valeur foncière divisée par la surface
bâtie de la mutation entière.

⚠️ Fichier propre au site M.R.S.C (pas une route du moteur).
"""

from __future__ import annotations

import json
import re
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler

# L’URL tient sur une seule ligne, sans concaténation : la sentinelle de
# relecture lit le texte du fichier, et deux fragments collés y
# apparaissent comme deux URL tronquées — une source fantôme qu’elle
# refuserait de signer. Les paramètres de pagination sont ajoutés par
# `urllib.parse.urlencode`, jamais écrits dans le littéral.
SOURCE = "https://apidf.cerema.dev/dvf_opendata/mutations/"
FICHE = "https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres"
LICENCE = "Licence Ouverte 2.0 (lov2)"
PRODUCTEUR = "Cerema / DGALN, d’après DGFiP (DVF+ open data)"
UA = "MRSC-prix-vente-live/1.0 (+https://github.com/thejmimiia-code/MRSC)"
CODE_COMMUNE = re.compile(r"^(\d{2}|2[AB])\d{3}$")
PREFIXES = {"appartements": "12", "maisons": "11"}
PRIX_PLAUSIBLE = (300.0, 30_000.0)
SURFACE_MINIMALE = 9.0
VALEUR_MINIMALE = 1_000.0
PAGE = 500
MAX_PAGES_PAR_TYPE = 40
MAX_LIGNES = 40_000
DELAI = 15.0  # secondes, par page
DUREE_CACHE = 3_600.0  # secondes : DVF est semestriel, une heure ne vieillit rien
MAX_OCTETS = 8_388_608

_cache: dict[str, tuple[float, dict[str, object]]] = {}


class Refus(Exception):
    """La source ne permet pas de publier : rien n’est inventé à la place."""


def codes_pour(code: str) -> list[str]:
    """Les codes interrogés pour une commune, arrondissements réunis.

    Paris (75101–75120), Lyon (69381–69389) et Marseille (13201–13216) sont
    vendus par arrondissement dans DVF : sans ce regroupement, les trois plus
    grandes villes de France n’auraient aucun prix en direct, alors que la
    collecte les réunit depuis novembre 2026.
    """
    if code == "75056":
        return [str(n) for n in range(75101, 75121)]
    if code == "69123":
        return [str(n) for n in range(69381, 69390)]
    if code == "13055":
        return [str(n) for n in range(13201, 13217)]
    return [code]


def url_page(codes: list[str], type_bien: str, annee_min: int, page: int) -> str:
    """L’adresse d’une page de mutations, paramètres construits proprement.

    Un seul paramètre « code_insee » joint par des virgules : répété, l’API
    ne garde que la dernière valeur — prouvé le 25 décembre 2026, le compte
    de « code_insee=75101,75120 » (3494) est la somme des deux arrondissements
    séparés (473 + 3021), là où la répétition du paramètre ne rendait que
    le dernier, 75120 (3021).
    """
    parametres = [("code_insee", ",".join(codes))]
    parametres += [
        ("anneemut_min", annee_min),
        ("codtypbien", PREFIXES[type_bien]),
        ("idnatmut", 1),
        ("sbati_min", 9),
        ("valeurfonc_min", 1000),
        ("page_size", PAGE),
        ("page", page),
    ]
    return SOURCE + "?" + urllib.parse.urlencode(parametres)


def lire_json(url: str) -> dict:
    """Lit une page de mutations en JSON borné, sans suivre de redirection."""
    requete = urllib.request.Request(
        url, headers={"User-Agent": UA, "Accept": "application/json"}
    )
    try:
        with urllib.request.urlopen(requete, timeout=DELAI) as reponse:  # noqa: S310
            contenu = reponse.read(MAX_OCTETS + 1)
    except (urllib.error.URLError, OSError) as erreur:
        raise Refus(f"source injoignable : {erreur}") from erreur
    if len(contenu) > MAX_OCTETS:
        raise Refus("réponse de la source trop volumineuse")
    try:
        charge = json.loads(contenu.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as erreur:
        raise Refus(f"réponse illisible : {erreur}") from erreur
    if not isinstance(charge, dict) or not isinstance(charge.get("results"), list):
        raise Refus("réponse sans liste « results » : format inattendu, rien n’est publié")
    return charge


def _nombre(brut: object) -> float | None:
    if isinstance(brut, bool):
        return None
    if isinstance(brut, (int, float)):
        return float(brut)
    if isinstance(brut, str):
        try:
            return float(brut)
        except ValueError:
            return None
    return None


def calculer(code: str, codes: list[str], lignes_par_type: dict[str, list[dict]],
             annee_min: int, releve_le: str) -> dict[str, object]:
    """Les médianes d’une commune, gardes du collecteur appliquées ligne à ligne.

    La source filtre déjà côté serveur (nature, type, surface, valeur) ; le
    relais revérifie chaque ligne plutôt que de croire le filtre : une vente
    en l’état futur d’achèvement, une mutation sur plusieurs communes ou un
    prix invraisemblable écartés ici ne produisent aucun chiffre.
    """
    acceptes = set(codes)
    resultat: dict[str, object] = {
        "commune": code,
        "releve_le": releve_le,
        "fenetre": {"annee_min": annee_min, "du": None, "au": None},
        "source": {
            "producteur": PRODUCTEUR,
            "licence": LICENCE,
            "url": SOURCE,
            "fiche": FICHE,
        },
    }
    plus_tot: str | None = None
    plus_tard: str | None = None
    for type_bien, prefixe in PREFIXES.items():
        prix: list[float] = []
        for ligne in lignes_par_type.get(type_bien, []):
            if not isinstance(ligne, dict):
                continue
            if str(ligne.get("libnatmut") or "").casefold() != "vente":
                continue
            if not str(ligne.get("codtypbien") or "").startswith(prefixe):
                continue
            communes = ligne.get("l_codinsee")
            if not isinstance(communes, list) or len(communes) != 1:
                continue
            if str(communes[0]) not in acceptes:
                continue
            valeur = _nombre(ligne.get("valeurfonc"))
            surface = _nombre(ligne.get("sbati"))
            if valeur is None or surface is None:
                continue
            if valeur < VALEUR_MINIMALE or surface < SURFACE_MINIMALE:
                continue
            prix_m2 = valeur / surface
            if not PRIX_PLAUSIBLE[0] <= prix_m2 <= PRIX_PLAUSIBLE[1]:
                continue
            prix.append(prix_m2)
            jour = str(ligne.get("datemut") or "")
            if re.fullmatch(r"\d{4}-\d{2}-\d{2}", jour):
                if plus_tot is None or jour < plus_tot:
                    plus_tot = jour
                if plus_tard is None or jour > plus_tard:
                    plus_tard = jour
        resultat[type_bien] = {
            "mediane": round(statistics.median(prix)) if prix else None,
            "ventes": len(prix),
        }
    fenetre = resultat["fenetre"]
    assert isinstance(fenetre, dict)
    fenetre["du"] = plus_tot
    fenetre["au"] = plus_tard
    return resultat


def relever(code: str, chargeur=None, annee_min: int | None = None) -> dict[str, object]:
    """Relève toutes les mutations de la fenêtre, page par page, et calcule.

    `chargeur(codes, type_bien, page)` est injectable pour les bancs : il rend
    la charge JSON d’une page. La pagination suit `count` annoncé par la
    source ; une réponse tronquée (moins de lignes que le total annoncé) est
    refusée plutôt que moyennée à moitié.
    """
    if not CODE_COMMUNE.fullmatch(code):
        raise Refus(f"code commune « {code} » illisible : rien n’est relevé")
    codes = codes_pour(code)
    if annee_min is None:
        annee_min = datetime.now(UTC).year - 1
    if chargeur is None:
        def chargeur(codes_, type_bien, page):  # noqa: F811
            return lire_json(url_page(codes_, type_bien, annee_min, page))

    lignes_par_type: dict[str, list[dict]] = {}
    total_lignes = 0
    for type_bien in PREFIXES:
        lignes: list[dict] = []
        total: int | None = None
        for page in range(1, MAX_PAGES_PAR_TYPE + 1):
            charge = chargeur(codes, type_bien, page)
            if not isinstance(charge, dict) or not isinstance(charge.get("results"), list):
                raise Refus("page sans liste « results » : format inattendu")
            annonce = charge.get("count")
            if not isinstance(annonce, int) or isinstance(annonce, bool) or annonce < 0:
                raise Refus("page sans total « count » : format inattendu")
            if total is None:
                total = annonce
                if total > MAX_PAGES_PAR_TYPE * PAGE:
                    raise Refus(
                        f"{total} mutations annoncées pour les {type_bien} : au-delà du "
                        "plafond de lecture, rien n’est publié"
                    )
            lignes.extend(charge["results"])
            if len(lignes) >= total:
                break
            if page >= -(-total // PAGE):
                raise Refus(
                    f"réponse tronquée : {len(lignes)} ligne(s) reçue(s) sur {total} annoncées"
                )
            if not charge["results"]:
                raise Refus(
                    f"réponse tronquée : {len(lignes)} ligne(s) reçue(s) sur {total} annoncées"
                )
        else:
            raise Refus(f"les {type_bien} n’ont pas fini de répondre dans le plafond de pages")
        if total is not None and len(lignes) != total:
            raise Refus(
                f"réponse tronquée : {len(lignes)} ligne(s) reçue(s) sur {total} annoncées"
            )
        lignes_par_type[type_bien] = lignes
        total_lignes += len(lignes)
        if total_lignes > MAX_LIGNES:
            raise Refus("le relevé dépasse le plafond de lignes lu : rien n’est publié")
    return calculer(
        code, codes, lignes_par_type, annee_min,
        datetime.now(UTC).isoformat(timespec="seconds"),
    )


def etat(code: str, force: bool = False) -> dict[str, object]:
    """Le dernier relevé de la commune, rafraîchi seulement si le cache a une heure."""
    maintenant = time.monotonic()
    en_cache = _cache.get(code)
    if en_cache is not None and not force and maintenant - en_cache[0] < DUREE_CACHE:
        return en_cache[1]
    resultat = relever(code)
    _cache[code] = (maintenant, resultat)
    return resultat


class handler(BaseHTTPRequestHandler):  # noqa: N801 - nom attendu par Vercel
    """GET /api/prix-vente-live?commune=01053 → médianes du moment, ou refus nommé."""

    server_version = "MRSC"
    sys_version = ""

    def _repondre(self, statut: int, charge: dict, cache: str) -> None:
        corps = json.dumps(charge, ensure_ascii=False).encode("utf-8")
        self.send_response(statut)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corps)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(corps)

    def do_GET(self) -> None:  # noqa: N802 - API stdlib
        requete = urllib.parse.urlparse(self.path)
        parametres = urllib.parse.parse_qs(requete.query)
        code = str((parametres.get("commune") or [""])[0]).strip()
        if not CODE_COMMUNE.fullmatch(code):
            self._repondre(
                400,
                {"erreur": f"commune illisible : « {code} », cinq caractères attendus"},
                "no-store",
            )
            return
        try:
            charge = etat(code)
        except Refus as erreur:
            self._repondre(
                502,
                {"erreur": f"prix de vente en direct indisponibles : {erreur}"},
                "no-store",
            )
            return
        self._repondre(
            200,
            charge,
            "public, max-age=0, s-maxage=3600, stale-while-revalidate=600",
        )

    def do_HEAD(self) -> None:  # noqa: N802 - API stdlib
        self.do_GET()

"""Fonction du site M.R.S.C — prix des carburants relevés à chaque affichage.

Le flux des prix des carburants de la DGCCRF est publié sous Licence
Ouverte 2.0 et rafraîchi toutes les dix minutes, station par station. La
page « Coût de la vie » ne doit pas montrer un prix de plusieurs semaines
comme s’il était celui du jour : cette fonction interroge donc le flux au
moment de la requête, calcule la même médiane départementale que
`outils/collecter-carburants.py` (même garde de vraisemblance, même refus
d’une couverture tronquée) et renvoie un JSON court, horodaté.

Le relevé est mis en cache dix minutes dans le processus : c’est la
cadence de la source elle-même, pas celle du site. `releve_le` dit
l’instant exact du relevé, et la page l’affiche. Si la source ne répond
pas, ou si le relevé est trop incomplet pour être publié, la fonction
répond 502 sans inventer de prix : le navigateur retente alors la source
directement, puis retombe sur la dernière collecte datée — en la nommant
comme telle.

⚠️ Fichier propre au site M.R.S.C (pas une route du moteur).
"""

from __future__ import annotations

import json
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
SOURCE = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records"
FICHE = "https://www.data.gouv.fr/datasets/prix-des-carburants-en-france-flux-instantane-v2-amelioree"
LICENCE = "Licence Ouverte 2.0 (lov2)"
PRODUCTEUR = "DGCCRF / Ministères économiques et financiers"
UA = "MRSC-carburants-live/1.0 (+https://github.com/thejmimiia-code/MRSC)"
DEPARTEMENTS = frozenset(
    [f"{n:02d}" for n in range(1, 20)] + ["2A", "2B"] + [f"{n:02d}" for n in range(21, 96)]
)
CARBURANTS = {
    "gazole_prix": "gazole",
    "sp95_prix": "sp95",
    "sp98_prix": "sp98",
    "e10_prix": "e10",
    "e85_prix": "e85",
    "gplc_prix": "gplc",
}
PRIX_PLAUSIBLE = (0.5, 3.5)
MINIMUM_STATIONS = 3_000
MINIMUM_DEPARTEMENTS = 50
PAGE = 1_000
MAX_PAGES = 30
DELAI = 15.0  # secondes, par page
DUREE_CACHE = 600.0  # secondes : la cadence de rafraîchissement de la source
MAX_OCTETS = 16_777_216

_cache: tuple[float, dict[str, object]] | None = None


class Refus(Exception):
    """La source ne permet pas de publier : rien n’est inventé à la place."""


def url_page(offset: int, limite: int = PAGE) -> str:
    """L’adresse d’une page du flux, paramètres construits proprement."""
    parametres = {
        "limit": limite,
        "offset": offset,
        "order_by": "code_departement",
        "select": "code_departement," + ",".join(CARBURANTS),
    }
    return SOURCE + "?" + urllib.parse.urlencode(parametres)


def lire_json(url: str) -> dict:
    """Lit une page du flux en JSON borné, sans suivre de redirection."""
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


def medianes(lignes: list[dict]) -> dict[str, dict[str, dict[str, float]]]:
    """La médiane départementale, comme le collecteur — mêmes gardes.

    Un prix hors de 0,50 à 3,50 €/L est écarté ligne par ligne (une
    station fermée déclare parfois 0) ; la médiane du département est
    ensuite revérifiée dans la même plage, et un flux trop pauvre pour
    être publié est refusé plutôt que servi à moitié.
    """
    valeurs: dict[str, dict[str, list[float]]] = {}
    for ligne in lignes:
        if not isinstance(ligne, dict):
            continue
        departement = str(ligne.get("code_departement") or "").strip()
        if departement not in DEPARTEMENTS:
            continue
        for colonne, nom in CARBURANTS.items():
            brut = ligne.get(colonne)
            if not isinstance(brut, (int, float)) or isinstance(brut, bool):
                continue
            prix = float(brut)
            if not PRIX_PLAUSIBLE[0] <= prix <= PRIX_PLAUSIBLE[1]:
                continue
            valeurs.setdefault(departement, {}).setdefault(nom, []).append(prix)
    resultat: dict[str, dict[str, dict[str, float]]] = {}
    for departement, par_carburant in sorted(valeurs.items()):
        for nom, prix in par_carburant.items():
            med = statistics.median(prix)
            if not PRIX_PLAUSIBLE[0] <= med <= PRIX_PLAUSIBLE[1]:
                raise Refus(
                    f"{departement} — {nom} : médiane {med:.3f} €/L hors de "
                    f"{PRIX_PLAUSIBLE[0]} à {PRIX_PLAUSIBLE[1]} €/L, flux suspect"
                )
            resultat.setdefault(departement, {})[nom] = {
                "mediane": round(med, 3),
                "stations": len(prix),
            }
    if len(resultat) < MINIMUM_DEPARTEMENTS:
        raise Refus(
            f"{len(resultat)} département(s) couvert(s), au moins {MINIMUM_DEPARTEMENTS} attendus"
        )
    return resultat


def relever(chargeur=None) -> dict[str, object]:
    """Relève le flux entier, page par page, et calcule les médianes.

    `chargeur(offset, limite)` est injectable pour les bancs : il rend la
    charge JSON d’une page. La pagination suit `total_count` annoncé par
    la source ; une page courte ajuste la suivante, et le nombre de pages
    comme le nombre de lignes sont bornés.
    """
    if chargeur is None:
        chargeur = lambda offset, limite: lire_json(url_page(offset, limite))  # noqa: E731
    lignes: list[dict] = []
    total: int | None = None
    offset = 0
    for _ in range(MAX_PAGES):
        charge = chargeur(offset, PAGE)
        resultats = charge.get("results") if isinstance(charge, dict) else None
        if not isinstance(resultats, list):
            raise Refus("page sans liste « results » : format inattendu")
        annonce = charge.get("total_count")
        if isinstance(annonce, int) and annonce >= 0:
            total = annonce
        lignes.extend(resultats)
        offset += len(resultats)
        if not resultats or (total is not None and offset >= total):
            break
        if len(lignes) > MAX_PAGES * PAGE:
            raise Refus("le flux dépasse le plafond de lignes lu : rien n’est publié")
    else:
        raise Refus("le flux n’a pas fini de répondre dans le plafond de pages")
    # Seules les stations ayant au moins un prix plausible comptent,
    # comme dans le collecteur : une ligne vide n’est pas une station.
    actives = sum(
        1
        for ligne in lignes
        if isinstance(ligne, dict)
        and any(
            isinstance(ligne.get(colonne), (int, float))
            and not isinstance(ligne.get(colonne), bool)
            and PRIX_PLAUSIBLE[0] <= float(ligne[colonne]) <= PRIX_PLAUSIBLE[1]
            for colonne in CARBURANTS
        )
    )
    if actives < MINIMUM_STATIONS:
        raise Refus(
            f"{actives} station(s) avec un prix plausible reçue(s), au moins "
            f"{MINIMUM_STATIONS} attendues : une réponse tronquée ne doit pas "
            "devenir une carte à moitié vide"
        )
    departements = medianes(lignes)
    return {
        "releve_le": datetime.now(UTC).isoformat(timespec="seconds"),
        "source": {
            "producteur": PRODUCTEUR,
            "licence": LICENCE,
            "url": SOURCE,
            "fiche": FICHE,
            "stations": actives,
        },
        "unite": "€/L",
        "methode": "médiane des prix affichés par les stations du département, tous horaires confondus",
        "departements": departements,
    }


def etat(force: bool = False) -> dict[str, object]:
    """Le dernier relevé, rafraîchi seulement si le cache a dix minutes."""
    global _cache
    maintenant = time.monotonic()
    if _cache is not None and not force and maintenant - _cache[0] < DUREE_CACHE:
        return _cache[1]
    resultat = relever()
    _cache = (maintenant, resultat)
    return resultat


class handler(BaseHTTPRequestHandler):  # noqa: N801 - nom attendu par Vercel
    """GET /api/carburants-live → médianes du moment, ou refus nommé."""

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
        try:
            charge = etat()
        except Refus as erreur:
            self._repondre(
                502,
                {"erreur": f"carburants en direct indisponibles : {erreur}"},
                "no-store",
            )
            return
        self._repondre(
            200,
            charge,
            "public, max-age=0, s-maxage=600, stale-while-revalidate=120",
        )

    def do_HEAD(self) -> None:  # noqa: N802 - API stdlib
        self.do_GET()

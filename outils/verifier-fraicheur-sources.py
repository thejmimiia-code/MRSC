#!/usr/bin/env python3
"""Veille hebdomadaire de fraîcheur : les sources ont-elles publié plus récent que le site ?

Le site affiche trois familles figées par collecte mensuelle — loyers
(millésime annuel), revenus FiLoSoFi (millésime par édition INSEE) et prix de
vente DVF (édition semestrielle) — plus une page de liens externes. La
collecte du 1er du mois découvre seule le dernier millésime ; sans sonde, une
nouvelle édition publiée le 2 resterait invisible jusqu'au mois suivant, et
`/carte` continuerait d'afficher l'ancienne en la disant à jour (seuls les
loyers portent une sonde d'affichage, dans le navigateur).

Ce contrôle est **en lecture seule** : il n'écrit rien, ne publie rien et
n'ouvre aucune proposition. Il interroge les trois fiches sources officielles
(les mêmes adresses que les collecteurs et que la carte), compare chaque
millésime publié au millésime du snapshot servi, et sort :

- code 0 : chaque source est au plus aussi récente que le snapshot ;
- code 1 : **dérive** — une édition plus récente est publiée ; lancer la
  collecte mensuelle en avance (le job du 1er la produira et la signera) ;
- code 2 : **sonde impossible** — une source n'a pas répondu ou a répondu
  autre chose que prévu ; la fraîcheur n'est alors pas prouvée, ce qui n'est
  pas la même chose qu'à jour.

Mode `--liens` : sonde les liens externes de `liens-utiles.html`
(HEAD, repli GET partiel sur 405/501) et liste ceux qui ne répondent plus.
Code 1 si au moins un lien est mort, 2 si la page est illisible. Le contenu
des sites tiers n'est jamais asserté : seule la réponse HTTP est constatée.

Les sondes sont espacées (`DELAI_ENTRE_SONDES`) : quelques requêtes par
semaine, à cadence humaine, sur des APIs publiques gratuites — la veille ne
doit pas devenir le trafic qu'elle dénonce.

Usage :
    python3 outils/verifier-fraicheur-sources.py            # sondes de millésimes
    python3 outils/verifier-fraicheur-sources.py --liens    # liens externes
    python3 outils/verifier-fraicheur-sources.py --racine /chemin/du/depot
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

# Les trois adresses tiennent chacune sur une seule ligne, sans concaténation :
# ce sont les adresses exactes déjà employées par les collecteurs et par la
# carte, enregistrées comme sources primaires du dépôt.
URL_LOYERS = "https://www.data.gouv.fr/api/1/datasets/resultats-nationaux-des-observatoires-locaux-des-loyers/"
URL_DVF = "https://www.data.gouv.fr/api/1/datasets/demandes-de-valeurs-foncieres/"
URL_CATALOGUE_FILOSOFI = "https://api.insee.fr/melodi/catalog/DS_FILOSOFI_CC"

UA = "MRSC-veille-fraicheur/1.0"
DELAI_ENTRE_SONDES = 1.0  # secondes entre deux sondes de millésimes
DELAI_ENTRE_LIENS = 0.3  # secondes entre deux liens sondés
DELAI_RESEAU = 30.0
MAX_OCTETS = 4_194_304


class Refus(Exception):
    """La sonde ne peut pas conclure : rien n'est affirmé à la place."""


def lire_json(url: str) -> dict:
    """GET JSON borné, décodé en UTF-8 strict ; tout écart est un Refus nommé."""
    requete = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(requete, timeout=DELAI_RESEAU) as reponse:
            contenu = reponse.read(MAX_OCTETS + 1)
    except (urllib.error.URLError, TimeoutError, OSError) as erreur:
        raise Refus(f"sonde injoignable ({url}) : {erreur}") from erreur
    if len(contenu) > MAX_OCTETS:
        raise Refus(f"réponse trop volumineuse ({url})")
    try:
        charge = json.loads(contenu.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as erreur:
        raise Refus(f"réponse illisible ({url}) : {erreur}") from erreur
    if not isinstance(charge, dict):
        raise Refus(f"réponse inattendue ({url}) : objet JSON attendu")
    return charge


# ---------------------------------------------------------------------------
# Fonctions pures : mêmes lectures que les collecteurs et que la carte.
# ---------------------------------------------------------------------------

def annee_max_loyers(charge: dict) -> int | None:
    """Plus récente année annoncée dans les titres de ressources des loyers.

    Même lecture que la sonde d'affichage de la carte : premier groupe de
    quatre chiffres du titre, maximum sur les ressources.
    """
    ressources = charge.get("resources")
    if not isinstance(ressources, list):
        raise Refus("fiche des loyers sans liste de ressources")
    plus_grande = None
    for ressource in ressources:
        if not isinstance(ressource, dict):
            continue
        m = re.search(r"(\d{4})", str(ressource.get("title") or ""))
        if not m:
            continue
        annee = int(m.group(1))
        if plus_grande is None or annee > plus_grande:
            plus_grande = annee
    return plus_grande


def produit_filosofi(charge: dict) -> tuple[int, str, str]:
    """(millésime, identifiant, date) du produit CSV français du catalogue.

    Même choix que `collecter-revenus.py` : premier produit `CSV` en `FR`
    avec `accessURL` ; le millésime est l'année de son identifiant.
    """
    produits = charge.get("product") or []
    if not isinstance(produits, list):
        raise Refus("catalogue FiLoSoFi sans liste de produits")
    for produit in produits:
        if not isinstance(produit, dict):
            continue
        fmt = str(produit.get("format", "")).strip().upper()
        langue = str(produit.get("language", "")).strip().upper()
        if fmt == "CSV" and langue == "FR" and produit.get("accessURL"):
            identifiant = str(produit.get("id") or "")
            m = re.search(r"DS_FILOSOFI_CC_(\d{4})", identifiant) or re.search(r"(20\d{2})", identifiant)
            if not m:
                raise Refus(f"produit FiLoSoFi sans millésime lisible : {identifiant!r}")
            date_source = str(produit.get("modified") or charge.get("modified") or "")[:10]
            return int(m.group(1)), identifiant, date_source
    raise Refus("aucun produit CSV en français dans le catalogue FiLoSoFi")


def _date_de_ressource(ressource: dict) -> str:
    """Date `AAAA-MM-JJ` d'une ressource data.gouv, ou chaîne vide."""
    for cle in ("last_modified", "created_at", "modified"):
        brut = str(ressource.get(cle) or "")[:10]
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", brut):
            return brut
    return ""


def ressources_dvf_nouvelles(charge: dict, collecte: str) -> list[str]:
    """Ressources DVF semestrielles modifiées après la collecte du site.

    Même filtre que `collecter-vie-chere.py` : fichier `.txt.zip` dont le
    titre parle de valeurs foncières. Une ressource modifiée après la date
    de collecte est signalée pour jugement humain — ce peut être une
    nouvelle édition (avril/octobre) ou une simple retouche de fiche.
    """
    ressources = charge.get("resources")
    if not isinstance(ressources, list):
        raise Refus("fiche DVF sans liste de ressources")
    signalees = []
    for ressource in ressources:
        if not isinstance(ressource, dict):
            continue
        titre = str(ressource.get("title") or "")
        url = str(ressource.get("url") or "")
        if not url.endswith(".txt.zip") or "valeurs fonci" not in titre.lower():
            continue
        date = _date_de_ressource(ressource)
        if date and date > collecte:
            signalees.append(f"{titre} — modifiée le {date}")
    return sorted(signalees)


def annees_loyers_affichees(texte_html: str) -> int:
    """L'année affichée sur la page des coûts (`data-loyers-annee`), comme la carte la lit."""
    m = re.search(r'data-loyers-annee="(\d{4})"', texte_html)
    if not m:
        raise Refus("année des loyers affichée introuvable dans la page des coûts")
    return int(m.group(1))


def liens_externes(texte_html: str) -> list[str]:
    """Liens https uniques d'une page, dans l'ordre du document."""
    vus: list[str] = []
    for url in re.findall(r"""href\s*=\s*["'](https://[^"']+)["']""", texte_html):
        if url not in vus:
            vus.append(url)
    return vus


# ---------------------------------------------------------------------------
# Lecture des snapshots servis (ce que le site affiche aujourd'hui).
# ---------------------------------------------------------------------------

def _lire_json_local(chemin: Path) -> dict:
    try:
        charge = json.loads(chemin.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as erreur:
        raise Refus(f"snapshot illisible ({chemin}) : {erreur}") from erreur
    if not isinstance(charge, dict):
        raise Refus(f"snapshot inattendu ({chemin}) : objet JSON attendu")
    return charge


def lire_snapshots(racine: Path) -> dict:
    """Millésimes et date de collecte tels que le site les sert aujourd'hui."""
    page_couts = racine / "couts-vie-chere.html"
    try:
        texte_couts = page_couts.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as erreur:
        raise Refus(f"page des coûts illisible ({page_couts}) : {erreur}") from erreur
    etat_vie_chere = _lire_json_local(racine / "assets" / "data" / "vie-chere" / "_etat.json")
    collecte = str(etat_vie_chere.get("collecte") or "")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", collecte):
        raise Refus(f"date de collecte du snapshot DVF illisible : {collecte!r}")
    etat_revenus = _lire_json_local(racine / "assets" / "data" / "vie-chere" / "revenus" / "_etat.json")
    millesime = etat_revenus.get("millesime")
    if not isinstance(millesime, int) or isinstance(millesime, bool):
        raise Refus(f"millésime des revenus du snapshot illisible : {millesime!r}")
    return {
        "loyers_affichee": annees_loyers_affichees(texte_couts),
        "revenus_millesime": millesime,
        "dvf_collecte": collecte,
    }


# ---------------------------------------------------------------------------
# Sondes.
# ---------------------------------------------------------------------------

def sonder_millesimes(
    racine: Path,
    chargeur_json=lire_json,
    delai: float = DELAI_ENTRE_SONDES,
) -> tuple[list[str], list[str], list[str]]:
    """Compare les millésimes publiés aux snapshots. (lignes, dérives, erreurs)."""
    snapshots = lire_snapshots(racine)
    lignes: list[str] = []
    derives: list[str] = []
    erreurs: list[str] = []

    def pauses(position: int) -> None:
        if delai and position:
            time.sleep(delai)

    # --- Loyers : année la plus récente publiée contre année affichée.
    try:
        charge = chargeur_json(URL_LOYERS)
        annee_source = annee_max_loyers(charge)
        if annee_source is None:
            raise Refus("aucune année lisible dans les ressources des loyers")
        affichee = snapshots["loyers_affichee"]
        if annee_source > affichee:
            derives.append(
                f"Loyers : la source publie {annee_source}, le site affiche {affichee}."
            )
            lignes.append(
                f"- Loyers : millésime publié {annee_source} > affiché {affichee} — "
                "**dérive : lancer la collecte.**"
            )
        else:
            lignes.append(
                f"- Loyers : millésime publié {annee_source}, affiché {affichee} → à jour."
            )
    except Refus as erreur:
        erreurs.append(f"Loyers : {erreur}")
        lignes.append(f"- Loyers : SONDE IMPOSSIBLE — {erreur}")

    # --- Revenus : édition du catalogue contre millésime du snapshot.
    pauses(1)
    try:
        charge = chargeur_json(URL_CATALOGUE_FILOSOFI)
        millesime_source, identifiant, date_source = produit_filosofi(charge)
        snapshot = snapshots["revenus_millesime"]
        if millesime_source > snapshot:
            derives.append(
                f"Revenus FiLoSoFi : le catalogue annonce {identifiant}"
                + (f" (modifié le {date_source})" if date_source else "")
                + f", le snapshot est le millésime {snapshot}."
            )
            lignes.append(
                f"- Revenus : édition source {millesime_source} ({identifiant}) > "
                f"snapshot {snapshot} — **dérive : lancer la collecte.**"
            )
        else:
            lignes.append(
                f"- Revenus : édition source {millesime_source} ({identifiant}), "
                f"snapshot {snapshot} → à jour."
            )
    except Refus as erreur:
        erreurs.append(f"Revenus : {erreur}")
        lignes.append(f"- Revenus : SONDE IMPOSSIBLE — {erreur}")

    # --- DVF : ressource semestrielle modifiée après la collecte du site.
    pauses(2)
    try:
        charge = chargeur_json(URL_DVF)
        nouvelles = ressources_dvf_nouvelles(charge, snapshots["dvf_collecte"])
        if nouvelles:
            derives.append(
                f"DVF : {len(nouvelles)} ressource(s) modifiée(s) après la collecte "
                f"du {snapshots['dvf_collecte']} — vérifier s'il s'agit d'une nouvelle édition."
            )
            lignes.append(
                f"- DVF : ressource(s) plus récente(s) que la collecte du "
                f"{snapshots['dvf_collecte']} :"
            )
            lignes += [f"  - {r}" for r in nouvelles]
        else:
            lignes.append(
                f"- DVF : aucune ressource modifiée depuis la collecte du "
                f"{snapshots['dvf_collecte']} → à jour."
            )
    except Refus as erreur:
        erreurs.append(f"DVF : {erreur}")
        lignes.append(f"- DVF : SONDE IMPOSSIBLE — {erreur}")

    return lignes, derives, erreurs


def sonder_statut_http(url: str) -> int | None:
    """Statut HTTP d'un lien : HEAD, repli GET partiel sur 405/501, None si injoignable."""
    def requete(methode: str, en_tetes: dict | None = None) -> int | None:
        en_tetes = {"User-Agent": UA, **(en_tetes or {})}
        demande = urllib.request.Request(url, method=methode, headers=en_tetes)
        try:
            with urllib.request.urlopen(demande, timeout=DELAI_RESEAU) as reponse:
                reponse.read(1024)
                return reponse.status
        except urllib.error.HTTPError as erreur:
            return erreur.code
        except (urllib.error.URLError, TimeoutError, OSError):
            return None

    statut = requete("HEAD")
    if statut in (405, 501):
        statut = requete("GET", {"Range": "bytes=0-1023"})
    return statut


def sonder_les_liens(
    racine: Path,
    requeteur=None,
    delai: float = DELAI_ENTRE_LIENS,
) -> tuple[list[str], list[str]]:
    """Sonde les liens externes de la page de liens. (lignes, liens morts)."""
    if requeteur is None:
        requeteur = sonder_statut_http
    page = racine / "liens-utiles.html"
    try:
        texte = page.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as erreur:
        raise Refus(f"page de liens illisible ({page}) : {erreur}") from erreur
    urls = liens_externes(texte)
    morts: list[str] = []
    for position, url in enumerate(urls):
        if delai and position:
            time.sleep(delai)
        statut = requeteur(url)
        if statut is None or statut >= 400:
            detail = "injoignable" if statut is None else f"HTTP {statut}"
            morts.append(f"{url} ({detail})")
    lignes = [
        f"Liens externes uniques sondés : {len(urls)} ; "
        f"{len(urls) - len(morts)} répondent, {len(morts)} ne répondent pas."
    ]
    lignes += [f"- MORT : {m}" for m in morts]
    return lignes, morts


def principal(argv: list[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    analyseur.add_argument("--racine", default=str(RACINE), help="racine du dépôt lu")
    analyseur.add_argument("--liens", action="store_true", help="sonder les liens externes seulement")
    analyseur.add_argument("--sondes", action="store_true", help="sonder les millésimes (défaut)")
    args = analyseur.parse_args(argv)
    racine = Path(args.racine)

    if args.liens and not args.sondes:
        try:
            lignes, morts = sonder_les_liens(racine)
        except Refus as erreur:
            print(f"SONDE IMPOSSIBLE : {erreur}")
            return 2
        print("## Liens externes — liens-utiles.html")
        print()
        for ligne in lignes:
            print(ligne)
        return 1 if morts else 0

    try:
        lignes, derives, erreurs = sonder_millesimes(racine)
    except Refus as erreur:
        print(f"SONDE IMPOSSIBLE : {erreur}")
        return 2
    print("## Sondes de fraîcheur des millésimes")
    print()
    for ligne in lignes:
        print(ligne)
    print()
    if derives:
        print("### Dérives à traiter")
        for derive in derives:
            print(f"- {derive}")
        print()
        print("Lancer la collecte mensuelle en avance : déclencher le job "
              "« Collecte vie chère » ou attendre le 1er du mois, puis fusionner sa proposition.")
        return 1
    if erreurs:
        print("### Sondes impossibles")
        for erreur in erreurs:
            print(f"- {erreur}")
        print()
        print("La fraîcheur n'est pas prouvée : relancer la veille une fois la source revenue.")
        return 2
    print("Chaque millésime publié est au plus aussi récent que le snapshot servi.")
    return 0


if __name__ == "__main__":
    sys.exit(principal())

#!/usr/bin/env python3
"""Relevé des médianes regroupées en direct, calculées par le relais lui-même.

La relecture du 25 décembre 2026 (`docs/rd/relecture-mediane-carte-2026-12-25.md`)
a établi deux choses : à Marboz, commune à un seul code, le relevé direct
converge avec la collecte ; mais le paramètre « code_insee » répété ne garde
que sa dernière valeur, donc les médianes regroupées de Paris, Lyon et
Marseille ne pouvaient pas être relues par lecture manuelle de pages — la
requête corrigée à vingt codes dépasse ce qu’un atelier peut transcrire.

Ce lanceur fait tourner la fonction du relais (`api/prix-vente-live.py`,
celle que le site sert) contre l’API réelle, là où le réseau existe : dans
un job GitHub Actions, jamais dans l’atelier hors ligne. Il pagine donc les
vingt arrondissements parisiens, applique les gardes du collecteur ligne à
ligne (c’est le code du relais, pas une copie), et écrit le relevé complet :
médianes, ventes comptées, fenêtre des dates et — nouveau relevé — le total
de lignes annoncé par le serveur par type, celui que le plafond du relevé
direct dans le navigateur compare à 12 000.

Si la source ou le relais refusent (volume au-delà des plafonds du relais,
réponse tronquée, source muette), le lanceur sort en code 2 sans écrire de
fichier : un refus nommé vaut mieux qu’un chiffre à moitié relevé.

Usage :
    python3 outils/relever-medianes-groupees.py \
        --sortie docs/rd/releve-medianes-groupees.json 75056 69123 13055

Codes de sortie : 0 relevé écrit, 2 refus de la source ou du relais.
Banc : `outils/test_relever_medianes_groupees.py` (chargeur factice, jamais
le réseau).
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent


_MODULE_RELATIS = None


def charger_module():
    """Importe le relais du site depuis son fichier (sans l’installer).

    Le module est chargé une seule fois par processus : chaque chargement
    referait une classe `Refus` distincte, et les bancs ne pourraient plus
    reconnaître les refus du lanceur.
    """
    global _MODULE_RELATIS
    if _MODULE_RELATIS is None:
        chemin = RACINE / "api" / "prix-vente-live.py"
        spec = importlib.util.spec_from_file_location("prix-vente-live", chemin)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _MODULE_RELATIS = module
    return _MODULE_RELATIS


UA_RELEVE = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def lire_json_releve(module, url: str) -> dict:
    """La lecture bornée du relais, transportée par curl, pour ce relevé.

    Trois essais en CI le 25 décembre 2026 : urllib reçoit un 403 de l’API
    depuis les runners (UA descriptive du relais, puis UA de navigateur,
    virgules en %2C puis littérales — toujours 403), tandis que curl sur le
    même runner répond 200 sur un code seul comme sur cinq codes joints
    (sonde du workflow). Le refus suit donc le transport Python, pas la
    requête. Ce chargeur appelle curl — mêmes bornes que le relais (délai,
    octets, refus nommé), virgules littérales — et laisse le calcul au
    relais, inchangé. Le relais en production n’est pas modifié par ce lot :
    s’il prend aussi un 403 depuis son hébergeur, la fiche retombe sur la
    collecte datée, comme prévu — à éprouver sur l’hébergement servi.
    """
    # Le délai par page du relais (15 s) ne suffit pas depuis les runners :
    # une page de 200 lignes peut prendre près d’une minute. Trois essais,
    # 180 s chacun — un refus après trois échecs reste un refus nommé.
    retour = None
    for essai in range(3):
        commande = [
            "curl", "-sS", "-f",
            "--max-time", "180",
            "-A", UA_RELEVE,
            "-H", "Accept: application/json",
            url.replace("%2C", ","),
        ]
        try:
            retour = subprocess.run(
                commande, capture_output=True, timeout=200, check=False
            )
        except (OSError, subprocess.TimeoutExpired) as erreur:
            if essai == 2:
                raise module.Refus(f"source injoignable : {erreur}") from erreur
            continue
        if retour.returncode == 0:
            break
        if retour.returncode not in (28, 7, 56) or essai == 2:
            break
    assert retour is not None
    if retour.returncode != 0:
        detail = retour.stderr.decode("utf-8", "replace").strip()[:200]
        raise module.Refus(
            f"source injoignable : curl code {retour.returncode} {detail}".rstrip()
        )
    contenu = retour.stdout
    if len(contenu) > module.MAX_OCTETS:
        raise module.Refus("réponse de la source trop volumineuse")
    try:
        charge = json.loads(contenu.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as erreur:
        raise module.Refus(f"réponse illisible : {erreur}") from erreur
    if not isinstance(charge, dict) or not isinstance(charge.get("results"), list):
        raise module.Refus("réponse sans liste « results » : format inattendu, rien n’est publié")
    return charge


def _paginer(module, chargeur, code_seul: str, type_bien: str) -> tuple[list, int]:
    """Toutes les lignes d’un type pour un code seul, page par page.

    La pagination suit `count` annoncé par la source, comme dans le relais :
    une réponse tronquée est refusée plutôt que moyennée à moitié.
    """
    lignes: list = []
    total: int | None = None
    for page in range(1, module.MAX_PAGES_PAR_TYPE + 1):
        charge = chargeur([code_seul], type_bien, page)
        if not isinstance(charge, dict) or not isinstance(charge.get("results"), list):
            raise module.Refus("page sans liste « results » : format inattendu")
        annonce = charge.get("count")
        if not isinstance(annonce, int) or isinstance(annonce, bool) or annonce < 0:
            raise module.Refus("page sans total « count » : format inattendu")
        if total is None:
            total = annonce
        lignes.extend(charge["results"])
        if len(lignes) >= total:
            break
        if not charge["results"]:
            raise module.Refus(
                f"réponse tronquée : {len(lignes)} ligne(s) reçue(s) sur {total} annoncées"
            )
    else:
        raise module.Refus(f"les {type_bien} de {code_seul} n’ont pas fini de répondre")
    if total is not None and len(lignes) != total:
        raise module.Refus(
            f"réponse tronquée : {len(lignes)} ligne(s) reçue(s) sur {total} annoncées"
        )
    return lignes, total or 0


def relever_commune(code: str, chargeur=None, annee_min: int | None = None) -> dict:
    """Le relevé d’une commune par les lignes du relais, code par code.

    Les codes sont interrogés un par un, jamais joints : l’API refuse les
    longues listes jointes par des virgules — prouvé le 25 décembre 2026,
    vingt codes donnent un 403 quand un seul code et cinq codes joints
    répondent 200, filtres et en-têtes identiques. Les lignes des codes
    sont ensuite réunies et calculées par `calculer` du relais, inchangé ;
    les totaux « lignes_serveur » additionnent les `count` par code et par
    type, comme le fait le regroupement de la collecte (et comme le plafond
    du navigateur les additionnerait — voir le rapport de relecture).
    """
    module = charger_module()
    if annee_min is None:
        annee_min = datetime.now(UTC).year - 1
    if chargeur is None:
        def chargeur(codes_, type_bien, page):  # noqa: F811
            url = module.url_page(codes_, type_bien, annee_min, page)
            return lire_json_releve(module, url.replace("page_size=500", "page_size=200"))

    codes = module.codes_pour(code)
    lignes_par_type: dict[str, list] = {type_bien: [] for type_bien in module.PREFIXES}
    lignes_serveur: dict[str, int] = {type_bien: 0 for type_bien in module.PREFIXES}
    for code_seul in codes:
        for type_bien in module.PREFIXES:
            lignes, total = _paginer(module, chargeur, code_seul, type_bien)
            lignes_par_type[type_bien].extend(lignes)
            lignes_serveur[type_bien] += total
    # Plafond propre au lanceur, pas celui du relais : les plafonds du
    # relais (20 000 lignes par type, 40 000 au total) refusent Paris
    # regroupé — environ 40 000 lignes d’appartements depuis 2025 — ce qui
    # est un constat de la relecture, pas une panne du lanceur. Ici on borne
    # seulement à ce qu’un job peut paginer (250 000 lignes), et le refus
    # reste nommé si la source dépasse même cela.
    if sum(lignes_serveur.values()) > 250_000:
        raise module.Refus("le relevé dépasse le plafond de lignes lu : rien n’est publié")

    resultat = module.calculer(
        code, codes, lignes_par_type, annee_min,
        datetime.now(UTC).isoformat(timespec="seconds"),
    )
    resultat["codes_interroges"] = codes
    resultat["lignes_serveur"] = lignes_serveur
    return resultat


def principal(arguments: list[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(
        description="Relève les médianes regroupées en direct (Paris, Lyon, Marseille)."
    )
    analyseur.add_argument("communes", nargs="+", help="codes INSEE des communes à relever")
    analyseur.add_argument("--sortie", required=True, help="fichier JSON à écrire")
    options = analyseur.parse_args(arguments)

    module = charger_module()
    releves = []
    try:
        for code in options.communes:
            releve = relever_commune(code)
            releves.append(releve)
            print(
                f"{code} : appartements {releve['appartements']} "
                f"(serveur {releve['lignes_serveur']['appartements']} lignes), "
                f"maisons {releve['maisons']} "
                f"(serveur {releve['lignes_serveur']['maisons']} lignes), "
                f"fenêtre {releve['fenetre']}"
            )
    except module.Refus as refus:
        print(f"REFUS — {refus} : aucun fichier n’est écrit.", file=sys.stderr)
        return 2

    charge = {"releves": releves}
    Path(options.sortie).write_text(
        json.dumps(charge, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"Relevé écrit : {options.sortie} ({len(releves)} commune(s)).")
    return 0


if __name__ == "__main__":
    sys.exit(principal())

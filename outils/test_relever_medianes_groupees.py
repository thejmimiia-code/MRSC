#!/usr/bin/env python3
"""Banc du lanceur de relevés regroupés : le regroupement et les refus, sans réseau.

Le lanceur (`outils/relever-medianes-groupees.py`) fait tourner le relais du
site contre l’API réelle en CI. Ici, un chargeur factice sert les pages :
le banc prouve que les lignes de plusieurs arrondissements sont comptées
ensemble (le défaut même que la relecture du 25 décembre 2026 a trouvé dans
la requête répétée), que les totaux du serveur sont repris par type, et
qu’un chargeur qui refuse fait refuser le relevé entier — rien n’est écrit
à moitié.

Ce que le banc ne prouve pas : que l’API réelle réponde aux volumes
regroupés de Paris dans les plafonds du relais. Cela ne se lit que dans le
relevé produit en CI (`docs/rd/releve-medianes-groupees.json`).

Usage :
    python3 outils/test_relever_medianes_groupees.py
"""

from __future__ import annotations

import importlib.util
import json
import subprocess
import unittest
from unittest import mock
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent


def charger_module(relatif: str, nom: str):
    spec = importlib.util.spec_from_file_location(nom, RACINE / relatif)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def mutation(code: str, valeur: str, surface: str, type_bien: str = "121") -> dict:
    return {
        "libnatmut": "Vente",
        "codtypbien": type_bien,
        "l_codinsee": [code],
        "valeurfonc": valeur,
        "sbati": surface,
        "datemut": "2025-06-15",
    }


def chargeur_pagine(lignes_par_type: dict):
    """Rend les pages comme l’API : `count` total, tranches de 500 par page."""

    def chargeur(codes, type_bien, page):
        demandes = set(codes)
        lignes = [
            ligne for ligne in lignes_par_type.get(type_bien, [])
            if ligne["l_codinsee"][0] in demandes
        ]
        debut = (page - 1) * 500
        return {"count": len(lignes), "results": lignes[debut:debut + 500]}

    return chargeur


class TestReleverGroupe(unittest.TestCase):
    def setUp(self) -> None:
        self.lanceur = charger_module(
            "outils/relever-medianes-groupees.py", "relever-medianes-groupees"
        )

    def test_arrondissements_reunis_dans_le_compte(self) -> None:
        # Deux arrondissements, une seule médiane : 75101 à 4000 €/m² et
        # 75120 à 6000 €/m² donnent une médiane regroupée de 5000, pas celle
        # du seul dernier arrondissement (6000).
        lignes = {
            "appartements": [
                mutation("75101", "400000.00", "100.00"),
                mutation("75120", "600000.00", "100.00"),
            ],
            "maisons": [mutation("75120", "900000.00", "100.00", type_bien="111")],
        }
        releve = self.lanceur.relever_commune(
            "75056", chargeur=chargeur_pagine(lignes), annee_min=2025
        )
        self.assertEqual(releve["appartements"], {"mediane": 5000, "ventes": 2})
        self.assertEqual(releve["maisons"], {"mediane": 9000, "ventes": 1})
        # Les totaux du serveur distinguent les types, comme le plafond du
        # navigateur les additionne.
        self.assertEqual(releve["lignes_serveur"], {"appartements": 2, "maisons": 1})
        self.assertEqual(releve["codes_interroges"][0], "75101")
        self.assertEqual(releve["codes_interroges"][-1], "75120")
        self.assertEqual(len(releve["codes_interroges"]), 20)

    def test_refus_du_chargeur_arrete_tout(self) -> None:
        # La classe du refus est celle du module chargé par le lanceur :
        # deux chargements du même fichier font deux classes distinctes.
        relais = self.lanceur.charger_module()

        def chargeur_muets(codes, type_bien, page):
            raise relais.Refus("source injoignable : test")

        with self.assertRaises(relais.Refus):
            self.lanceur.relever_commune(
                "75056", chargeur=chargeur_muets, annee_min=2025
            )

    def test_chargeur_releve_curl_virgules_litterales_et_ua_navigateur(self) -> None:
        # Trois essais CI le 25 décembre 2026 : urllib prend un 403 de l’API
        # depuis les runners (deux UA essayés), curl répond 200 sur le même
        # runner. Le chargeur du relevé passe donc par curl, virgules
        # littérales et UA de navigateur, dans les bornes du relais. On le
        # prouve sur la commande réellement construite.
        relais = self.lanceur.charger_module()
        url = relais.url_page(relais.codes_pour("75056"), "appartements", 2025, 1)
        charge = {"count": 0, "results": []}
        captor = {}

        def faux_curl(commande, capture_output=True, timeout=None, check=False):
            captor["commande"] = commande
            return subprocess.CompletedProcess(
                commande, 0, stdout=json.dumps(charge).encode("utf-8"), stderr=b""
            )

        with mock.patch.object(self.lanceur.subprocess, "run", faux_curl):
            rendu = self.lanceur.lire_json_releve(relais, url)
        self.assertEqual(rendu, charge)
        commande = captor["commande"]
        self.assertEqual(commande[0], "curl")
        self.assertIn("code_insee=75101,75102", commande[-1])
        self.assertNotIn("%2C", commande[-1])
        self.assertTrue(commande[commande.index("-A") + 1].startswith("Mozilla/5.0"))

    def test_page_sans_total_refusee(self) -> None:
        relais = self.lanceur.charger_module()

        def chargeur_sans_total(codes, type_bien, page):
            return {"results": []}

        with self.assertRaises(relais.Refus):
            self.lanceur.relever_commune(
                "69123", chargeur=chargeur_sans_total, annee_min=2025
            )


if __name__ == "__main__":
    unittest.main()

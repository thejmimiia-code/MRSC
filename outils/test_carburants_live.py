#!/usr/bin/env python3
"""Banc de la fonction « carburants en direct » : les refus, un par un.

`api/carburants-live.py` relève le flux DGCCRF à chaque demande et
publie les médianes départementales. Le banc prouve, sur des fixtures —
jamais en touchant le réseau — que la pagination suit `total_count`,
que les prix illisibles sont écartés ligne par ligne, et qu’un flux
tronqué, invraisemblable ou muet aboutit à un refus **nommé**, jamais à
un prix inventé. Il prouve aussi que le gestionnaire HTTP répond le
JSON horodaté avec le cache de la source, ou 502 sans corps de prix.

Ce que le banc ne prouve pas : que le flux réel réponde avec le CORS ou
les délais attendus depuis Vercel — cette lecture-là ne s’éprouve que
sur la source, et c’est écrit dans le dossier.

Usage :
    python3 outils/test_carburants_live.py
"""

from __future__ import annotations

import importlib.util
import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SOURCE_FICHIER = RACINE / "api" / "carburants-live.py"
DEPARTEMENTS = [f"{n:02d}" for n in range(1, 20)] + ["2A", "2B"] + [f"{n:02d}" for n in range(21, 96)]


def charger_module():
    """Importe la fonction du site depuis son fichier (hyphen compris)."""
    spec = importlib.util.spec_from_file_location("carburants-live", SOURCE_FICHIER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def flux(nombre: int = 3_100) -> list[dict]:
    """Des lignes plausibles : prix valides, un nul et un absent par station."""
    lignes = []
    for i in range(nombre):
        lignes.append(
            {
                "code_departement": DEPARTEMENTS[i % len(DEPARTEMENTS)],
                "gazole_prix": 1.7 + (i % 40) / 100,
                "sp95_prix": 1.8,
                "sp98_prix": None,
                "e10_prix": 1.75,
                "e85_prix": 0.0,  # une station qui ne vend pas le carburant déclare 0
                "gplc_prix": 0.79,
            }
        )
    return lignes


def chargeur_pagine(lignes: list[dict], appels: list[int]):
    """Rend les pages comme le flux : `total_count`, tranches par `limit`."""

    def chargeur(offset: int, limite: int) -> dict:
        appels.append(offset)
        return {"total_count": len(lignes), "results": lignes[offset : offset + limite]}

    return chargeur


class TestReleve(unittest.TestCase):
    def setUp(self) -> None:
        self.module = charger_module()

    def test_pagination_suit_total_count(self) -> None:
        appels: list[int] = []
        resultat = self.module.relever(chargeur_pagine(flux(), appels))
        self.assertEqual(appels, [0, 1000, 2000, 3000])
        self.assertEqual(resultat["source"]["stations"], 3100)
        self.assertGreaterEqual(len(resultat["departements"]), 50)
        self.assertIn("02", resultat["departements"])

    def test_medianes_et_ecarts_ligne_par_ligne(self) -> None:
        resultat = self.module.relever(chargeur_pagine(flux(), []))
        un = resultat["departements"]["01"]["gazole"]
        self.assertTrue(0.5 <= un["mediane"] <= 3.5)
        self.assertGreater(un["stations"], 0)
        self.assertNotIn("sp98", resultat["departements"]["01"])
        self.assertNotIn("e85", resultat["departements"]["01"])
        self.assertEqual(resultat["unite"], "€/L")

    def test_flux_tronque_refuse(self) -> None:
        # Le flux annonce 3100 stations mais n’en livre que 400 cohérentes.
        lignes = flux(400)
        def chargeur(offset: int, limite: int) -> dict:
            return {"total_count": 400, "results": lignes[offset : offset + limite]}

        with self.assertRaises(self.module.Refus) as contexte:
            self.module.relever(chargeur)
        self.assertIn("au moins 3000", str(contexte.exception))

    def test_prix_invraisemblables_refuses(self) -> None:
        lignes = flux()
        for ligne in lignes:
            ligne["gazole_prix"] = 9.99
            ligne["sp95_prix"] = 9.99
            ligne["e10_prix"] = 9.99
            ligne["gplc_prix"] = 9.99
        with self.assertRaises(self.module.Refus) as contexte:
            self.module.relever(chargeur_pagine(lignes, []))
        self.assertIn("station(s)", str(contexte.exception))

    def test_url_page_complete(self) -> None:
        url = self.module.url_page(2000, 1000)
        self.assertTrue(url.startswith(self.module.SOURCE + "?"))
        self.assertIn("limit=1000", url)
        self.assertIn("offset=2000", url)
        self.assertIn("code_departement", url)
        self.assertNotIn(" ", url)


class TestGestionnaireHTTP(unittest.TestCase):
    """Le gestionnaire répond le JSON horodaté, ou un refus sans prix."""

    def setUp(self) -> None:
        self.module = charger_module()
        self.serveur = ThreadingHTTPServer(("127.0.0.1", 0), self.module.handler)
        self.port = self.serveur.server_address[1]
        self.fil = threading.Thread(target=self.serveur.serve_forever, daemon=True)
        self.fil.start()

    def tearDown(self) -> None:
        self.serveur.shutdown()
        self.serveur.server_close()
        self.fil.join(timeout=5)

    def requete(self, methode: str = "GET") -> tuple[int, dict, bytes]:
        connexion = HTTPConnection("127.0.0.1", self.port, timeout=10)
        connexion.request(methode, "/api/carburants-live")
        reponse = connexion.getresponse()
        corps = reponse.read()
        en_tetes = {cle.lower(): valeur for cle, valeur in reponse.getheaders()}
        connexion.close()
        return reponse.status, en_tetes, corps

    def test_reponse_ok_horodatee_et_cachee(self) -> None:
        charge = {
            "releve_le": "2026-12-24T08:00:00+00:00",
            "source": {"stations": 3100},
            "unite": "€/L",
            "departements": {"01": {"gazole": {"mediane": 1.8, "stations": 33}}},
        }
        self.module.etat = lambda force=False: charge
        statut, en_tetes, corps = self.requete()
        self.assertEqual(statut, 200)
        self.assertIn("s-maxage=600", en_tetes["cache-control"])
        lu = json.loads(corps)
        self.assertEqual(lu["releve_le"], charge["releve_le"])
        self.assertEqual(lu["departements"]["01"]["gazole"]["mediane"], 1.8)

    def test_refus_sans_prix(self) -> None:
        def etat_refuse(force: bool = False) -> dict:
            raise self.module.Refus("source injoignable : test")

        self.module.etat = etat_refuse
        statut, en_tetes, corps = self.requete()
        self.assertEqual(statut, 502)
        self.assertEqual(en_tetes["cache-control"], "no-store")
        lu = json.loads(corps)
        self.assertIn("carburants en direct indisponibles", lu["erreur"])
        self.assertNotIn("departements", lu)

    def test_tete_sans_corps(self) -> None:
        self.module.etat = lambda force=False: {"releve_le": "x", "departements": {}}
        statut, _, corps = self.requete("HEAD")
        self.assertEqual(statut, 200)
        self.assertEqual(corps, b"")


if __name__ == "__main__":
    unittest.main(verbosity=2)

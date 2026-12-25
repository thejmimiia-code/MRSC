#!/usr/bin/env python3
"""Banc de la fonction « prix de vente en direct » : les refus, un par un.

`api/prix-vente-live.py` relève l’API Données foncières du Cerema (DVF+
open data) à chaque demande et publie les médianes au m² d’une commune. Le
banc prouve, sur des fixtures — jamais en touchant le réseau — que la
pagination suit `count`, que les gardes du collecteur sont revérifiées
ligne à ligne (vente seulement, un appartement ou une maison, une seule
commune, surface et prix plausibles), que Paris se réunit par
arrondissements, et qu’un relevé tronqué, invraisemblable ou muet aboutit à
un refus **nommé**, jamais à un prix inventé. Il prouve aussi que le
gestionnaire HTTP répond le JSON horodaté avec le cache annoncé, ou 400/502
sans corps de prix.

Ce que le banc ne prouve pas : que l’API réelle réponde avec le CORS attendu
par le relevé direct depuis le navigateur, ni ses délais depuis Vercel —
cette lecture-là ne s’éprouve que sur la source, et c’est écrit dans le
dossier de la source primaire.

Usage :
    python3 outils/test_prix_vente_live.py
"""

from __future__ import annotations

import importlib.util
import json
import threading
import urllib.parse
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SOURCE_FICHIER = RACINE / "api" / "prix-vente-live.py"


def charger_module():
    """Importe la fonction du site depuis son fichier (hyphen compris)."""
    spec = importlib.util.spec_from_file_location("prix-vente-live", SOURCE_FICHIER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def mutation(code="01053", type_bien="121", valeur="200000.00", surface="100.00",
             nature="Vente", jour="2025-06-15", communes=None):
    return {
        "libnatmut": nature,
        "codtypbien": type_bien,
        "l_codinsee": communes if communes is not None else [code],
        "valeurfonc": valeur,
        "sbati": surface,
        "datemut": jour,
    }


def chargeur_pagine(lignes_par_type, appels):
    """Rend les pages comme l’API : `count`, tranches par `page_size`."""

    def chargeur(codes, type_bien, page):
        appels.append((type_bien, page))
        lignes = lignes_par_type.get(type_bien, [])
        debut = (page - 1) * 500
        return {"count": len(lignes), "results": lignes[debut:debut + 500]}

    return chargeur


class TestReleve(unittest.TestCase):
    def setUp(self) -> None:
        self.module = charger_module()

    def test_medianes_par_type(self) -> None:
        lignes = {
            "appartements": [
                mutation(valeur="100000.00", surface="100.00"),
                mutation(valeur="200000.00", surface="100.00"),
                mutation(valeur="300000.00", surface="100.00"),
            ],
            "maisons": [
                mutation(type_bien="111", valeur="250000.00", surface="125.00"),
            ],
        }
        resultat = self.module.relever("01053", chargeur_pagine(lignes, []), annee_min=2025)
        self.assertEqual(resultat["appartements"], {"mediane": 2000, "ventes": 3})
        self.assertEqual(resultat["maisons"], {"mediane": 2000, "ventes": 1})
        self.assertEqual(resultat["fenetre"]["annee_min"], 2025)
        self.assertEqual(resultat["fenetre"]["du"], "2025-06-15")
        self.assertEqual(resultat["fenetre"]["au"], "2025-06-15")
        self.assertEqual(resultat["commune"], "01053")

    def test_gardes_ligne_par_ligne(self) -> None:
        lignes = {
            "appartements": [
                mutation(),
                # Vente en l’état futur d’achèvement : hors champ, comme la collecte.
                mutation(nature="Vente en l'état futur d'achèvement"),
                mutation(type_bien="111"),  # une maison rangée chez les appartements
                mutation(surface="5.00"),  # sous 9 m²
                mutation(valeur="500.00"),  # sous 1 000 €
                mutation(valeur="9000000.00", surface="100.00"),  # 90 000 €/m² : invraisemblable
                mutation(communes=["01053", "01054"]),  # plusieurs communes
                mutation(code="01054"),  # une autre commune
                mutation(valeur="pas un nombre"),
            ],
            "maisons": [],
        }
        resultat = self.module.relever("01053", chargeur_pagine(lignes, []), annee_min=2025)
        self.assertEqual(resultat["appartements"], {"mediane": 2000, "ventes": 1})
        self.assertEqual(resultat["maisons"], {"mediane": None, "ventes": 0})

    def test_pagination_suit_count(self) -> None:
        lignes = {
            "appartements": [mutation() for _ in range(1200)],
            "maisons": [mutation(type_bien="111") for _ in range(3)],
        }
        appels = []
        resultat = self.module.relever("01053", chargeur_pagine(lignes, appels), annee_min=2025)
        self.assertEqual(resultat["appartements"]["ventes"], 1200)
        self.assertIn(("appartements", 3), appels)
        self.assertIn(("maisons", 1), appels)

    def test_reponse_tronquee_refusee(self) -> None:
        def chargeur(codes, type_bien, page):
            return {"count": 900, "results": [mutation()]}

        with self.assertRaises(self.module.Refus) as contexte:
            self.module.relever("01053", chargeur, annee_min=2025)
        self.assertIn("tronquée", str(contexte.exception))

    def test_format_inattendu_refuse(self) -> None:
        def chargeur(codes, type_bien, page):
            return {"results": []}

        with self.assertRaises(self.module.Refus) as contexte:
            self.module.relever("01053", chargeur, annee_min=2025)
        self.assertIn("count", str(contexte.exception))

    def test_code_illisible_refuse(self) -> None:
        with self.assertRaises(self.module.Refus):
            self.module.relever("Paris", chargeur_pagine({}, []), annee_min=2025)

    def test_paris_reuni_par_arrondissements(self) -> None:
        self.assertEqual(self.module.codes_pour("75056")[0], "75101")
        self.assertEqual(self.module.codes_pour("75056")[-1], "75120")
        self.assertEqual(len(self.module.codes_pour("75056")), 20)
        self.assertEqual(len(self.module.codes_pour("69123")), 9)
        self.assertEqual(len(self.module.codes_pour("13055")), 16)
        lignes = {
            "appartements": [
                mutation(code="75101", valeur="500000.00"),
                mutation(code="75120", valeur="700000.00"),
                mutation(code="75056", valeur="100000.00"),  # code commune : jamais servi par DVF
            ],
            "maisons": [],
        }
        resultat = self.module.relever("75056", chargeur_pagine(lignes, []), annee_min=2025)
        self.assertEqual(resultat["appartements"], {"mediane": 6000, "ventes": 2})

    def test_url_page_complete(self) -> None:
        url = self.module.url_page(["75056"], "appartements", 2025, 2)
        self.assertTrue(url.startswith(self.module.SOURCE + "?"))
        self.assertIn("code_insee=75056", url)
        self.assertIn("anneemut_min=2025", url)
        self.assertIn("codtypbien=12", url)
        self.assertIn("page=2", url)
        self.assertNotIn(" ", url)
        url_paris = self.module.url_page(self.module.codes_pour("75056"), "maisons", 2025, 1)
        # Un seul paramètre « code_insee », joint par des virgules : répété,
        # l’API ne garde que la dernière valeur (prouvé en réel le
        # 25 décembre 2026 — les arrondissements ne se répètent pas).
        requete = urllib.parse.parse_qs(urllib.parse.urlparse(url_paris).query)
        self.assertEqual(requete["code_insee"], [",".join(self.module.codes_pour("75056"))])
        self.assertEqual(url_paris.count("code_insee="), 1)
        self.assertIn("codtypbien=11", url_paris)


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

    def requete(self, chemin: str, methode: str = "GET") -> tuple[int, dict, bytes]:
        connexion = HTTPConnection("127.0.0.1", self.port, timeout=10)
        connexion.request(methode, chemin)
        reponse = connexion.getresponse()
        corps = reponse.read()
        en_tetes = {cle.lower(): valeur for cle, valeur in reponse.getheaders()}
        connexion.close()
        return reponse.status, en_tetes, corps

    def test_reponse_ok_horodatee_et_cachee(self) -> None:
        charge = {
            "commune": "01053",
            "releve_le": "2026-12-25T08:00:00+00:00",
            "fenetre": {"annee_min": 2025, "du": "2025-01-04", "au": "2026-06-30"},
            "appartements": {"mediane": 1959, "ventes": 690},
            "maisons": {"mediane": 2324, "ventes": 169},
        }
        self.module.etat = lambda code, force=False: charge
        statut, en_tetes, corps = self.requete("/api/prix-vente-live?commune=01053")
        self.assertEqual(statut, 200)
        self.assertIn("s-maxage=3600", en_tetes["cache-control"])
        lu = json.loads(corps)
        self.assertEqual(lu["appartements"]["mediane"], 1959)
        self.assertEqual(lu["fenetre"]["au"], "2026-06-30")

    def test_commune_illisible_sans_prix(self) -> None:
        statut, en_tetes, corps = self.requete("/api/prix-vente-live?commune=Paris")
        self.assertEqual(statut, 400)
        self.assertEqual(en_tetes["cache-control"], "no-store")
        lu = json.loads(corps)
        self.assertIn("commune illisible", lu["erreur"])
        self.assertNotIn("appartements", lu)

    def test_refus_sans_prix(self) -> None:
        def etat_refuse(code, force=False):
            raise self.module.Refus("source injoignable : test")

        self.module.etat = etat_refuse
        statut, en_tetes, corps = self.requete("/api/prix-vente-live?commune=01053")
        self.assertEqual(statut, 502)
        self.assertEqual(en_tetes["cache-control"], "no-store")
        lu = json.loads(corps)
        self.assertIn("prix de vente en direct indisponibles", lu["erreur"])
        self.assertNotIn("appartements", lu)

    def test_tete_sans_corps(self) -> None:
        self.module.etat = lambda code, force=False: {"commune": code}
        statut, _, corps = self.requete("/api/prix-vente-live?commune=01053", "HEAD")
        self.assertEqual(statut, 200)
        self.assertEqual(corps, b"")


if __name__ == "__main__":
    unittest.main(verbosity=2)

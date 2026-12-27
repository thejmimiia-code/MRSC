#!/usr/bin/env python3
"""Banc de la veille de fraîcheur des sources : les dérives, une par une.

`outils/verifier-fraicheur-sources.py` compare, chaque semaine, les millésimes
publiés par les sources officielles (loyers nationaux, catalogue FiLoSoFi de
l'INSEE, fiches DVF de data.gouv.fr) aux snapshots que le site sert. Le banc
prouve — sur des fixtures, jamais en touchant le réseau — qu'une édition plus
récente est détectée famille par famille, qu'une sonde impossible est nommée
sans masquer les deux autres, que le filtre DVF est celui du collecteur, et
que la sonde de liens compte les morts sans prétendre lire les sites tiers.

Ce que le banc ne prouve pas : que les réponses réelles des trois APIs ont la
forme supposée — c'est la veille elle-même, en CI hebdomadaire, qui l'éprouve
à chaque passage ; une forme nouvelle y sortirait en « sonde impossible »,
jamais en « à jour ».

Usage :
    python3 outils/test_fraicheur_sources.py
"""

from __future__ import annotations

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location(
    "verifier_fraicheur_sources", RACINE / "outils" / "verifier-fraicheur-sources.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def racine_fixture(base: Path) -> Path:
    """Un faux dépôt minimal : les trois snapshots que la veille lit."""
    (base / "assets" / "data" / "vie-chere" / "revenus").mkdir(parents=True)
    (base / "couts-vie-chere.html").write_text(
        '<section data-loyers-annee="2025"></section>', encoding="utf-8"
    )
    (base / "assets" / "data" / "vie-chere" / "_etat.json").write_text(
        json.dumps({"collecte": "2026-12-26"}), encoding="utf-8"
    )
    (base / "assets" / "data" / "vie-chere" / "revenus" / "_etat.json").write_text(
        json.dumps({"millesime": 2023}), encoding="utf-8"
    )
    return base


LOYERS_2025 = {
    "resources": [
        {"title": "Résultats nationaux 2024"},
        {"title": "Résultats nationaux 2025"},
        {"title": "Documentation des observatoires"},
    ]
}
LOYERS_2026 = {
    "resources": [
        {"title": "Résultats nationaux 2025"},
        {"title": "Résultats nationaux 2026"},
    ]
}
FILOSOFI_2023 = {
    "product": [
        {"format": "CSV", "language": "EN", "accessURL": "https://exemple.org/en.csv",
         "id": "DS_FILOSOFI_CC_2023_CSV_EN"},
        {"format": "CSV", "language": "FR", "accessURL": "https://exemple.org/fr.csv",
         "id": "DS_FILOSOFI_CC_2023_CSV_FR", "modified": "2026-08-06T00:00:00"},
    ],
    "modified": "2026-08-06",
}
FILOSOFI_2024 = {
    "product": [
        {"format": "CSV", "language": "FR", "accessURL": "https://exemple.org/fr2024.csv",
         "id": "DS_FILOSOFI_CC_2024_CSV_FR", "modified": "2027-08-06T00:00:00"},
    ]
}
FILOSOFI_SANS_PRODUIT = {"product": [{"format": "XML", "language": "FR", "accessURL": "x"}]}
DVF_A_JOUR = {
    "resources": [
        {"title": "Demandes de valeurs foncières — 2025", "url": "https://exemple.org/dvf2025.txt.zip",
         "last_modified": "2026-04-03"},
        {"title": "Demandes de valeurs foncières — 2026 S1", "url": "https://exemple.org/dvf2026s1.txt.zip",
         "last_modified": "2026-10-05"},
        {"title": "Autre jeu sans rapport", "url": "https://exemple.org/autre.zip",
         "last_modified": "2027-01-01"},
    ]
}
DVF_NOUVEAU = {
    "resources": [
        {"title": "Demandes de valeurs foncières — 2026 S1", "url": "https://exemple.org/dvf2026s1.txt.zip",
         "last_modified": "2026-10-05"},
        {"title": "Demandes de valeurs foncières — 2026 S2", "url": "https://exemple.org/dvf2026s2.txt.zip",
         "created_at": "2027-04-02"},
    ]
}


def chargeur_faux(payloads: dict):
    def chargeur(url: str) -> dict:
        if url not in payloads:
            raise module.Refus(f"sonde de test sans fixture pour {url}")
        return payloads[url]
    return chargeur


class SondesMillesimesTest(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.racine = racine_fixture(Path(self._tmp.name))

    def tearDown(self):
        self._tmp.cleanup()

    def sonder(self, loyers, filosodi, dvf):
        chargeur = chargeur_faux({
            module.URL_LOYERS: loyers,
            module.URL_CATALOGUE_FILOSOFI: filosodi,
            module.URL_DVF: dvf,
        })
        return module.sonder_millesimes(self.racine, chargeur_json=chargeur, delai=0)

    def test_tout_a_jour(self):
        lignes, derives, erreurs = self.sonder(LOYERS_2025, FILOSOFI_2023, DVF_A_JOUR)
        self.assertEqual(derives, [])
        self.assertEqual(erreurs, [])
        self.assertTrue(any("Loyers" in l and "à jour" in l for l in lignes))
        self.assertTrue(any("Revenus" in l and "à jour" in l for l in lignes))
        self.assertTrue(any("DVF" in l and "à jour" in l for l in lignes))

    def test_loyers_plus_recente_signalee(self):
        _, derives, erreurs = self.sonder(LOYERS_2026, FILOSOFI_2023, DVF_A_JOUR)
        self.assertEqual(erreurs, [])
        self.assertEqual(len(derives), 1)
        self.assertIn("Loyers", derives[0])
        self.assertIn("2026", derives[0])

    def test_revenus_nouvelle_edition_signalee(self):
        _, derives, _ = self.sonder(LOYERS_2025, FILOSOFI_2024, DVF_A_JOUR)
        self.assertEqual(len(derives), 1)
        self.assertIn("FiLoSoFi", derives[0])
        self.assertIn("2024", derives[0])

    def test_dvf_ressource_modifiee_signalee(self):
        lignes, derives, _ = self.sonder(LOYERS_2025, FILOSOFI_2023, DVF_NOUVEAU)
        self.assertEqual(len(derives), 1)
        self.assertIn("DVF", derives[0])
        self.assertTrue(any("2026 S2" in l for l in lignes))

    def test_sonde_impossible_nommee_sans_masquer_les_autres(self):
        # Catalogue FiLoSoFi sans produit CSV français : la sonde échoue pour
        # cette famille, les deux autres restent concluantes.
        lignes, derives, erreurs = self.sonder(LOYERS_2025, FILOSOFI_SANS_PRODUIT, DVF_A_JOUR)
        self.assertEqual(derives, [])
        self.assertEqual(len(erreurs), 1)
        self.assertIn("Revenus", erreurs[0])
        self.assertTrue(any("SONDE IMPOSSIBLE" in l and "Revenus" in l for l in lignes))
        self.assertTrue(any("Loyers" in l and "à jour" in l for l in lignes))

    def test_snapshot_illisible_refuse(self):
        (self.racine / "couts-vie-chere.html").write_text("<p>rien</p>", encoding="utf-8")
        with self.assertRaises(module.Refus):
            self.sonder(LOYERS_2025, FILOSOFI_2023, DVF_A_JOUR)


class FonctionsPuresTest(unittest.TestCase):
    def test_annee_max_loyers_sans_annee(self):
        self.assertIsNone(module.annee_max_loyers({"resources": [{"title": "Documentation"}]}))

    def test_annee_max_loyers_payload_invalide(self):
        with self.assertRaises(module.Refus):
            module.annee_max_loyers({"resources": "pas-une-liste"})

    def test_produit_filosofi_sans_millesime(self):
        charge = {"product": [{"format": "CSV", "language": "FR",
                                "accessURL": "https://exemple.org/x.csv", "id": "produit"}]}
        with self.assertRaises(module.Refus):
            module.produit_filosofi(charge)

    def test_ressources_dvf_ignore_les_autres_fichiers(self):
        # Une ressource récente mais hors filtre DVF ne signale rien.
        charge = {"resources": [
            {"title": "Autre chose", "url": "https://exemple.org/a.zip", "last_modified": "2027-05-01"},
            {"title": "Demandes de valeurs foncières", "url": "https://exemple.org/a.txt.zip",
             "last_modified": "2026-10-05"},
        ]}
        self.assertEqual(module.ressources_dvf_nouvelles(charge, "2026-12-26"), [])

    def test_annees_loyers_affichees_absent(self):
        with self.assertRaises(module.Refus):
            module.annees_loyers_affichees("<p>aucun attribut</p>")

    def test_liens_externes_filtre_et_dedoublonne(self):
        html = (
            '<a href="https://exemple.org/a">a</a>'
            '<a href="https://exemple.org/a">a bis</a>'
            '<a href="#local">ancre</a>'
            '<a href="mailto:quelquun@exemple.org">courriel</a>'
            '<a href="http://exemple.org/non-securise">http</a>'
            "<a href='https://exemple.org/b'>b</a>"
        )
        self.assertEqual(
            module.liens_externes(html),
            ["https://exemple.org/a", "https://exemple.org/b"],
        )


class SondesLiensTest(unittest.TestCase):
    def test_morts_nommes(self):
        statuts = {
            "https://exemple.org/ok": 200,
            "https://exemple.org/perdu": 404,
            "https://exemple.org/muet": None,
        }
        with tempfile.TemporaryDirectory() as dossier:
            racine = Path(dossier)
            (racine / "liens-utiles.html").write_text(
                '<a href="https://exemple.org/ok">ok</a>'
                '<a href="https://exemple.org/perdu">perdu</a>'
                '<a href="https://exemple.org/muet">muet</a>',
                encoding="utf-8",
            )
            lignes, morts = module.sonder_les_liens(
                racine, requeteur=lambda url: statuts[url], delai=0
            )
        self.assertEqual(len(morts), 2)
        self.assertTrue(any("perdu" in m and "404" in m for m in morts))
        self.assertTrue(any("muet" in m and "injoignable" in m for m in morts))
        self.assertIn("sondés : 3", lignes[0])
        self.assertIn("2 ne répondent pas", lignes[0])


if __name__ == "__main__":
    unittest.main(verbosity=2)

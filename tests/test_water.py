"""Offline regression checks for the atmospheric water search."""
import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

from check_water import REVIEW_LOG, check_water
from literature import record_review, reviewed_dois


SNAPSHOT = {"hostFields": ["hostname"], "planetFields": ["pl_name"],
            "systems": [[["WASP-166"], [["WASP-166 b"]]]]}


class WaterTests(unittest.TestCase):
    def test_review_queue(self):
        def fetch(query, since):
            return [{"DOI": "10.1234/" + suffix, "title": [title]} for suffix, title in [
                ("one", "Detection of H<sub>2</sub>O in WASP-166b"),
                ("ONE", "Detection of H₂O in WASP-166b"),
                ("two", "Upper limits on water vapour in hot Jupiter atmospheres"),
                ("three", "WASP-166 b transmission spectrum with H$_{2}$O"),
                ("four", "Water vapor detection in a terrestrial laboratory"),
                ("five", "Water ice absorption in an exoplanet debris disk"),
                ("six", "A hot Jupiter spectrum with sodium"),
            ]] + [{"DOI": "10.3847/2041-8213/AD6F00", "title": ["Water vapor in a hot Jupiter"]}]

        with TemporaryDirectory() as directory:
            log = Path(directory) / "water.md"
            log.write_bytes(REVIEW_LOG.read_bytes())

            def search():
                with redirect_stdout(io.StringIO()) as output:
                    check_water(SNAPSHOT, fetch, log)
                return output.getvalue()

            report = search()
            self.assertEqual(report, search())
            self.assertEqual(log.read_bytes(), REVIEW_LOG.read_bytes())
            self.assertIn("Unreviewed leads: 3", report)
            self.assertIn("[WASP-166 b]", report)
            self.assertIn("10.1234/two", report)
            self.assertIn("10.1234/three", report)
            self.assertNotIn("AD6F00", report)
            self.assertTrue(record_review(log, "https://doi.org/10.1234/TWO", "Water", "Upper limit"))
            self.assertFalse(record_review(log, "10.1234/two", "Water", "Duplicate"))
            self.assertIn("10.1234/two", reviewed_dois(log))
            report = search()
            self.assertIn("Unreviewed leads: 2", report)
            self.assertNotIn("10.1234/two", report)

    def test_outage(self):
        def offline(query, since):
            raise TimeoutError("offline")
        with redirect_stdout(io.StringIO()) as output:
            check_water(SNAPSHOT, offline)
        self.assertIn("WARNING: Water vapor search incomplete", output.getvalue())

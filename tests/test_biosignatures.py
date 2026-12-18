"""Offline coverage of atmospheric literature discovery and review history."""
import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

from check_biosignatures import REVIEW_LOG, check_biosignatures
from literature import record_review, reviewed_dois


SNAPSHOT = {"hostFields": ["hostname"], "planetFields": ["pl_name"],
            "systems": [[["K2-18"], [["K2-18 b"]]]]}


class BiosignatureTests(unittest.TestCase):
    def test_history_and_matching(self):
        self.assertIn("10.3847/2041-8213/adc1c8", reviewed_dois(REVIEW_LOG))
        with TemporaryDirectory() as directory:
            log = Path(directory) / "reviews.md"
            log.write_text(REVIEW_LOG.read_text(encoding="utf-8"), encoding="utf-8")

            def fetch(query, since):
                return [{"title": [title], "DOI": doi} for title, doi in [
                    ("DMS in K2-18 b", "10.3847/2041-8213/ADC1C8"),
                    ("No evidence of DMDS in K2-18b", "10.1234/one"),
                    ("No evidence of DMDS in K2-18b", "10.1234/ONE"),
                    ("False positive biosignatures in exoplanet atmospheres", "10.1234/two"),
                    ("Methane in terrestrial wetlands", "10.1234/three"),
                    ("Optical transits of K2-18 b", "10.1234/four"),
                ]]

            def run():
                with redirect_stdout(io.StringIO()) as out:
                    check_biosignatures(SNAPSHOT, fetch, log)
                return out.getvalue()

            report = run()
            self.assertEqual(report, run())
            self.assertIn("Unreviewed leads: 2", report)
            self.assertIn("[K2-18 b]", report)
            self.assertIn("10.1234/two", report)
            self.assertNotIn("ADC1C8", report)
            record_review(log, "https://doi.org/10.1234/one", "DMDS", "No detection")
            self.assertIn("Unreviewed leads: 1", run())
            self.assertNotIn("10.1234/one", reviewed_dois(REVIEW_LOG))

    def test_search_outage(self):
        def unavailable(query, since):
            raise TimeoutError("offline")
        with redirect_stdout(io.StringIO()) as out:
            check_biosignatures(SNAPSHOT, unavailable)
        self.assertIn("WARNING: Biosignature search incomplete", out.getvalue())

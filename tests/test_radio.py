"""Offline checks for radio literature discovery."""
import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from check_radio import REVIEW_LOG, check_radio
from literature import record_review, reviewed_dois


class RadioSearchTests(unittest.TestCase):
    def test_matches_and_surveys(self):
        def fetch(query, since):
            return [
                {"title": ["Radio bursts from β Pictoris"], "DOI": "10.1234/one"},
                {"title": ["GJ687 radio flare"], "DOI": "10.1234/two"},
                {"title": ["Stellar radio bursts"], "DOI": "10.1234/survey"},
                {"title": ["GJ 687 radio burst"], "DOI": "10.1038/S41550-025-02757-7"},
                {"title": ["Fast radio burst survey of stars"], "DOI": "10.1234/frb"},
            ]
        with redirect_stdout(io.StringIO()) as output:
            check_radio({"GJ 687", "bet Pic"}, fetch)
        report = output.getvalue()
        self.assertIn("Unreviewed leads: 3", report)
        self.assertIn("[bet Pic]", report)
        self.assertIn("[GJ 687]", report)
        self.assertIn("[Check systems]", report)
        self.assertNotIn("02757", report)
        self.assertNotIn("/frb", report)

    def test_review_history(self):
        self.assertGreaterEqual(len(reviewed_dois(REVIEW_LOG)), 18)
        self.assertIn("10.1093/mnras/staf1998", reviewed_dois(REVIEW_LOG))
        with TemporaryDirectory() as directory:
            log = Path(directory) / "reviews.md"
            log.write_text("| [Upper limit](https://doi.org/10.1234/old) | "
                           "See [related study](https://doi.org/10.1234/new) |", encoding="utf-8")

            def search():
                def fetch(query, since):
                    return [{"title": ["Stellar radio bursts"], "DOI": doi}
                            for doi in ("10.1234/OLD", "10.1234/new", "10.1234/NEW")]
                with redirect_stdout(io.StringIO()) as output:
                    check_radio({}, fetch, log)
                return output.getvalue()

            for _ in range(2):
                report = search()
                self.assertIn("Unreviewed leads: 1", report)
                self.assertNotIn("/OLD", report)
            self.assertTrue(record_review(log, "https://doi.org/10.1234/New", "Burst | study", "Upper limit"))
            saved = log.read_bytes()
            self.assertFalse(record_review(log, "10.1234/new", "Study", "Duplicate"))
            self.assertIn("Unreviewed leads: 0", search())
            self.assertEqual(log.read_bytes(), saved)

    def test_unavailable(self):
        def offline(query, since):
            raise TimeoutError("offline")
        with redirect_stdout(io.StringIO()) as output:
            check_radio({}, offline)
        self.assertIn("WARNING", output.getvalue())
        self.assertIn("0/3 searches completed", output.getvalue())

"""Offline checks for radio literature discovery."""
import io
import unittest
from contextlib import redirect_stdout
from check_radio import check_radio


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
        self.assertIn("3 uncited leads", report)
        self.assertIn("[bet Pic]", report)
        self.assertIn("[GJ 687]", report)
        self.assertIn("[Check systems]", report)
        self.assertNotIn("02757", report)
        self.assertNotIn("/frb", report)

    def test_unavailable(self):
        def offline(query, since):
            raise TimeoutError("offline")
        with redirect_stdout(io.StringIO()) as output:
            check_radio({}, offline)
        self.assertIn("WARNING", output.getvalue())
        self.assertIn("0/3 searches completed", output.getvalue())

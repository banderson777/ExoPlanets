"""Find possible atmospheric biosignatures and reassessments for scientific review."""
import re
from pathlib import Path

from literature import check_literature, fetch_articles, planet_names, run_checker

REVIEW_LOG = Path(__file__).with_name("BIOSIGNATURE_REVIEW.md")
SEARCHES = ("exoplanet atmospheric biosignatures", "exoplanet dimethyl sulfide DMDS",
            "DMS DMDS atmosphere K2-18 b",
            "JWST exoplanet atmospheric biosignature detection", "exoplanet oxygen methane disequilibrium")
SIGNAL = re.compile(r"\bbio[- ]?signatures?\b|\bsigns? of life\b|\b(?:dms|dmds)\b|"
                    r"dimethyl[- ]?(?:di)?sul(?:f|ph)ide", re.I)
GAS = re.compile(r"\b(?:oxygen|ozone|methane|nitrous oxide|phosphine|ch4|o2|o3|n2o|ph3)\b", re.I)


def relevant(title, words, hits):
    """Include negative results and alternative explanations for the same signals."""
    context = re.search(r"exoplanet|extrasolar|hycean|sub[- ]?neptune|habitable zone|"
                        r"planetary atmosphere|rocky planets?|earth[- ]like planets?", title, re.I)
    if not (hits or context) or re.search(r"surface biosignatures?", title, re.I) and not re.search(r"atmospher", title, re.I):
        return False
    if SIGNAL.search(title):
        return True
    return GAS.search(title) and (hits or re.search(r"disequilibrium|false positive", title, re.I))


def check_biosignatures(snapshot, fetch=fetch_articles, review_log=REVIEW_LOG):
    check_literature("Biosignature", SEARCHES, planet_names(snapshot), relevant, fetch, review_log)


if __name__ == "__main__":
    run_checker(__doc__, REVIEW_LOG, check_biosignatures)

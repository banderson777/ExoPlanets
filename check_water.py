"""Search for atmospheric water vapor measurements and reassessments."""
import re
from pathlib import Path

from literature import check_literature, fetch_articles, planet_names, run_checker

REVIEW_LOG = Path(__file__).with_name("WATER_REVIEW.md")
SEARCHES = ("water vapor exoplanet atmosphere detection",
            "water vapour exoplanet transmission spectroscopy",
            "H2O detection hot Jupiter atmosphere",
            "JWST water absorption exoplanet spectrum",
            "water rich atmosphere sub Neptune")
WATER = re.compile(r"\b(?:water|h\s*[2₂]\s*o|steam)\b", re.I)
CONTEXT = re.compile(r"exoplanet|extrasolar|hot[- ]?(?:jupiter|saturn)|"
                     r"(?:sub|warm|hot)[- ]?neptune|super[- ]?earth|hycean", re.I)
ATMOSPHERE = re.compile(r"vapou?r|atmospher|spectr|absorpti|emission|transmission|"
                        r"transit|retrieval|detect|steam|abundance|signature", re.I)


def relevant(title, words, hits):
    """Keep possible detections and null results for human review."""
    # Crossref titles can contain inline subscript markup, stripped before matching.
    if not WATER.search(re.sub(r"[$_{}]", "", title)) or not (hits or CONTEXT.search(title)):
        return False
    if re.search(r"protoplanetary|circumstellar|debris dis[ck]|water ice", title, re.I):
        return False
    return ATMOSPHERE.search(title) or (hits and re.search(r"\bwater (?:in|on|around)\b", title, re.I))


def check_water(snapshot, fetch=fetch_articles, review_log=REVIEW_LOG):
    """Report unreviewed papers without changing the water vapor filter."""
    check_literature("Water vapor", SEARCHES, planet_names(snapshot), relevant, fetch, review_log)


if __name__ == "__main__":
    run_checker(__doc__, REVIEW_LOG, check_water)

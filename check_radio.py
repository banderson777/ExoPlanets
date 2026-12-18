"""Find radio burst papers for review."""
import re
from pathlib import Path
from literature import check_literature, fetch_articles, normalize, run_checker


SEARCHES = ("stellar radio bursts", "exoplanet radio emission", "M dwarf radio flares")
REVIEW_LOG = Path(__file__).with_name("RADIO_REVIEW.md")
ALIASES = {"Proxima Centauri": "Proxima Cen", "AU Microscopii": "AU Mic",
           "YZ Ceti": "YZ Cet", "Epsilon Eridani": "eps Eri", "ε Eridani": "eps Eri",
           "Beta Pictoris": "bet Pic", "β Pictoris": "bet Pic",
           "Tau Boötis": "tau Boo", "τ Boötis": "tau Boo"}


def relevant(title, words, hits):
    if "radio" not in words or "fast radio burst" in title.casefold():
        return False
    survey = (re.search(r"stellar|\bstars?\b|exoplanet|m[\s-]*dwarf|auroral", title, re.I)
                      and re.search(r"burst|flar|coherent|polariz|polaris|exoplanet", title, re.I))
    return hits or survey


def check_radio(hosts, fetch=fetch_articles, review_log=REVIEW_LOG):
    """Print only unreviewed leads, including surveys with unnamed hosts."""
    names = {normalize(host): host for host in hosts}
    names.update({normalize(alias): host for alias, host in ALIASES.items() if host in hosts})
    check_literature("Radio", SEARCHES, names, relevant, fetch, review_log)


if __name__ == "__main__":
    run_checker(__doc__, REVIEW_LOG, lambda snapshot: check_radio({star[0] for star, _ in snapshot["systems"]}))

"""Find journal articles for review without changing the atlas's evidence levels."""
import argparse
import json
import re
import sys
import time
from urllib.error import HTTPError
from http.client import HTTPException
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


SEARCHES = ("stellar radio bursts", "exoplanet radio emission", "M dwarf radio flares")
REVIEW_LOG = Path(__file__).with_name("RADIO_REVIEW.md")
DOI = re.compile(r"10\.\d{4,9}/[-._;()/:A-Za-z0-9]+")
ALIASES = {"Proxima Centauri": "Proxima Cen", "AU Microscopii": "AU Mic",
           "YZ Ceti": "YZ Cet", "Epsilon Eridani": "eps Eri", "ε Eridani": "eps Eri",
           "Beta Pictoris": "bet Pic", "β Pictoris": "bet Pic",
           "Tau Boötis": "tau Boo", "τ Boötis": "tau Boo"}


def fetch_articles(query, since):
    """Query public metadata without sending any atlas data."""
    params = urlencode({"query.title": query, "filter": f"type:journal-article,from-pub-date:{since}",
                        "rows": 100, "select": "DOI,title"})
    request = Request("https://api.crossref.org/works?" + params,
                      headers={"User-Agent": "OrbitalAtlas/1.0 (https://github.com/banderson777/ExoPlanets)"})
    for attempt in range(2):
        try:
            with urlopen(request, timeout=20) as response:
                items = json.loads(response.read(2_000_000))["message"]["items"]
            break
        except HTTPError as error:
            delay = error.headers.get("Retry-After", "5")
            if attempt or error.code != 429 or not delay.isdecimal() or int(delay) > 30:
                raise
            time.sleep(max(2, int(delay)))
    time.sleep(1)
    if not isinstance(items, list) or not items:
        raise ValueError("Empty or invalid Crossref result")
    return items


def normalize(name):
    """Match punctuation and spacing variants such as GJ687 and GJ 687."""
    return re.sub(r"(?<=[^\W\d_])(?=\d)", " ", re.sub(r"[\W_]+", " ", name.casefold())).strip()


def reviewed_dois(path):
    """Only the paper in the first column counts, never supporting citations."""
    reviewed = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        cells = line.strip().split("|", 2)
        if len(cells) != 3 or cells[0] or not cells[2].strip(" |"):
            continue
        match = re.fullmatch(r"\[.+\]\(https://doi\.org/(.+)\)", cells[1].strip(), re.I)
        if match and DOI.fullmatch(match[1]):
            reviewed.add(match[1].casefold())
    return reviewed


def record_review(path, doi, title, decision):
    """Append a completed review once, without changing any atlas evidence."""
    doi = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", doi.strip(), flags=re.I)
    if not DOI.fullmatch(doi):
        raise ValueError("Expected a DOI or DOI link.")
    if doi.casefold() in reviewed_dois(path):
        return False
    title, decision = (" ".join(value.split()).replace("|", "&#124;") for value in (title, decision))
    if not title or not decision:
        raise ValueError("Include a paper title and a review decision.")
    title = title.replace("[", "&#91;").replace("]", "&#93;")
    newline = "" if path.read_bytes().endswith(b"\n") else "\n"
    with path.open("a", encoding="utf-8") as log:
        log.write(newline)
        log.write(f"| [{title}](https://doi.org/{doi}) | {date.today()} — {decision} |\n")
    return True


def check_radio(hosts, fetch=fetch_articles, review_log=REVIEW_LOG):
    """Print only unreviewed leads, including surveys with unnamed hosts."""
    names = {normalize(host): host for host in hosts}
    names.update({normalize(alias): host for alias, host in ALIASES.items() if host in hosts})
    source = (Path(__file__).parent / "dist/science.js").read_text(encoding="utf-8")
    cited = set(re.findall(r"https://doi\.org/([^'\s]+)", source.casefold()))
    reviewed = reviewed_dois(review_log)
    skipped = set()
    since = date.today() - timedelta(days=3 * 365)
    leads = {}
    failures = 0
    for query in SEARCHES:
        try:
            items = fetch(query, since)
        except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
            failures += 1
            print(f"WARNING: Radio search incomplete for {query!r}: {error}")
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            doi, titles = item.get("DOI"), item.get("title")
            if not isinstance(doi, str) or not DOI.fullmatch(doi):
                continue
            if not isinstance(titles, list) or not titles or not isinstance(titles[0], str):
                continue
            title = " ".join(re.sub(r"<[^>]+>|[\x00-\x1f]", " ", titles[0]).split())
            words = normalize(title).split()
            if doi.casefold() in reviewed or doi.casefold() in cited:
                skipped.add(doi.casefold())
                continue
            if "radio" not in words or "fast radio burst" in title.casefold():
                continue
            hits = {names[key] for i in range(len(words)) for size in range(1, 7)
                    if (key := " ".join(words[i:i+size])) in names}
            survey = (re.search(r"stellar|\bstars?\b|exoplanet|m[\s-]*dwarf|auroral", title, re.I)
                      and re.search(r"burst|flar|coherent|polariz|polaris|exoplanet", title, re.I))
            if hits or survey:
                leads[doi.casefold()] = (", ".join(sorted(hits)), title, doi)
    print(f"Radio literature since {since}: {len(SEARCHES)-failures}/{len(SEARCHES)} searches completed. "
          f"Unreviewed leads: {len(leads)}. Reviewed or cited papers skipped: {len(skipped)}.")
    for host, title, doi in sorted(leads.values(), key=lambda row: (not row[0], row)):
        line = f"  [{host or 'Check systems'}] {title} https://doi.org/{doi}"
        encoding = sys.stdout.encoding or "utf-8"
        print(line.encode(encoding, "backslashreplace").decode(encoding))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reviewed", nargs=3, metavar=("DOI", "TITLE", "DECISION"),
                        help="Record a completed review without searching Crossref")
    args = parser.parse_args()
    if args.reviewed:
        try:
            added = record_review(REVIEW_LOG, *args.reviewed)
        except ValueError as error:
            parser.error(str(error))
        print("Review recorded." if added else "Already reviewed.")
        sys.exit(0)
    from refresh_catalog import CATALOG_PREFIX
    catalog = (Path(__file__).parent / "dist/catalog.js").read_text(encoding="utf-8")
    snapshot = json.loads(catalog.strip()[len(CATALOG_PREFIX):-1])
    check_radio({star[0] for star, _ in snapshot["systems"]})

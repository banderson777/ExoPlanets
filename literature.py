"""Shared Crossref searches and DOI review history for the atlas."""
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


DOI = re.compile(r"10\.\d{4,9}/[-._;()/:A-Za-z0-9]+")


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


def planet_names(snapshot):
    """Match both host names and planet designations such as K2-18b and K2-18 b."""
    host_index = snapshot["hostFields"].index("hostname")
    planet_index = snapshot["planetFields"].index("pl_name")
    names = {}
    for star, planets in snapshot["systems"]:
        host = star[host_index]
        names[normalize(host)] = host
        for row in planets:
            name = row[planet_index]
            names[normalize(name)] = name
            names[normalize(re.sub(r"(?<=\d) ([b-z])$", r"\1", name))] = name
    return names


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


def check_literature(topic, searches, names, relevant, fetch, review_log):
    """Report matching papers once per DOI. Search results never change a review log."""
    max_words = max((len(name.split()) for name in names), default=0)
    source = (Path(__file__).parent / "dist/science.js").read_text(encoding="utf-8")
    cited = set(re.findall(r"https://doi\.org/([^'\s]+)", source.casefold()))
    reviewed = reviewed_dois(review_log)
    skipped = set()
    since = date.today() - timedelta(days=3 * 365)
    leads = {}
    failures = 0
    for query in searches:
        try:
            items = fetch(query, since)
        except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
            failures += 1
            print(f"WARNING: {topic} search incomplete for {query!r}: {error}")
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
            hits = {names[key] for i in range(len(words)) for size in range(1, max_words + 1)
                    if (key := " ".join(words[i:i+size])) in names}
            if relevant(title, words, hits):
                leads[doi.casefold()] = (", ".join(sorted(hits)), title, doi)
    print(f"{topic} literature since {since}: {len(searches)-failures}/{len(searches)} searches completed. "
          f"Unreviewed leads: {len(leads)}. Reviewed or cited papers skipped: {len(skipped)}.")
    for host, title, doi in sorted(leads.values(), key=lambda row: (not row[0], row)):
        line = f"  [{host or 'Check systems'}] {title} https://doi.org/{doi}"
        encoding = sys.stdout.encoding or "utf-8"
        print(line.encode(encoding, "backslashreplace").decode(encoding))


def run_checker(description, review_log, check):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--reviewed", nargs=3, metavar=("DOI", "TITLE", "DECISION"),
                        help="Record a completed review without searching Crossref")
    args = parser.parse_args()
    if args.reviewed:
        try:
            added = record_review(review_log, *args.reviewed)
        except ValueError as error:
            parser.error(str(error))
        print("Review recorded." if added else "Already reviewed.")
        sys.exit(0)
    from refresh_catalog import CATALOG_PREFIX
    catalog = (Path(__file__).parent / "dist/catalog.js").read_text(encoding="utf-8")
    snapshot = json.loads(catalog.strip()[len(CATALOG_PREFIX):-1])
    check(snapshot)

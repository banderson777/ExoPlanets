# Orbital Atlas

Orbital Atlas is a buildless star chart for the confirmed planets in the NASA Exoplanet Archive's Planetary Systems Composite Parameters table. Open `dist/index.html` in a modern browser. The bundled snapshot also works offline.

## Run on localhost

From the repository root in WSL, run:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [http://localhost:8000/](http://localhost:8000/) in your browser. The server uses the bundled catalog and requires only Python 3. Press Ctrl+C in WSL to stop it.

Drag to rotate and scroll or pinch to zoom. Hold Shift while dragging to pan. The canvas accepts the arrow keys, plus, minus, and Home. Use the catalog to search and select a host, including systems missing a 3D position. Click a planet in the system panel for details and hover over stars or planets for measurements.

Use **Copy view link** below the chart to capture the filters, chart view, selected system, and comparison. Links to the hosted atlas use its existing access controls. Links created from the offline copy refer to that file on your computer.

Turn on **Constellations** in the chart to see white lines between their reference stars. Use **Choose…** to search by [IAU name or abbreviation](https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx) and display selected figures. **Earth sky** starts near Orion and uses the stars' apparent directions from Earth. Drag to look around, or choose a single constellation to center it. Sol and Galactic views plot the same figures at their stars' distances. The layer is independent of the exoplanet filters, and its selection is included in copied view links.

## Multi-wavelength Explorer

Open **Multi-wavelength** from the atlas header. The built-in synthetic disk demonstrates layer toggles, intensity filtering, rotation, zoom, and sample inspection. Open an exported model with the file picker. The browser reads it locally.

Prepare calibrated FITS images or cubes of the same small field with Python 3.10 or later and Astropy:

```sh
python3 -m pip install 'astropy>=6,<9'
python3 prepare_observations.py --target 'Target name' \
  --input visible.fits SCI 0.55 --input infrared_cube.fits SCI auto \
  --planes 16 --percentile 90 --output target.json
```

Each `--input` takes a filename, an HDU index or name, and a representative wavelength in microns for a 2D image. Derive that wavelength from the product or filter documentation. For a cube, use `auto` with a separable wavelength, frequency, or energy WCS on FITS axis 3. The converter uses the celestial WCS to align sample positions in a shared ICRS sky-offset frame. It preserves each sample's calibrated intensity and `BUNIT`, and records the source file, HDU, plane, and sampling stride.

The model uses east and north in arcseconds and log wavelength as its third axis. It represents spectral separation and cannot recover line-of-sight distance. Input files need valid WCS and calibration. The workflow does not download or reduce raw mission products, match point spread functions, or cross-calibrate instruments. The viewer scales brightness per layer, so compare original intensities with their units in the inspector.

The export subsamples spatial pixels and cube planes, then retains samples at or above the requested per-plane percentile. It caps models at 64 layers and 60,000 points for browser use. This is an exploratory visualization, and the original FITS files remain the source for quantitative measurements.

## Refresh the NASA catalog

Run `python3 refresh_catalog.py --check` with Python 3.9 or later and internet access. It lists added and removed names and changed fields for both hosts and planets without writing the snapshot. Run `python3 refresh_catalog.py` to replace `dist/catalog.js` after review. To check and apply the same previously saved TAP JSON response, pass `--input PATH --date YYYY-MM-DD` to both commands.

Both refresh modes search [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) for radio bursts, atmospheric biosignatures and atmospheric water vapor. Each title query covers up to 100 ranked journal articles over the past 1,095 days. Run `python3 check_radio.py`, `python3 check_biosignatures.py` or `python3 check_water.py` separately to use the bundled inventory. For offline imports use `--input PATH --skip-radio --skip-biosignatures --skip-water`. A search outage prints a warning and allows the catalog refresh to continue.

The terminal lists unreviewed papers with possible catalog matches first. “Check systems” includes surveys that may name hosts only in the paper. Each checker skips DOIs cited in `dist/science.js` or in the first column of its own log, [RADIO_REVIEW.md](RADIO_REVIEW.md), [BIOSIGNATURE_REVIEW.md](BIOSIGNATURE_REVIEW.md) or [WATER_REVIEW.md](WATER_REVIEW.md). A search leaves the logs untouched. Unreviewed papers remain eligible on subsequent searches.

The water search includes vapor, vapour, H₂O and steam. Review the spectrum, target, uncertainties and possible stellar contamination before adding a planet, observation and sources to `waterReports` in `dist/science.js`. Models, upper limits and bulk water estimates alone do not qualify. Water vapor does not establish surface liquid water or life.

The biosignature search includes possible detections, reanalyses and alternative explanations. Title matching may miss papers and may return modeling studies or molecules produced by nonbiological processes. Check the target, observations, uncertainties and alternative interpretations before changing `biosignatureReports`. A molecular detection alone does not establish life.

After reviewing a paper, record the decision even for upper limits, predictions or stars outside the catalog. Replace the three quoted values below and commit the updated review log to share it across checkouts.

```bash
python3 check_radio.py --reviewed "DOI or DOI URL" "Paper title" "Decision and supporting evidence"
python3 check_biosignatures.py --reviewed "DOI or DOI URL" "Paper title" "Decision and supporting evidence"
python3 check_water.py --reviewed "DOI or DOI URL" "Paper title" "Decision and supporting evidence"
```

To reconsider a paper, remove its review row. Cited papers remain excluded. Before editing `radioBursts` in `dist/science.js`, check the original paper for a peer-reviewed burst detection and confirm the NASA host name. Record the observation, interpretation, evidence level and external references. Update `tests/radio.cjs` for new systems. Recording a review never promotes a paper automatically.

The Data guide in the app explains the filter thresholds, the coverage of water-vapor detections, and how to read the map and orbit diagrams. The NASA table's [column definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html) document the original measurements.

## Build the hosted version

Run `python3 build_worker.py` after refreshing the catalog. It embeds the chart assets in `dist/server/index.js` for Sites. The Worker sets HTTP security headers and serves only the chart files. The offline entry point is still `dist/index.html`.

## Source layout

| File | Purpose |
| --- | --- |
| [`dist/index.html`](dist/index.html) and [`dist/atlas.css`](dist/atlas.css) | Browser entry point, controls, dialogs, and styling. |
| [`dist/atlas.js`](dist/atlas.js) | Catalog decoding, filters, Canvas star chart, SVG orbits, comparisons, and saved views. |
| [`refresh_catalog.py`](refresh_catalog.py) | Fetches, validates, and compares NASA data before generating `dist/catalog.js`. |
| [`build_constellations.py`](build_constellations.py) | Joins line figures, stellar positions, and NASA host cross-identifiers into `dist/constellations.js`. |
| [`build_worker.py`](build_worker.py) and [`worker.mjs`](worker.mjs) | Embed and serve the chart assets for the hosted build. |

The generated catalog stores ordered field names alongside compact host and planet rows. Catalog fields retain their NASA names and units. The browser converts host positions to light-years and uses AU for orbit sizes. It keeps projected separations separate from usable orbital axes.

The JavaScript uses [JSDoc](https://jsdoc.app/about-getting-started) for data shapes, units, and function contracts. The Python scripts use [PEP 257 docstrings](https://peps.python.org/pep-0257/) for command and data-processing behavior.

## Constellation data

The bundled overlay adapts [ConstellationLines](https://github.com/MarcvdSluys/ConstellationLines) by Marc van der Sluys ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [HYG v4.1](https://github.com/astronexus/HYG-Database) by David Nash / Astronexus ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). The build joins the Bright Star Catalogue identifiers, converts right ascension to degrees, deduplicates segments, omits endpoints without usable distances, and links unique NASA Hipparcos matches to their atlas hosts. The combined dataset is distributed under CC BY-SA 4.0.

To regenerate it, pass the line figure DAT file, HYG v4.1 CSV, and NASA TAP JSON to `python3 build_constellations.py LINES_DAT HYG_CSV HOSTS_JSON`. Query NASA with `select distinct hostname,hip_name from pscomppars where hip_name is not null order by hostname`.

## Check a change locally

With Node.js and pnpm installed, run these setup commands once from the project root.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium --only-shell
```

Run `pnpm run test:browser` after changes. Playwright opens the offline atlas in headless Chromium and checks the following features.

- Sol and Galactic rotation, zoom, and recentering
- Orion selection and belt alignment as Earth sky rotates
- TRAPPIST-1 orbit colors, Earth-like filtering, and the nearby preset
- Radio filters, inspector references, shared views, CSV exports, and reset

### Additional manual checks

- Open `dist/index.html` in a browser. Search for TRAPPIST‑1, enable the Habitable zone filter, and confirm that e, f, and g have green orbit paths while the other planets stay visible in gray.
- Search for OGLE‑2014‑BLG‑0676L and confirm that the dashed placeholder opens the planet details and lists projected separation separately.
- Add two planets to Compare, copy the view link, and open it in a fresh tab to confirm the comparison and filters restore.
- After changing the hosting code or assets, run `python3 build_worker.py` and check `dist/server/index.js` with `node --check` using Node.js 22 or later.

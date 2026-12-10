#!/usr/bin/env python3
"""Convert the bidisperse-suspension simulation CSVs into one compact JSON file.

Input:  _research_data/ar_<ar>_Vr_<vr>.csv   (one file per simulated case)
        Wide format: first row is "property,<phi_1>,<phi_2>,...", then one row per
        property; an empty cell means that phi was not simulated for this case.
Output: assets/data/bidisperse_rheology.json  (loaded by assets/js/bidisperse-plot.js)

Only raw values are written: no interpolation, smoothing or unit conversion happens
here (the browser does the interpolation). To add a case, drop a new
ar_<ar>_Vr_<vr>.csv into _research_data/ and re-run:

    python3 scripts/build_bidisperse_data.py
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_research_data"
OUT = ROOT / "assets" / "data" / "bidisperse_rheology.json"
NAME = re.compile(r"^ar_(?P<ar>[0-9.]+)_Vr_(?P<vr>[0-9.]+)\.csv$")

# Display metadata per CSV property name. Keys must match the CSV row labels.
# Units follow the paper (J. Rheol. 70, 343, 2026): all quantities are dimensionless,
# from stress-controlled simulations at sigma = 100 sigma_0 with mu -> infinity.
VARIABLES = {
    "phi":                       {"key": "phi",   "label": "Area fraction φ"},
    "viscosity":                 {"key": "eta",   "label": "Relative viscosity ηᵣ"},
    "shear_rate":                {"key": "rate",  "label": "Shear rate γ̇/γ̇₀"},
    "particle_pressure":         {"key": "Pi",    "label": "Particle pressure Π/σ₀"},
    "N1_viscosity":              {"key": "N1",    "label": "N₁/(η₀γ̇)"},
    "N2_viscosity":              {"key": "N2",    "label": "N₂/(η₀γ̇)"},
    "frictional contact number": {"key": "Z",     "label": "Frictional contact number Z"},
}


def read_case(path):
    with path.open(newline="") as fh:
        rows = [r for r in csv.reader(fh) if r and any(c.strip() for c in r)]
    header, body = rows[0], rows[1:]
    if header[0].strip() != "property":
        sys.exit(f"{path.name}: expected first cell 'property', got {header[0]!r}")
    phis = [float(x) for x in header[1:]]
    props = {}
    for row in body:
        name = row[0].strip()
        if name not in VARIABLES:
            sys.exit(f"{path.name}: unknown property {name!r}; add it to VARIABLES")
        props[name] = {phi: float(v) for phi, v in zip(phis, row[1:]) if v.strip()}
    # Keep only phi values present for every property, so each point is complete.
    common = sorted(set.intersection(*(set(d) for d in props.values())))
    dropped = set().union(*(set(d) for d in props.values())) - set(common)
    if dropped:
        print(f"  warning: {path.name}: dropping incomplete phi {sorted(dropped)}")
    cols = {"phi": common}
    for name, d in props.items():
        cols[VARIABLES[name]["key"]] = [d[p] for p in common]
    return cols


def main():
    files = sorted(p for p in SRC.glob("*.csv") if NAME.match(p.name))
    if not files:
        sys.exit(f"no ar_*_Vr_*.csv files found in {SRC}")
    cases = []
    for path in files:
        m = NAME.match(path.name)
        cols = read_case(path)
        cases.append({"ar": float(m["ar"]), "vr": float(m["vr"]), **cols})
        print(f"  {path.name}: {len(cols['phi'])} points, phi {cols['phi'][0]}–{cols['phi'][-1]}")
    cases.sort(key=lambda c: (c["ar"], c["vr"]))
    out = {
        "source": "Pandare et al., J. Rheol. 70, 343–359 (2026), doi:10.1122/8.0001127",
        "conditions": "2D LF-DEM, stress-controlled at σ = 100σ₀, infinite friction (μ → ∞)",
        "variables": [{"key": v["key"], "label": v["label"]} for v in VARIABLES.values()],
        "cases": cases,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)} ({len(cases)} cases, {OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

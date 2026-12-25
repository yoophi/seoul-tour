"""Audit Seoul T Data 2142, 2136, 2135 and 2134. Emit road summaries only."""
import csv
import hashlib
import json
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path


def read(filename):
    source = Path(sys.argv[1]) / filename
    print(filename, hashlib.sha256(source.read_bytes()).hexdigest())
    with source.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.DictReader(stream)
        for row in rows:
            if None in row or None in row.values():
                raise ValueError(f"Malformed CSV at {source}:{rows.line_num}")
            yield row


def key(row):
    return row["보도면관리번호"], row["보도면관리번호부번"]


block = {r["CDE_GRP"] + r["CDE_SEQ"]: r["CDE_NAM"] for r in read("COMMON_CODE_BLOCK.csv")}
materials = {r["대분류"] + r["코드"]: r["코드명"] for r in read("SWM_BASIC_CODE.csv")}
widths = defaultdict(list)
slabs = Counter()
districts = Counter()
spatial = Counter()
names = {}
for row in read("SWM_WKAR_AS.csv"):
    if row["G2_SPATIAL"].strip():
        raise ValueError("Geometry now present. Review source before regenerating.")
    if key(row) in names:
        raise ValueError("Ambiguous sidewalk ID and subnumber")
    name = row["RN_NM"]
    names[key(row)] = name
    districts[row["GU_CDE"]] += 1
    spatial[row["G2_SPATIALTYPE"]] += 1
    widths[name].append(float(row["BDL_WID"]))
    if materials.get(row["SWB_CODE"]) == "화강판석":
        slabs[name] += 1

guides = defaultdict(set)
dots = defaultdict(set)
matched = missing = 0
for row in read("SWM_BRLL_DT.csv"):
    name = names.get(key(row))
    if name is None:
        missing += 1
        continue
    matched += 1
    if block.get(row["CLR_CODE"]) != "황색":
        continue
    form = block.get(row["FOM_CODE"])
    if form in ("사각점자선형", "이형점자선형"):
        guides[name].add(key(row))
    if form in ("사각점자점형", "이형점자점형"):
        dots[name].add(key(row))

values = [w for group in widths.values() for w in group]
print("rows", len(values), "districts", len(districts), "road names", len(widths))
print("spatial types (all empty)", spatial)
print("width min / quartiles / max", min(values), statistics.quantiles(values), max(values))
print("tactile records matched / unmatched", matched, missing)
summary = {name: [len(group), round(statistics.median(group), 3),
                  len(guides[name]), len(dots[name]), slabs[name]]
           for name, group in sorted(widths.items()) if name not in ("", "-") and len(group) >= 5}
print("retained names", len(summary), "rows", sum(v[0] for v in summary.values()))
print("guide / dots / majority granite", *(sum(v[i] > 0 for v in summary.values()) for i in (2, 3)),
      sum(v[4] * 2 > v[0] for v in summary.values()))
lines = [json.dumps({k: v}, ensure_ascii=False)[1:-1] for k, v in summary.items()]
Path("src/sidewalk-widths.json").write_text("{\n " + ",\n ".join(lines) + "\n}\n", encoding="utf-8")

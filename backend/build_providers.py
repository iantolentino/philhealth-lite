"""Turn PhilHealth's facility PDFs into the small JSON files the finder loads.

Usage: python backend/build_providers.py <folder with the PDFs> [ids]   (needs: pip install pymupdf)
Reading all 29 lists takes several minutes. Add ids from LISTS (yakap gamot) to redo only those.
Get the PDFs from https://www.philhealth.gov.ph/partners/providers/facilities/ (accredited and
contracted). It stops with an error when a list has fewer rows than its own running numbers.
"""
import json, re, sys
from multiprocessing import Pool
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "providers"
ACC = "https://www.philhealth.gov.ph/partners/providers/facilities/accredited/"
CON = "https://www.philhealth.gov.ph/partners/providers/facilities/contracted/"

# id: (file name pattern, "as of" date printed on the list, source page)
LISTS = {
    "hosp": ("HOSP_*", "2026-09-30", ACC), "gamot": ("GAMOT", "2026-11-30", ACC),
    "yakap": ("YAKAP", "2026-11-30", ACC), "cancer": ("CancerScreening", "2026-09-30", ACC),
    "maternity": ("MCC_*", "2026-09-30", ACC), "dialysis": ("FDC_*", "2026-09-30", ACC),
    "tb": ("DOTS_*", "2026-09-30", ACC), "bite": ("ABPP_*", "2026-09-30", ACC),
    "hiv": ("OHAT_*", "2026-09-30", ACC), "dental": ("DENTAL_*", "2026-09-30", ACC),
    "eye": ("OPTO_*", "2026-09-30", ACC), "family": ("FP_*", "2026-09-30", ACC),
    "surgery": ("ASC_*", "2026-09-30", ACC), "sam": ("SAM_*", "2026-09-30", ACC),
    "malaria": ("OMP_*", "2026-09-30", ACC), "drugrehab": ("DATRC_*", "2026-09-30", ACC),
    "z": ("*ZBenefitsProviders", "2026-10-31", CON), "mental": ("*GeneralMH", "2026-10-31", CON),
    "mental2": ("*SpecialtyMH", "2026-10-31", CON), "rehab": ("*PhysicalRehab", "2026-10-31", CON),
    "rhd": ("*RFRHD", "2026-10-31", CON),
    "prenatal": ("EMCB-ANTE_*", "2026-09-30", ACC), "postnatal": ("EMCB-PPARTUM_*", "2026-09-30", ACC),
    "preglab": ("EMCB-LAB_*", "2026-09-30", ACC), "cancercare": ("CTF_*", "2026-09-30", ACC),
    "ambulance": ("AMBU_*", "2026-09-30", ACC), "covidtest": ("COVIDLAB_*", "2026-09-30", ACC),
    "ultrasound": ({"EMCB-PUTZ_*": "Pelvic", "EMCB-TVU_*": "Transvaginal"}, "2026-09-30", ACC),
    "covidcare": ({"CIU_*": "Isolation facility", "CHIBP_*": "Home isolation"}, "2026-09-30", ACC),
}
# Not used: specializedoutpatient-contractedlist, an older copy of the mental, mental2, rehab and rhd lists
SCREEN = ["AFP", "Breast ultrasound", "Colonoscopy", "Low-dose chest CT", "Liver ultrasound", "Mammogram"]
KEEP = set("RHU BHS TB DOTS HIV AIDS LGU CHO MHO PHO UP PGH NTP DOH AFP PNP II III IV VI VII VIII IX SM BGH "
           "NKTI MMC OPD ABTC ABC USA DLSU UST UERM FEU MCU CHU HCU SPMC WVMC EVMC JP JB JR3 KM ATM GF 2F 1F LCP "
           "RHC PHC MHC MCH LGH TGH MSU NBI".split())
SMALL = set("OF THE AND NG SA DE DEL DELA LA LAS LOS AT NI".split())


def nice(s):
    s = re.sub(r"\s+", " ", (s or "")).strip(" ,").replace("Ã‘", "Ñ").replace("Ã±", "ñ")  # some lists have a broken Ñ
    out = []
    for i, w in enumerate(s.split(" ")):
        core = re.sub(r"[^A-ZÑ0-9]", "", w.upper())
        if i and core in SMALL and w.isalpha():
            out.append(w.lower())
        elif core in KEEP or re.search(r"\d", w) or (len(core) > 1 and not re.search(r"[AEIOUYÑ]", core) and core not in ("ST", "DR", "SR", "JR", "MT", "BLDG", "BRGY", "STA", "STO", "RD", "BLVD", "HWY", "NTL")):
            out.append(w)
        else:
            out.append(re.sub(r"[A-Za-zÀ-ÿ]+(?:'[SsTt]\b)?", lambda m: m.group(0)[0].upper() + m.group(0)[1:].lower(), w))
    return " ".join(out)


def phone(s):
    out = []
    for p in re.split(r"[/;,|]|\bor\b", re.sub(r"\s+", " ", s or "")):
        d = re.sub(r"\D", "", p)
        if len(d) == 10 and d[0] == "9":
            d = "0" + d
        if len(d) == 11 and d[:2] == "09":
            out.append(f"{d[:4]} {d[4:7]} {d[7:]}")
        elif len(d) >= 7:
            out.append(p.strip())
    return " / ".join(dict.fromkeys(out[:3]))


def unstick(rows):
    """On a few pages the number and the name share one cell, and so do CAT and TEL_NO. This puts them apart again."""
    if not rows or rows[0][:2] != ["NAME OF HEALTH FACILITY", "CAT TEL_NO"]:
        return rows
    out = [["", "NAME OF HEALTH FACILITY", "CAT", "TEL_NO"] + rows[0][2:]]
    for first, second, *rest in rows[1:]:
        m = re.match(r"(\d+) (.+)", first, re.S) or re.match(r"(?P<a>.+)\n(?P<n>\d+)\n(?P<b>.+)", first, re.S)
        if not m:
            out.append([first, None, None, None] + rest)  # a region or province
            continue
        num, name = (m["n"], m["a"] + " " + m["b"]) if "n" in m.groupdict() else m.groups()
        cat, _, phones = second.partition(" ")
        out.append([num, name, cat, phones] + rest)
    return out


def pages(a):
    import pymupdf
    path, i, j = a
    d, rows = pymupdf.open(path), []
    for n in range(i, min(j, len(d))):
        for t in d[n].find_tables().tables:
            rows += unstick(t.extract())
    return path, i, rows


def is_region(s):
    return bool(re.search(r"REGION|MIMAROPA|CALABARZON|BANGSAMORO|BARMM|CARAGA|CORDILLERA|NATIONAL CAPITAL", s))


REGIONS = {"CAR": "Cordillera (CAR)", "CORDILLERA ADMINISTRATIVE REGION": "Cordillera (CAR)", "CARAGA": "Caraga", "CARAGA REGION": "Caraga",
           "BANGSAMORO AUTONOMOUS REGION OF MUSLIM MINDANAO": "BARMM", "NATIONAL CAPITAL REGION & RIZAL": "NCR at Rizal"}
# The last three have a word from a long street address stuck to the province in the PDF
PROVINCES = {"City of Manila": "Manila", "Province of Rizal": "Rizal", "Cebu Province": "Cebu", "Iloilo Province": "Iloilo",
             "Administration Site Tala City of Manila": "Manila", "Mindoro Palawan": "Palawan", "Guizo Negros Oriental": "Negros Oriental"}


def place(prov, region):
    r = REGIONS.get(region, "NCR at Rizal" if region.startswith("NCR") else region)
    if not re.search("[a-z]", r) and r != "BARMM":
        r = "Region " + r.replace("REGION ", "").replace("IVA", "IV-A").replace("IVB", "IV-B")
    p = nice(prov)
    p = PROVINCES.get(p, p)
    if p == "Cotabato":  # the contracted lists use one name for the city and the province
        p = "Cotabato City" if r == "BARMM" else "North Cotabato"
    return [p, r]


# Package names people can read, keyed by the name printed in the contracted lists
PACKAGES = {
    "peritoneal dialysis": "Peritoneal dialysis", "breast cancer": "Breast cancer", "colon cancer": "Colon cancer", "prostate cancer": "Prostate cancer",
    "cervical cancer": "Cervical cancer", "coronary artery bypass graft (cabg)": "Heart bypass (CABG)",
    "premature or small newborns": "Premature na sanggol", "acute lymphocytic (lymphoblastic) leukemia (all)": "Leukemia ng bata (ALL)",
    "kidney transplantation": "Kidney transplant", "selected orthopedic implants": "Implant sa buto", "expanded z morph": "Prosthesis at brace (Expanded Z MORPH)",
    "z morph": "Artificial leg, ibaba ng tuhod (Z MORPH)", "ventricular septal defect": "Butas sa puso ng bata (VSD)", "tetralogy of fallot": "Tetralogy of Fallot",
    "post-kidney transplant for adults": "Gamutan pagkatapos ng transplant, matanda", "post-kidney transplant for children": "Gamutan pagkatapos ng transplant, bata",
    "heart valve repair/replacement for valvular heart disease": "Balbula ng puso", "children with developmental disability": "Bata: developmental disability",
    "children with mobility disorder": "Bata: hirap gumalaw", "children with hearing impairment": "Bata: hirap makarinig", "children with visual disability": "Bata: malabo ang paningin",
    "physical therapy services": "Physical therapy", "occupational therapy services": "Occupational therapy", "psychological therapy services": "Psychological therapy",
    "assistive mobility devices": "Wheelchair, walker at saklay", "speech and language pathology or speech therapy services": "Speech therapy",
}


def package(name):
    key = re.sub(r"\s+", " ", name).strip().lower()
    if key not in PACKAGES:
        sys.exit(f"New package name in the PDF: {name!r}. Add it to PACKAGES.")
    return PACKAGES[key]


def build(key, raw, as_of, src):
    head, region, prov, group, provs, rows, last = None, "", "", "", [], [], 0
    for r in raw:
        c = [re.sub(r"\s+", " ", x or "").strip() for x in r]
        if any(x.startswith("NAME OF") for x in c):
            head = c
            continue
        num = c[1] if key in ("z", "mental", "mental2", "rehab", "rhd") else c[0]
        if not num.isdigit():
            title = next((x for x in c if x), "")
            if title and not any(c[2:8]):
                if key in ("z", "mental", "mental2", "rehab", "rhd"):
                    group, last = title, 0
                elif is_region(title):
                    region = title
                else:
                    prov = title
            continue
        n = int(num)
        if n != last + 1 and not (n == 1):
            sys.exit(f"{key}: row {n} follows {last}")
        last = n
        col = {h.replace("\n", " "): v for h, v in zip(head, c)}
        g = lambda *k: next((col[x] for x in k if x in col), "")
        pr, rg = (g("PROVINCE"), g("PRO")) if "PROVINCE" in col else (prov, region)
        where = place(pr, rg)
        if where not in provs:
            provs.append(where)
        extra = {"hosp": lambda: g("CAT") + "|" + g("BEDS"), "z": lambda: package(group), "rehab": lambda: package(group),
                 "cancer": lambda: ", ".join(s for s, v in zip(SCREEN, c[8:14]) if v)}.get(key, lambda: "")()
        rows.append([nice(next(v for h, v in col.items() if h.startswith("NAME OF"))), nice(g("STREET")), nice(g("MUNICIPALITY")),
                     provs.index(where), phone(g("TEL_NO")), g("SEC", "SECTOR"), extra])
    return {"asOf": as_of, "src": src, "provs": provs, "rows": rows}


def combine(parts):
    """One list from two PDFs. A facility that is in both is shown once, with both services."""
    out, provs = {}, []
    for service, data in parts:
        for r in data["rows"]:
            where = data["provs"][r[3]]
            if where not in provs:
                provs.append(where)
            row = out.setdefault((r[0], r[2], where[0]), r[:3] + [provs.index(where)] + r[4:6] + [""])
            row[6] = f"{row[6]}, {service}".strip(", ")
    return {**parts[0][1], "provs": provs, "rows": list(out.values())}


if __name__ == "__main__":
    import pymupdf
    folder, jobs, where = Path(sys.argv[1]), [], {}
    chosen = {k: v for k, v in LISTS.items() if k in sys.argv[2:] or not sys.argv[2:]}
    for key, (pat, *_ ) in chosen.items():
        for one in pat if isinstance(pat, dict) else [pat]:
            f = sorted(folder.rglob(one + ".pdf"))[-1]
            where[str(f)] = (key, one)
            jobs += [(str(f), i, i + 5) for i in range(0, len(pymupdf.open(f)), 5)]
    got = {}
    with Pool(6) as pool:
        for path, i, rows in pool.imap_unordered(pages, jobs):
            got.setdefault(where[path], {})[i] = rows
    OUT.mkdir(parents=True, exist_ok=True)
    for key, (pat, as_of, src) in chosen.items():
        read = lambda one: build(key, [r for i in sorted(got[key, one]) for r in got[key, one][i]], as_of, src)
        data = combine([(service, read(one)) for one, service in pat.items()]) if isinstance(pat, dict) else read(pat)
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n[")
        (OUT / f"{key}.json").write_text(text + "\n", encoding="utf-8")
        print(key, len(data["rows"]), "rows", len(data["provs"]), "provinces")

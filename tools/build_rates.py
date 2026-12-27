"""Turn PhilHealth's official case rates into data/rates.js.

Usage: python tools/build_rates.py <folder>     (needs: pip install pymupdf)
The folder holds:
  crs/*.html   results saved from https://crs.philhealth.gov.ph/, one per code prefix
               (POST pDescription=&pICD=A0&pRVS=&search=Search ; codes need their dot: "C11.0")
  circ/*.pdf   Annex A, B, E and F of PhilHealth Circular 2024-0037
Only rates marked "onwards" (still in effect) are kept. It stops with an error if a code in
Annex A or B is missing, unless PhilHealth has replaced it (see REPLACED).
"""
import html, json, re, sys
from multiprocessing import Pool
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPLACED = {"A27.0", "A27.8", "A27.9",  # leptospirosis: now LEPT1 to LEPT5 (July 15, 2026)
            "ANC01", "ANC02", "MCP01"}  # maternity: now the ANV, AND, ANS, PPC and NSD codes (April 30, 2026)
BENEFITS = "https://www.philhealth.gov.ph/benefits/"

# Packages set by a circular that PhilHealth's own case-rate search does not list.
PACKAGES = [
    ("LEPT1", "Leptospirosis, moderate to severe", 63000, "Leptospirosis", "2026/PC2026-0008.pdf"),
    ("LEPT2", "Leptospirosis, moderate to severe, requiring hemodialysis and vascular access", 170000, "Leptospirosis", "2026/PC2026-0008.pdf"),
    ("LEPT3", "Leptospirosis, moderate to severe, requiring peritoneal dialysis", 230000, "Leptospirosis", "2026/PC2026-0008.pdf"),
    ("LEPT4", "Leptospirosis, moderate to severe, requiring hemodialysis and hemoperfusion", 325000, "Leptospirosis", "2026/PC2026-0008.pdf"),
    ("LEPT5", "Leptospirosis, moderate to severe, requiring hemodialysis, ventilator support and pulmonary rehabilitation", 411000, "Leptospirosis", "2026/PC2026-0008.pdf"),
    ("IHD-AMI-A", "Heart attack (acute myocardial infarction): percutaneous coronary intervention (PCI)", 523853, "Heart attack", "2024/PC2024-0032.pdf"),
    ("IHD-AMI-B", "Heart attack (acute myocardial infarction): fibrinolysis", 133500, "Heart attack", "2024/PC2024-0032.pdf"),
    ("IHD-AMI-C", "Heart attack (acute myocardial infarction): emergency medical services with referral and transfer to another hospital", 21900, "Heart attack", "2024/PC2024-0032.pdf"),
    ("IHD-AMI-D", "Heart attack (acute myocardial infarction): cardiac rehabilitation", 66140, "Heart attack", "2024/PC2024-0032.pdf"),
    ("ECCEOD/ECCEOS", "Cataract surgery, adult, per eye, no lens", 20200, "Cataract", "2025/PC2025-0001.pdf"),
    ("ECCEOD1/OS1", "Cataract surgery, adult, per eye, with monofocal lens", 28300, "Cataract", "2025/PC2025-0001.pdf"),
    ("ECCEOD2/OS2", "Cataract surgery, adult, per eye, with monofocal toric lens", 43800, "Cataract", "2025/PC2025-0001.pdf"),
    ("ECCEOD3/OS3", "Cataract surgery, adult, per eye, with multifocal lens", 66900, "Cataract", "2025/PC2025-0001.pdf"),
    ("ECCEOD4/OS4", "Cataract surgery, adult, per eye, with multifocal toric lens", 80900, "Cataract", "2025/PC2025-0001.pdf"),
    ("PCSOD/PCSOS", "Cataract surgery, child, one eye, no lens", 135000, "Cataract", "2025/PC2025-0001.pdf"),
    ("PCSOU", "Cataract surgery, child, both eyes, no lens", 139050, "Cataract", "2025/PC2025-0001.pdf"),
    ("PCSOD1/OS1", "Cataract surgery, child, one eye, with lens", 179000, "Cataract", "2025/PC2025-0001.pdf"),
    ("PCSOU2", "Cataract surgery, child, both eyes, with lens", 187100, "Cataract", "2025/PC2025-0001.pdf"),
    ("NSDBF", "Normal delivery in a birthing home or other non-hospital facility", 14000, "Maternity", "2026/PC2026-0006.pdf"),
    ("NSD1L", "Birthing home: referral to a hospital, complication in the 1st stage of labor", 1600, "Maternity", "2026/PC2026-0006.pdf"),
    ("NSD2L", "Birthing home: referral to a hospital, complication in the 2nd stage of labor", 8500, "Maternity", "2026/PC2026-0006.pdf"),
    ("NSD3L", "Birthing home: referral to a hospital, complication in the 3rd stage of labor or right after birth", 14700, "Maternity", "2026/PC2026-0006.pdf"),
    ("Z", "Acute lymphocytic (lymphoblastic) leukemia, standard risk, child", 500000, "Z Benefits", BENEFITS),
    ("Z", "Breast cancer, stage 0 to IV (up to)", 1400000, "Z Benefits", BENEFITS),
    ("Z", "Prostate cancer, low to intermediate risk", 100000, "Z Benefits", BENEFITS),
    ("Z", "Cervical cancer: surgery, or chemoradiation with cobalt", 120000, "Z Benefits", BENEFITS),
    ("Z", "Cervical cancer: chemoradiation with linear accelerator", 175000, "Z Benefits", BENEFITS),
    ("Z", "Colon cancer, stage I to II low risk", 150000, "Z Benefits", BENEFITS),
    ("Z", "Colon cancer, stage II to III high risk", 300000, "Z Benefits", BENEFITS),
    ("Z", "Rectal cancer, stage I to II low risk", 150000, "Z Benefits", BENEFITS),
    ("Z", "Rectal cancer, stage II to III", 400000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, living donor, open surgery, basiliximab", 865000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, living donor, laparoscopic for donor, basiliximab", 993000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, living donor, open surgery, rATG", 918000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, living donor, laparoscopic for donor, rATG", 1045000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, deceased donor, cold storage, basiliximab", 1583000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, deceased donor, machine perfusion, basiliximab", 2093000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, deceased donor, cold storage, rATG", 1636000, "Z Benefits", BENEFITS),
    ("Z", "Kidney transplant, deceased donor, machine perfusion, rATG", 2146000, "Z Benefits", BENEFITS),
    ("Z", "Coronary artery bypass graft (CABG), standard risk", 660000, "Z Benefits", BENEFITS),
    ("Z", "Coronary artery bypass graft (CABG), expanded risk", 960000, "Z Benefits", BENEFITS),
    ("Z", "Heart valve repair or replacement (up to)", 810000, "Z Benefits", BENEFITS),
    ("Z", "Tetralogy of Fallot, total correction, child", 614000, "Z Benefits", BENEFITS),
    ("HOPT1/HOPT2", "HIV outpatient treatment (HOPE-Treat), per year, from January 1, 2027", 46800, "HIV", "2026/PC2026-0024.pdf"),
    ("Z", "Cardiac rehabilitation after CABG", 54000, "Z Benefits", "2026/PC2026-0020.pdf"),
    ("Z", "Laboratory and other services after CABG", 12140, "Z Benefits", "2026/PC2026-0020.pdf"),
    ("Z", "Cardiac rehabilitation, child", 6500, "Z Benefits", "2026/PC2026-0020.pdf"),
    ("Z", "Ventricular septal defect (VSD) closure, child", 498000, "Z Benefits", BENEFITS),
    ("Z", "Ventricular septal defect (VSD) closure with severe pulmonary stenosis, child", 614000, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis, adult, 3 bags a day, per year", 389640, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis, adult, 4 bags a day, per year", 510140, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (CAPD), child, 4 bags a day, per year", 510140, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (CAPD), child, 5 bags a day, per year", 637676, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (CAPD), child, 6 bags a day, per year", 765210, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (APD), child, 1 five-liter bag a day, per year", 763000, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (APD), child, 2 five-liter bags a day, per year", 1016000, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis (APD), child, 3 five-liter bags a day, per year", 1269000, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis: catheter insertion and start", 71500, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis: treatment of peritonitis, once a year", 25000, "Z Benefits", BENEFITS),
    ("Z", "Peritoneal dialysis: laboratory tests and medicines, per year", 75360, "Z Benefits", BENEFITS),
    ("Z", "Artificial leg below the knee (ZMORPH), one leg", 15000, "Z Benefits", BENEFITS),
    ("Z", "Artificial leg below the knee (ZMORPH), both legs", 30000, "Z Benefits", BENEFITS),
    ("Z", "Artificial leg above the knee", 75000, "Z Benefits", BENEFITS),
    ("Z", "Artificial leg, hip disarticulation", 135000, "Z Benefits", BENEFITS),
    ("Z", "Artificial arm below the elbow", 50000, "Z Benefits", BENEFITS),
    ("Z", "Artificial arm above the elbow", 70000, "Z Benefits", BENEFITS),
    ("Z", "Prosthesis, Van Ness rotationplasty", 85000, "Z Benefits", BENEFITS),
    ("Z", "Ankle foot orthosis (brace)", 17500, "Z Benefits", BENEFITS),
    ("Z", "Knee ankle foot orthosis (brace)", 35000, "Z Benefits", BENEFITS),
    ("Z", "Hip knee ankle foot orthosis (brace)", 80000, "Z Benefits", BENEFITS),
    ("Z", "Thoracolumbosacral spinal brace", 40000, "Z Benefits", BENEFITS),
    ("Z", "Lumbosacral spinal brace", 30000, "Z Benefits", BENEFITS),
    ("Z", "Total hip prosthesis implant, cemented", 103400, "Z Benefits", BENEFITS),
    ("Z", "Total hip prosthesis implant, cementless", 169400, "Z Benefits", BENEFITS),
    ("Z", "Partial hip prosthesis implant, bipolar", 73180, "Z Benefits", BENEFITS),
    ("Z", "Hip fixation implant, multiple screws", 61500, "Z Benefits", BENEFITS),
    ("Z", "Hip fracture implant, compression hip screw set", 69000, "Z Benefits", BENEFITS),
    ("Z", "Hip fracture implant, proximal femoral locked plate", 71000, "Z Benefits", BENEFITS),
    ("Z", "Hip fracture implant, proximal femoral nail", 55640, "Z Benefits", BENEFITS),
    ("Z", "Thigh or shin bone fracture implant, intramedullary nail", 48740, "Z Benefits", BENEFITS),
    ("Z", "Thigh or shin bone fracture implant, locked compression plate", 50740, "Z Benefits", BENEFITS),
    ("Z", "Premature baby, 24 to under 32 weeks, essential care", 35000, "Z Benefits", BENEFITS),
    ("Z", "Premature baby, 24 to under 32 weeks, minor breathing support and Kangaroo Care", 85000, "Z Benefits", BENEFITS),
    ("Z", "Premature baby, 24 to under 32 weeks, major breathing support and Kangaroo Care", 135000, "Z Benefits", BENEFITS),
    ("Z", "Premature baby, 32 to under 37 weeks, essential care", 24000, "Z Benefits", BENEFITS),
    ("Z", "Premature baby, 32 to under 37 weeks, ventilation and Kangaroo Care", 71000, "Z Benefits", BENEFITS),
    ("Z", "Preventing early birth, severe pre-eclampsia or eclampsia", 3000, "Z Benefits", BENEFITS),
    ("Z", "Preventing early birth, early broken water", 1500, "Z Benefits", BENEFITS),
    ("Z", "Preventing early birth, labor, bleeding or multiple babies", 600, "Z Benefits", BENEFITS),
    ("Z", "Preventing early birth, with referral and transfer", 4000, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid package, child under 3, moderate hearing loss", 53460, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid package, child under 3, severe to profound hearing loss", 67100, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid package, child 3 to under 6, moderate hearing loss", 45400, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid package, child 3 to under 6, severe to profound hearing loss", 54100, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid package, child 6 to under 18, moderate hearing loss", 43880, "Z Benefits", BENEFITS),
    ("Z", "Speech therapy, child, moderate hearing loss", 22100, "Z Benefits", BENEFITS),
    ("Z", "Speech therapy, child, severe to profound hearing loss", 63420, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid replacement, child, moderate hearing loss", 43670, "Z Benefits", BENEFITS),
    ("Z", "Hearing aid replacement, child, severe to profound hearing loss", 48670, "Z Benefits", BENEFITS),
    ("Z", "Visual disability, child, category 1: assessment and training", 25920, "Z Benefits", BENEFITS),
    ("Z", "Visual disability, child, categories 2 to 4: assessment, device and training", 31920, "Z Benefits", BENEFITS),
    ("Z", "Visual disability, child, category 5: assessment, device and training", 9070, "Z Benefits", BENEFITS),
    ("Z", "Low vision aid, child, low power", 7350, "Z Benefits", BENEFITS),
    ("Z", "Low vision aid, child, high power", 13820, "Z Benefits", BENEFITS),
    ("Z", "Artificial eye, child, per eye", 20250, "Z Benefits", BENEFITS),
    ("Z", "White cane, child", 1000, "Z Benefits", BENEFITS),
    ("Z", "Developmental disability, child: therapy, per set of 10 sessions (up to 9 sets)", 5000, "Z Benefits", BENEFITS),
]


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def money(s):
    v = float((s or "0").replace(",", "") or 0)
    return int(v) if v == int(v) else v


def clean(s):
    """PhilHealth writes everything in capitals. Lower it, keep codes and split the other names."""
    parts = [p.strip(" .,") for p in re.sub(r"\s+", " ", s).split(";")]
    out = []
    for p in dict.fromkeys(p for p in parts if p):
        p = p[0].upper() + p[1:].lower()
        p = re.sub(r"\b(hiv|aids|covid|tb|ct|mri|nos|icu|copd|ii|iii|iv|ecg|cns|iol)\b", lambda m: m.group(0).upper(), p)
        out.append(p.replace(" w/ or w/o ", " with or without ").replace(" w/o ", " without ").replace(" w/ ", " with "))
    return "; ".join(out)


def page_rows(job):
    import pymupdf
    pdf, first = job
    doc = pymupdf.open(pdf)
    return [r for n in range(first, min(first + 4, len(doc))) for t in doc[n].find_tables().tables for r in t.extract()]


def read_annexes(folder):
    import pymupdf
    saved = folder / "annexes.json"  # reading the PDFs takes minutes; delete this file to read them again
    if saved.exists():
        return json.loads(saved.read_text(encoding="utf-8"))
    jobs = []
    for letter in "ABEF":
        pdf = str(next((folder / "circ").glob(f"Annex{letter}-*.pdf")))
        jobs += [(letter, (pdf, i)) for i in range(0, len(pymupdf.open(pdf)), 4)]
    with Pool(6) as pool:
        parts = pool.map(page_rows, [j for _, j in jobs], chunksize=1)
    out = {}
    for (letter, _), rows in zip(jobs, parts):
        out.setdefault(letter, []).extend(rows)
    saved.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def main(folder):
    rows, groups = {}, {}
    for f in sorted((folder / "crs").glob("[ir][cv][ds]_*.html")):
        t = f.read_text(encoding="utf-8", errors="replace")
        group = date = ""
        for tr in t[t.find("<tbody"):].split("<tr")[1:] if "<tbody" in t else []:
            if "background: #d8d8d8" in tr:
                group = text("<tr" + tr)
            elif "Effectivity Date" in tr:
                date = text("<tr" + tr)
            elif "item_desc" in tr and date.endswith("onwards"):
                c = [text(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
                since = re.search(r"([A-Z][a-z]+ \d+, \d{4})", date).group(1)
                kind = 0 if f.name[0] == "i" else 1
                key = c[0]
                if key in rows and rows[key][2] != money(c[4]):
                    key += " " + c[1]  # radiotherapy: one code, two amounts depending on the machine
                rows[key] = [c[0], clean(c[1]), money(c[4]), 0, kind, "" if kind else group.capitalize(), since]
    annex = read_annexes(folder)
    norm = lambda c: re.sub(r"[^A-Z0-9]", "", c.upper())
    have = {norm(p) for c in rows for p in [c, *re.split(r"[+ ,]+", c)]}
    missing = []
    for letter, kind in (("A", 0), ("B", 1)):
        for r in annex[letter]:
            code = re.sub(r"\s+", " ", r[0] or "").strip()
            if not re.match(r"^[A-Z]{0,3}\d", code) or code in REPLACED or norm(code) in have:
                continue
            if any(norm(p) in have for p in re.split(r"[+ ,]+", code) if p):
                continue
            amounts = [x for x in r[2:] if x and re.match(r"^[\d,]+\.\d\d$", x.strip())]
            if not amounts or kind:
                missing.append(code)
                continue
            # PhilHealth's search crashes on codes with letters like "é", so these come from the PDF
            rows[code] = [code, clean(r[1]), money(amounts[0]), 0, kind, "", "January 1, 2025"]
    if missing:
        sys.exit(f"Not found anywhere: {missing}")
    # Second source: the amount on the search site must equal the amount in the annex
    checked, differ = 0, []
    for letter in "AB":
        for r in annex[letter]:
            code = re.sub(r"\s+", " ", r[0] or "").strip()
            nums = [money(x) for x in r[2:] if x and re.match(r"^[\d,]+\.\d\d$", x.strip())]
            if code in rows and nums and rows[code][6] == "January 1, 2025":
                checked += 1
                same_code = [r2[2] for r2 in rows.values() if r2[0] == code] if rows[code][2] != nums[0] else [nums[0]]
                if nums[0] not in same_code:
                    differ.append((code, rows[code][2], nums[0]))
    print(checked, "amounts compared with the annexes;", len(differ), "differ", differ[:40])
    for letter in "EF":
        for r in annex[letter]:
            code = re.sub(r"\s+", " ", r[0] or "").strip()
            # A code with two amounts cannot be matched safely, so it gets no infirmary amount
            if code in rows and rows[code][6] == "January 1, 2025" and sum(x[0] == code for x in rows.values()) == 1:
                rows[code][3] = money(r[2])
    too_high = [r for r in rows.values() if r[3] > r[2]]
    if too_high:
        sys.exit(f"Infirmary amount above the hospital amount: {too_high}")
    out = [[c, d, a, 0, 2, g, src] for c, d, a, g, src in PACKAGES]
    out += [rows[c] for c in sorted(rows)]
    for r in out:
        r[5] = groups.setdefault(r[5], len(groups))
    body = json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n[")
    (ROOT / "data" / "rates.js").write_text(
        "// Made by tools/build_rates.py. Columns: code, name, peso amount, amount in an infirmary (0 = not listed),\n"
        "// kind (0 illness, 1 procedure, 2 special package), group number, in effect since (or circular file for kind 2).\n"
        f"window.PHL_RATES={{groups:{json.dumps(list(groups), ensure_ascii=False)},\nrows:{body}}};\n", encoding="utf-8")
    print(len(out), "rows,", sum(1 for r in out if r[4] == 0), "illness,", sum(1 for r in out if r[4] == 1), "procedure,", len(groups), "groups,",
          sum(1 for r in out if r[3]), "with an infirmary rate")


if __name__ == "__main__":
    main(Path(sys.argv[1]))

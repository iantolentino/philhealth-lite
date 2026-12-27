# PhilHealth Lite

Search an illness, operation or medicine and see whether PhilHealth pays for it, how much, which medicines you can get, and where to go. The text is in simple Filipino.

This is not an official PhilHealth website.

## What it does

- Search 118 common illnesses in Filipino or English, even with a small typo
- Benefits you can use when you are not sick, filtered by child, woman, pregnant or 50 and up
- 135 medicines with their uses and prices
- 21 lists of hospitals, clinics and pharmacies, by province, city or name
- The full official list of 9,210 amounts, with a CSV download for Excel
- Guide to membership, registration, contributions and claims, with a calculator
- SSS and Pag-IBIG on their own page

## Run it

Download the project and open `index.html`. There is nothing to install.

To publish it, upload `index.html`, `sss-pagibig.html`, `assets`, `data` and `js` to any static host.

## Where the data comes from

Everything comes from philhealth.gov.ph and was checked on December 27, 2026.

| Data | Source | In effect or as of |
|---|---|---|
| Illness and procedure amounts | Circular 2024-0037 and newer circulars | Mostly January 1, 2025 |
| Medicines and prices | Circular 2026-0022, Annex A.2 | January 1, 2027 |
| What each medicine is for | Circular 2026-0007 | 2026 |
| YAKAP clinics and GAMOT pharmacies | Accredited facilities page | November 30, 2026 |
| Contracted hospitals (Z Benefits, mental health, rehab) | Contracted facilities page | October 31, 2026 |
| Other facilities | Accredited facilities page | September 30, 2026 |

The Filipino explanations, the choice of codes for each illness, and the brand names used for search were written for this project. The SSS and Pag-IBIG page was not part of the data check.

## Change the data

| To change | Edit | Then run |
|---|---|---|
| An illness, benefit or medicine | Files in `tools/source` | `node tools/build_app_data.mjs` |
| Hospital, clinic and pharmacy lists | Download the new PDFs into a folder | `python tools/build_providers.py <folder>` |
| Official amounts | Save the case rate search results and circular annexes into a folder | `python tools/build_rates.py <folder>` |

The Python tools need `pip install pymupdf`. The start of each file says which files it expects and which dates to update. `build_app_data.mjs` stops if a code, amount, medicine or list no longer matches the official data.

## Tests

```
node --test
```

Needs Node 20 or newer. The tests check the search, the calculator, the CSV, and that every amount shown equals the official list.

## Files

```
index.html          page, guide text and data sources
sss-pagibig.html    SSS and Pag-IBIG
js/logic.js         search, calculator and CSV rules
js/app.js           pages
data/               built by tools, do not edit by hand
tools/              scripts and source texts for the data
tests/              tests
```

## License

For educational and informational use only.

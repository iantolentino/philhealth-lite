# PhilHealth Lite

Search an illness, operation or medicine and see whether PhilHealth pays for it, how much, which medicines you can get, and where to go. Everything is in Tagalog and English, with a switch at the top. It works on phones, tablets and computers.

This is not an official PhilHealth website.

## What it does

- Search 118 common illnesses in Filipino or English, even with a small typo
- Benefits you can use when you are not sick, filtered by child, woman, pregnant or 50 and up
- 135 medicines with their uses and prices
- 21 lists of hospitals, clinics and pharmacies. Type a town, city, province or name in one box.
- The full official list of 9,210 amounts, with a CSV download for Excel
- Guide to membership, registration, contributions and claims, with a calculator
- SSS and Pag-IBIG page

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

The Tagalog and English explanations, the choice of codes for each illness, and the brand names used for search were written for this project. The SSS details come from sss.gov.ph and RA 11199. The Pag-IBIG details come from its loan form, Circular 460 and government news (PIA and PNA), because most of its website could not be opened.

## Change the data

| To change | Edit | Then run |
|---|---|---|
| An illness, benefit or medicine | Files in `tools/source`. English is in `english.mjs`. | `node tools/build_app_data.mjs` |
| Buttons, labels and messages | `js/text.js`, both languages on one line | `node --test` |
| Guide, sources, SSS and Pag-IBIG text | The `-tl` and `-en` templates in `index.html` | `node --test` |
| Hospital, clinic and pharmacy lists | Download the new PDFs into a folder | `python tools/build_providers.py <folder>` |
| Official amounts | Save the case rate search results and circular annexes into a folder | `python tools/build_rates.py <folder>` |

The Python tools need `pip install pymupdf`. The start of each file says which files it expects and which dates to update. `build_app_data.mjs` stops if a code, amount, medicine or list no longer matches the official data, or if a translation is missing or has a different number.

## Tests

```
node --test
```

Needs Node 20 or newer. The tests check the search in both languages, that no translation is missing, the calculator, the CSV, and that every amount shown equals the official list.

## Files

```
index.html          page, menu, and the longer texts in both languages
sss-pagibig.html    sends old links to the SSS and Pag-IBIG page
js/text.js          words on the screen in both languages
js/logic.js         search, calculator and CSV rules
js/app.js           pages and language switch
data/               built by tools, do not edit by hand
tools/              scripts and source texts for the data
tests/              tests
```

## Design rules used

| Rule | From |
|---|---|
| The main menu is always visible, not behind a menu button | [Nielsen Norman Group](https://www.nngroup.com/articles/hamburger-menus/) |
| Three to five menu items, at the bottom on phones | [Android design guide](https://developer.android.com/develop/ui/compose/components/navigation-bar) |
| Language switch in the top corner, at every size | [Nielsen Norman Group](https://www.nngroup.com/articles/language-switching-ecommerce/) |
| One main column and plain words | [Nielsen Norman Group](https://www.nngroup.com/articles/writing-for-lower-literacy-users/) |
| Avoid long dropdowns | [GOV.UK Design System](https://design-system.service.gov.uk/components/select/) |
| No sideways scrolling at 320px | [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |

## License

For educational and informational use only.

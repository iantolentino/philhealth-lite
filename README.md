# PhilHealth Lite

Search an illness, operation or medicine and see whether PhilHealth pays for it, how much, which medicines you can get, and where to go. Everything is in Tagalog and English, with a switch at the top. It works on phones, tablets and computers.

**Live site:** https://philhealth-lite.vercel.app

![Three phone screens: the search page, the dengue page showing that PhilHealth covers it, and the list of GAMOT pharmacies in Cebu](docs/screenshots.png)

> This is not an official PhilHealth website. Amounts, rules and accredited places can change, so confirm with PhilHealth or the hospital before you rely on them.

## Why it exists

PhilHealth publishes its benefits across many circulars, PDF lists and search pages. This project puts them in one place so that any Filipino can answer four questions:

1. Is my illness covered, and how much does PhilHealth pay?
2. Which medicines can I get?
3. Where can I go?
4. What can I use even if I am not sick?

## What it does

- Search 118 common illnesses in Filipino or English, even with a small typo
- 27 benefits, including those you can use when you are not sick, filtered by child, woman, pregnant or 50 and up
- 135 medicines with their uses and prices
- 21 lists of hospitals, clinics and pharmacies. Type a town, city, province or name in one box.
- The full official list of 9,210 amounts, with a CSV download for Excel
- Guide to membership, registration, contributions and claims, with a calculator
- SSS and Pag-IBIG page

## Run it

Download the project and open `index.html`. There is nothing to install, and no build step.

It is plain HTML, CSS and JavaScript, with no framework and no server.

To publish it, upload `index.html`, `sss-pagibig.html`, `assets`, `data` and `js` to any static host.

## Where the data comes from

All PhilHealth data comes from philhealth.gov.ph and was checked on December 27, 2026. It does not update by itself.

| Data | Source | In effect or as of |
|---|---|---|
| Illness and procedure amounts | Circular 2024-0037 and newer circulars | Mostly January 1, 2025 |
| Medicines and prices | Circular 2026-0022, Annex A.2 | January 1, 2027 |
| What each medicine is for | Circular 2026-0007 | 2026 |
| YAKAP clinics and GAMOT pharmacies | Accredited facilities page | November 30, 2026 |
| Contracted hospitals (Z Benefits, mental health, rehab) | Contracted facilities page | October 31, 2026 |
| Other facilities | Accredited facilities page | September 30, 2026 |

The Tagalog and English explanations, the choice of codes for each illness, and the brand names used for search were written for this project. The SSS details come from sss.gov.ph and RA 11199. The Pag-IBIG details come from its loan form, Circular 460 and government news (PIA and PNA), because most of its website could not be opened.

## Limits

- The 118 illnesses are common ones, not every illness. The full official list covers the rest by code and description.
- The hospital and pharmacy lists show who was accredited on the dates above. Call before you go.
- The amounts are what PhilHealth pays the hospital or clinic. The app does not know your total bill.
- For the Pag-IBIG Calamity Loan amount and the self-employed contribution, the app says to ask Pag-IBIG, because these could not be confirmed.

## Privacy

There are no accounts, cookies, ads or tracking code. Searches stay in the browser. The app saves only the chosen language and the last place searched, on the user's own device. The font is loaded from Google Fonts.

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
docs/               picture used in this README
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

## Report a mistake

[Open an issue](https://github.com/iantolentino/philhealth-lite/issues) with the page, what is wrong, and a link to the official source if you have one. Please do not include your PhilHealth number or medical details, because issues are public.

## License

For educational and informational use only.

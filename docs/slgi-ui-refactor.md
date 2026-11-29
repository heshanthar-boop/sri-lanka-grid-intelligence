# SLGI interface refactor

## UI audit

| Before | Change and reason |
| --- | --- |
| Seven tabs mixed public reading and specialist tools. | Today answers the daily question. Explore combines dispatch and comparisons. My Plant holds the worksheet and Renewable Screening. About the data holds methodology, import and Grid Planning. |
| Empty dash cards and a long introduction came first. | A sentence from the readings and four metrics come first. Skeletons show loading, and an illustrated empty state explains a missing date. |
| Date navigation was split across three controls and a separate calendar. | One bar offers Latest, Yesterday, saved-day arrows and a popover with archive and holiday markings. |
| Source selection and comparisons took more effort than reading the chart. | Source chips sit above the chart. Drawers hold comparisons, individual series, chart downloads and the readings table. |
| Plant engineers saw every field at once. | The worksheet steps through plant type, meter readings and results. Optional engineering inputs and a printable checklist open on demand. |

## Before and after

| Before | After |
| --- | --- |
| Overview / System overview | Today / Grid overview |
| Dispatch / Comparisons | Explore / Dispatch & trends / Insights |
| Plant desk | My Plant |
| Data & methods | About the data |
| Latest usable day | Latest data |
| Additional selected-day change screens | Changes on the selected day |
| Unusual downward changes | Sudden drops to check |
| Daytime curtailment watch | Check for daytime drops |
| Adjust the screening rules | Advanced screening settings |
| Telemetered mini hydro | Mini hydro reported remotely |
| Production KPI worksheet | Plant KPI worksheet |
| Equivalent full-load hours | Full-load hours, explained in the result |
| Plane-of-array irradiation | Sunlight received by the panels (kWh/m²) |
| Critical assumptions: supply envelope, solar output and costs | Advanced parameters |

## Files

| Area | Files |
| --- | --- |
| Navigation and layout | `index.html`, `ui-tabs.js`, `refactor.css` |
| Shared date selection, archive index cache and chart | `app.js` |
| Snapshot, source controls, table and worksheet | `today-ui.js`, `explore-ui.js`, `plant-wizard.js`, `plant-desk-ui.js` |
| Technical illustrations | `assets/icons/*.svg`, `assets/icons/sprite.svg`, `illustrations.js` |
| Glossary and language picker | `i18n.js`, `locales/en.json`, `locales/si.json`, `locales/ta.json` |
| Engineering tools and offline shell | `renewable-watch-ui.js`, `planning-ui.js`, `sw.js`, `.github/workflows/pages.yml` |
| KPI regression cases | `tests/test_worksheet_contract.js` |

The hydro cards retain the original day/night windows for major hydro. Solar peak uses the highest solar reading that day. The donut uses positive source sums, and the legend also gives the original signed percentages of reported net output. Negative battery values can represent charging. The source values are archived MW observations, so the donut describes the relative mix of those readings. The workbook and planning formulas, archive and supplier collection code are the existing implementations.

Sinhala and Tamil have navigation labels with English fallback for pending translations. The archived date and source selections are shareable. Local CSV and plant readings stay in the browser session.

## Manual QA checklist

| Check | Expected result |
| --- | --- |
| Desktop keyboard | Move between tabs with arrow keys, Home and End. Open the glossary, close with Escape and confirm focus returns to its opener. Inspect chart readings with arrow keys. |
| Mobile at 360 px | The four-tab bar stays at the bottom. Check the date picker, chart pinch/drag and the horizontally scrollable table. Check light and dark themes. |
| Latest and absent dates | Latest loads a headline, four metrics and the mix. Pick an unmarked date such as 28 Nov 2026 in the initial archive. The empty state replaces prior readings. The previous-day arrow recovers an archived day. |
| Source and share link | Toggle Solar, Hydro and Thermal. Copy the link and open it in another browser window. Verify date, period and source selection. Check `#view-dispatch`, `#view-compare`, `#view-renewables`, `#calendar` and `#plan-bess`. |
| Chart and table | Switch Day, Week and Month. Open View table, scroll and check its sticky header. Export CSV and verify the `+05:30` timestamps, midnight label and blank missing cells. Verify the existing Excel and chart PDF downloads. |
| CSV import | Upload a valid CSV with `timestamp,source,category,mw` and 96 readings per source. Open Today and Explore. Upload an incomplete file and confirm that it receives an error. |
| Plant wizard | Try both sample plants. Hydro shows 50% capacity factor and 12 full-load hours. Solar shows 4.08 kWh/kWp and 74.24% PR. Try zero energy, a missing required field and no optional data. Export worksheet CSV and print the evidence checklist to PDF. |
| Engineering features | Run a month in Renewable Screening. Check the badges and missing days. Open Grid Planning, choose a developer role and run a scenario with Simple defaults and Advanced parameters. |
| Offline | Visit a known date, let the service worker install, then reload offline and inspect that date. Recheck the UI when back online. |

The Node and Python suites cover the archived data, engineering models and KPI contracts. DOM smoke checks exercise date selection, missing readings, source chip URLs, both worksheet samples and CSV import. Browser rendering checks are listed above for desktop and 360 px.

## Light theme, Sinhala and energy estimates

- The dashboard uses light surfaces, stronger source line colours and a readable readings table regardless of the OS appearance setting.
- Sinhala mode explains the main screens and Energy/KPI results in simple Sinhala, retaining familiar English technical terms and units.
- Energy in Explore estimates kWh or MWh for Day, Week, Month or six rolling months, with all-hours, daytime and night filters. Six months ends on the selected date. The estimate treats each MW reading as representative of the previous 15 minutes. Series coverage is shown independently and missing values are excluded. These estimates are separate from measured plant kWh.
- QA: change the OS appearance to dark and confirm the dashboard stays light. Switch between Sinhala and English with a result visible. Check 2 MW for 96 readings produces 48 MWh or 48,000 kWh.

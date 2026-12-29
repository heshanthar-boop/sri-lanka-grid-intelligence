# Sri Lanka Grid Intelligence (SLGI)

Independent, static, Android-friendly explorer for PUCSL public dispatch observations. It is not an official CEB or PUCSL product, a live control-room feed, a complete national generation account, or evidence that an outage, trip, or curtailment occurred.

See the [interface audit, file map and QA checklist](docs/slgi-ui-refactor.md).

## Open and install

After the GitHub Pages deployment succeeds, open its HTTPS address in Android Chrome and use **Install app** or **Add to Home screen** if offered. The application shell and previously visited dates are cached for offline use; dates not previously visited are not guaranteed to be available offline. Updates are network-first. Service workers require HTTPS or localhost. No login is needed for the app.

Use **Latest**, **Yesterday** or the date popover to pick a date. The arrows move to the nearest saved day in either direction. Use the Day / Week / Month buttons above the chart. Week means Monday–Sunday; Month means the calendar month containing the selected date. In week and month views, each point is an original 15-minute reported MW reading. Zoom in to inspect individual times. Missing days and unavailable series are gaps, never zero. The availability count is shown above the chart. Use the source chips above the chart. Open **More sources and individual plants** for every published source and plant series. Hover, tap, or focus the chart and use left/right arrow keys to inspect values. A plant may belong to a selected source group, so avoid adding them together. The “What happened in the readings?” panel summarizes the selected day, week or month, using all available reported total and solar readings even if they are hidden on the chart. Missing days are excluded, and changes are never calculated across gaps. The top cards, mix, hydro comparison and investigation panels describe the selected day. Different days may have different source coverage.

The Sri Lanka calendar marks published public and bank holidays for 2025, 2026 and 2027. The 2027 dates follow [the Ministry's official desk calendar](https://www.moha.gov.lk/web/images/latest_document/government_holidays/2027/2027_E_1793874668.pdf) and Gazette 2493/05. For 2026, [Gazette 2485/14](https://documents.gov.lk/api/content-file-proxy?file=%2Fextra-gazette-content%2F2485-14_E_1784568143.pdf) moved the named day following Vesak public holiday from 2 May to 31 May; 2 May remains a Saturday bank weekend under the existing rule. Holidays can change; other later gazette amendments and special declarations are not automatically included. Other years are clearly marked as not loaded. The calendar starts on Monday, like the government desk calendar; Saturdays and Sundays are shown as bank weekends for the loaded years. Dots show days with accepted data. Choose Day, Week or Month in Explore, then use the shared date picker. If a day has no data, the app says so; for a week or month, it uses an available date in that same period when possible. Previous/next arrows skip unavailable archive days.

On a phone, pinch with two fingers to zoom around the point between your fingers. In full view, drag with one finger to select a time range; once zoomed, drag to move earlier or later. Tap to inspect MW values. Touch gestures are captured only inside the chart; swipe outside it to scroll the page. Use Reset to restore the full period. The calendar, source selection and downloads fold away to leave more space on small screens.

Scroll the mouse wheel over the chart to zoom at the pointer (or use + and -), drag across the full chart to select and zoom into a range, then drag left or right to move through the zoomed view (or use the left/right arrows), and Reset to see the full period. “Save chart as PDF” downloads the visible zoomed chart. “Export data to Excel” downloads an .xlsx workbook containing all points in the selected period and selected series (regardless of zoom), plus a source and methodology sheet; missing values stay blank. PDF uses simple Latin font rendering, so non-Latin imported series labels may appear as question marks.

Colours follow the broad conventions shown in [PUCSL generation reports](https://www.pucsl.gov.lk/wp-content/uploads/2024/07/Generation-Report-16.-07.2024-second-Copy-Copy.pdf): blue major hydro, yellow coal, red CEB oil, purple IPP oil, green wind, cyan mini hydro and orange solar. Storage uses a separate colour. See the chart legend for names.

The included dates are genuine verified source records, not demonstration data. Select a date and then choose source groups, the net total, or a reported plant/aggregate. A source series can be an aggregate (for example, solar, wind or mini hydro), even when shown in the plant selector. The status line says **not live**.

## Analysis tabs and plant performance desk

The workspace separates Overview, Dispatch, Comparisons, Renewables, Plant desk, and Data & methods. The archive date is shared across national views. Tabs support arrow keys, Home/End, direct section links, and browser Back. All six tabs are visible in a two-row phone layout. Only the active workspace is shown; charts are resized when their tab opens. Overview stays scoped to the selected day. The quick summary sits in Dispatch and follows its Day/Week/Month period. Choosing an available day/week/month in the Data calendar opens Dispatch.

The Plant desk reports explicit telemetered mini hydro, explicit ground-mounted solar, or a separately labelled combined Solar group that may include estimates. It displays calendar-day coverage, 09:00–16:00 mean reported MW, previous **calendar** day changes, observed peaks, daytime step reductions and earlier-day distributions. References exclude the selected day and future dates, require the same source identity and complete 96-point days, and need four earlier days for empirical 10th/50th/90th percentiles. These are descriptive percentiles, not forecast P90 or confidence intervals. Missing or invalid series remain unavailable; MW readings are not integrated into production energy. Sector CSV downloads include each day's source URL and SHA-256.

The manual worksheet uses measured energy and an explicit meter boundary over inclusive full calendar dates (1–366 days). It calculates AC capacity factor, equivalent full-load hours, daily energy and optional budget variance; solar adds DC-specific yield and basic PR when DC capacity and period POA irradiation are supplied. Hydro optionally estimates an instantaneous operating point from turbine flow, net head and combined turbine/generator efficiency. Results are session-only unless exported. No national aggregate is substituted for plant energy, no tariff is assumed, and no budget or resource difference is labelled curtailed energy. AC factor above 100%, PR above 100% and hydraulic estimates above AC nameplate receive review notes. PR above 100% can reflect bifacial gain or measurement boundaries; no automatic pass/fail plant grade is applied.

Formula references: [SAM AC/DC capacity factor](https://samrepo.nlr.gov/help/mtp_capacity_factor.html), [PVsyst basic PR](https://www.pvsyst.com/help/project-design/results/performance-ratio-pr.html), [US DOE Microhydropower Handbook §2.5](https://www1.eere.energy.gov/water/pdfs/doewater-10107-vol.1-pt1.pdf). The app displays formulae, assumptions and references beside the worksheet. The investigation guide identifies operator/setpoint, machine, resource and meter evidence needed for an individual Sri Lankan plant. Data & methods distinguishes observations, descriptive calculations, screening flags and user-entered KPIs.

## Grid planning and developer strategy

The Grid planning drawer under About the data contains separate Grid strategy, BESS developer, Rooftop developer and Ground solar developer sections. They link current Sri Lankan planning records and five primary operator case studies. Guidance and roadmap horizons are app engineering recommendations, not official instructions or promised delivery dates. The October 2026 NSO revised interim submission is identified as a submission, with subsequent approval unverified; projects are not assumed commissioned. Ten review lenses describe disciplines, not ten human experts or an approval panel.

The conditional simulator uses a complete archived day's **reported net total unchanged** as a load-shaped proxy, including any signed historical BESS. Historical BESS dispatch is retained only for diagnostics and is not replayed. User-entered BESS is therefore the complete hypothetical controllable fleet in the scenario, not a demonstrated increment over the actual existing fleet. Solar/Wind/Storage partitions are checked where storage is reported. Missing values are not zero. Published curves may contain estimates and restrictions; normalized shapes are not independently verified available-power profiles.

Demand growth compounds a fixed daily shape; new rooftop/ground PV scales normalized source-specific shapes with an explicit assumed coincidence and weather multiplier, with each new component clipped to its entered AC rating. Fallback combined-solar shapes are disclosed. Existing solar has no verified AC nameplate in this model and is scaled arithmetically. The assumed firm floor, ceiling and discharge target are editable demonstration values, not measured security limits. Storage charges only from synthetic surplus below the floor, uses symmetric square-root round-trip efficiency, respects power and SOC bounds, starts at reserve and discharges above the target. The equal-energy flexible-load shift moves 18:00–23:00 demand to 10:00–15:00. Actual permitted charge/export periods are not enforced by the national energy model.

Results include residual MW curves, SOC, storage losses, new-PV clipping, synthetic renewable spill and an above-ceiling energy gap. Quarter-hour observations are treated as synthetic means; integrated outputs are **MWh-equivalent**, not actual curtailed energy, measured production or actual energy not served. A flat user-assumed firm-energy cost proxy excludes investment, fixed/O&M, degradation, financing, network, reserve and other lifecycle costs. Gaps are unpriced; cases with different gaps are not equivalent-service least-cost comparisons. There is no annualization of a single day's saving or developer revenue forecast.

Future pathways use actual elapsed-year coordinates. Added PV grows linearly to the selected horizon and continues at that rate; represented BESS/flex is fully present from the first future point. A zero-year what-if instead holds immediate assets constant and infers no build rate. Stress cases and 1/7/28-calendar-day shape replays expose missing and infeasible cases. They are deterministic sensitivities with no calibrated probabilities, annual weather/adequacy model, water constraints, unit commitment, power flow, inertia, voltage, protection or N−1 security study. JSON and interval CSV export the assumptions, source traceability and synthetic results.

A separate local connection-envelope worksheet compares a proposal with **user-entered written utility limits**. Unknown approvals remain unknown with a neutral visual; explicit zero is distinct. It checks simultaneous import/export arithmetic and does not determine hosting capacity, permitted schedules, protection settings or permission to energize. Relevant studies and connection authorisations remain necessary.

Independent software-agent reviews identified and corrected baseline storage accounting, AC clipping, zero-horizon extrapolation, proportional year geometry, unknown-limit visualization and gap-aware economic interpretation. Numerical tests include interval conservation, SOC, efficiency, power, randomized scenarios, real November data and boundary cases. This review is not engineering certification.

## Deploy on GitHub Pages

1. Create a public GitHub repository and upload all the contents of this directory, including the hidden `.github` directory and archive. Use `main` as the default branch.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**. Under **Settings → Actions → General**, permit Actions and allow the workflow to write repository contents if your account policies require it.
3. Open **Actions → Collect and publish → Run workflow**. Wait for both build and deploy to succeed, then open the Pages URL shown in the deployment job. The URL is normally `https://OWNER.github.io/REPOSITORY/`; the workflow uses relative paths so a project subdirectory works.
4. Collection is scheduled at 03:17, 09:17, 15:17 and 21:17 UTC (08:47, 14:47, 20:47 and 02:47 Sri Lanka time), subject to GitHub scheduling delays and service availability. Scheduled workflows can be disabled after inactivity; check Actions regularly. Pushes to `main` also deploy but do not automatically collect; manual and scheduled runs collect first.
5. The app displays `data/collection-status.json` with the last recent-source check, latest usable date and unavailable dates. Empty/all-null responses are reported as waiting for source data; they never become zeros or accepted days. Refresh saved data reloads the published archive and does not trigger a collection job. If collection fails, the workflow preserves downloaded raw snapshots and diagnostic information, deploys whatever was already validated, and ends with a failed reporting job. Inspect `archive/api-last-run.json`, `archive/backfill-last-run.json` and the Actions logs. Repository branch protection, Pages settings, permissions, limits, GitHub service changes, or source changes may require adjustments.

**Public visibility:** source code and files committed to a public repository, including archived raw source data, are public. The Pages artifact contains the app and normalized data, not the raw archive. Verify PUCSL/CEB reuse and redistribution terms for your intended use; no public reuse license was established in this research. A Git repository is not a guarantee of permanent preservation: make independent backups and monitor storage and retention limits.

## Guided analysis workspace

Open **Open analysis**, choose a source and comparison date, then **Analyze selected day**. This workspace always analyzes the selected single day, independently of the main chart's Day / Week / Month view. It runs locally without an AI service, account, secret or subscription. These are reproducible statistical calculations, not a language model or a forecast.

- **What changed?** aligns 96 quarter-hour readings for two complete days. It reports differences in mean MW, the selected day's peak, the largest same-time difference, and the source groups whose means changed most. A missing or incomplete source cannot be compared; it is never assumed to be zero. Percentage changes are withheld for a zero or negative reference mean, such as some signed storage records.
- **Anything unusual?** uses the preceding eight dates on the same weekday, requiring at least four complete source days. At each time label, the screening band is median ± max(30 MW, 3 × 1.4826 × MAD). The floor and multiplier are explicit screening choices, not calibrated detection thresholds, utility settings, forecast uncertainty or a validated statistical confidence interval. Holidays, weather and operating conditions are not controlled. Flags do not establish trips, faults or curtailment. No flags does not establish normal operation.
- **Which hours?** shows a 7- or 28-calendar-day heatmap ending on the selected day. Each hour is the arithmetic mean of four reported readings ending within that hour; the final hour includes the reporting day's final 24:00 label. This is not a claim of measured hourly MWh. Missing days remain gaps; negative values use a separate colour.
- **Similar daily shapes** ranks earlier complete source days loaded for this analysis using RMS-normalized root-mean-square distance. It compares shape independently of output level. A smaller distance is closer; it is not a probability or evidence of the same operating cause. All-zero profiles are excluded. The search is limited to loaded earlier days: the heatmap window, matching weekdays and any explicitly chosen comparison day, not every archive date.

Reference requests run with at most four concurrent downloads and share the existing day cache. Changing the selected date or analysis settings clears the previous report; stale asynchronous results are ignored. Failed downloads and reference dates are disclosed. Imported CSV is kept out of archive comparisons. **Save analysis** exports the findings, screening method, reference dates, failures and source URLs/hashes as plain text. Source coverage and measurement conventions still require independent verification.

## Ground-mounted solar and mini-hydro daytime watch

Open **Solar & mini hydro**, choose an archived month, and **Screen this month**. The calendar and date list show **unconfirmed screening candidates**, not dates established to have been curtailed. The month view is independent of the main chart's selected period. The screen is computed in the browser and can be rerun as new dates become archived.

Only an unambiguous, explicitly labelled ground-mounted solar aggregate and explicitly telemetered mini-hydro aggregate are eligible. Rooftop solar, estimated/non-telemetered mini hydro and forecasts are excluded. Broad source groups and ambiguous overlapping aggregates are never substituted or added. All 96 readings must be finite and nonnegative. These are national aggregates: the module cannot identify individual curtailed plants or establish whether every plant was reported. Publisher naming and component coverage can change. The older workbook's broad solar/hydro labels cannot be used for this focused screen.

Defaults: 09:00–16:00 Sri Lanka time, 30% relative reduction, and three consecutive flagged labels. Alternatives are 10:00–15:00 or 06:00–18:00, 20%/40%, and four labels. The 09:00–16:00 window uses interval-ending labels 09:15 through 16:00, following the app's reporting convention; average-versus-instantaneous semantics remain unverified.

- **Abrupt step:** the reference is the median of the previous three readings. It must be at least twice the source's absolute floor and 30% of the selected window's maximum. Both the reference-to-current reduction and preceding-to-current step must meet the configured relative threshold (with absolute floors applied). A lower run extends while readings stay below the reference minus max(half the absolute floor, 0.75 × relative threshold × reference). A recovery is labelled only when one of the next four observations within the window reaches 85% of the pre-step reference. No extrapolation beyond the screening window is made.
- **Below recent reference:** use complete records with exactly the same public series label from the preceding seven calendar days, requiring at least four. At each time, flag output below the historical median by more than max(the absolute floor, relative threshold × median, 3 × 1.4826 × MAD). The reference must also pass the same minimum-level gate. A consecutive run must meet the configured sample count.
- **Absolute floors:** 5 MW for ground-mounted solar, 10 MW for telemetered mini hydro. These choices are heuristics for aggregate screening, not validated detector settings, capacity estimates, protection settings or probabilities. Clouds, rainfall/flow/head changes, faults, telemetry and coverage changes can produce flags. Persistent restrictions in the reference week can also hide later restrictions. No flag does not prove no curtailment.

Orange points show flagged readings. The calendar identifies dates with flags in either series and dates with coincident flagged labels in both. Coincidence does not establish a shared cause or a system-operator instruction. Missing or ambiguous data remains visibly unavailable. The daily view shows the selected aggregate and its recent median separately, sample windows and pre-drop/reference comparisons; **Open these series in the main chart** selects the exact source labels and zooms to the daytime window.

A sampled span is `(last index − first index) × 15 minutes`: three labels span 30 minutes, not 45. It is not a confirmed restriction duration. A difference from past output is not available power, curtailed MW or lost MWh. The app intentionally makes no curtailed-energy or revenue-loss estimate. Confirm a candidate against NSO/DCC instructions, dispatch/active-power setpoint logs, plant availability, and appropriate solar irradiance or hydro flow/head evidence.

**Export month CSV** includes the currently shown sectors, all calendar dates (including unavailable dates), each signal's sample labels, sample count/span, observed/reference differences, reference dates, rules and source URL/hash. Every row states that curtailment is not established. Changing screening settings invalidates results and export until the month is screened again. At most four archive downloads run concurrently; load failures are disclosed and stale asynchronous scans are ignored.

## Run and test locally

Requires Python 3.10+ and Node only for the optional JS syntax check. From this directory:

```sh
python -m pip install -r requirements.txt
python -m http.server 8000
# Visit http://localhost:8000/
python -m unittest discover -s tests -v
node --check app.js
node --test tests/test_*.js
```

Do not open `index.html` directly with `file://`: browsers restrict data loading and service workers. No external chart library, API credential or build process is required for the app.

## Collection and historical backfill

`python scripts/collect_recent.py` checks for missing dates in the most recent seven Sri Lanka calendar days, then tries up to three seven-day batches for older gaps within the past 365 days. The older batches rotate so that a persistent gap does not block all other months. When the source is unavailable, the job stops making further requests and retries on a later run. The portal may be delayed, changed, unavailable, or protected in future. For a manual historical backfill, for example:

```sh
python scripts/portal.py --date 2026-11-20 --date 2026-11-21
python scripts/backfill.py --start 2025-11-26 --end 2026-11-25 --workers 1 --stop-on-network-error
python scripts/ingest.py --local archive/raw/15-Minutes-Report-Mar-2025-_web-upload-2.xlsx
# Optional: discover monthly XLSX links currently listed by PUCSL. This can download many files.
python scripts/ingest.py --discover
```

Portal collection stores the exact response and contemporaneous metadata as content-addressed gzip files, with SHA-256 hashes. Batch responses may contain multiple days; filter by the Sri Lanka reporting day before checking a specific normalized file. Each day then undergoes checks for 96 expected timestamps, duplicate plant/time pairs, numeric ranges, metadata classifications and completeness per observed plant. It rejects unknown categories and incomplete data instead of filling gaps with zeros. It does **not** establish whether a plant entirely absent from a response should have been present; such omissions can make a complete-looking day incomplete. The portal supplies no separate independently verified day-total check in this pipeline. The app total is the sum of the returned series; storage is signed. Metadata changes, historical corrections and source revisions can cause conflicting dates: the raw revision is retained, but an existing normalized day is not silently overwritten. Review source, metadata and logs manually before deliberately reconciling a correction. Existing dates are skipped by scheduled collection, so it does not automatically detect later corrections. Collection completeness depends on the source being available; the calendar shows the number of archived days in the past 365 days. No guarantee of automatic retrieval for future schema changes is implied.

The workbook importer expects a specific published layout and rejects other layouts, missing numbers, non-96 time labels, mismatched sheet/printed dates and group totals that differ by more than 5 MW from the reported total. Inspect `archive/last-run.json` for rejected sheets. The March 2025 workbook has a printed 18 March date on all 18 dated sheets; 17 sheets conflict with their tab names and are quarantined. Only 18 March is initially accepted. This conservative rule may exclude valid data; do not infer the other dates without further corroboration. The 2025 workbook and portal may differ in coverage and estimates; do not assume their source groups are fully comparable.

Timestamps in API records use UTC. The March 2025 portal observation at `2025-03-17T18:45:00Z` agrees with the 18 March workbook's 00:15 values for several plants, supporting conversion to UTC+05:30. We interpret 00:15–next 00:00 as interval-ending labels for the purpose of fixed day/night windows, but the source's interval-average versus instantaneous measurement meaning is not established. The app reports mean MW and summed-observation shares; it does not claim exact MWh. Midnight is associated with the preceding day by this convention.

The solar investigation shows the reported 10:00–16:00 minimum and maximum. It is a screening context, not a curtailment estimate. Establishing curtailed energy requires generation availability, irradiance and operator evidence. Source mix shares divide each source's sum of observations by the signed sum of all reported sources. These are **observation shares**, not verified energy shares. Negative storage contributions can produce negative shares. Data completeness, telemetry and estimated rooftop or embedded generation affect interpretation. Day is 06:00–18:00 and night is 18:00–06:00 local time, not actual sunrise/sunset.

The event screen flags consecutive observations from a reported plant or aggregate when the decrease is both at least 100 MW and at least 30% of the preceding positive value. It shows the largest five. Changes are candidates for investigation, not verified incidents; planned operation, storage charging, weather, data corrections and aggregation can produce them. It cannot detect changes between samples or establish causes.

## CSV import

CSV stays in browser memory and disappears on reload. It is never sent to the server. Use UTF-8 and columns `timestamp,source,category,mw`. Supply exactly 96 unique quarter-hour labels per source: `YYYY-MM-DDT00:15` through `YYYY-MM-DDT23:45`, then the following date `T00:00`; optional seconds `:00` and optional `+05:30` are accepted. All sources must use the same grid, with consistent category names and numeric MW. Use category `Major hydro` for the hydro metrics and `Solar` for the solar indicator. Example of the first and last lines only (a real import needs all 96):

```csv
timestamp,source,category,mw
2025-03-18T00:15,Example plant,Major hydro,10
2025-03-19T00:00,Example plant,Major hydro,12
```

These two example values illustrate format only and are not included as measurements. Validate the origin, units and semantics of any imported CSV independently.

## Sources checked on 27 November 2026

- [PUCSL generation information](https://www.pucsl.gov.lk/daily-generation-reports-2/) lists monthly 15-minute workbooks through March 2025 on the inspected page. The actual March file was downloadable. The linked “latest reports” SharePoint route redirected to Microsoft sign-in in our check; access can differ by user and time.
- [PUCSL electricity dispatch portal](https://gendata.pucsl.gov.lk/home) and its public `api/actual-system-dispatch` and `api/metadata/power-plants` endpoints responded during this check, including 15-minute data for 25 November 2026. They are not guaranteed stable public APIs; no service-level agreement or reuse license was verified.
- [CEB's daily generation page](https://ceb.lk/?page_id=407) describes daily net generation and says some solar and mini-hydro figures are estimated. It is not a verified downloadable 15-minute CEB archive in this project. The rendered report values did not load in the research fetch.
- PUCSL's [generation data page](https://www.pucsl.gov.lk/generation-data/) links its dashboards and archives. Public availability does not establish reuse rights or completeness.

On the 27 November check, the portal returned null values for all requested observations for 26 November, so that date was rejected and its raw response kept for diagnosis. This could reflect reporting delay or another source issue; no cause was established.

## Official generation data

Open **Official Data** to see PUCSL's published daily plant and aggregate energy in MWh, with source shares, signed battery energy, row coverage and a CSV download. Daily energy is collected independently of the 15-minute MW dispatch archive. Never use the daily report to fabricate a dispatch curve. The daily API's available-capacity field stays in the source archive because its field name and apparent engineering unit require clarification before display.

The Pages workflow checks four times a day and on a publish. An open Official Data tab checks the saved archive every five minutes. The regular archive follows new data in **Latest** mode. An explicitly selected past day stays pinned. The first successful daily seed requests about six months; later runs revisit the most recent 14 days. Accepted data remains available through temporary source failures.

EDL GenSum is linked directly. If its site requires browser verification for the updater, that status is shown. Automated EDL figure import requires a publicly accessible data feed from the publisher.

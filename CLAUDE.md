# Contract P&L controlling tool — project context

## What this is
A tool for Operations at Al Ghurair FM to plan and control the profit and loss of each facility management contract. The real tool will be built in Microsoft Dynamics 365.

**This project is a prototype**, built in our existing MS 365 / D365 prototype setup. Use the setup's own D365 components, layout and styles. Use mock data only. No real Dataverse, flows or back end.

The approved design is the lo-fi prototype in `reference/pnl-prototype.html`. Open it in a browser and switch roles at the top right to see each user's view. Treat it as the source of truth for screens, wording and calculations.

## Files in this pack
- `CLAUDE.md` — this file: context, users, flow, rules
- `docs/data-model.md` — data shape (later the Dataverse tables); use it for mock data
- `docs/formulas.md` — every calculation, in plain words and pseudo-code
- `docs/screens-and-flows.md` — screens, stages, approvals and alerts
- `docs/open-questions.md` — decisions still waiting for the business
- `reference/pnl-prototype.html` — the prototype (single file, sample data only)

## Users (security roles)
| Role | What they do |
|---|---|
| Commercial team | Creates contracts from won bids, approves budgets and revisions |
| HOD (Soft services, MEP, HVAC) | Owns one or more sub-jobs: budget split, monthly forecast, revision requests |
| Head of Operations | Sees all contracts, approves at G2 |
| AGFS finance team | Posts monthly actuals |
| Head of Finance | Approves budgets with no signed bid, and revisions above the DOA limit |

A HOD sees only their own sub-jobs.

## Main flow
1. **Create**: the contract is created from a won bid (opportunity) in D365.
2. **Sub-jobs and budget**: 3 steps.
   1. Connect the budget: from the won bid, copy a previous contract, upload Excel, or enter by hand.
   2. Split it into sub-jobs. Picking a service fills in the HOD.
   3. Send for approval to the Commercial team. A budget with no signed bid also needs the Head of Finance.
3. **In delivery**: each month the finance team posts actuals from D365, WMS and HCM. HODs update the forecast for the months left. Two alerts watch margin and working capital. If the forecast goes over budget, the HOD requests a budget revision.
4. **Completed**: the contract is closed after the last month and late invoicing.

## Rules
- Keep it simple, like the team's existing Excel month sheet. No levers or suggestions for now.
- Money is shown in AED thousand.
- Revenue comes from the contract value and billing. It is read only in the P&L views. It changes only through "Adjust forecast", with a reason.
- Actual months are read only once posted.
- A forecast month with no manual value defaults to the run rate (average of the posted months).
- Use "Post actuals" and "Completed", not "close".
- Only two alerts: margin below target, and working capital above the approved amount.

## Build order (suggested)
1. Read the prototype and these docs. Map each screen to the components in our setup. Show the plan before building.
2. Mock data: a JSON or TS file shaped like `docs/data-model.md`, with the 4 sample contracts (Harbour Tower Active, Northgate Active, Marina Mall Waiting, City Hospital New).
3. Calculations as plain functions, from `docs/formulas.md`. Check the numbers against the prototype.
4. Site map and Dashboard.
5. Contracts list and Contract form with the stage bar.
6. Sub-jobs and budget card (3 steps).
7. P&L tab: tiles, month strip, month view, full year view, grid, right-side cards, alerts.
8. Adjust forecast side panel, drag-to-change numbers.
9. Billing and cash, Manpower, Approvals, role switcher.

Work one screen at a time. Match the prototype's wording.

## Data
Use sample data only. Do not load real contract, cost or salary figures until the business confirms what can go into the dev environment.

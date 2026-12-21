# Screens and flows

Look and feel: Dynamics 365 model-driven app (left site map, command bar, forms with tabs). See the prototype.

## Site map
- **Dashboard** (home): waiting for you, alerts, six small bar charts with slicers (contract, service, HOD, month) and a Compare switch (Actual, Budget, Difference, Estimate to complete, Forecast), trend line, forecast margin by contract, data sources note.
- **Contracts**: list with views by status.
- **Approvals**: everything waiting for the signed-in user.
- **Alerts**: margin and working capital alerts across contracts.
- **Data sources**: where each number comes from (D365, WMS, HCM).

## Contract form
Header: contract number, client, status, stage bar (Create → Sub-jobs and budget → In delivery → Completed).

### Stage: Sub-jobs and budget (one card, 3 steps)
1. **Connect budget**: from a won bid (pick from list), copy a previous contract, upload Excel, or enter by hand.
2. **Sub-jobs**: add sub-jobs; Service list fills in the HOD; set the revenue share of the contract. Cost a month starts from the connected budget and the team can type its own figure.
3. **Approval**: one click sends it to the first HOD. When they accept, it goes to the next HOD (and last to the Head of Finance with no signed bid). Approver can approve or reject with a reason.

### Stage: In delivery — tabs
- **P&L** (default)
  - Top tiles: Budgeted margin, Forecast margin, Working capital needed, Cash margin.
  - Month strip: one chip per month with its margin: Budget until someone changes the forecast of that month, then Forecast, and Actual once posted. Budget is grey. Forecast and Actual are green or red against the budget. The month's title shows its forecast margin. Click a month to open it.
  - **Month view**: rows = Revenue earned, Manpower (Salaries, Overtime, Medical and leave, Visa and insurance), Subcontractors, Material, Other direct cost, Camps, Transport. Columns = Budget, Forecast, Difference | Whole contract forecast, Against contract budget.
  - **Full year view** (opens first): same rows; Budget, Actual to date, Forecast for months left, Total, Difference.
  - **Every month view**: the Excel-like sheet with Budgeted, and Actual and forecast blocks.
  - Right side: Margin against target card, Margin up to <month>, Cash in <month>.
  - Alerts block, Adjust forecast button, Budget revision block.
  - Command bar: Post <month> actuals (finance team), Complete contract.
- **Billing and cash**: a plan of the cash, no workflow in release 1.
  - **Full year view** (opens first): Cash by month (invoice plan, collected, expenses incurred, net cash, carried over, working capital added, cash at month end, working capital required), then the cash chart. Collected can be typed for the months left.
  - **Month view**: one card per month with its cash at month end, then the month against budget and its working capital.
  - Revenue gap of the last posted month.
- **Manpower**: roles and headcount, budget against deployed.
- **Dashboard**: the six charts for this contract.

## Pain point guide
The light bulb in the top bar opens a short tour for demos: the five pain points from the team call of 21 December 2026. Each step opens the right tab, puts a ring around the place that answers it and says why.

## Editing the forecast
- Forecast months only. Actual months are read only.
- Revenue is read only in the P&L views. It changes only through Adjust forecast, with a reason.
- Cost numbers: click to type, drag left or right to change (Shift ×10, Alt ×0.1), or arrow keys.
- A HOD sees and edits only their own sub-job. Who else can edit is an open question.

## Approvals (Power Automate)
| Request | Path |
|---|---|
| Budget | HOD sends → Commercial team (→ Head of Finance if no signed bid) |
| Budget revision | HOD → Commercial team (→ Head of Finance if above the 3% limit) |

## Monthly cycle
1. Finance team posts actuals for the month (from D365, WMS, HCM).
2. Forecast for the remaining months recalculates (run rate where not set).
3. Alerts update.
4. HODs review and adjust the forecast; request a revision if needed, and plan the working capital in Billing and cash.

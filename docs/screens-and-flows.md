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
2. **Sub-jobs**: add sub-jobs; Service list fills in the HOD; set revenue share and monthly budget per cost line.
3. **Send for approval**: summary and totals; send to Commercial team (plus Head of Finance with no signed bid). Approver can approve or reject with a reason.

### Stage: In delivery — tabs
- **P&L** (default)
  - Top tiles: Budgeted margin, Forecast margin, Working capital needed, Cash margin.
  - Month strip: one chip per month with its margin: Budget until someone changes the forecast of that month, then Forecast, and Actual once posted. Forecast and Actual are green or red against the budget. Click a month to open it.
  - **Month view** (default): rows = Revenue earned, Manpower (Salaries, Overtime, Medical and leave, Visa and insurance), Subcontractors, Material, Other direct cost, Camps, Transport. Columns = Budget, Forecast, Difference | Whole contract forecast, Against contract budget.
  - **Full year view**: same rows; Budget, Actual to date, Forecast for months left, Total, Difference.
  - "See every month in a grid": the Excel-like sheet with Budgeted, Actual and forecast, and Working capital blocks, plus the "After the end" column.
  - Right side: Margin against target card, Margin up to <month>, Cash in <month>.
  - Alerts block, Adjust forecast button, Budget revision block.
  - Command bar: Post <month> actuals (finance team), Complete contract.
- **Billing and cash**: invoices, receivables, WIP, working capital requests.
- **Manpower**: roles, headcount, extra staff requests.
- **Dashboard**: the six charts for this contract.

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
| Working capital | HOD → Head of Operations → Head of Finance (to confirm) |
| Extra staff | HOD → Head of Operations (to confirm) |

## Monthly cycle
1. Finance team posts actuals for the month (from D365, WMS, HCM).
2. Forecast for the remaining months recalculates (run rate where not set).
3. Alerts update.
4. HODs review and adjust the forecast; request revision or working capital if needed.

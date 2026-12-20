# Formulas

All amounts in AED thousand. `n` = contract months. `cl` = months posted (actuals). Month index `m` runs 0 … n-1. A view is one sub-job, or the parent contract (sum of all sub-jobs).

The JavaScript in `reference/pnl-prototype.html` is the reference: functions `pl`, `sheetCalc`, `twoAlerts`, `fcv`, `revRun`.

## 1. Budget
- **Revenue budget a month** (per sub-job) = Contract value ÷ n × Revenue share %
- **Salaries budget a month** = Σ over roles (Headcount × Cost per head)
- **Other cost lines budget a month** = Budget line monthly amount
- **Approved revision** adds to the cost budget: amount ÷ (n − from month), for each month from "from month" on.
- **Total budget cost a month** = Σ cost line budgets + approved revisions
- **Budgeted margin a month** = Revenue budget − Total budget cost

## 2. Actual and forecast (one number per month and line)
For each cost line and month:
- If `m < cl` → posted actual.
- Else if a forecast row exists → that value.
- Else → **run rate** = average of the posted actuals for that line.
  - For salaries, add approved extra staff: + Σ (Number × Cost per head) for requests starting on or before `m`, minus those already in the run rate.
  - With no posted months, the run rate is the budget.

Revenue works the same way: actual if posted, else forecast row, else revenue run rate (average posted revenue; budget if nothing posted).

- **Manpower** = Salaries + Overtime + Medical and leave + Visa and insurance
- **Total cost** = Σ all cost lines
- **Margin a month** = Revenue − Total cost
- **Accumulated margin** = running total of Margin
- **Against budget, accumulated** = Accumulated margin − Accumulated budgeted margin

## 3. Margin against target
- **Budget and target %** = Σ budgeted margin ÷ Σ revenue budget
- **Forecast at completion %** = Σ margin (actual + forecast) ÷ Σ revenue (actual + forecast)
- **Margin to date %** = Accumulated margin at last posted month ÷ revenue earned to date
- **Gap at the end** = Accumulated margin (last month) − Accumulated budgeted margin (last month)

Note: 1,200 revenue and 1,000 cost gives 200 margin = 16.7% margin. 20% is the markup on cost, not the margin.

## 4. Working capital (cash)
- Invoices go out one month after revenue is earned: **Invoiced(m+1) = Revenue(m)**. There is one extra column, "After the end", for the last invoice.
- **Net cash a month** = Invoiced − Total cost
- **Accumulated cash** = running total of Net cash
- **Working capital needed** = − lowest point of Accumulated cash (0 if it never goes below 0). Show the month of the lowest point.
- **Cash margin** = Σ Net cash inside the contract months ÷ Σ revenue
- **Cash margin with late collection** = Accumulated cash including "After the end" ÷ Σ revenue

Billing and cash tab (more detail):
- Invoice sent = month end + Days to invoice. Paid = sent + Days to collect.
- Invoiced to date = Σ revenue of months whose invoice date ≤ today. Collected to date = same with the paid date.
- Receivables = Invoiced to date − Collected to date. WIP = Revenue earned − Invoiced to date.

## 5. Alerts (only two)
**Margin alert** — when Gap at the end < 0.
Text: "You are not hitting your target margin. Forecast margin X% against a target of Y%. Cost drivers that went up: <top 3 drivers with amount over budget>. Reduce them in the coming months."
If no cost driver went up: "Revenue is below plan. Check the billing."
Cost drivers: Manpower, Subcontractors, Material, Other direct cost, Camps, Transport, Department cost. Over = Σ (actual + forecast) − Σ budget.

**Working capital alert** — when Working capital needed > Approved working capital (base + approved requests).
Text: "You need extra working capital. Cash is X short at its lowest point, in <month>. Approved working capital is Y, so you need Z more."

## 6. Budget revision and DOA
- **Over budget** = Σ cost (actual + forecast) − Σ cost budget.
- **Commercial limit** = 3% × total revenue budget (sample value until the DOA is confirmed).
- Over ≤ limit → HOD → Commercial team.
- Over > limit → HOD → Commercial team → Head of Finance.

## 7. Spreading a change
When a value is typed for the parent contract, split it across sub-jobs in proportion to their current values (evenly if all are 0). When a total is typed for "the months left", split it across months in proportion to the current values.

## 8. Adjust forecast panel
Pick a line (or "Manpower (all)"), months from–to, and Reduce by / Increase by an amount (spread evenly over the months) or Set back to budget. Show the margin before and after, then save. Each saved change is logged and can be undone.

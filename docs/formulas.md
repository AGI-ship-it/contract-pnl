# Formulas

All amounts in AED thousand. `n` = contract months. `cl` = months posted (actuals). Month index `m` runs 0 … n-1. A view is one sub-job, or the parent contract (sum of all sub-jobs).

The JavaScript in `reference/pnl-prototype.html` is the reference for everything except cash (section 4): functions `pl`, `sheetCalc`, `twoAlerts`, `fcv`, `revRun`.

## 1. Budget
- **Revenue budget a month** (per sub-job) = Contract value ÷ n × Revenue share %
- **Salaries budget a month** = Σ over roles (Headcount × Cost per head)
- **Other cost lines budget a month** = Budget line monthly amount
- **Cost a month typed for a sub-job** replaces its share of the budget: every line goes up or down in proportion until they add up to it.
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
  - Example: budget 325 a month for 24 months = 7,800. January comes in at 320.5. Months left: 320.5 × 23 = 7,371.5. Full contract: 7,692, so 108 below budget (4.5 × 24).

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

## 4. Billing and cash
Agreed in the team call on 21 December 2026. This section replaces the cash rules of the HTML prototype: no invoice one month later, no days to invoice or days to collect.

- **Invoice plan** = Revenue budget of the month.
- **Collected** = the amount typed for the month. If nothing is typed: the revenue earned in a posted month, the invoice plan in a month left. It comes in at the end of the same month.
- **Expenses incurred** = Total cost (actual, or forecast for the months left).
- **Net cash this month** = Collected − Expenses incurred.
- **Carried over from last month** = Cash at month end of the month before.
- **Working capital added** = Working capital required of the month before.
- **Cash at month end** = Carried over + Working capital added + Net cash this month.
- **Working capital required** = the shortage at month end (0 if there is cash left). It is added in the next month.
- **Working capital needed for the contract** = − lowest point of Net cash added up from the first month. It equals Σ Working capital required.
- **Cash margin** = Net cash of the whole contract ÷ Σ Collected.
- **To collect** = Revenue earned to date − Collected to date.

Collected can be typed for the months left. A total typed for the parent contract is split across sub-jobs by their invoice plan.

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

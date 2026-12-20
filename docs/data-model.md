# Data model

For the prototype: use this as the shape of the mock data. For the real build: these become the Dataverse tables.

Prefix `agfs_` is a placeholder. Use your publisher prefix. Money columns are Currency (AED). "Month" means a month of the contract, stored as a date (first day of the month).

## Contract — `agfs_contract`
| Column | Type | Notes |
|---|---|---|
| Contract number | Text | e.g. TFM-27-0012 |
| Name | Text | |
| Client | Lookup → Account | |
| Won bid | Lookup → Opportunity | Link to the won bid. Open question: opportunity or project? |
| Contract value | Currency | Total revenue for the whole term |
| Start month | Date | |
| Months | Whole number | Term length |
| Days to invoice | Whole number | Days after month end until the invoice is sent |
| Days to collect | Whole number | Days after the invoice until the client pays |
| Approved working capital | Currency | Base amount; approved requests add to it |
| Status | Choice | New, Draft, Waiting, Ready, Active, Completed |
| Stage | Business process flow | Create → Sub-jobs and budget → In delivery → Completed |
| Months posted | Whole number | Number of months with actuals posted |
| Budget source | Choice | Won bid, Copy of contract, Excel upload, By hand |

## Sub-job — `agfs_subjob`
| Column | Type | Notes |
|---|---|---|
| Contract | Lookup → Contract | Parent |
| Code | Text | e.g. 03, shown as TFM-27-0012-03 |
| Service | Choice or lookup | See service list below |
| HOD | Lookup → User | Filled from the service, can be changed |
| Revenue share % | Decimal | Share of the contract value |

Services (sample, to confirm): Soft services (cleaning), MEP maintenance, HVAC maintenance, Pest control, Landscaping, Security, Waste management, Helpers pool.

## Cost line (reference list) — choice `agfs_costline`
| Key | Name | Group | Type |
|---|---|---|---|
| sal | Salaries | Manpower | Direct |
| ot | Overtime | Manpower | Direct |
| med | Medical and leave | Manpower | Direct |
| visa | Visa and insurance | Manpower | Direct |
| sub | Subcontractors | | Direct |
| mat | Material | | Direct |
| oth | Other direct cost | | Direct |
| camp | Camps | | Shared |
| trn | Transport | | Shared |
| dep | Department cost | | Shared |

## Budget line — `agfs_budgetline`
Monthly budget per sub-job and cost line (the same each month in the prototype).
| Column | Type |
|---|---|
| Sub-job | Lookup |
| Cost line | Choice |
| Monthly amount | Currency |
| Budget version | Lookup → Budget version |

## Manpower plan — `agfs_role`
Used to build the salaries budget.
| Column | Type |
|---|---|
| Sub-job | Lookup |
| Role | Text |
| Headcount | Whole number |
| Cost per head a month | Currency |

## Budget version — `agfs_budgetversion`
| Column | Type | Notes |
|---|---|---|
| Contract | Lookup | |
| Version | Whole number | |
| Status | Choice | Draft, Waiting, Approved, Rejected |
| Needs Head of Finance | Yes/No | Yes when there is no signed bid |
| Excel file | File | When loaded from Excel |

## Monthly actual — `agfs_actual`
Posted by the finance team. One row per sub-job, cost line and month. Revenue is a row with cost line = Revenue (or a separate column).
| Column | Type |
|---|---|
| Sub-job | Lookup |
| Month | Date |
| Cost line | Choice (plus Revenue) |
| Amount | Currency |
| Source | Choice: D365, WMS, HCM |

## Forecast line — `agfs_forecast`
Only for months not yet posted. A missing row means "use the run rate".
| Column | Type |
|---|---|
| Sub-job | Lookup |
| Month | Date |
| Cost line | Choice (plus Revenue) |
| Amount | Currency |
| Changed by | Lookup → User |
| Reason | Text (required for revenue) |

## Budget revision request — `agfs_revision`
| Column | Type | Notes |
|---|---|---|
| Sub-job | Lookup | |
| Amount | Currency | |
| From month | Date | Spread evenly over the months left |
| Reason | Text | |
| Status | Choice | Pending, Approved, Rejected |
| Approval steps | Power Automate approval | HOD → Commercial team → Head of Finance (if above limit) |

## Working capital request — `agfs_wcrequest`
| Column | Type |
|---|---|
| Contract | Lookup |
| Amount | Currency |
| Reason | Text |
| Status | Choice: Pending, Approved, Rejected |

## Extra staff request — `agfs_staffrequest`
| Column | Type |
|---|---|
| Sub-job | Lookup |
| Role | Text |
| Number of staff | Whole number |
| Cost per head a month | Currency |
| From month | Date |
| Status | Choice |

## Relationships
Contract 1—N Sub-job, Budget version, Working capital request.
Sub-job 1—N Budget line, Role, Actual, Forecast line, Revision request, Staff request.
Contract N—1 Opportunity (won bid), Account (client).

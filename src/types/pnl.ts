/**
 * Shapes from docs/data-model.md, one interface per future Dataverse table.
 * Money is in AED thousand. A Month is the first day of the month, e.g. "2027-01-01".
 */
export type Month = string;

export type RoleKey = 'commercial' | 'hodSoft' | 'hodMep' | 'hodHvac' | 'headOps' | 'finance' | 'headFinance';
export type HodKey = Extract<RoleKey, `hod${string}`>;

export type ContractStatus = 'New' | 'Draft' | 'Waiting' | 'Ready' | 'Active' | 'Completed';
export type ContractType = 'Total FM' | 'Single service';
export type BudgetSource = 'Won bid' | 'Copy of contract' | 'Excel upload' | 'By hand';

export interface Contract {
  /** Contract number, e.g. TFM-27-0012. Also the record id in this prototype. */
  id: string;
  name: string;
  client: string;
  type: ContractType;
  /** Opportunity number of the won bid */
  wonBid?: string;
  value: number;
  startMonth: Month;
  months: number;
  daysToInvoice: number;
  daysToCollect: number;
  /** Base amount. Approved requests add to it. */
  approvedWorkingCapital: number;
  status: ContractStatus;
  monthsPosted: number;
  budgetSource?: BudgetSource;
  owner: string;
}

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface SubJob {
  /** e.g. TFM-27-0012-03 */
  id: string;
  contractId: string;
  code: string;
  service: string;
  hod: HodKey;
  /** Share of the contract value, in % */
  revenueShare: number;
  /** The HOD's answer on their share of the budget */
  approval: 'Draft' | 'Waiting' | 'Approved' | 'Rejected';
  rejectReason?: string;
}

export type CostLineKey = 'sal' | 'ot' | 'med' | 'visa' | 'sub' | 'mat' | 'oth' | 'camp' | 'trn' | 'dep';
/** A cost line, or revenue */
export type LineKey = CostLineKey | 'rev';

export interface BudgetVersion {
  id: string;
  contractId: string;
  version: number;
  status: 'Draft' | 'Waiting' | 'Approved' | 'Rejected';
  needsHeadOfFinance: boolean;
  excelFile?: string;
}

/** The same amount every month. Salaries have no row: they come from the manpower plan. */
export interface BudgetLine {
  subJobId: string;
  costLine: Exclude<CostLineKey, 'sal'>;
  monthlyAmount: number;
  budgetVersionId: string;
}

export interface ManpowerRole {
  subJobId: string;
  role: string;
  headcount: number;
  costPerHead: number;
}

export interface MonthlyActual {
  subJobId: string;
  month: Month;
  line: LineKey;
  amount: number;
  source: 'D365' | 'WMS' | 'HCM';
}

/** Heads on site, from WMS. Not in docs/data-model.md yet: the Manpower tab needs it. */
export interface DeployedHeadcount {
  subJobId: string;
  month: Month;
  role: string;
  headcount: number;
}

/** Months not yet posted. No row means "use the run rate". */
export interface ForecastLine {
  subJobId: string;
  month: Month;
  line: LineKey;
  amount: number;
  changedBy: RoleKey;
  reason?: string;
}

export interface ApprovalStep {
  role: RoleKey;
  status: ApprovalStatus;
}

interface Request {
  id: string;
  status: ApprovalStatus;
  steps: ApprovalStep[];
}

export interface RevisionRequest extends Request {
  subJobId: string;
  amount: number;
  /** Spread evenly from this month to the end */
  fromMonth: Month;
  reason: string;
}

export interface WorkingCapitalRequest extends Request {
  contractId: string;
  amount: number;
  reason: string;
}

export interface StaffRequest extends Request {
  subJobId: string;
  role: string;
  headcount: number;
  costPerHead: number;
  fromMonth: Month;
}

/** A won opportunity in D365, with its signed costing sheet */
export interface WonBid {
  id: string;
  name: string;
  client: string;
  type: ContractType;
  startMonth: Month;
  months: number;
  value: number;
  wonOn: string;
  file: string;
  roles: Omit<ManpowerRole, 'subJobId'>[];
  costs: Record<Exclude<CostLineKey, 'sal'>, number>;
}

/** Everything the prototype keeps: one array per table. */
export interface PnlData {
  contracts: Contract[];
  subJobs: SubJob[];
  budgetVersions: BudgetVersion[];
  budgetLines: BudgetLine[];
  manpower: ManpowerRole[];
  actuals: MonthlyActual[];
  headcounts: DeployedHeadcount[];
  forecast: ForecastLine[];
  revisions: RevisionRequest[];
  workingCapital: WorkingCapitalRequest[];
  staff: StaffRequest[];
  wonBids: WonBid[];
}

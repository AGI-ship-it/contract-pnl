/** The short form the sample contracts are written in. */
import type { ActivityType } from '../types/activity.ts';
import type { Contract, HodKey, SubJob, WonBid } from '../types/pnl.ts';

export type Costs = WonBid['costs'];
export type Roles = [role: string, headcount: number, costPerHead: number][];
export interface SeedJob { code: string; service: string; hod: HodKey; share: number; approval: SubJob['approval']; costs?: Costs; roles?: Roles }
export interface Seed { contract: Contract; posted: number; jobs: SeedJob[]; log: [date: string, who: string, text: string, type: ActivityType][] }

export const DEFAULTS = { startMonth: '2027-01-01', months: 12, daysToInvoice: 10, daysToCollect: 60, approvedWorkingCapital: 1000, monthsPosted: 0, invoicing: 'Monthly, equal' as const, owner: 'Commercial team' };

export const rolesOf = (roles: Roles) => roles.map(([role, headcount, costPerHead]) => ({ role, headcount, costPerHead }));

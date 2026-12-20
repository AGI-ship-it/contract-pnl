/** One entry in a contract's log. */
export type ActivityType = 'Created' | 'Stage' | 'Sent' | 'Approved' | 'Rejected' | 'Actuals' | 'Request' | 'Note';

export interface Activity {
  id: string;
  /** The contract this belongs to */
  recordId: string;
  type: ActivityType;
  actor: string;
  /** ISO date, or date and time */
  timestamp: string;
  summary: string;
}

/** One entry in a contract's log. */
export type ActivityType = 'Outlook Email' | 'Teams Call' | 'Teams Message' | 'SharePoint Doc' | 'Note';

export interface Activity {
  id: string;
  /** The contract this belongs to */
  recordId: string;
  type: ActivityType;
  actor: string;
  timestamp: string;
  summary: string;
}

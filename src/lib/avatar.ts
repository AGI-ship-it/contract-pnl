import { ds } from '../design/colors';

/** Light avatar tints with dark text: the same tone for a name everywhere (Leads table, lead page, sidebar, people). */
const AVATAR_TONES = [
  { background: ds.purple100, color: ds.purple800 },
  { background: ds.teal50, color: ds.teal800 },
  { background: ds.orange50, color: ds.orange800 },
  { background: ds.magenta50, color: ds.magenta800 },
  { background: ds.green50, color: ds.green800 },
];

/** A tone picked from the name, so a client or person always gets the same one. */
export const avatarTone = (seed: string) => AVATAR_TONES[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_TONES.length];

/** One initial, ignoring company suffixes and punctuation: "Al Ghurair Properties LLC" → "A". */
export const clientInitials = (name: string) =>
  (name.replace(/\b(LLC|Ltd\.?|Inc\.?)\b/g, '').replace(/[^\p{L}\s]/gu, ' ').trim()[0] ?? '?').toUpperCase();

/** One initial for a person: "Omar Al Falasi" → "O". */
export const personInitial = (name: string) => (name.trim()[0] ?? '?').toUpperCase();

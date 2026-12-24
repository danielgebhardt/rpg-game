/** A row of a story menu: its text and, set apart on the right, a tag in a colour of its own. */
export interface Choice {
  label: string;
  right?: string;
  rightColor?: number;
  /** nothing to pick, only to read */
  disabled?: boolean;
  /** ... and shown like any other row all the same */
  plain?: boolean;
  /** one tap picks it, also in a list whose rows are read first */
  once?: boolean;
}

/** More about a story menu. */
export interface ChoiceOpts {
  /** the row the cursor starts on */
  start?: number;
  /** what a row is about, read before it is picked: the text, and small print */
  info?: (i: number) => [text: string, facts?: string];
  /** what picking a row does ("Take it"), or '' */
  action?: (i: number) => string;
}

/** Where a notice on a bounty board stands, each in its own colour so it never reads as part of the name. */
const TAGS = { New: 0x7cf08a, Hunting: 0x7ac8ff, Taken: 0x7ac8ff, 'Claim!': 0xffd860, Done: 0x8890b0 } as const;

export const notice = (name: string, tag: keyof typeof TAGS): Choice => ({ label: name, right: tag, rightColor: TAGS[tag] });

/** A row of a story menu: its text and, set apart on the right, a tag in a colour of its own. */
export interface Choice {
  label: string;
  right?: string;
  rightColor?: number;
}

/** Where a notice on a bounty board stands, each in its own colour so it never reads as part of the name. */
const TAGS = { New: 0x7cf08a, Hunting: 0x7ac8ff, Taken: 0x7ac8ff, 'Claim!': 0xffd860, Done: 0x8890b0 } as const;

export const notice = (name: string, tag: keyof typeof TAGS): Choice => ({ label: name, right: tag, rightColor: TAGS[tag] });

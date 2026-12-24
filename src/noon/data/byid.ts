/** A list as a lookup by id. An id used twice would quietly replace the first one, so that is an error. */
export function byId<T extends { id: string }>(list: T[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const x of list) {
    if (x.id in out) throw new Error(`"${x.id}" is defined twice`);
    out[x.id] = x;
  }
  return out;
}

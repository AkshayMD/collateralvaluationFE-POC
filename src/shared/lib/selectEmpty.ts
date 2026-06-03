/** Radix Select works poorly with `value=""`; map app state "" to this token. */
export const SELECT_EMPTY = '__vtrack_empty__';

export function toSelectValue(value: string): string {
  return value === '' ? SELECT_EMPTY : value;
}

export function fromSelectValue(value: string): string {
  return value === SELECT_EMPTY ? '' : value;
}

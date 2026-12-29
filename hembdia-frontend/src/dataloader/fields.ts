export type Values = Record<string, string>;

interface BaseField {
  name: string;
  label: string;
  help?: string;
  optional?: boolean;
  /** The field is hidden, and its value dropped, unless this returns true. */
  showIf?: (values: Values) => boolean;
}

export interface Option {
  value: string;
  label: string;
}

export type Field = BaseField &
  (
    | { kind: 'number'; unit?: string; min: number; max: number; whole?: boolean }
    | { kind: 'choice'; options: readonly Option[] }
    /** Several answers, stored in one value and separated by commas. */
    | { kind: 'multi'; options: readonly Option[] }
    | { kind: 'date' | 'datetime' }
    | { kind: 'text'; multiline?: boolean }
  );

export interface FieldGroup {
  title: string;
  fields: readonly Field[];
}

/** The chosen answers of a "multi" field. */
export const splitMulti = (value?: string): string[] => (value ? value.split(',') : []);

export type Errors = Record<string, string>;

const kisumuTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Africa/Nairobi',
  dateStyle: 'short',
  timeStyle: 'short',
});

/** The time in Kisumu as YYYY-MM-DDTHH:mm, wherever the computer is. */
export function kisumuNow(): string {
  return kisumuTime.format(new Date()).replace(' ', 'T');
}

export function visibleFields(groups: readonly FieldGroup[], values: Values): Field[] {
  return groups.flatMap(({ fields }) => fields).filter(({ showIf }) => !showIf || showIf(values));
}

/** Trims values, and drops empty ones and those of hidden fields. */
export function cleanValues(groups: readonly FieldGroup[], values: Values): Values {
  const entries = visibleFields(groups, values)
    .map(({ name }) => [name, (values[name] ?? '').trim()] as const)
    .filter(([, value]) => value !== '');
  return Object.fromEntries(entries);
}

function checkNumber(field: Field & { kind: 'number' }, value: string): string | undefined {
  if (field.whole && !/^\d+$/.test(value)) return 'Enter a whole number, such as 3.';
  if (!/^\d+(\.\d+)?$/.test(value)) return 'Enter a number, such as 12.5.';
  const number = Number(value);
  if (number < field.min || number > field.max) {
    return `Must be between ${field.min} and ${field.max}${field.unit ? ` ${field.unit}` : ''}.`;
  }
  return undefined;
}

function checkDate(kind: 'date' | 'datetime', value: string): string | undefined {
  const pattern = kind === 'date' ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
  const time = Date.parse(kind === 'date' ? value : `${value}Z`);
  // Checking the round trip rejects dates that do not exist, such as 30 February.
  if (
    !pattern.test(value) ||
    Number.isNaN(time) ||
    !new Date(time).toISOString().startsWith(value)
  ) {
    return kind === 'date' ? 'Enter a real date.' : 'Enter a real date and time.';
  }
  if (value > kisumuNow().slice(0, value.length)) return 'This is in the future.';
  return undefined;
}

function checkField(field: Field, value: string, skippable: boolean): string | undefined {
  if (!value) {
    if (field.optional || skippable) return undefined;
    if (field.kind === 'multi') return 'Choose at least one option.';
    return field.kind === 'choice' ? 'Choose an option.' : 'Enter a value.';
  }
  switch (field.kind) {
    case 'number':
      return checkNumber(field, value);
    case 'date':
    case 'datetime':
      return checkDate(field.kind, value);
    case 'choice':
      return field.options.some((option) => option.value === value)
        ? undefined
        : 'Choose one of the options.';
    case 'multi':
      return splitMulti(value).every((item) => field.options.some((o) => o.value === item))
        ? undefined
        : 'Choose only from the options.';
    case 'text':
      return undefined;
  }
}

/** Checks each visible field on its own. An empty result means there are no problems. */
export function checkFields(
  groups: readonly FieldGroup[],
  values: Values,
  skippable = false,
): Errors {
  const errors: Errors = {};
  for (const field of visibleFields(groups, values)) {
    const problem = checkField(field, (values[field.name] ?? '').trim(), skippable);
    if (problem) errors[field.name] = problem;
  }
  return errors;
}

/** Hours between two YYYY-MM-DDTHH:mm values, or null if either is missing or malformed. */
export function hoursBetween(from?: string, to?: string): number | null {
  if (!from || !to) return null;
  const hours = (Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 3_600_000;
  return Number.isNaN(hours) ? null : hours;
}

import type { Field, Option, Values } from '../fields';

/*
 * Short helpers for writing long paper forms as data. An answer's stored value is made from
 * its label, so "Don't know" is stored as "dont-know".
 */

type ShowIf = (values: Values) => boolean;

const toValue = (label: string) =>
  label
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const list = (...labels: string[]): Option[] =>
  labels.map((label) => ({ value: toValue(label), label }));

export const yesNo = list('Yes', 'No');
export const yesNoDeclined = list('Yes', 'No', 'Declined');
export const yesNoUnknown = list('Yes', 'No', "Don't know", 'Declined');

export const choice = (
  name: string,
  label: string,
  options: readonly Option[] = yesNo,
  showIf?: ShowIf,
): Field => ({ kind: 'choice', name, label, options, ...(showIf && { showIf }) });

export const multi = (
  name: string,
  label: string,
  options: readonly Option[],
  showIf?: ShowIf,
): Field => ({ kind: 'multi', name, label, options, ...(showIf && { showIf }) });

export const text = (name: string, label: string, showIf?: ShowIf): Field => ({
  kind: 'text',
  name,
  label,
  help: 'Do not enter names.',
  ...(showIf && { showIf }),
});

export const notes = (name: string, label: string): Field => ({
  kind: 'text',
  name,
  label,
  help: 'Do not enter names or contact details.',
  multiline: true,
  optional: true,
});

export const date = (name: string, label: string, showIf?: ShowIf): Field => ({
  kind: 'date',
  name,
  label,
  ...(showIf && { showIf }),
});

export const count = (
  name: string,
  label: string,
  max: number,
  showIf?: ShowIf,
  unit?: string,
): Field => ({
  kind: 'number',
  name,
  label,
  min: 0,
  max,
  whole: true,
  ...(unit && { unit }),
  ...(showIf && { showIf }),
});

export const measure = (
  name: string,
  label: string,
  unit: string,
  min: number,
  max: number,
): Field => ({ kind: 'number', name, label, unit, min, max });

/** Shows a question only after a certain answer to an earlier one. */
export const when =
  (name: string, answer = 'yes'): ShowIf =>
  (values) =>
    (values[name] ?? '').split(',').includes(answer);

export const both =
  (...conditions: ShowIf[]): ShowIf =>
  (values) =>
    conditions.every((condition) => condition(values));

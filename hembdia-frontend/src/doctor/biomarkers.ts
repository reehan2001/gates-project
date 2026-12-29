import {
  checkFields,
  type Errors,
  type Field,
  type FieldGroup,
  type Values,
} from '../dataloader/fields';

/*
 * The Chicago tests named in the protocol. It gives no units, so none are shown. The Chicago lab
 * must confirm the units, the limits and the column names of its file.
 */

const result = (name: string, label: string): Field => ({
  kind: 'number',
  name,
  label,
  min: 0,
  max: 1_000_000_000,
});

export const biomarkerGroups: readonly FieldGroup[] = [
  {
    title: 'Inflammation',
    fields: [result('il6', 'IL-6'), result('il8', 'IL-8'), result('tnfAlpha', 'TNF-alpha')],
  },
  {
    title: 'Blood vessel growth',
    fields: [
      result('vegf', 'VEGF'),
      result('ang1', 'Angiopoietin-1'),
      result('ang2', 'Angiopoietin-2'),
    ],
  },
  {
    title: 'Tissue breakdown',
    fields: [result('mmp2', 'MMP-2'), result('mmp9', 'MMP-9')],
  },
  {
    title: 'Vessel lining activation',
    fields: [result('icam1', 'ICAM-1'), result('vcam1', 'VCAM-1')],
  },
  {
    title: 'Cells: epithelial and stromal',
    fields: [result('epcam', 'EpCAM'), result('cd9', 'CD9'), result('cd10', 'CD10')],
  },
  {
    title: 'Cells: immune',
    fields: ['CD45', 'CD56', 'CD68', 'CD163', 'CD3', 'CD4', 'CD8'].map((label) =>
      result(label.toLowerCase(), label),
    ),
  },
  {
    title: 'Cells: vessel lining and platelets',
    fields: [
      result('cd31', 'CD31'),
      result('vegfr2', 'VEGFR2'),
      result('cd62p', 'CD62P'),
      result('pac1', 'PAC-1'),
      result('cd41', 'CD41'),
    ],
  },
];

export const biomarkerFields = biomarkerGroups.flatMap(({ fields }) => fields);

/** Blank results are allowed, but not a form with no results at all. */
export function checkBiomarkers(values: Values): Errors {
  if (!biomarkerFields.some(({ name }) => values[name]))
    return { il6: 'Enter at least one result.' };
  return checkFields(biomarkerGroups, values, true);
}

/** The labels of saved results that would be changed or removed. Adding new ones is not a change. */
export function getChangedResults(before: Values = {}, after: Values): string[] {
  return biomarkerFields
    .filter(({ name }) => before[name] && before[name] !== (after[name] ?? ''))
    .map(({ label }) => label);
}

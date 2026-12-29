import { examGroups } from './crf/exam';
import { getIneligibleReasons, screeningGroups } from './crf/screening';
import { getReferrals, surveyGroups } from './crf/survey';
import {
  checkFields,
  hoursBetween,
  type Errors,
  type Field,
  type FieldGroup,
  type Values,
} from './fields';

/*
 * The limits below only catch impossible values, such as a wrong unit. They are not normal
 * ranges. The Kisumu lab and the study gynaecologist must confirm the units and limits.
 */

export type FormKey =
  'screening' | 'survey' | 'exam' | 'ultrasound' | 'diary' | 'kisumuLabs' | 'cupVolume';

export interface SectionForm {
  groups: readonly FieldGroup[];
  hasImages?: boolean;
  /** True when participants may refuse any question, so blanks are allowed. */
  skippable?: boolean;
  /** Checks that compare fields. The diary is passed in because cup timing depends on it. */
  compare?: (values: Values, diary: Values) => { errors?: Errors; warnings?: string[] };
}

const yesNo = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const;
const yesNoNoAnswer = [...yesNo, { value: 'noAnswer', label: 'No answer' }] as const;
const yesNoUnsure = [...yesNo, { value: 'unsure', label: 'Unsure' }] as const;

const NO_NAMES = 'Do not enter names or contact details.';

type NumberSpec = [name: string, label: string, unit: string, min: number, max: number];

/** A lab panel that starts by asking if it was done, so a gap is never read as normal. */
function panel(title: string, done: string, tests: readonly NumberSpec[]): FieldGroup {
  return {
    title,
    fields: [
      { kind: 'choice', name: done, label: 'Was this test done?', options: yesNo },
      ...tests.map(([name, label, unit, min, max]): Field => ({
        kind: 'number',
        name,
        label,
        unit,
        min,
        max,
        showIf: (values) => values[done] === 'yes',
      })),
    ],
  };
}

const whiteCells = ['neutrophils', 'lymphocytes', 'monocytes', 'eosinophils', 'basophils'];

const kisumuLabs: SectionForm = {
  groups: [
    {
      title: 'Blood sample',
      fields: [{ kind: 'date', name: 'collectedOn', label: 'Date collected' }],
    },
    panel('Complete blood count', 'cbcDone', [
      ['haemoglobin', 'Haemoglobin', 'g/dL', 2, 25],
      ['haematocrit', 'Haematocrit', '%', 5, 75],
      ['mcv', 'Mean corpuscular volume (MCV)', 'fL', 40, 150],
      ['platelets', 'Platelets', '×10⁹/L', 1, 2000],
      ['whiteCells', 'White blood cells', '×10⁹/L', 0.1, 200],
      ['neutrophils', 'Neutrophils', '%', 0, 100],
      ['lymphocytes', 'Lymphocytes', '%', 0, 100],
      ['monocytes', 'Monocytes', '%', 0, 100],
      ['eosinophils', 'Eosinophils', '%', 0, 100],
      ['basophils', 'Basophils', '%', 0, 100],
    ]),
    panel('Metabolic panel', 'cmpDone', [
      ['sodium', 'Sodium', 'mmol/L', 100, 180],
      ['potassium', 'Potassium', 'mmol/L', 1.5, 10],
      ['chloride', 'Chloride', 'mmol/L', 60, 140],
      ['creatinine', 'Creatinine', 'µmol/L', 10, 2000],
      ['bun', 'Blood urea nitrogen (BUN)', 'mmol/L', 0.5, 80],
      ['alt', 'ALT', 'U/L', 1, 10000],
      ['ast', 'AST', 'U/L', 1, 10000],
    ]),
    panel('Clotting', 'clottingDone', [
      ['pt', 'Prothrombin time (PT)', 'seconds', 5, 200],
      ['inr', 'INR', 'ratio', 0.5, 20],
    ]),
    panel('Iron studies', 'ironDone', [
      ['ferritin', 'Ferritin', 'ng/mL', 0.5, 10000],
      ['tibc', 'Total iron binding capacity (TIBC)', 'µmol/L', 10, 150],
      ['transferrinSaturation', 'Transferrin saturation', '%', 0, 100],
    ]),
    panel('Thyroid', 'thyroidDone', [
      ['tsh', 'Thyroid-stimulating hormone (TSH)', 'mIU/L', 0.001, 200],
    ]),
    panel('Von Willebrand factor', 'vwfDone', [
      ['vwfAntigen', 'vWF antigen', 'IU/dL', 0, 600],
      ['vwfActivity', 'vWF activity', 'IU/dL', 0, 600],
    ]),
  ],
  compare: (values) => {
    const cells = whiteCells.map((name) => values[name]);
    if (values.cbcDone !== 'yes' || cells.some((cell) => !cell)) return {};
    const total = cells.reduce((sum, cell) => sum + Number(cell), 0);
    if (Number.isNaN(total) || Math.abs(total - 100) <= 2) return {};
    return {
      errors: {
        neutrophils: `The five white cell percentages should total about 100. They total ${Number(total.toFixed(1))}.`,
      },
    };
  },
};

const ultrasound: SectionForm = {
  hasImages: true,
  groups: [
    {
      title: 'Scan',
      fields: [
        { kind: 'date', name: 'scanDate', label: 'Date of scan' },
        {
          kind: 'choice',
          name: 'scanType',
          label: 'Type of scan',
          options: [
            { value: 'transvaginal', label: 'Transvaginal' },
            { value: 'transabdominal', label: 'Transabdominal' },
          ],
        },
      ],
    },
    {
      title: "Sonographer's findings",
      fields: [
        {
          kind: 'number',
          name: 'endometrialThickness',
          label: 'Endometrial thickness',
          unit: 'mm',
          min: 0.5,
          max: 60,
        },
        { kind: 'choice', name: 'fibroids', label: 'Fibroids seen?', options: yesNoUnsure },
        {
          kind: 'number',
          name: 'fibroidCount',
          label: 'Number of fibroids',
          min: 1,
          max: 50,
          whole: true,
          showIf: ({ fibroids }) => fibroids === 'yes',
        },
        {
          kind: 'number',
          name: 'largestFibroid',
          label: 'Largest fibroid',
          unit: 'mm',
          min: 1,
          max: 300,
          showIf: ({ fibroids }) => fibroids === 'yes',
        },
        {
          kind: 'choice',
          name: 'adenomyosis',
          label: 'Signs of adenomyosis?',
          options: yesNoUnsure,
        },
        {
          kind: 'text',
          name: 'otherFindings',
          label: 'Other findings',
          help: NO_NAMES,
          multiline: true,
          optional: true,
        },
      ],
    },
  ],
};

const diary: SectionForm = {
  groups: [
    {
      title: 'Cup use',
      fields: [
        {
          kind: 'number',
          name: 'periodDay',
          label: 'Day of period',
          min: 1,
          max: 31,
          whole: true,
        },
        { kind: 'datetime', name: 'cupIn', label: 'Cup put in' },
        { kind: 'datetime', name: 'cupOut', label: 'Cup taken out' },
        { kind: 'choice', name: 'leaked', label: 'Did the cup leak or overflow?', options: yesNo },
      ],
    },
    {
      title: 'Last 24 hours',
      fields: [
        {
          kind: 'choice',
          name: 'insertedAnything',
          label: 'Put anything inside the vagina?',
          options: yesNoNoAnswer,
        },
        { kind: 'choice', name: 'vaginalSex', label: 'Vaginal sex?', options: yesNoNoAnswer },
      ],
    },
    {
      title: 'Symptoms and medicine',
      fields: [
        {
          kind: 'choice',
          name: 'pain',
          label: 'Cramping or pain',
          options: [
            { value: 'none', label: 'None' },
            { value: 'little', label: 'A little' },
            { value: 'lot', label: 'A lot' },
          ],
        },
        {
          kind: 'choice',
          name: 'medicine',
          label: 'Any medicine in the last 2 days?',
          options: yesNo,
        },
        {
          kind: 'text',
          name: 'medicineName',
          label: 'Which medicine?',
          showIf: ({ medicine }) => medicine === 'yes',
        },
        {
          kind: 'text',
          name: 'comments',
          label: 'Anything else she wrote',
          help: NO_NAMES,
          multiline: true,
          optional: true,
        },
      ],
    },
  ],
  compare: ({ cupIn, cupOut }) => {
    const hours = hoursBetween(cupIn, cupOut);
    if (hours === null) return {};
    if (hours <= 0) return { errors: { cupOut: 'Must be after the cup was put in.' } };
    if (hours > 24) {
      return { errors: { cupOut: 'This is more than 24 hours after the cup was put in.' } };
    }
    if (hours >= 4 && hours <= 8) return {};
    return {
      warnings: [
        `The cup was worn for ${Number(hours.toFixed(1))} hours. The protocol plans 4 to 8 hours.`,
      ],
    };
  },
};

const cupVolume: SectionForm = {
  groups: [
    {
      title: 'Sample received',
      fields: [
        { kind: 'datetime', name: 'receivedAt', label: 'Received in the lab' },
        {
          kind: 'number',
          name: 'temperature',
          label: 'Temperature on arrival',
          unit: '°C',
          min: 0,
          max: 45,
        },
      ],
    },
    {
      title: 'Measurements',
      fields: [
        { kind: 'number', name: 'volume', label: 'Volume', unit: 'mL', min: 0, max: 100 },
        { kind: 'number', name: 'mass', label: 'Mass', unit: 'g', min: 0, max: 120 },
        { kind: 'choice', name: 'clots', label: 'Clots seen?', options: yesNo },
        {
          kind: 'choice',
          name: 'spilled',
          label: 'Was any of the sample spilled?',
          options: yesNo,
        },
        {
          kind: 'text',
          name: 'sampleNotes',
          label: 'Notes on sample quality',
          help: NO_NAMES,
          multiline: true,
          optional: true,
        },
      ],
    },
  ],
  compare: ({ receivedAt, volume, mass }, { cupOut }) => {
    const warnings: string[] = [];
    const hours = hoursBetween(cupOut, receivedAt);
    if (hours !== null && hours < 0) {
      return { errors: { receivedAt: 'This is before the cup was taken out, in the diary.' } };
    }
    if (hours !== null && hours > 4) {
      warnings.push(
        `The sample arrived ${Number(hours.toFixed(1))} hours after the cup was taken out. The protocol allows 4 hours.`,
      );
    }
    const density = Number(mass) / Number(volume);
    if (mass && Number(volume) > 0 && (density < 0.8 || density > 1.3)) {
      warnings.push('The volume and mass do not match well. Check both against the lab sheet.');
    }
    return { warnings };
  },
};

const screening: SectionForm = {
  groups: screeningGroups,
  compare: (values) => ({ warnings: getIneligibleReasons(values) }),
};

const survey: SectionForm = {
  groups: surveyGroups,
  skippable: true,
  compare: (values) => ({ warnings: getReferrals(values) }),
};

const exam: SectionForm = { groups: examGroups };

export const forms: Record<FormKey, SectionForm> = {
  screening,
  survey,
  exam,
  ultrasound,
  diary,
  kisumuLabs,
  cupVolume,
};

/** Every check for a form: each field, then the comparisons between fields. */
export function checkForm(
  form: SectionForm,
  values: Values,
  diaryValues: Values = {},
): { errors: Errors; warnings: string[] } {
  const own = checkFields(form.groups, values, form.skippable);
  const compared = form.compare?.(values, diaryValues) ?? {};
  return { errors: { ...compared.errors, ...own }, warnings: compared.warnings ?? [] };
}

export function fieldLabel(form: SectionForm, name: string): string | undefined {
  const field = form.groups.flatMap(({ fields }) => fields).find((item) => item.name === name);
  return field?.label.replace(/\?$/, '');
}

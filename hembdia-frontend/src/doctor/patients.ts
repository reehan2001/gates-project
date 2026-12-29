import {
  hoursBetween,
  splitMulti,
  type Field,
  type FieldGroup,
  type Values,
} from '../dataloader/fields';
import { forms } from '../dataloader/forms';
import {
  formatDate,
  formatTypedTime,
  type ParticipantRecord,
  type SectionKey,
} from '../dataloader/records';
import { diagnosisGroups } from './diagnosisForm';

export interface Diagnosis {
  saved: 'draft' | 'complete';
  values: Values;
  /** ISO date and time. */
  at: string;
  by: string;
}

export interface Comment {
  id: string;
  /** ISO date and time. */
  at: string;
  by: string;
  text: string;
  /** The form it is about. Empty means the whole record. */
  section?: SectionKey;
  /** True when the Data Loader was asked to correct the record. */
  needsCorrection: boolean;
  /** What the Data Loader answered. */
  reply?: string;
}

export interface Biomarkers {
  values: Values;
  /** ISO date and time. */
  at: string;
  by: string;
}

export interface AiResult {
  result: 'hmb' | 'normal-bleeding';
  /** From 0 to 100. */
  confidence: number;
  reasons: string[];
  model: string;
}

export interface AiAnswer {
  agrees: boolean;
  reason?: string;
}

/** A participant's record as the doctor sees it. */
export interface PatientRecord extends ParticipantRecord {
  diagnosis?: Diagnosis;
  /** Newest first. */
  comments: Comment[];
  /** The backend must send this only to doctors who may see the Chicago lab results. */
  biomarkers?: Biomarkers;
  /**
   * The backend must send this only after the diagnosis is complete. The model is tested against
   * the doctor's diagnosis, so seeing the AI first would spoil the comparison.
   */
  aiResult?: AiResult;
  aiAnswer?: AiAnswer;
}

export const PATIENT_STATUSES = ['toReview', 'withDataLoader', 'diagnosed'] as const;

export type PatientStatus = (typeof PATIENT_STATUSES)[number];

export const patientStatusLabels: Record<PatientStatus, string> = {
  toReview: 'To review',
  withDataLoader: 'With Data Loader',
  diagnosed: 'Diagnosed',
};

export function isPatientStatus(value: unknown): value is PatientStatus {
  return PATIENT_STATUSES.some((status) => status === value);
}

export function getPatientStatus(patient: PatientRecord): PatientStatus {
  if (patient.submission === 'returned') return 'withDataLoader';
  return patient.diagnosis?.saved === 'complete' ? 'diagnosed' : 'toReview';
}

/** One line about what the doctor should do, or what was decided. */
export function getPatientNote(patient: PatientRecord): string {
  switch (getPatientStatus(patient)) {
    case 'withDataLoader':
      return 'Waiting for a correction';
    case 'diagnosed':
      return getDiagnosisText(patient);
    case 'toReview':
      if (patient.diagnosis) return 'Finish the diagnosis';
      return patient.comments.some(({ reply }) => reply)
        ? 'Corrected, ready to review again'
        : 'Review and add a diagnosis';
  }
}

/** Such as "HMB: Fibroids, Adenomyosis". */
export function getDiagnosisText({ diagnosis }: PatientRecord): string {
  const values = diagnosis?.values ?? {};
  const result = answerFrom(diagnosisGroups, values, 'hmb') ?? 'No result';
  const causes = values.hmb === 'hmb' && answerFrom(diagnosisGroups, values, 'causes');
  return causes ? `${result}: ${causes}` : result;
}

/** An answer in words, such as "8.5 mm", or undefined when it is blank. */
export function answerText(field: Field, value = ''): string | undefined {
  if (!value) return undefined;
  switch (field.kind) {
    case 'choice':
    case 'multi':
      return splitMulti(value)
        .map((item) => field.options.find((option) => option.value === item)?.label ?? item)
        .join(', ');
    case 'number':
      return field.unit && field.unit !== 'ratio' ? `${value} ${field.unit}` : value;
    case 'date':
      return formatDate(value);
    case 'datetime':
      return formatTypedTime(value);
    case 'text':
      return value;
  }
}

function answerFrom(groups: readonly FieldGroup[], values: Values, name: string) {
  const field = groups.flatMap(({ fields }) => fields).find((item) => item.name === name);
  return field && answerText(field, values[name]);
}

export interface Fact {
  label: string;
  value?: string;
}

export interface FactGroup {
  title: string;
  facts: Fact[];
}

function getAge({ visitDate, birthMonth, birthYear }: Values): string | undefined {
  if (!visitDate || !birthMonth || !birthYear) return undefined;
  const [year = 0, month = 0] = visitDate.split('-').map(Number);
  // Only the month of birth is known, so she counts as a year older from the start of it.
  return `${year - Number(birthYear) - (month < Number(birthMonth) ? 1 : 0)} years`;
}

function getBmi({ weight, height }: Values): string | undefined {
  if (!weight || !height) return undefined;
  return `${(Number(weight) / (Number(height) / 100) ** 2).toFixed(1)} kg/m²`;
}

/**
 * The answers that matter most for an HMB diagnosis. Nothing is marked high or low, because the
 * Kisumu lab has not given its normal ranges yet.
 */
export function getKeyFacts({ sections }: ParticipantRecord): FactGroup[] {
  const valuesOf = (key: SectionKey) => sections[key].values ?? {};
  const get = (key: SectionKey, label: string, name: string, done?: string): Fact => ({
    label,
    value:
      done && valuesOf(key)[done] === 'no'
        ? 'Not done'
        : answerFrom(forms[key].groups, valuesOf(key), name),
  });
  const hours = hoursBetween(valuesOf('diary').cupIn, valuesOf('diary').cupOut);

  return [
    {
      title: 'Bleeding',
      facts: [
        get('survey', 'Days of bleeding', 'bleedingDays'),
        get('survey', 'She says it is', 'flow'),
        get('cupVolume', 'Blood in cup', 'volume'),
        { label: 'Cup worn for', value: hours ? `${Number(hours.toFixed(1))} hours` : undefined },
        get('cupVolume', 'Clots', 'clots'),
        get('diary', 'Cup leaked', 'leaked'),
        get('diary', 'Pain', 'pain'),
      ],
    },
    {
      title: 'Blood tests',
      facts: [
        get('kisumuLabs', 'Haemoglobin', 'haemoglobin', 'cbcDone'),
        get('kisumuLabs', 'MCV', 'mcv', 'cbcDone'),
        get('kisumuLabs', 'Platelets', 'platelets', 'cbcDone'),
        get('kisumuLabs', 'Ferritin', 'ferritin', 'ironDone'),
        get('kisumuLabs', 'PT', 'pt', 'clottingDone'),
        get('kisumuLabs', 'INR', 'inr', 'clottingDone'),
        get('kisumuLabs', 'TSH', 'tsh', 'thyroidDone'),
        get('kisumuLabs', 'vWF activity', 'vwfActivity', 'vwfDone'),
      ],
    },
    {
      title: 'Ultrasound',
      facts: [
        get('ultrasound', 'Endometrial thickness', 'endometrialThickness'),
        get('ultrasound', 'Fibroids', 'fibroids'),
        ...(valuesOf('ultrasound').fibroids === 'yes'
          ? [get('ultrasound', 'Largest fibroid', 'largestFibroid')]
          : []),
        get('ultrasound', 'Adenomyosis', 'adenomyosis'),
        get('ultrasound', 'Other findings', 'otherFindings'),
      ],
    },
    {
      title: 'About her',
      facts: [
        { label: 'Age', value: getAge(valuesOf('screening')) },
        { label: 'BMI', value: getBmi(valuesOf('exam')) },
        get('exam', 'Last period', 'examLastPeriod'),
        get('exam', 'Bleeding between periods', 'bleedingBetween'),
        get('screening', 'Family planning', 'contraception'),
        get('screening', 'Ever pregnant', 'everPregnant'),
        get('exam', 'Daily medicine', 'dailyMedicine'),
      ],
    },
  ];
}

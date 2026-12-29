import { getIneligibleReasons } from './crf/screening';
import type { Values } from './fields';
import { checkForm, fieldLabel, forms, type FormKey } from './forms';

/** The parts of a participant's record, in the order they are collected. */
export const SECTIONS = [
  { key: 'screening', label: 'Screening form' },
  { key: 'survey', label: 'Survey' },
  { key: 'exam', label: 'Medical history and exam' },
  { key: 'ultrasound', label: 'Ultrasound' },
  { key: 'diary', label: 'Menstrual diary' },
  { key: 'kisumuLabs', label: 'Kisumu lab results' },
  { key: 'cupVolume', label: 'Cup volume' },
] as const satisfies readonly { key: FormKey; label: string }[];

export type SectionKey = FormKey;

export interface UltrasoundImage {
  id: string;
  /** Made from the study ID, because the original file name could contain a person's name. */
  name: string;
  url: string;
  file: File;
}

export interface Section {
  saved: 'none' | 'draft' | 'complete';
  values?: Values;
  images?: UltrasoundImage[];
  /** Why the data will never arrive, such as a declined scan. */
  unavailableReason?: string;
}

export interface HistoryEntry {
  /** ISO date and time. */
  at: string;
  by: string;
  action: string;
  reason?: string;
}

/** A message from another role. */
export interface Notification {
  id: string;
  from: 'Doctor' | 'Data Loader' | 'Admin';
  text: string;
  /** ISO date and time. */
  at: string;
  read: boolean;
  /** Opens this record when clicked. */
  studyId?: string;
}

export interface ParticipantRecord {
  studyId: string;
  /** ISO date and time. */
  updated: string;
  sections: Record<SectionKey, Section>;
  submission: 'notSubmitted' | 'submitted' | 'returned';
  /** The doctor's comment. It unlocks the record, which is what "returned" means here. */
  returnNote?: string;
  /** Newest first. */
  history: HistoryEntry[];
  /** Set while the record is in the recycle bin. */
  deleted?: HistoryEntry;
}

export function isFormKey(key: unknown): key is FormKey {
  return typeof key === 'string' && Object.hasOwn(forms, key);
}

export function sectionLabel(key: SectionKey): string {
  return SECTIONS.find((section) => section.key === key)?.label ?? key;
}

/** Problems in one part, each written so it makes sense on its own. */
export function getProblems({ sections }: ParticipantRecord, key: SectionKey): string[] {
  const { saved, values = {} } = sections[key];
  if (saved !== 'complete') return [];
  const form = forms[key];
  return Object.entries(checkForm(form, values, sections.diary.values).errors).map(
    ([name, problem]) => `${fieldLabel(form, name) ?? name}: ${problem}`,
  );
}

export type SectionState = 'complete' | 'draft' | 'missing' | 'notAvailable' | 'error';

export function getSectionState(record: ParticipantRecord, key: SectionKey): SectionState {
  const { saved, unavailableReason } = record.sections[key];
  if (unavailableReason) return 'notAvailable';
  if (getProblems(record, key).length > 0) return 'error';
  return saved === 'none' ? 'missing' : saved;
}

export function sectionsIn(
  record: ParticipantRecord,
  ...states: readonly SectionState[]
): SectionKey[] {
  return SECTIONS.map(({ key }) => key).filter((key) =>
    states.includes(getSectionState(record, key)),
  );
}

export const STATUSES = ['returned', 'hasErrors', 'incomplete', 'ready', 'submitted'] as const;

export type RecordStatus = (typeof STATUSES)[number];

export const statusLabels: Record<RecordStatus, string> = {
  returned: 'Doctor commented',
  hasErrors: 'Has errors',
  incomplete: 'Missing data',
  ready: 'Ready to update',
  submitted: 'Updated to database',
};

export function isStatus(value: unknown): value is RecordStatus {
  return STATUSES.some((status) => status === value);
}

export function getStatus(record: ParticipantRecord): RecordStatus {
  if (record.submission !== 'notSubmitted') return record.submission;
  if (sectionsIn(record, 'error').length > 0) return 'hasErrors';
  if (sectionsIn(record, 'missing', 'draft').length > 0) return 'incomplete';
  return 'ready';
}

export function canSubmit(record: ParticipantRecord): boolean {
  return (
    record.submission !== 'submitted' &&
    sectionsIn(record, 'error', 'missing', 'draft').length === 0
  );
}

/** One line saying what the Data Loader should do next. */
export function getNextStep(record: ParticipantRecord): string {
  const list = (...states: SectionState[]) =>
    sectionsIn(record, ...states)
      .map(sectionLabel)
      .join(', ');

  switch (getStatus(record)) {
    case 'returned':
      return record.returnNote ?? 'Check the record and update the database again';
    case 'hasErrors':
      return `Fix: ${list('error')}`;
    case 'incomplete':
      return `Finish: ${list('missing', 'draft')}`;
    case 'ready':
      return 'Update database';
    case 'submitted':
      return 'Nothing to do';
  }
}

/** Records that need work: doctor's comments first, then errors, then missing data. Oldest first. */
export function getUrgent(records: readonly ParticipantRecord[]): ParticipantRecord[] {
  const order = (record: ParticipantRecord) => STATUSES.indexOf(getStatus(record));
  return records
    .filter((record) => order(record) < STATUSES.indexOf('ready'))
    .sort((a, b) => order(a) - order(b) || a.updated.localeCompare(b.updated));
}

/** Warnings about the person rather than the data, such as not being eligible. */
export function getAlerts({ sections }: ParticipantRecord): string[] {
  return getIneligibleReasons(sections.screening.values ?? {});
}

const STUDY_ID_PREFIX = 'KEN-';

/**
 * The study ID for the next participant, such as KEN-006 after KEN-005. It follows the highest
 * number used, not the number of records, so an ID is never given to a second person. Pass the
 * records in the recycle bin too.
 */
export function getNextStudyId(records: readonly Pick<ParticipantRecord, 'studyId'>[]): string {
  const numbers = records.map(({ studyId }) => Number(/^KEN-(\d+)$/.exec(studyId)?.[1] ?? 0));
  return `${STUDY_ID_PREFIX}${String(Math.max(0, ...numbers) + 1).padStart(3, '0')}`;
}

const timeZone = 'Africa/Nairobi';
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone,
});

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
/** For times typed in a form, which are Kisumu time without a zone. */
export const formatTypedTime = (value: string) => formatDateTime(`${value}:00+03:00`);

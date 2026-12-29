import { cleanValues, type Values } from './fields';
import { checkForm, fieldLabel, forms } from './forms';
import type { LabRow } from './RecordService';
import type { ParticipantRecord } from './records';

const form = forms.kisumuLabs;
const ID_COLUMN = 'studyId';
export const LAB_COLUMNS = [
  ID_COLUMN,
  ...form.groups.flatMap(({ fields }) => fields.map(({ name }) => name)),
];

export const labTemplate = `${LAB_COLUMNS.join(',')}\r\n`;

/** Splits CSV text into rows of cells. Handles quotes, and semicolons as the separator. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '');
  const firstLine = source.split(/\r?\n/, 1)[0] ?? '';
  const separator = !firstLine.includes(',') && firstLine.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value !== '')) rows.push(row);
    row = [];
  };

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character !== '"') cell += character;
      else if (source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = false;
    } else if (character === '"') quoted = true;
    else if (character === separator) endCell();
    else if (character === '\n') endRow();
    else if (character !== '\r') cell += character;
  }
  endRow();
  return rows;
}

export interface CheckedRow extends LabRow {
  line: number;
  problems: string[];
}

export type CheckedFile = { problem: string } | { rows: CheckedRow[] };

function checkRow(
  studyId: string,
  values: Values,
  records: readonly ParticipantRecord[],
  timesInFile: number,
): string[] {
  if (!studyId) return ['The study ID is missing.'];
  if (timesInFile > 1) return ['This study ID is in the file more than once.'];
  const record = records.find((item) => item.studyId === studyId);
  if (!record) return ['No participant has this study ID.'];
  if (record.submission === 'submitted') return ['This record is in the database and is locked.'];
  if (record.sections.kisumuLabs.saved === 'complete') {
    return ['Already has lab results. Change them on the participant page.'];
  }
  return Object.entries(checkForm(form, values).errors).map(
    ([name, problem]) => `${fieldLabel(form, name) ?? name}: ${problem}`,
  );
}

/** Checks every row before anything is imported. */
export function checkLabFile(text: string, records: readonly ParticipantRecord[]): CheckedFile {
  const [header, ...lines] = parseCsv(text);
  if (!header || lines.length === 0) return { problem: 'This file has no results in it.' };

  const absent = LAB_COLUMNS.filter((column) => !header.includes(column));
  if (absent.length > 0) return { problem: `These columns are missing: ${absent.join(', ')}.` };
  const extra = header.filter((column) => !LAB_COLUMNS.includes(column));
  if (extra.length > 0) {
    return {
      problem: 'This file has columns that are not in the template. Remove them and try again.',
    };
  }

  const read = lines.map((cells) => {
    const raw = Object.fromEntries(header.map((column, index) => [column, cells[index] ?? '']));
    for (const column of LAB_COLUMNS.filter((name) => name.endsWith('Done'))) {
      raw[column] = (raw[column] ?? '').toLowerCase();
    }
    const values = cleanValues(form.groups, raw);
    // Without this, a result would be dropped silently when its test is marked "no" or left blank.
    const unexpected = LAB_COLUMNS.filter(
      (name) => name !== ID_COLUMN && raw[name] && !(name in values),
    );
    return { studyId: (raw[ID_COLUMN] ?? '').toUpperCase(), values, unexpected };
  });

  return {
    rows: read.map(({ studyId, values, unexpected }, index) => ({
      line: index + 2,
      studyId,
      values,
      problems: [
        ...checkRow(
          studyId,
          values,
          records,
          read.filter((other) => other.studyId === studyId).length,
        ),
        ...unexpected.map(
          (name) =>
            `${fieldLabel(form, name) ?? name}: Has a result, but its test is not marked "yes".`,
        ),
      ],
    })),
  };
}

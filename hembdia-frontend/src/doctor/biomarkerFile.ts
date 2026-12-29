import { cleanValues, type Values } from '../dataloader/fields';
import { parseCsv } from '../dataloader/labFile';
import { biomarkerFields, biomarkerGroups, checkBiomarkers, getChangedResults } from './biomarkers';
import type { BiomarkerRow } from './DoctorService';
import type { PatientRecord } from './patients';
import { readXlsx, type SheetRow } from './readXlsx';

const ID_COLUMN = 'Study ID';

/** Excel opens this file. It can be saved as .xlsx or .csv. */
export const biomarkerTemplate = `${[ID_COLUMN, ...biomarkerFields.map(({ label }) => label)].join(',')}\r\n`;

/** Makes "IL-6 (pg/mL)" and "il 6" the same. */
const simplify = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/α/g, 'alpha')
    .replace(/[^a-z0-9]/g, '');

/** Other ways a column may be written. */
const otherNames: Record<string, string> = {
  participantid: 'studyid',
  id: 'studyid',
  tnfa: 'tnfalpha',
  tnf: 'tnfalpha',
  vegfa: 'vegf',
  ang1: 'angiopoietin1',
  ang2: 'angiopoietin2',
  angpt1: 'angiopoietin1',
  angpt2: 'angiopoietin2',
  pselectin: 'cd62p',
};

const columnNames = new Map([
  ['studyid', 'studyId'],
  ...biomarkerFields.map(({ label, name }) => [simplify(label), name] as const),
]);

function findColumn(heading: string): string | undefined {
  const simple = simplify(heading);
  return columnNames.get(otherNames[simple] ?? simple);
}

export interface CheckedBiomarkerRow extends BiomarkerRow {
  line: number;
  problems: string[];
  /** Labels of saved results that this row would change. */
  changes: string[];
}

export type CheckedBiomarkerFile =
  { problem: string } | { rows: CheckedBiomarkerRow[]; ignored: string[] };

export async function readRows(file: File): Promise<SheetRow[]> {
  if (/\.csv$/i.test(file.name)) {
    return parseCsv(await file.text()).map((cells, index) => ({ line: index + 1, cells }));
  }
  return readXlsx(await file.arrayBuffer());
}

/** Checks every row before anything is imported. */
export function checkBiomarkerRows(
  rows: readonly SheetRow[],
  patients: readonly PatientRecord[],
): CheckedBiomarkerFile {
  const [header, ...lines] = rows;
  if (!header || lines.length === 0) return { problem: 'This file has no results in it.' };

  const columns = header.cells.map(findColumn);
  const known = columns.filter((name) => name !== undefined);
  if (!known.includes('studyId')) {
    return { problem: `The first row must have a "${ID_COLUMN}" column.` };
  }
  if (known.length === 1) {
    return { problem: 'We found no biomarker columns. Use the names in the template.' };
  }
  if (new Set(known).size < known.length) {
    return { problem: 'Two columns have the same name. Keep one of them and try again.' };
  }

  const read = lines.map(({ line, cells }) => {
    const raw: Values = {};
    columns.forEach((name, index) => {
      if (name) raw[name] = cells[index] ?? '';
    });
    return {
      line,
      studyId: (raw.studyId ?? '').toUpperCase(),
      values: cleanValues(biomarkerGroups, raw),
    };
  });

  function getProblems(studyId: string, values: Values, saved?: PatientRecord): string[] {
    if (!studyId) return ['The study ID is missing.'];
    if (read.filter((other) => other.studyId === studyId).length > 1) {
      return ['This study ID is in the file more than once.'];
    }
    if (!saved) return ['No patient has this study ID.'];
    if (Object.keys(values).length === 0) return ['This row has no results.'];
    const old = saved.biomarkers?.values ?? {};
    if (Object.entries(values).every(([name, value]) => old[name] === value)) {
      return ['These results are already saved.'];
    }
    return Object.entries(checkBiomarkers(values)).map(
      ([name, problem]) =>
        `${biomarkerFields.find((field) => field.name === name)?.label ?? name}: ${problem}`,
    );
  }

  return {
    ignored: header.cells.filter((heading, index) => heading && !columns[index]),
    rows: read.map(({ line, studyId, values }) => {
      const patient = patients.find((item) => item.studyId === studyId);
      const old = patient?.biomarkers?.values ?? {};
      return {
        line,
        studyId,
        values,
        problems: getProblems(studyId, values, patient),
        changes: getChangedResults(old, { ...old, ...values }),
      };
    }),
  };
}

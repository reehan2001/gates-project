import type { Values } from '../dataloader/fields';
import { createRecord, mockRecords, sampleValues } from '../dataloader/mockRecords';
import type { Notification, SectionKey, UltrasoundImage } from '../dataloader/records';
import type { AiResult, Diagnosis, PatientRecord } from './patients';

const on = (day: number) => `2026-12-${day}T09:30:00Z`;
const DOCTOR = 'Dr. Test user';

/** A drawing that stands in for a scan, so the picture viewer can be tried. */
const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="black"/><path d="M200 10 50 260q150 60 300 0z" fill="dimgray"/><ellipse cx="200" cy="170" rx="85" ry="52" fill="gray"/><ellipse cx="200" cy="170" rx="55" ry="9" fill="lightgray"/><text x="200" y="292" fill="white" font-family="sans-serif" font-size="13" text-anchor="middle">Sample drawing, not a scan</text></svg>`;

const sampleImage = (studyId: string): UltrasoundImage => ({
  id: `${studyId}-1`,
  name: `${studyId}-ultrasound-1.svg`,
  url: `data:image/svg+xml,${encodeURIComponent(drawing)}`,
  file: new File([drawing], `${studyId}-ultrasound-1.svg`, { type: 'image/svg+xml' }),
});

function createPatient(
  studyId: string,
  day: number,
  changes: Partial<Record<SectionKey, Values>> = {},
  rest: Partial<PatientRecord> = {},
): PatientRecord {
  const complete = (key: SectionKey) => ({
    saved: 'complete' as const,
    values: { ...sampleValues[key], ...changes[key] },
  });
  const record =
    mockRecords.find((item) => item.studyId === studyId) ??
    createRecord(studyId, on(day), {}, { submission: 'submitted' });
  return {
    ...record,
    updated: rest.diagnosis?.at ?? record.updated,
    sections: {
      screening: complete('screening'),
      survey: complete('survey'),
      exam: complete('exam'),
      ultrasound: { ...complete('ultrasound'), images: [sampleImage(studyId)] },
      diary: complete('diary'),
      kisumuLabs: complete('kisumuLabs'),
      cupVolume: complete('cupVolume'),
    },
    history: [{ at: on(day), by: 'Test user', action: 'Database updated' }, ...record.history],
    comments: [],
    ...rest,
  };
}

export const sampleDiagnosis: Values = {
  hmb: 'hmb',
  confidence: 'very-sure',
  causes: 'fibroids',
  findings: 'Long, heavy periods with low iron stores. One fibroid on the scan.',
  visit: 'baseline',
  visitDate: '2026-12-20',
  knowsLastPeriod: 'yes',
  lastPeriod: '2026-12-08',
  suspectsPregnancy: 'no',
  otherDiagnoses: 'no',
  drugsGiven: 'no',
  referred: 'no',
};

const diagnosed = (day: number, values: Values = {}): Diagnosis => ({
  saved: 'complete',
  values: { ...sampleDiagnosis, ...values },
  at: on(day),
  by: DOCTOR,
});

export const sampleBiomarkers: Values = {
  il6: '14.2',
  il8: '210',
  tnfAlpha: '8.1',
  vegf: '95',
  ang1: '1.4',
  ang2: '3.9',
  mmp2: '41',
  mmp9: '118',
  icam1: '220',
  vcam1: '340',
};

const MODEL = 'Sample answer, not from a real model';

const aiHmb: AiResult = {
  result: 'hmb',
  confidence: 86,
  reasons: ['Bleeding lasts 9 days', 'Ferritin is 9 ng/mL', 'A fibroid was seen on the scan'],
  model: MODEL,
};

const aiNormal: AiResult = {
  result: 'normal-bleeding',
  confidence: 74,
  reasons: ['Bleeding lasts 4 days', 'Haemoglobin is 13.1 g/dL', 'No fibroids were seen'],
  model: MODEL,
};

const normal: Partial<Record<SectionKey, Values>> = {
  survey: { bleedingDays: '4', flow: 'normal' },
  kisumuLabs: { haemoglobin: '13.1', mcv: '88', ferritin: '48', transferrinSaturation: '28' },
  cupVolume: { volume: '6', mass: '6.4', clots: 'no' },
};

const fibroid: Partial<Record<SectionKey, Values>> = {
  screening: { birthYear: '1987' },
  survey: { bleedingDays: '9' },
  kisumuLabs: { haemoglobin: '9.6', mcv: '71', ferritin: '9' },
  ultrasound: { fibroids: 'yes', fibroidCount: '1', largestFibroid: '32' },
  cupVolume: { volume: '27', mass: '28.5' },
};

/** Made-up patients for development. Never put real participant data here. */
export const mockPatients: PatientRecord[] = [
  createPatient('KEN-001', 14),
  createPatient('KEN-002', 15, fibroid, {
    diagnosis: diagnosed(20),
    aiResult: aiHmb,
    biomarkers: { values: sampleBiomarkers, at: on(20), by: DOCTOR },
  }),
  createPatient(
    'KEN-003',
    16,
    {},
    {
      comments: [
        {
          id: 'c1',
          at: on(28),
          by: DOCTOR,
          text: 'The endometrial thickness looks wrong. Please check it against the report.',
          section: 'ultrasound',
          needsCorrection: true,
        },
      ],
    },
  ),
  createPatient('KEN-010', 22),
  createPatient('KEN-013', 23, normal, {
    diagnosis: diagnosed(27, {
      hmb: 'normal-bleeding',
      causes: '',
      confidence: 'fairly-sure',
      findings: 'Four days of bleeding, normal scan and normal blood count.',
    }),
    aiResult: aiNormal,
    aiAnswer: { agrees: true },
  }),
  createPatient(
    'KEN-014',
    23,
    { ultrasound: { adenomyosis: 'yes', endometrialThickness: '11' } },
    {
      comments: [
        {
          id: 'c2',
          at: on(26),
          by: DOCTOR,
          text: 'Please check the date of the scan.',
          section: 'ultrasound',
          needsCorrection: true,
          reply: 'Checked against the report. The date was typed wrong and is now fixed.',
        },
      ],
    },
  ),
  createPatient('KEN-015', 24),
  createPatient('KEN-016', 24, normal, {
    diagnosis: {
      ...diagnosed(28),
      saved: 'draft',
      values: { hmb: 'normal-bleeding', visit: 'baseline' },
    },
  }),
];

export const mockDoctorNotifications: Notification[] = [
  {
    id: 'd1',
    from: 'Data Loader',
    text: 'Corrected KEN-014 after your comment.',
    at: on(28),
    read: false,
    studyId: 'KEN-014',
  },
  {
    id: 'd2',
    from: 'Data Loader',
    text: 'Added KEN-015 to the database.',
    at: on(24),
    read: false,
    studyId: 'KEN-015',
  },
  {
    id: 'd3',
    from: 'Admin',
    text: 'Please review all waiting patients before the monthly meeting.',
    at: on(23),
    read: true,
  },
];

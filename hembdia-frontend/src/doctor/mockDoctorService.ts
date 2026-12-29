import { checkFields } from '../dataloader/fields';
import type { HistoryEntry } from '../dataloader/records';
import { checkBiomarkers, getChangedResults } from './biomarkers';
import { diagnosisGroups } from './diagnosisForm';
import type { DoctorService } from './DoctorService';
import { mockDoctorNotifications, mockPatients } from './mockPatients';
import type { PatientRecord } from './patients';

const BY = 'Dr. Test user';

/** Keeps made-up patients in memory, so changes are lost when the page is refreshed. */
export function createMockDoctorService(start = mockPatients): DoctorService {
  let patients = [...start];
  let notifications = mockDoctorNotifications;

  function change(
    studyId: string,
    action: string,
    update: (patient: PatientRecord, at: string) => Partial<PatientRecord>,
    reason?: string,
  ): PatientRecord[] {
    const patient = patients.find((item) => item.studyId === studyId);
    if (!patient) throw new Error('Patient not found.');
    const at = new Date().toISOString();
    const entry: HistoryEntry = { at, by: BY, action, ...(reason && { reason }) };
    const next = {
      ...patient,
      ...update(patient, at),
      updated: at,
      history: [entry, ...patient.history],
    };
    patients = patients.map((item) => (item === patient ? next : item));
    return patients;
  }

  return {
    load: async () => patients,

    addComment: async (studyId, { text, section, needsCorrection }) =>
      change(
        studyId,
        needsCorrection ? 'Correction asked for' : 'Comment added',
        ({ submission, comments, diagnosis }, at) => {
          if (needsCorrection && submission !== 'submitted') {
            throw new Error('The Data Loader is already correcting this record.');
          }
          const comment = {
            id: crypto.randomUUID(),
            at,
            by: BY,
            text,
            needsCorrection,
            ...(section && { section }),
          };
          return {
            comments: [comment, ...comments],
            ...(needsCorrection && {
              submission: 'returned' as const,
              returnNote: text,
              // The data may change, so the doctor must confirm the diagnosis again.
              ...(diagnosis && { diagnosis: { ...diagnosis, saved: 'draft' as const } }),
            }),
          };
        },
      ),

    saveDiagnosis: async (studyId, { saved, values, reason }) =>
      change(
        studyId,
        `Diagnosis saved${saved === 'draft' ? ' as a draft' : ''}`,
        ({ submission, diagnosis }, at) => {
          if (submission !== 'submitted') throw new Error('The record is being corrected.');
          if (saved === 'complete' && Object.keys(checkFields(diagnosisGroups, values)).length) {
            throw new Error('The diagnosis has problems.');
          }
          if (diagnosis?.saved === 'complete' && !reason) throw new Error('A reason is needed.');
          return { diagnosis: { saved, values, at, by: BY } };
        },
        reason,
      ),

    saveBiomarkers: async (studyId, values, reason) =>
      change(
        studyId,
        'Biomarkers saved',
        ({ biomarkers }, at) => {
          if (Object.keys(checkBiomarkers(values)).length)
            throw new Error('Results have problems.');
          if (getChangedResults(biomarkers?.values, values).length > 0 && !reason) {
            throw new Error('A reason is needed.');
          }
          return { biomarkers: { values, at, by: BY } };
        },
        reason,
      ),

    importBiomarkers: async (rows, reason) => {
      const before = patients;
      try {
        for (const { studyId, values } of rows) {
          change(
            studyId,
            'Biomarkers imported from a file',
            ({ biomarkers }, at) => {
              const next = { ...biomarkers?.values, ...values };
              const changed = getChangedResults(biomarkers?.values, next).length > 0;
              if (Object.keys(checkBiomarkers(next)).length || (changed && !reason)) {
                throw new Error('The row cannot be imported.');
              }
              return { biomarkers: { values: next, at, by: BY } };
            },
            reason,
          );
        }
      } catch (error) {
        patients = before;
        throw error;
      }
      return patients;
    },

    answerAi: async (studyId, answer) =>
      change(
        studyId,
        answer.agrees ? 'Agreed with the AI result' : 'Disagreed with the AI result',
        ({ aiResult, diagnosis }) => {
          if (!aiResult || diagnosis?.saved !== 'complete') throw new Error('No AI result.');
          return { aiAnswer: answer };
        },
        answer.reason,
      ),

    loadNotifications: async () => notifications,

    markNotificationsRead: async (ids) => {
      notifications = notifications.map((item) =>
        ids.includes(item.id) ? { ...item, read: true } : item,
      );
      return notifications;
    },
  };
}

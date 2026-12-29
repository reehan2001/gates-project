import type { WorkspaceService } from '../components/WorkspaceLayout';
import type { Values } from '../dataloader/fields';
import type { SectionKey } from '../dataloader/records';
import type { AiAnswer, PatientRecord } from './patients';

export interface CommentInput {
  text: string;
  section?: SectionKey;
  /** Unlocks the record for the Data Loader. */
  needsCorrection: boolean;
}

export interface BiomarkerRow {
  studyId: string;
  values: Values;
}

export interface DiagnosisInput {
  saved: 'draft' | 'complete';
  values: Values;
  /** Needed when a complete diagnosis is changed. */
  reason?: string;
}

/**
 * Everything the Doctor pages ask of the backend. Each change returns the latest records. Only
 * records that are in the database are returned, never those the Data Loader is still filling in.
 * The backend must check the role and every rule again, and work out who made the change from
 * the login token, not from anything sent by the browser.
 */
export interface DoctorService extends WorkspaceService<PatientRecord> {
  addComment: (studyId: string, input: CommentInput) => Promise<PatientRecord[]>;
  saveDiagnosis: (studyId: string, input: DiagnosisInput) => Promise<PatientRecord[]>;
  /**
   * Replaces all the Chicago lab results of one patient. A reason is needed when a saved result
   * is changed or removed.
   */
  saveBiomarkers: (studyId: string, values: Values, reason?: string) => Promise<PatientRecord[]>;
  /**
   * Adds results from a file. It keeps saved results that are not in the file, because cell and
   * protein results can come in separate files. All rows are saved, or none.
   */
  importBiomarkers: (rows: readonly BiomarkerRow[], reason?: string) => Promise<PatientRecord[]>;
  /** Records if the doctor agrees with the AI. It never changes the doctor's diagnosis. */
  answerAi: (studyId: string, answer: AiAnswer) => Promise<PatientRecord[]>;
}

export async function createDoctorService(): Promise<DoctorService> {
  // Vite replaces this value when building, which keeps the made-up records out of real builds.
  if (import.meta.env.VITE_AUTH_MODE === 'mock') {
    const { createMockDoctorService } = await import('./mockDoctorService');
    return createMockDoctorService();
  }
  throw new Error('Records need the backend, which does not exist yet.');
}

import type { Values } from './fields';
import type { Notification, ParticipantRecord, SectionKey, UltrasoundImage } from './records';

export interface SectionInput {
  saved: 'draft' | 'complete';
  values: Values;
  images?: UltrasoundImage[];
  /** Needed when completed data is changed. */
  reason?: string;
}

export interface LabRow {
  studyId: string;
  values: Values;
}

/**
 * Everything the Data Loader pages ask of the backend. Each change returns the latest records,
 * including those in the recycle bin.
 * The backend must check the role and every rule again, and work out who made the change from
 * the login token, not from anything sent by the browser.
 */
export interface RecordService {
  load: () => Promise<ParticipantRecord[]>;
  /** Creates the next study ID. The backend must do this, so two users never get the same one. */
  addParticipant: () => Promise<ParticipantRecord[]>;
  saveSection: (
    studyId: string,
    key: SectionKey,
    input: SectionInput,
  ) => Promise<ParticipantRecord[]>;
  markUnavailable: (
    studyId: string,
    key: SectionKey,
    reason: string,
  ) => Promise<ParticipantRecord[]>;
  submit: (studyId: string, response?: string) => Promise<ParticipantRecord[]>;
  importLabs: (rows: readonly LabRow[]) => Promise<ParticipantRecord[]>;
  /** Moves a record to the recycle bin. Submitted records cannot be deleted. */
  deleteRecord: (studyId: string, reason: string) => Promise<ParticipantRecord[]>;
  restoreRecord: (studyId: string) => Promise<ParticipantRecord[]>;
  loadNotifications: () => Promise<Notification[]>;
  markNotificationsRead: (ids: readonly string[]) => Promise<Notification[]>;
}

export async function createRecordService(): Promise<RecordService> {
  // Vite replaces this value when building, which keeps the made-up records out of real builds.
  if (import.meta.env.VITE_AUTH_MODE === 'mock') {
    const { createMockRecordService } = await import('./mockRecordService');
    return createMockRecordService();
  }
  throw new Error('Records need the backend, which does not exist yet.');
}

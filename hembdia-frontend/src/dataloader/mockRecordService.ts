import { createRecord, missing, mockNotifications, mockRecords } from './mockRecords';
import {
  canSubmit,
  getNextStudyId,
  sectionLabel,
  type HistoryEntry,
  type ParticipantRecord,
  type Section,
  type SectionKey,
} from './records';
import type { RecordService } from './RecordService';

/** Keeps made-up records in memory, so changes are lost when the page is refreshed. */
export function createMockRecordService(start = mockRecords): RecordService {
  let records = [...start];
  let notifications = mockNotifications;

  function find(studyId: string): ParticipantRecord {
    const record = records.find((item) => item.studyId === studyId);
    if (!record) throw new Error('Record not found.');
    return record;
  }

  const newEntry = (action: string, reason?: string): HistoryEntry => ({
    at: new Date().toISOString(),
    by: 'Test user',
    action,
    ...(reason && { reason }),
  });

  function change(
    studyId: string,
    action: string,
    update: (record: ParticipantRecord) => Partial<ParticipantRecord>,
    reason?: string,
  ): ParticipantRecord[] {
    const record = find(studyId);
    if (record.deleted) throw new Error('The record is in the recycle bin.');
    if (record.submission === 'submitted') throw new Error('Submitted records are locked.');
    return save(record, newEntry(action, reason), update(record));
  }

  function save(
    record: ParticipantRecord,
    entry: HistoryEntry,
    update: Partial<ParticipantRecord>,
  ): ParticipantRecord[] {
    const next = {
      ...record,
      ...update,
      updated: entry.at,
      history: [entry, ...record.history],
    };
    records = records.map((item) => (item === record ? next : item));
    return records;
  }

  const setSection =
    (key: SectionKey, section: Section) =>
    ({ sections }: ParticipantRecord) => ({ sections: { ...sections, [key]: section } });

  return {
    load: async () => records,

    addParticipant: async () => {
      const at = new Date().toISOString();
      const nothing = {
        screening: missing,
        survey: missing,
        exam: missing,
        ultrasound: missing,
        diary: missing,
        kisumuLabs: missing,
        cupVolume: missing,
      };
      const history = [{ at, by: 'Test user', action: 'Participant added' }];
      records = [...records, createRecord(getNextStudyId(records), at, nothing, { history })];
      return records;
    },

    saveSection: async (studyId, key, { saved, values, images, reason }) => {
      const action = `${sectionLabel(key)} saved as ${saved === 'draft' ? 'a draft' : 'complete'}`;
      return change(
        studyId,
        action,
        setSection(key, { saved, values, ...(images && { images }) }),
        reason,
      );
    },

    markUnavailable: async (studyId, key, reason) =>
      change(
        studyId,
        `${sectionLabel(key)} marked not available`,
        setSection(key, { saved: 'none', unavailableReason: reason }),
        reason,
      ),

    submit: async (studyId, response) =>
      change(
        studyId,
        'Database updated',
        (record) => {
          if (!canSubmit(record)) throw new Error('The record is not ready.');
          return { submission: 'submitted', returnNote: undefined };
        },
        response,
      ),

    importLabs: async (rows) => {
      for (const { studyId, values } of rows) {
        change(
          studyId,
          'Kisumu lab results imported from a file',
          setSection('kisumuLabs', { saved: 'complete', values }),
        );
      }
      return records;
    },

    deleteRecord: async (studyId, reason) => {
      const record = find(studyId);
      if (record.deleted) throw new Error('Already deleted.');
      if (record.submission === 'submitted') throw new Error('Submitted records are locked.');
      const entry = newEntry('Moved to the recycle bin', reason);
      return save(record, entry, { deleted: entry });
    },

    restoreRecord: async (studyId) => {
      const record = find(studyId);
      if (!record.deleted) throw new Error('The record is not deleted.');
      return save(record, newEntry('Restored from the recycle bin'), { deleted: undefined });
    },

    loadNotifications: async () => notifications,

    markNotificationsRead: async (ids) => {
      notifications = notifications.map((item) =>
        ids.includes(item.id) ? { ...item, read: true } : item,
      );
      return notifications;
    },
  };
}

import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { getUrgent, type ParticipantRecord } from './records';
import { createRecordService } from './RecordService';
import type { MenuLink } from './Sidebar';

const getLinks = (records: ParticipantRecord[]): MenuLink[] => [
  { to: '/dataloader', label: 'Overview', icon: 'overview', end: true },
  { to: '/dataloader/participants', label: 'Participants', icon: 'participants' },
  {
    to: '/dataloader/issues',
    label: 'Issues',
    icon: 'issues',
    count: getUrgent(records).length,
  },
  { to: '/dataloader/import', label: 'Import', icon: 'import' },
  { to: '/dataloader/recycle-bin', label: 'Recycle bin', icon: 'trash' },
];

export function DataLoaderLayout() {
  return (
    <WorkspaceLayout
      title="Data Loader workspace"
      menuLabel="Data Loader"
      getLinks={getLinks}
      recordsPath="/dataloader/participants"
      createService={createRecordService}
    />
  );
}

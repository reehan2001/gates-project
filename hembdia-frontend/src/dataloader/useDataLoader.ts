import { useOutletContext } from 'react-router';
import type { WorkspaceContext } from '../components/WorkspaceLayout';
import type { ParticipantRecord } from './records';
import type { RecordService } from './RecordService';

export type DataLoaderContext = WorkspaceContext<ParticipantRecord, RecordService>;

/** Use it only in pages inside DataLoaderLayout. */
export function useDataLoader(): DataLoaderContext {
  return useOutletContext<DataLoaderContext>();
}

import { useOutletContext } from 'react-router';
import type { ParticipantRecord } from './records';
import type { RecordService } from './RecordService';

export interface DataLoaderContext {
  /** Records in use. */
  records: ParticipantRecord[];
  /** Records in the recycle bin. */
  deleted: ParticipantRecord[];
  /**
   * Runs a change, refreshes the records and shows the message. Resolves to false if it failed,
   * after telling the user.
   */
  run: (
    change: (service: RecordService) => Promise<ParticipantRecord[]>,
    message: string,
  ) => Promise<boolean>;
}

/** Use it only in pages inside DataLoaderLayout. */
export function useDataLoader(): DataLoaderContext {
  return useOutletContext<DataLoaderContext>();
}

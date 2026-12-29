import { useOutletContext } from 'react-router';
import type { ParticipantRecord } from './records';

/** The records loaded by DataLoaderLayout. Use it only in pages inside that layout. */
export function useRecords(): ParticipantRecord[] {
  return useOutletContext<ParticipantRecord[]>();
}

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { AddParticipantDialog } from './AddParticipantDialog';
import { DeleteDialog } from './DeleteDialog';
import { Icon } from './Icon';
import { Page } from './Page';
import {
  formatDate,
  getNextStep,
  getStatus,
  isStatus,
  SECTIONS,
  sectionsIn,
  STATUSES,
  statusLabels,
} from './records';
import { RecordStatusLabel } from './RecordStatusLabel';
import { useDataLoader } from './useDataLoader';

const PAGE_SIZE = 25;
const wideOnly = { display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' };
const widestOnly = { display: { xs: 'none', lg: 'table-cell' } };

export function ParticipantsPage() {
  const { records } = useDataLoader();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const chosen = params.get('status');
  const status = isStatus(chosen) ? chosen : 'all';
  const shown = records.filter(
    (record) =>
      (status === 'all' || getStatus(record) === status) &&
      record.studyId.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Page
      title="Participants"
      detail={
        <Typography role="status" variant="body2" color="textSecondary">
          Showing {shown.length} of {records.length} participants
        </Typography>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<Icon name="plus" />}
          onClick={() => setAdding(true)}
        >
          Add participant
        </Button>
      }
    >
      {adding && <AddParticipantDialog onClose={() => setAdding(false)} />}
      {deleting && <DeleteDialog studyId={deleting} onClose={() => setDeleting(null)} />}
      <Card
        sx={{
          boxShadow: 'none',
          display: 'flex',
          flexDirection: 'column',
          flex: { md: '1 1 0' },
          minHeight: 0,
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, p: 1.5 }}>
          <TextField
            label="Search by study ID"
            type="search"
            size="small"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            sx={{ width: { sm: 280 } }}
          />
          <TextField
            select
            id="status-filter"
            label="Status"
            size="small"
            value={status}
            onChange={({ target }) => {
              setParams(target.value === 'all' ? {} : { status: target.value }, { replace: true });
              setPage(0);
            }}
            sx={{ width: { sm: 200 } }}
          >
            <MenuItem value="all">All</MenuItem>
            {STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {statusLabels[value]}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        {shown.length === 0 ? (
          <Typography sx={{ px: 2, py: 4, textAlign: 'center' }}>
            No participants match. Try another study ID or status.
          </Typography>
        ) : (
          <TableContainer tabIndex={0} role="group" aria-label="Participant list" sx={{ flex: 1 }}>
            <Table
              size="small"
              stickyHeader
              aria-label="Participants"
              sx={{ '& th, & td': { px: { xs: 1, sm: 2 } } }}
            >
              <TableHead>
                <TableRow>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>Study ID</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sx={wideOnly}>Complete</TableCell>
                  <TableCell sx={widestOnly}>Next step</TableCell>
                  <TableCell sx={wideOnly}>Last updated</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((record) => (
                  <TableRow key={record.studyId} hover sx={{ height: 42 }}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Link
                        component={RouterLink}
                        to={`/dataloader/participants/${record.studyId}`}
                        sx={{ fontWeight: 600 }}
                      >
                        {record.studyId}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <RecordStatusLabel record={record} />
                    </TableCell>
                    <TableCell sx={wideOnly}>
                      {sectionsIn(record, 'complete').length} of {SECTIONS.length}
                    </TableCell>
                    <TableCell sx={widestOnly}>{getNextStep(record)}</TableCell>
                    <TableCell sx={wideOnly}>{formatDate(record.updated)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', py: 0 }}>
                      <Button
                        size="small"
                        component={RouterLink}
                        to={`/dataloader/participants/${record.studyId}`}
                        aria-label={`${record.submission === 'submitted' ? 'View' : 'Edit'} ${record.studyId}`}
                        sx={{ minHeight: 34, display: { xs: 'none', sm: 'inline-flex' } }}
                      >
                        {record.submission === 'submitted' ? 'View' : 'Edit'}
                      </Button>
                      <IconButton
                        size="small"
                        aria-label={`Delete ${record.studyId}`}
                        // Submitted records are locked. The space is kept so the columns line up.
                        sx={{
                          visibility: record.submission === 'submitted' ? 'hidden' : undefined,
                        }}
                        onClick={() => setDeleting(record.studyId)}
                      >
                        <Icon name="trash" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {shown.length > PAGE_SIZE && (
          <TablePagination
            component="div"
            count={shown.length}
            page={page}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[PAGE_SIZE]}
            onPageChange={(_, next) => setPage(next)}
            sx={{ borderTop: 1, borderColor: 'divider', flexShrink: 0 }}
          />
        )}
      </Card>
    </Page>
  );
}

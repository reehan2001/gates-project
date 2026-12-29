import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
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
import { Page } from '../dataloader/Page';
import { formatDate } from '../dataloader/records';
import {
  getPatientNote,
  getPatientStatus,
  isPatientStatus,
  PATIENT_STATUSES,
  patientStatusLabels,
} from './patients';
import { PatientStatusLabel } from './PatientStatusLabel';
import { useDoctor } from './useDoctor';

const PAGE_SIZE = 25;
const wideOnly = { display: { xs: 'none', sm: 'table-cell' } };

export function PatientsPage() {
  const { records: patients } = useDoctor();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  const chosen = params.get('status');
  const status = isPatientStatus(chosen) ? chosen : 'all';
  const shown = patients.filter(
    (patient) =>
      (status === 'all' || getPatientStatus(patient) === status) &&
      patient.studyId.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Page
      title="Patients"
      detail={
        <Typography role="status" variant="body2" color="textSecondary">
          Showing {shown.length} of {patients.length} patients
        </Typography>
      }
    >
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
            {PATIENT_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {patientStatusLabels[value]}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        {shown.length === 0 ? (
          <Typography sx={{ px: 2, py: 4, textAlign: 'center' }}>
            No patients match. Try another study ID or status.
          </Typography>
        ) : (
          <TableContainer tabIndex={0} role="group" aria-label="Patient list" sx={{ flex: 1 }}>
            <Table
              size="small"
              stickyHeader
              aria-label="Patients"
              sx={{ '& th, & td': { px: { xs: 1, sm: 2 } } }}
            >
              <TableHead>
                <TableRow>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>Study ID</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sx={wideOnly}>Diagnosis or next step</TableCell>
                  <TableCell sx={wideOnly}>Last updated</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((patient) => (
                  <TableRow key={patient.studyId} hover sx={{ height: 42 }}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Link
                        component={RouterLink}
                        to={`/doctor/patients/${patient.studyId}`}
                        sx={{ fontWeight: 600 }}
                      >
                        {patient.studyId}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <PatientStatusLabel patient={patient} />
                    </TableCell>
                    <TableCell sx={wideOnly}>{getPatientNote(patient)}</TableCell>
                    <TableCell sx={{ ...wideOnly, whiteSpace: 'nowrap' }}>
                      {formatDate(patient.updated)}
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

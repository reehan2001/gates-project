import type { RouteObject } from 'react-router';
import { MockPreview } from '../auth/MockPreview';
import { RedirectIfSignedIn } from '../auth/RedirectIfSignedIn';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireRole } from '../auth/RequireRole';
import { DataLoaderLayout } from '../dataloader/DataLoaderLayout';
import { ImportPage } from '../dataloader/ImportPage';
import { IssuesPage } from '../dataloader/IssuesPage';
import { OverviewPage } from '../dataloader/OverviewPage';
import { ParticipantPage } from '../dataloader/ParticipantPage';
import { ParticipantsPage } from '../dataloader/ParticipantsPage';
import { RecycleBinPage } from '../dataloader/RecycleBinPage';
import { SectionPage } from '../dataloader/SectionPage';
import { RequireBiomarkerAccess } from '../doctor/RequireBiomarkerAccess';
import { BiomarkerFormPage } from '../doctor/BiomarkerFormPage';
import { BiomarkersPage } from '../doctor/BiomarkersPage';
import { DiagnosisPage } from '../doctor/DiagnosisPage';
import { DoctorLayout } from '../doctor/DoctorLayout';
import { DoctorOverviewPage } from '../doctor/DoctorOverviewPage';
import { PatientPage } from '../doctor/PatientPage';
import { PatientsPage } from '../doctor/PatientsPage';
import { CreateAccountPage } from '../pages/CreateAccountPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PendingPage } from '../pages/PendingPage';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';

export const routes: RouteObject[] = [
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/create-account', element: <CreateAccountPage /> },
    ],
  },
  {
    element: <RequireAuth allow="noRole" />,
    children: [{ path: '/pending', element: <PendingPage /> }],
  },
  {
    element: <RequireAuth allow="role" />,
    children: [{ path: '/', element: <HomePage /> }],
  },
  {
    element: <MockPreview role="DataLoader" />,
    children: [
      {
        element: <RequireAuth allow="role" />,
        children: [
          {
            element: <RequireRole roles={['DataLoader']} />,
            children: [
              {
                path: '/dataloader',
                element: <DataLoaderLayout />,
                children: [
                  { index: true, element: <OverviewPage /> },
                  { path: 'participants', element: <ParticipantsPage /> },
                  { path: 'participants/:studyId', element: <ParticipantPage /> },
                  { path: 'participants/:studyId/:section', element: <SectionPage /> },
                  { path: 'issues', element: <IssuesPage /> },
                  { path: 'import', element: <ImportPage /> },
                  { path: 'recycle-bin', element: <RecycleBinPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    element: <MockPreview role="Doctor" />,
    children: [
      {
        element: <RequireAuth allow="role" />,
        children: [
          {
            element: <RequireRole roles={['Doctor']} />,
            children: [
              {
                path: '/doctor',
                element: <DoctorLayout />,
                children: [
                  { index: true, element: <DoctorOverviewPage /> },
                  { path: 'patients', element: <PatientsPage /> },
                  { path: 'patients/:studyId', element: <PatientPage /> },
                  { path: 'patients/:studyId/diagnosis', element: <DiagnosisPage /> },
                  {
                    element: <RequireBiomarkerAccess />,
                    children: [
                      { path: 'biomarkers', element: <BiomarkersPage /> },
                      { path: 'patients/:studyId/biomarkers', element: <BiomarkerFormPage /> },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '/unauthorized', element: <UnauthorizedPage /> },
  { path: '*', element: <NotFoundPage /> },
];

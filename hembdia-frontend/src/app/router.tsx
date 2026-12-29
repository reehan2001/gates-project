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
  { path: '/unauthorized', element: <UnauthorizedPage /> },
  { path: '*', element: <NotFoundPage /> },
];

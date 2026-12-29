import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Page } from './Page';
import { getProblems, getSectionState, sectionLabel, sectionsIn, type SectionKey } from './records';
import { Row, RowList } from './RowList';
import { useDataLoader } from './useDataLoader';

interface Issue {
  studyId: string;
  sectionKey?: SectionKey;
  text: string;
  action: string;
}

export function IssuesPage() {
  const { records } = useDataLoader();
  const [tab, setTab] = useState(0);
  const open = records.filter(({ submission }) => submission !== 'submitted');

  const errors: Issue[] = open.flatMap((record) =>
    sectionsIn(record, 'error').flatMap((sectionKey) =>
      getProblems(record, sectionKey).map((text) => ({
        studyId: record.studyId,
        sectionKey,
        text,
        action: 'Fix',
      })),
    ),
  );
  const returned: Issue[] = open
    .filter(({ submission }) => submission === 'returned')
    .map(({ studyId, returnNote = '' }) => ({ studyId, text: returnNote, action: 'Open' }));
  const gaps: Issue[] = open.flatMap((record) =>
    sectionsIn(record, 'missing', 'draft').map((sectionKey) => {
      const draft = getSectionState(record, sectionKey) === 'draft';
      return {
        studyId: record.studyId,
        sectionKey,
        text: draft ? 'The draft is not finished.' : 'Not filled in yet.',
        action: draft ? 'Continue' : 'Fill in',
      };
    }),
  );

  const lists = [
    { title: 'Errors to fix', issues: errors, empty: 'There are no errors.' },
    { title: 'Doctor comments', issues: returned, empty: 'There are no comments from the doctor.' },
    { title: 'Missing data', issues: gaps, empty: 'Nothing is missing.' },
  ];
  const { issues, empty } = lists[tab] ?? { issues: [], empty: '' };

  return (
    <Page title="Issues">
      <Card
        sx={{
          boxShadow: 'none',
          display: 'flex',
          flexDirection: 'column',
          flex: { md: '1 1 0' },
          minHeight: 0,
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, next: number) => setTab(next)}
          variant="scrollable"
          aria-label="Kind of issue"
          sx={{ flexShrink: 0, px: 1 }}
        >
          {lists.map(({ title, issues: { length } }, index) => (
            <Tab
              key={title}
              label={`${title} (${length})`}
              id={`issues-tab-${index}`}
              aria-controls="issues-panel"
              sx={{ textTransform: 'none' }}
            />
          ))}
        </Tabs>
        <Box
          role="tabpanel"
          id="issues-panel"
          aria-labelledby={`issues-tab-${tab}`}
          tabIndex={0}
          sx={{ flex: '1 1 auto', overflowY: { md: 'auto' }, minHeight: 0 }}
        >
          {issues.length === 0 && (
            <Typography sx={{ p: 4, textAlign: 'center' }}>{empty}</Typography>
          )}
          <RowList>
            {issues.map(({ studyId, sectionKey, text, action }) => {
              const recordPath = `/dataloader/participants/${studyId}`;
              const label = sectionKey ? sectionLabel(sectionKey) : 'Whole record';
              return (
                <Row key={`${studyId} ${label} ${text}`} columns="90px 190px minmax(0, 1fr) auto">
                  <Link component={RouterLink} to={recordPath} sx={{ fontWeight: 600 }}>
                    {studyId}
                  </Link>
                  <span>{label}</span>
                  <span>{text}</span>
                  <Button
                    component={RouterLink}
                    to={sectionKey ? `${recordPath}/${sectionKey}` : recordPath}
                    variant="outlined"
                    size="small"
                    aria-label={`${action}: ${studyId}, ${label}`}
                    sx={{ justifySelf: 'start', minHeight: 34 }}
                  >
                    {action}
                  </Button>
                </Row>
              );
            })}
          </RowList>
        </Box>
      </Card>
    </Page>
  );
}

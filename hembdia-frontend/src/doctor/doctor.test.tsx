import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockAuthService } from '../auth/mockAuthService';
import type { Role } from '../auth/roles';
import { checkFields } from '../dataloader/fields';
import { renderApp } from '../test/renderApp';
import { diagnosisGroups } from './diagnosisForm';
import { biomarkerTemplate } from './biomarkerFile';
import { createMockDoctorService } from './mockDoctorService';
import { mockPatients, sampleDiagnosis } from './mockPatients';
import { getKeyFacts, getPatientStatus } from './patients';
import { testXlsx } from './testFile';

const user = userEvent.setup();
const path = (rest = '') => `/doctor${rest}`;
const findHeading = (name: string) => screen.findByRole('heading', { level: 1, name });
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const region = (name: string | RegExp) => within(screen.getByRole('region', { name }));

const serviceFor = (role: Role | null) =>
  createMockAuthService({ status: 'signedIn', user: { name: 'Test user', role } });

async function pick(question: string, answer: string) {
  const group = within(screen.getByRole('radiogroup', { name: question }));
  await user.click(group.getByRole('radio', { name: answer }));
}

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe('who can open the Doctor pages', () => {
  it('opens by address in mock mode', async () => {
    renderApp(path());
    expect(await findHeading('Overview')).toBeInTheDocument();
    expect(screen.getByText('Doctor workspace')).toBeInTheDocument();
  });

  it.each(['', '/patients', '/patients/KEN-001', '/patients/KEN-001/diagnosis'])(
    'sends signed-out people from "%s" to login outside mock mode',
    async (rest) => {
      vi.stubEnv('VITE_AUTH_MODE', 'msal');
      renderApp(path(rest));
      expect(await findHeading('Sign in')).toBeInTheDocument();
    },
  );

  it.each([
    ['DataLoader', "You don't have access to this page"],
    ['Viewer', "You don't have access to this page"],
    ['Admin', "You don't have access to this page"],
    [null, 'Your account is waiting for approval'],
  ] as const)('role %s sees "%s"', async (role, heading) => {
    renderApp(path(), serviceFor(role));
    expect(await findHeading(heading)).toBeInTheDocument();
  });
});

describe('overview and lists', () => {
  it.each([
    ['To review', 5],
    ['With Data Loader', 1],
    ['Diagnosed', 2],
  ])('"%s" shows %i and opens the matching list', async (label, count) => {
    renderApp(path());
    await user.click(await screen.findByRole('link', { name: `${label} ${count}` }));
    expect(screen.getByText(`Showing ${count} of 8 patients`)).toBeInTheDocument();
  });

  it('lists the patients who have waited longest first', async () => {
    renderApp(path());
    await findHeading('Overview');
    const items = region('Waiting for your review').getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('KEN-001');
  });

  it('counts patients without biomarkers only for doctors with permission', async () => {
    renderApp(path());
    expect(await screen.findByRole('link', { name: 'No biomarkers yet 7' })).toBeInTheDocument();
    cleanup();
    renderApp(path(), serviceFor('Doctor'));
    await findHeading('Overview');
    expect(screen.queryByText('No biomarkers yet')).not.toBeInTheDocument();
  });
});

describe('patient profile', () => {
  it('shows key facts, any form, and the pictures', async () => {
    renderApp(path('/patients/KEN-002'));
    expect(await findHeading('KEN-002')).toBeInTheDocument();
    expect(screen.getByText('9.6 g/dL')).toBeInTheDocument();
    expect(screen.getByText('5.5 hours')).toBeInTheDocument();
    expect(screen.getByText('39 years')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'All forms' }));
    await user.selectOptions(screen.getByLabelText('Form'), 'Kisumu lab results');
    expect(screen.getByText('139 mmol/L')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Ultrasound' }));
    await user.click(button('Click to enlarge KEN-002-ultrasound-1.svg'));
    await user.click(button('Zoom in'));
    expect(screen.getByText('Zoom 150%')).toBeInTheDocument();
  });

  it('adds a comment without unlocking the record', async () => {
    renderApp(path('/patients/KEN-001'));
    await user.click(await screen.findByRole('button', { name: 'Comment' }));
    await user.click(button('Add comment'));
    expect(screen.getByText('Write a comment.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Comment'), 'Looks fine.');
    await user.click(button('Add comment'));
    expect(await screen.findByText('Looks fine.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add diagnosis' })).toBeInTheDocument();
  });

  it('sends a record back for correction, which pauses the diagnosis', async () => {
    renderApp(path('/patients/KEN-002'));
    await user.click(await screen.findByRole('button', { name: 'Comment' }));
    await user.selectOptions(screen.getByLabelText('About'), 'Ultrasound');
    await user.type(screen.getByLabelText('Comment'), 'Check the fibroid size.');
    await user.click(screen.getByRole('checkbox', { name: /must correct/ }));
    await user.click(button('Send to Data Loader'));
    expect(await screen.findByText('With Data Loader')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /diagnosis$/ })).not.toBeInTheDocument();
    expect(region('AI result').getByText(/^Hidden until/)).toBeInTheDocument();
  });

  it('records disagreement with the AI, with a reason', async () => {
    renderApp(path('/patients/KEN-002'));
    await user.click(await screen.findByRole('button', { name: 'Disagree' }));
    await user.click(screen.getByRole('combobox', { name: 'Reason' }));
    await user.click(screen.getByRole('option', { name: 'The data it used is wrong' }));
    await user.click(button('Save'));
    expect(
      await screen.findByText('You disagreed with this result: The data it used is wrong.'),
    ).toBeInTheDocument();
  });

  it('explains when a patient is not there', async () => {
    renderApp(path('/patients/KEN-999'));
    expect(await findHeading('Patient not found')).toBeInTheDocument();
  });
});

describe('diagnosis', () => {
  it('hides the AI, checks the answers, then saves', async () => {
    renderApp(path('/patients/KEN-001'));
    await findHeading('KEN-001');
    expect(region('AI result').getByText(/^Hidden until/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Add diagnosis' }));
    await user.click(await screen.findByRole('button', { name: 'Save diagnosis' }));
    expect(await screen.findByRole('alert')).toHaveFocus();

    await pick('Does she have heavy menstrual bleeding?', 'HMB');
    await pick('How sure are you?', 'Fairly sure');
    await user.click(screen.getByRole('checkbox', { name: 'Fibroids' }));
    await user.type(screen.getByLabelText('Findings that support this'), 'Heavy for 8 days.');
    await pick('Visit', 'Baseline');
    await user.type(screen.getByLabelText('Visit date'), '2026-12-20');
    await pick('Does she know the date of her last period?', 'No');
    await user.selectOptions(screen.getByLabelText('About when was it?'), 'Over 1 month ago');
    await pick('Does she think she may be pregnant?', 'No');
    await pick('Any other new diagnoses?', 'No');
    await pick('Were any drugs given at UNIM?', 'No');
    await pick('Referred elsewhere for treatment?', 'No');
    await user.click(button('Save diagnosis'));

    expect(await findHeading('KEN-001')).toBeInTheDocument();
    expect(region('Your diagnosis').getByText('HMB: Fibroids')).toBeInTheDocument();
    expect(region('AI result').getByText(/no AI result/)).toBeInTheDocument();
  });

  it('asks for a reason when a complete diagnosis changes', async () => {
    renderApp(path('/patients/KEN-002/diagnosis'));
    await findHeading('Diagnosis');
    await pick('How sure are you?', 'Fairly sure');
    await user.click(button('Save changes'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Say why you are changing it.');
    await user.type(screen.getByLabelText('Reason for the change'), 'New scan');
    await user.click(button('Save changes'));
    expect(await findHeading('KEN-002')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByText('Diagnosis saved. Reason: New scan')).toBeInTheDocument();
  });

  it('keeps a draft, and warns before losing changes', async () => {
    renderApp(path('/patients/KEN-001/diagnosis'));
    await findHeading('Diagnosis');
    await pick('Visit', 'Interim');
    await user.click(screen.getByRole('link', { name: 'Back to KEN-001' }));
    expect(screen.getByText('Leave without saving?')).toBeInTheDocument();
    await user.click(button('Keep editing'));
    await user.click(await screen.findByRole('button', { name: 'Save draft' }));
    expect(await screen.findByRole('link', { name: 'Finish diagnosis' })).toBeInTheDocument();
  });

  it('cannot be opened while the record is being corrected', async () => {
    renderApp(path('/patients/KEN-003/diagnosis'));
    expect(await findHeading('Diagnosis not open')).toBeInTheDocument();
  });
});

describe('biomarkers', () => {
  const doctor = (canSeeBiomarkers: boolean) =>
    createMockAuthService({
      status: 'signedIn',
      user: { name: 'Asha Test', role: 'Doctor', canSeeBiomarkers },
    });
  const excel = () =>
    new File([Uint8Array.from(atob(testXlsx), (letter) => letter.charCodeAt(0))], 'chicago.xlsx');

  it('are hidden from doctors without permission', async () => {
    renderApp(path('/patients/KEN-002'), doctor(false));
    await findHeading('KEN-002');
    expect(screen.getByText('Dr. Asha Test')).toBeInTheDocument();
    expect(screen.queryByText('Biomarkers')).not.toBeInTheDocument();
  });

  it.each(['/biomarkers', '/patients/KEN-002/biomarkers'])(
    'cannot be opened at %s without permission',
    async (rest) => {
      renderApp(path(rest), doctor(false));
      expect(await findHeading("You don't have access to this page")).toBeInTheDocument();
    },
  );

  it('can be typed in, and need a reason only when a saved result changes', async () => {
    renderApp(path('/biomarkers'), doctor(true));
    await user.click(await screen.findByRole('link', { name: 'Edit biomarkers for KEN-002' }));
    await user.type(await screen.findByLabelText('CD45'), '60');
    expect(screen.queryByLabelText('Reason for the change')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('IL-6'), '5');
    expect(screen.getByLabelText('Reason for the change')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Reason for the change'), 'Typing mistake');
    await user.click(button('Save changes'));
    await findHeading('KEN-002');
    await user.click(screen.getByRole('tab', { name: 'Biomarkers' }));
    expect(screen.getByText('14.25')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
  });

  it('do not save an empty form', async () => {
    renderApp(path('/patients/KEN-001/biomarkers'), doctor(true));
    await user.click(await screen.findByRole('button', { name: 'Save biomarkers' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter at least one result.');
  });

  it('can be uploaded from Excel, keeping results that are not in the file', async () => {
    renderApp(path('/biomarkers'), doctor(true));
    await user.upload(await screen.findByLabelText('Biomarker file'), excel());
    expect(await screen.findByText('3 rows ready, 2 with problems')).toBeInTheDocument();
    expect(screen.getByText('Columns not used: Batch.')).toBeInTheDocument();
    expect(screen.getByText('No patient has this study ID.')).toBeInTheDocument();
    expect(screen.getByText('IL-6: Enter a number, such as 12.5.')).toBeInTheDocument();
    expect(screen.getByText('3 results. Changes saved IL-6.')).toBeInTheDocument();
    expect(screen.getByText('Row 7')).toBeInTheDocument();

    await user.click(button('Import 3 rows'));
    expect(screen.getByText('Enter the reason.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Why are saved results changing?'), 'Tested again');
    await user.click(button('Import 3 rows'));
    expect(await screen.findByText('Biomarkers imported for 3 patients.')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'KEN-002' }));
    await user.click(await screen.findByRole('tab', { name: 'Biomarkers' }));
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('118')).toBeInTheDocument();
  });

  it.each([
    [new File(['x'], 'chicago.pdf'), 'Choose an Excel (.xlsx) or CSV file.'],
    [new File(['x'], 'chicago.xlsx'), /^We couldn't read this file/],
    [new File([biomarkerTemplate], 'empty.csv'), 'This file has no results in it.'],
    [new File(['IL-6\n3'], 'no-id.csv'), 'The first row must have a "Study ID" column.'],
  ])('explain why a file cannot be used', async (file, message) => {
    renderApp(path('/biomarkers'), doctor(true));
    const input = await screen.findByLabelText('Biomarker file');
    await userEvent.setup({ applyAccept: false }).upload(input, file);
    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});

describe('rules', () => {
  it('has valid sample data', () => {
    for (const { diagnosis } of mockPatients) {
      if (diagnosis?.saved !== 'complete') continue;
      expect(checkFields(diagnosisGroups, diagnosis.values)).toEqual({});
    }
  });

  it('asks for causes only when she has HMB', () => {
    expect(checkFields(diagnosisGroups, { ...sampleDiagnosis, causes: '' })).toHaveProperty(
      'causes',
    );
    expect(
      checkFields(diagnosisGroups, { ...sampleDiagnosis, hmb: 'normal-bleeding', causes: '' }),
    ).toEqual({});
  });

  it('says a test was not done rather than leaving it blank', () => {
    const facts = getKeyFacts(mockPatients[0]!).flatMap((group) => group.facts);
    expect(facts.find(({ label }) => label === 'vWF activity')?.value).toBe('Not done');
  });

  it('refuses changes that break the rules', async () => {
    const service = createMockDoctorService();
    await expect(
      service.saveDiagnosis('KEN-003', { saved: 'complete', values: sampleDiagnosis }),
    ).rejects.toThrow();
    await expect(
      service.saveDiagnosis('KEN-001', { saved: 'complete', values: {} }),
    ).rejects.toThrow();
    await expect(service.answerAi('KEN-001', { agrees: true })).rejects.toThrow();
    await expect(
      service.addComment('KEN-003', { text: 'Again', needsCorrection: true }),
    ).rejects.toThrow();
  });

  it('turns a complete diagnosis into a draft when a correction is needed', async () => {
    const service = createMockDoctorService();
    const patients = await service.addComment('KEN-002', { text: 'Check', needsCorrection: true });
    const patient = patients.find(({ studyId }) => studyId === 'KEN-002')!;
    expect(getPatientStatus(patient)).toBe('withDataLoader');
    expect(patient.diagnosis?.saved).toBe('draft');
  });
});

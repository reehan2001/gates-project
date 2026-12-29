import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockAuthService } from '../auth/mockAuthService';
import type { Role } from '../auth/roles';
import { renderApp } from '../test/renderApp';
import { LAB_COLUMNS, labTemplate } from './labFile';
import { sampleValues } from './mockRecords';

const user = userEvent.setup();
const path = (rest = '') => `/dataloader${rest}`;
const findHeading = (name: string) => screen.findByRole('heading', { level: 1, name });
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const link = (name: string | RegExp) => screen.getByRole('link', { name });
const region = (name: string) => within(screen.getByRole('region', { name }));

async function choose(label: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(screen.getByRole('option', { name: option }));
}

async function replace(label: string, value: string) {
  const input = screen.getByLabelText(label);
  await user.clear(input);
  await user.type(input, value);
}

async function openFindings() {
  await user.click(await screen.findByRole('button', { name: /^Sonographer's findings/ }));
  return screen.getByLabelText('Endometrial thickness, mm');
}

function serviceFor(role: Role | null) {
  return createMockAuthService({ status: 'signedIn', user: { name: 'Test user', role } });
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe('who can open the Data Loader pages', () => {
  it('opens by address in mock mode, and signs out to the login page', async () => {
    const router = renderApp(path());
    expect(await findHeading('Overview')).toBeInTheDocument();
    await user.click(button(/Account menu/));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(await findHeading('Sign in')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it.each([
    '',
    '/participants',
    '/participants/KEN-006/diary',
    '/issues',
    '/import',
    '/recycle-bin',
  ])('sends signed-out people from "%s" to login outside mock mode', async (rest) => {
    vi.stubEnv('VITE_AUTH_MODE', 'msal');
    renderApp(path(rest));
    expect(await findHeading('Sign in')).toBeInTheDocument();
  });

  it.each([
    ['Doctor', "You don't have access to this page"],
    ['Viewer', "You don't have access to this page"],
    ['Admin', "You don't have access to this page"],
    [null, 'Your account is waiting for approval'],
  ] as const)('role %s sees "%s"', async (role, heading) => {
    renderApp(path(), serviceFor(role));
    expect(await findHeading(heading)).toBeInTheDocument();
  });

  it('shows a plain message when records cannot be loaded', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'msal');
    renderApp(path(), serviceFor('DataLoader'));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the records.");
    expect(button('Try again')).toBeInTheDocument();
  });
});

describe('overview and participants', () => {
  it.each([
    ['Missing data', 3],
    ['Has errors', 3],
    ['Doctor commented', 1],
    ['Updated to database', 3],
  ])('"%s" shows %i and opens the matching list', async (label, count) => {
    renderApp(path());
    await user.click(await screen.findByRole('link', { name: `${label} ${count}` }));
    expect(await findHeading('Participants')).toBeInTheDocument();
    expect(screen.getByText(`Showing ${count} of 12 participants`)).toBeInTheDocument();
  });

  it('lists records that are ready to update after those with problems', async () => {
    renderApp(path());
    const items = within(
      await screen.findByRole('region', { name: 'Needs attention' }),
    ).getAllByRole('listitem');
    expect(items).toHaveLength(9);
    expect(items.at(-1)).toHaveTextContent('KEN-007Ready to updateUpdate database');
  });

  it('searches, filters and opens a record', async () => {
    renderApp(path('/participants'));
    await user.type(await screen.findByLabelText('Search by study ID'), ' ken-004 ');
    expect(screen.getByText('Showing 1 of 12 participants')).toBeInTheDocument();
    await choose('Status', 'Updated to database');
    expect(screen.getByText('Showing 0 of 12 participants')).toBeInTheDocument();
    await choose('Status', 'Has errors');
    await user.click(link('KEN-004'));
    expect(await findHeading('KEN-004')).toBeInTheDocument();
    expect(screen.getByText(/Haemoglobin: Must be between/)).toBeInTheDocument();
  });

  it('gives each new participant the next study ID', async () => {
    renderApp(path('/participants'));
    for (const id of ['KEN-013', 'KEN-014']) {
      await user.click(await screen.findByRole('button', { name: 'Add participant' }));
      const dialog = within(screen.getByRole('dialog', { name: 'Add participant' }));
      expect(dialog.getByText(id)).toBeInTheDocument();
      expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
      await user.click(dialog.getByRole('button', { name: 'Add' }));
      expect(await findHeading(id)).toBeInTheDocument();
      expect(screen.getByText('0 of 7 complete')).toBeInTheDocument();
      await user.click(link('Participants'));
    }
    expect(await screen.findByText('Showing 14 of 14 participants')).toBeInTheDocument();
  });

  it('says when a participant or form does not exist', async () => {
    renderApp(path('/participants/KEN-999'));
    expect(await findHeading('Participant not found')).toBeInTheDocument();
    renderApp(path('/participants/KEN-006/unknown'));
    expect(await findHeading('Form not found')).toBeInTheDocument();
  });
});

describe('entering data', () => {
  it('fills in a missing part, then submits the record', async () => {
    renderApp(path('/participants/KEN-006'));
    await user.click(await screen.findByRole('link', { name: 'Fill in: Cup volume' }));

    await user.click(button('Next'));
    expect(screen.getByRole('heading', { name: 'Measurements' })).toBeInTheDocument();
    await user.click(button('Save as complete'));
    expect(screen.getByRole('alert')).toHaveFocus();
    await user.click(button('Volume: Enter a value.'));
    expect(screen.getByLabelText('Volume, mL')).toHaveFocus();

    await user.click(button('Received in the lab: Enter a value.'));
    expect(screen.getByLabelText('Received in the lab')).toHaveFocus();
    await user.type(screen.getByLabelText('Received in the lab'), '2026-12-10T13:15');
    await replace('Temperature on arrival, °C', '24');
    await user.click(button('Next'));
    await replace('Volume, mL', '18');
    await replace('Mass, g', '19');
    await user.click(
      within(screen.getByRole('radiogroup', { name: 'Clots seen?' })).getByLabelText('Yes'),
    );
    await user.click(
      within(screen.getByRole('radiogroup', { name: /spilled/ })).getByLabelText('No'),
    );
    await user.click(button('Save as complete'));

    expect(await screen.findByText('Cup volume saved.')).toBeInTheDocument();
    expect(await findHeading('KEN-006')).toBeInTheDocument();
    await user.click(button('Update database'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Update' }));
    expect(await screen.findByText(/This record is saved and locked/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Edit/ })).not.toBeInTheDocument();
    expect(region('History').getByText('Database updated')).toBeInTheDocument();
  });

  it('saves an unfinished form as a draft and reopens it', async () => {
    renderApp(path('/participants/KEN-011/ultrasound'));
    await user.type(await openFindings(), '7');
    await user.click(button('Save draft'));
    await user.click(await screen.findByRole('link', { name: 'Continue: Ultrasound' }));
    await openFindings();
    expect(screen.getByLabelText('Endometrial thickness, mm')).toHaveValue('7');
    expect(screen.getByText('Fibroids seen?')).toBeInTheDocument();
    expect(screen.queryByLabelText('Number of fibroids')).not.toBeInTheDocument();
  });

  it('needs a reason to change completed data, and records it', async () => {
    renderApp(path('/participants/KEN-004/kisumuLabs'));
    expect(await screen.findByLabelText('Haemoglobin, g/dL')).toHaveValue('132');
    expect(screen.getByLabelText('Haemoglobin, g/dL')).toBeInvalid();
    expect(screen.queryByLabelText('Reason for the change')).not.toBeInTheDocument();
    await replace('Haemoglobin, g/dL', '13.2');
    await user.click(button('Save changes'));
    expect(screen.getByRole('alert')).toHaveTextContent('Say why you are changing');
    await user.type(screen.getByLabelText('Reason for the change'), 'Typing mistake');
    await user.click(button('Save changes'));
    expect(await findHeading('KEN-004')).toBeInTheDocument();
    expect(region('History').getByText(/Reason: Typing mistake/)).toBeInTheDocument();
    expect(screen.getByText('Ready to update')).toBeInTheDocument();
  });

  it('asks before leaving with unsaved changes', async () => {
    const router = renderApp(path('/participants/KEN-011/ultrasound'));
    await user.type(await openFindings(), '7');
    await user.click(link('Overview'));
    await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toMatch(/ultrasound$/);
    await user.click(link('Overview'));
    await user.click(await screen.findByRole('button', { name: 'Leave' }));
    expect(await findHeading('Overview')).toBeInTheDocument();
  });

  it('shows a submitted form as read only', async () => {
    renderApp(path('/participants/KEN-001/diary'));
    expect(await screen.findByLabelText('Day of period')).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^Save/ })).not.toBeInTheDocument();
  });

  it('marks a part as not available with a reason', async () => {
    renderApp(path('/participants/KEN-011'));
    await user.click(await screen.findByRole('button', { name: 'Not available: Ultrasound' }));
    await user.click(button('Mark not available'));
    expect(screen.getByText('Choose a reason.')).toBeInTheDocument();
    await choose('Reason', 'Participant declined');
    await user.click(button('Mark not available'));
    expect(await region('Forms').findByText('Participant declined')).toBeInTheDocument();
    expect(button('Update database')).toBeEnabled();
  });

  it("answers the doctor's comment before submitting again", async () => {
    renderApp(path('/participants/KEN-003'));
    expect(await screen.findByText(/endometrial thickness looks wrong/)).toBeInTheDocument();
    await user.click(button('Update database'));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Update' }));
    expect(dialog.getByText("Answer the doctor's comment.")).toBeInTheDocument();
    await user.type(dialog.getByLabelText('What did you check or change?'), 'Checked, correct');
    await user.click(dialog.getByRole('button', { name: 'Update' }));
    expect(await screen.findByText(/This record is saved and locked/)).toBeInTheDocument();
  });
});

describe('ultrasound pictures', () => {
  it('renames pictures, rejects other files and needs the privacy check', async () => {
    renderApp(path('/participants/KEN-011/ultrasound'));
    await user.click(await screen.findByRole('button', { name: /^Pictures/ }));
    const input = screen.getByLabelText('Ultrasound pictures');
    const files = [
      new File(['x'], 'jane-doe.png', { type: 'image/png' }),
      new File(['x'], 'jane-doe.dcm', { type: 'application/dicom' }),
    ];
    await userEvent.setup({ applyAccept: false }).upload(input, files);
    expect(screen.getByText('KEN-011-ultrasound-1.png')).toBeInTheDocument();
    expect(screen.getByText('File 2 is not a JPEG or PNG picture.')).toBeInTheDocument();
    expect(screen.queryByText(/jane/)).not.toBeInTheDocument();

    await user.click(button('Save draft'));
    expect(screen.getAllByText(/Check the pictures/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('checkbox', { name: /I checked every picture/ }));
    await user.click(button('Save draft'));
    expect(await findHeading('KEN-011')).toBeInTheDocument();
  });
});

describe('issues and import', () => {
  it('lists every problem and opens the right form', async () => {
    renderApp(path('/issues'));
    expect(await findHeading('Issues')).toBeInTheDocument();
    expect(screen.getByText(/Height: Must be between/)).toBeInTheDocument();
    await user.click(link('Fix: KEN-008, Menstrual diary'));
    expect(await findHeading('Menstrual diary')).toBeInTheDocument();
  });

  it('switches between kinds of issue', async () => {
    renderApp(path('/issues'));
    await user.click(await screen.findByRole('tab', { name: 'Missing data (11)' }));
    await user.click(link('Fill in: KEN-012, Medical history and exam'));
    expect(await findHeading('Medical history and exam')).toBeInTheDocument();
  });

  it('previews a lab file and imports only the good rows', async () => {
    renderApp(path('/import'));
    const line = (studyId: string) =>
      LAB_COLUMNS.map((name) => ({ ...sampleValues.kisumuLabs, studyId })[name] ?? '').join(',');
    const file = new File([`${labTemplate}${line('KEN-012')}\n${line('KEN-999')}`], 'labs.csv');
    await user.upload(await screen.findByLabelText('Lab results file'), file);
    expect(await screen.findByText('1 row ready, 1 with problems')).toBeInTheDocument();
    await user.click(button('Import 1 row'));
    expect(await screen.findByText('Lab results imported for 1 participant.')).toBeInTheDocument();
    expect(screen.queryByText(/with problems/)).not.toBeInTheDocument();
  });

  it('explains a file of the wrong type', async () => {
    renderApp(path('/import'));
    const input = await screen.findByLabelText('Lab results file');
    await userEvent
      .setup({ applyAccept: false })
      .upload(input, new File(['x'], 'labs.xlsx', { type: 'application/x' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a CSV file');
  });
});

describe('forms from the study document', () => {
  it('moves through the survey one section at a time, and follows the answers', async () => {
    renderApp(path('/participants/KEN-011/survey'));
    expect(await screen.findByRole('heading', { name: 'Background' })).toBeInTheDocument();
    expect(screen.getByText(/Section 1 of 17/)).toBeInTheDocument();
    await user.click(button(/^Pregnancy history/));
    expect(screen.queryByText('Number of pregnancies')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Ever been pregnant?'), 'Yes');
    expect(screen.getByText('Number of pregnancies')).toBeInTheDocument();
  });

  it('warns straight away about an answer that needs the nurse', async () => {
    renderApp(path('/participants/KEN-011/survey'));
    await user.click(await screen.findByRole('button', { name: /^Mood/ }));
    await user.selectOptions(screen.getByLabelText(/better off dead/), 'Several days');
    expect(screen.getByText(/Tell the study nurse now/)).toBeInTheDocument();
  });

  it('keeps "None" apart from other answers', async () => {
    renderApp(path('/participants/KEN-011/screening'));
    await user.click(await screen.findByRole('button', { name: /^Exclusion/ }));
    const methods = within(screen.getByRole('group', { name: 'Family planning methods used now' }));
    expect(methods.getByLabelText('None')).toBeChecked();
    await user.click(methods.getByLabelText('Injection'));
    expect(methods.getByLabelText('None')).not.toBeChecked();
    await user.click(methods.getByLabelText('IUD'));
    expect(screen.getByText('Not eligible: she uses an IUD.')).toBeInTheDocument();
    await user.click(methods.getByLabelText('None'));
    expect(methods.getByLabelText('IUD')).not.toBeChecked();
  });
});

describe('top bar', () => {
  it('shows unread messages, opens the record and marks them as read', async () => {
    renderApp(path());
    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }));
    await user.click(screen.getByRole('button', { name: /Doctor.*Commented on KEN-003/ }));
    expect(await findHeading('KEN-003')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }));
    await user.click(button('Mark all as read'));
    expect(
      await screen.findByRole('button', { name: 'Notifications, 0 unread', hidden: true }),
    ).toBeInTheDocument();
  });

  it('accepts a profile photo and explains a wrong file', async () => {
    renderApp(path());
    const input = await screen.findByLabelText('Profile photo');
    await user.upload(input, new File(['x'], 'me.png', { type: 'image/png' }));
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    await userEvent
      .setup({ applyAccept: false })
      .upload(input, new File(['x'], 'me.pdf', { type: 'application/pdf' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a JPEG or PNG photo');
  });

  it('says so when signing out fails', async () => {
    const signOut = () => Promise.reject(new Error('raw detail'));
    renderApp(path(), { ...serviceFor('DataLoader'), signOut });
    await user.click(await screen.findByRole('button', { name: /Account menu/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't sign you out.");
  });
});

describe('deleting and restoring', () => {
  it('deletes from the list with a reason, then restores from the recycle bin', async () => {
    renderApp(path('/participants'));
    expect(await screen.findByRole('link', { name: 'Edit KEN-006' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete KEN-001' })).not.toBeInTheDocument();

    await user.click(button('Delete KEN-006'));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete KEN-006?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete' }));
    expect(dialog.getByText('Choose a reason.')).toBeInTheDocument();
    await choose('Reason', 'Duplicate record');
    await user.click(button('Delete'));
    expect(await screen.findByText('Showing 11 of 11 participants')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'KEN-006' })).not.toBeInTheDocument();

    await user.click(link('Recycle bin'));
    expect(await findHeading('Recycle bin')).toBeInTheDocument();
    expect(screen.getByText('Duplicate record')).toBeInTheDocument();
    await user.click(button('Restore KEN-006'));
    expect(await screen.findByText('The recycle bin is empty.')).toBeInTheDocument();
    await user.click(link('Participants'));
    expect(await screen.findByText('Showing 12 of 12 participants')).toBeInTheDocument();
  });

  it('deletes from the record page and returns to the list', async () => {
    const router = renderApp(path('/participants/KEN-012'));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await choose('Reason', 'Added by mistake');
    await user.click(button('Delete'));
    expect(await findHeading('Participants')).toBeInTheDocument();
    await act(() => router.navigate(path('/participants/KEN-012')));
    expect(await findHeading('In the recycle bin')).toBeInTheDocument();
  });

  it('does not offer to delete a submitted record', async () => {
    renderApp(path('/participants/KEN-001'));
    expect(await findHeading('KEN-001')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });
});

describe('light and dark mode', () => {
  it('switches, remembers the choice and leaves the login page alone', async () => {
    renderApp(path());
    await user.click(await screen.findByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement.style.colorScheme).toBe('dark');
    cleanup();
    expect(document.documentElement.style.colorScheme).toBe('');

    renderApp(path());
    await user.click(await screen.findByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('still works when the browser blocks storage', async () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    renderApp(path());
    await user.click(await screen.findByRole('button', { name: 'Switch to dark mode' }));
    expect(button('Switch to light mode')).toBeInTheDocument();
  });
});

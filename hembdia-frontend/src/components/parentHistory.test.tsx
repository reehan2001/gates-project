import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

const user = userEvent.setup();
const findHeading = (name: string) => screen.findByRole('heading', { level: 1, name });

afterEach(() => localStorage.clear());

describe.each([
  {
    role: 'Data Loader',
    home: '/dataloader',
    list: '/dataloader/participants',
    title: 'Participants',
    form: 'survey',
    formTitle: 'Survey',
  },
  {
    role: 'Doctor',
    home: '/doctor',
    list: '/doctor/patients',
    title: 'Patients',
    form: 'diagnosis',
    formTitle: 'Diagnosis',
  },
])('the back arrow for the $role', ({ home, list, title, form, formTitle }) => {
  it('goes from a record to the list, even when it was opened from the overview', async () => {
    const router = renderApp(home);
    await user.click((await screen.findAllByRole('link', { name: /^KEN-/ }))[0]!);
    await screen.findByRole('heading', { level: 1, name: /^KEN-/ });
    await act(() => router.navigate(-1));
    expect(await findHeading(title)).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(await findHeading('Overview')).toBeInTheDocument();
  });

  it('goes from a form to its record, then to the list, when opened by address', async () => {
    const router = renderApp(`${list}/KEN-001/${form}`);
    await findHeading(formTitle);
    await act(() => router.navigate(-1));
    expect(await findHeading('KEN-001')).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(await findHeading(title)).toBeInTheDocument();
  });

  it('keeps the filter of the list', async () => {
    const router = renderApp(`${list}?status=${home === '/doctor' ? 'diagnosed' : 'submitted'}`);
    await user.click(await screen.findByRole('link', { name: 'KEN-002' }));
    await findHeading('KEN-002');
    await act(() => router.navigate(-1));
    await findHeading(title);
    expect(router.state.location.search).toMatch(/^\?status=/);
  });
});

it('goes to the list after adding a participant from the overview', async () => {
  const router = renderApp('/dataloader');
  await user.click(await screen.findByRole('button', { name: 'Add participant' }));
  await user.click(screen.getByRole('button', { name: 'Add' }));
  await findHeading('KEN-013');
  await act(() => router.navigate(-1));
  expect(await findHeading('Participants')).toBeInTheDocument();
});

it('does not reopen a form that was just saved', async () => {
  const router = renderApp('/doctor/patients');
  await user.click(await screen.findByRole('link', { name: 'KEN-001' }));
  await user.click(await screen.findByRole('link', { name: 'Add diagnosis' }));
  await user.click(await screen.findByRole('radio', { name: 'Interim' }));
  await user.click(screen.getByRole('button', { name: 'Save draft' }));
  await findHeading('KEN-001');
  await act(() => router.navigate(-1));
  expect(await findHeading('Patients')).toBeInTheDocument();
});

it('uses the back arrow for the "Back to" link, so the arrow does not loop', async () => {
  const router = renderApp('/dataloader');
  await user.click((await screen.findAllByRole('link', { name: /^KEN-/ }))[0]!);
  await user.click(await screen.findByRole('link', { name: 'Back to participants' }));
  await findHeading('Participants');
  await act(() => router.navigate(-1));
  expect(await findHeading('Overview')).toBeInTheDocument();
});

it('still warns before unsaved answers are lost', async () => {
  const router = renderApp('/doctor/patients/KEN-001/diagnosis');
  await user.click(await screen.findByRole('radio', { name: 'Interim' }));
  await act(() => router.navigate(-1));
  await user.click(await screen.findByRole('button', { name: 'Leave' }));
  expect(await findHeading('KEN-001')).toBeInTheDocument();
});

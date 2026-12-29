import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createMockAuthService } from '../auth/mockAuthService';
import { renderApp } from '../test/renderApp';

const send = () => userEvent.click(screen.getByRole('button', { name: 'Send for approval' }));

async function fillIn(email = 'test.person@example.test') {
  await userEvent.type(await screen.findByLabelText('First name'), '  Test ');
  await userEvent.type(screen.getByLabelText('Last name'), 'Person');
  await userEvent.type(screen.getByLabelText('Email address'), email);
}

function renderPage(requestAccount = vi.fn(async () => {})) {
  const router = renderApp('/create-account', { ...createMockAuthService(), requestAccount });
  return { router, requestAccount };
}

describe('create account page', () => {
  it('opens from the login page', async () => {
    const router = renderApp('/login');
    await userEvent.click(await screen.findByRole('link', { name: 'Create an account' }));
    expect(router.state.location.pathname).toBe('/create-account');
  });

  it('sends the details, then confirms and moves focus to the message', async () => {
    const { router, requestAccount } = renderPage();
    await fillIn();
    await send();

    const heading = await screen.findByRole('heading', { name: 'Request sent' });
    expect(heading).toHaveFocus();
    expect(requestAccount).toHaveBeenCalledExactlyOnceWith({
      firstName: 'Test',
      lastName: 'Person',
      email: 'test.person@example.test',
    });
    expect(screen.getByText(/sent to an administrator for approval/)).toBeInTheDocument();
    expect(screen.getByText('test.person@example.test')).toBeInTheDocument();

    // Personal details must stay out of the URL and browser storage.
    expect(router.state.location).toMatchObject({ pathname: '/create-account', search: '' });
    expect(sessionStorage).toHaveLength(0);
    expect(localStorage).toHaveLength(0);

    await userEvent.click(screen.getByRole('link', { name: 'Back to sign in' }));
    expect(router.state.location.pathname).toBe('/login');
  });

  it('explains what is missing and focuses the first problem', async () => {
    const { requestAccount } = renderPage();
    await screen.findByLabelText('First name');
    await send();
    expect(screen.getByLabelText('First name')).toHaveFocus();
    expect(screen.getByLabelText('First name')).toHaveAccessibleDescription(
      'Enter your first name.',
    );
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(requestAccount).not.toHaveBeenCalled();

    // Fixing a field clears its own message and leaves the others.
    await userEvent.type(screen.getByLabelText('First name'), 'Test');
    expect(screen.queryByText('Enter your first name.')).not.toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
  });

  it('rejects an email address that is not valid', async () => {
    const { requestAccount } = renderPage();
    await fillIn('not-an-email');
    await send();
    expect(screen.getByLabelText('Email address')).toBeInvalid();
    expect(screen.getByLabelText('Email address')).toHaveFocus();
    expect(requestAccount).not.toHaveBeenCalled();
  });

  it('prevents sending twice while in progress', async () => {
    renderPage(vi.fn(() => new Promise<void>(() => {})));
    await fillIn();
    await send();
    expect(screen.getByRole('button', { name: /Send for approval/ })).toBeDisabled();
  });

  it('keeps the details and shows a plain message if sending fails', async () => {
    renderPage(vi.fn(() => Promise.reject(new Error('raw detail'))));
    await fillIn();
    await send();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't send your details. Please try again.",
    );
    expect(screen.queryByText(/raw detail/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Last name')).toHaveValue('Person');
  });

  it('never asks for a role or password', async () => {
    renderPage();
    await screen.findByLabelText('First name');
    expect(screen.getAllByRole('textbox')).toHaveLength(3);
    expect(screen.queryByLabelText(/role|password/i)).not.toBeInTheDocument();
  });
});

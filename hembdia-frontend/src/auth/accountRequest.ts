/** What a new person tells us. Never add a role here: only an administrator gives roles. */
export interface AccountRequest {
  firstName: string;
  lastName: string;
  email: string;
}

export type AccountRequestErrors = Partial<Record<keyof AccountRequest, string>>;

export function trimAccountRequest(values: AccountRequest): AccountRequest {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
  };
}

/** Checks trimmed values. An empty result means there are no problems. */
export function validateAccountRequest(values: AccountRequest): AccountRequestErrors {
  const errors: AccountRequestErrors = {};
  if (!values.firstName) errors.firstName = 'Enter your first name.';
  if (!values.lastName) errors.lastName = 'Enter your last name.';
  if (!values.email) errors.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Enter a valid email address, like name@example.com.';
  }
  return errors;
}

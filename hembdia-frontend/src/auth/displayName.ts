import type { AuthUser } from './AuthService';

/** A doctor's name always starts with "Dr.". */
export function displayName({ name, role }: AuthUser): string {
  return role === 'Doctor' && !/^dr\b/i.test(name) ? `Dr. ${name}` : name;
}

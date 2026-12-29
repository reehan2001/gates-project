export const ROLES = ['DataLoader', 'Doctor', 'Viewer', 'Admin'] as const;

export type Role = (typeof ROLES)[number];

export const roleLabels: Record<Role, string> = {
  DataLoader: 'Data loader',
  Doctor: 'Doctor',
  Viewer: 'Viewer',
  Admin: 'Admin',
};

export function isRole(value: unknown): value is Role {
  return ROLES.some((role) => role === value);
}

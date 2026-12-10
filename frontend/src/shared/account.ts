import type { UserRole } from '../types';

export const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super administrador',
  ADMIN: 'Administrador',
  EDITOR: 'Editor',
};

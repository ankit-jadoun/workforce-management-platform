import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';

export function assertDepartmentAdmin(actor: AuthContext): void {
  if (!['super_admin', 'hr_manager'].includes(actor.role)) {
    throw new AppError(403, 'FORBIDDEN', 'Only HR Managers and Super Admins can manage departments.');
  }
}

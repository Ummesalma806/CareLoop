import { ROLES, ADMIN_LEVELS } from '../config/constants.js';

/**
 * One central place for "who can see which tickets".
 *   customer      -> only own tickets
 *   agent         -> tickets of own branch
 *   branch admin  -> tickets of own branch
 *   super admin   -> every branch of their own institute (never another institute)
 */
export function ticketScope(user) {
  if (user.role === ROLES.CUSTOMER) return { customer: user._id };
  if (user.role === ROLES.ADMIN && user.adminLevel === ADMIN_LEVELS.SUPER) return { organization: user.organization };
  return { branch: user.branch };
}

import { apiData } from '../api';
import type {
  AccountDeletionStatus,
  UpdateMeRequest,
  User,
} from '../types/user';

/** GET /me */
export const getMe = (signal?: AbortSignal) =>
  apiData<User>('/me', { signal });

/** PATCH /me */
export const updateMe = (body: UpdateMeRequest) =>
  apiData<User>('/me', { method: 'PATCH', body });

/** GET /me/account-deletion */
export const getAccountDeletion = (signal?: AbortSignal) =>
  apiData<AccountDeletionStatus>('/me/account-deletion', { signal });

/** POST /me/account-deletion — `confirmation` must be the literal "DELETE". */
export const requestAccountDeletion = (reason?: string) =>
  apiData<AccountDeletionStatus>('/me/account-deletion', {
    method: 'POST',
    body: { confirmation: 'DELETE', reason: reason || null },
  });

/** DELETE /me/account-deletion — cancel during the 30-day grace period. */
export const cancelAccountDeletion = () =>
  apiData<AccountDeletionStatus>('/me/account-deletion', {
    method: 'DELETE',
  });

import { useRef, useState } from 'react';

import { deleteAccount } from '../services/auth';
import { toAuthError } from '../services/auth-errors';
import type { AuthErrorCode } from '../types';

/**
 * State and behavior of deleting the signed-in account.
 *
 * - Deleting is a second step (`start`), confirmed with the account's password.
 * - An empty password isn't sent (`passwordMissing`); a failed request says why (`error`) and
 *   keeps the step open. Editing the password clears both.
 * - Once the account is deleted, Firebase signs out and the account screen follows `useAuth`.
 */
export function useDeleteAccount() {
  const [confirming, setConfirming] = useState(false);
  const [password, setPasswordValue] = useState('');
  const [passwordMissing, setPasswordMissing] = useState(false);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [deleting, setDeleting] = useState(false);
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const busyNow = useRef(false);

  function reset(open: boolean) {
    setConfirming(open);
    setPasswordValue('');
    setPasswordMissing(false);
    setError(null);
  }

  function setPassword(value: string) {
    setPasswordValue(value);
    setPasswordMissing(false);
    setError(null);
  }

  /** Deletes the account; resolves to whether it was deleted. */
  async function confirm(): Promise<boolean> {
    if (busyNow.current) return false;
    if (!password) {
      setPasswordMissing(true);
      return false;
    }
    busyNow.current = true;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount(password);
      return true;
    } catch (failure) {
      setError(toAuthError(failure).code);
      return false;
    } finally {
      busyNow.current = false;
      setDeleting(false);
    }
  }

  return {
    confirming,
    password,
    passwordMissing,
    error,
    deleting,
    start: () => reset(true),
    cancel: () => reset(false),
    setPassword,
    confirm,
  };
}

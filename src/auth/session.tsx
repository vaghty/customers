import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getMe } from '@/api/clients';
import { logout as apiLogout } from '@/api/auth';
import { onAuthFailure } from '@/api/http';
import type { ClientResponse, VerifyOtpResponse } from '@/api/types';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '@/auth/tokenStore';

type SessionStatus = 'anonymous' | 'authenticated' | 'restoring';

interface SessionContextValue {
  status: SessionStatus;
  client: ClientResponse | null;
  login: (tokens: VerifyOtpResponse) => Promise<void>;
  logout: () => Promise<void>;
  updateClient: (client: ClientResponse) => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>(() =>
    getAccessToken() || getRefreshToken() ? 'restoring' : 'anonymous',
  );
  const [client, setClient] = useState<ClientResponse | null>(null);
  const restored = useRef(false);

  useEffect(() => {
    // Kick off restoration once. The ref survives StrictMode's dev remount, so
    // the second setup is skipped — but crucially we never cancel the in-flight
    // request's state update, so it always resolves the 'restoring' status.
    if (restored.current) return;
    restored.current = true;

    if (!getAccessToken() && !getRefreshToken()) return; // already 'anonymous'

    void (async () => {
      try {
        // Sends the stored access token; on 401 the http layer refreshes
        // (single-flight) and retries, so a lapsed access token still restores.
        const me = await getMe();
        setClient(me);
        setStatus('authenticated');
      } catch {
        clearTokens();
        setClient(null);
        setStatus('anonymous');
      }
    })();
  }, []);

  useEffect(
    () =>
      onAuthFailure(() => {
        setClient(null);
        setStatus('anonymous');
      }),
    [],
  );

  const login = useCallback(async (tokens: VerifyOtpResponse) => {
    setTokens(tokens);
    const me = await getMe();
    setClient(me);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await apiLogout({ refreshToken });
    } catch {
      // Best-effort — the client signs out locally regardless.
    }
    clearTokens();
    setClient(null);
    setStatus('anonymous');
  }, []);

  const updateClient = useCallback((next: ClientResponse) => {
    setClient(next);
  }, []);

  return (
    <SessionContext.Provider
      value={{ status, client, login, logout, updateClient }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

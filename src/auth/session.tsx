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
import { logout as apiLogout, refresh as apiRefresh } from '@/api/auth';
import { onAuthFailure } from '@/api/http';
import type { ClientResponse, VerifyOtpResponse } from '@/api/types';
import { clearTokens, getRefreshToken, setTokens } from '@/auth/tokenStore';

type SessionStatus = 'anonymous' | 'authenticated' | 'restoring';

interface SessionContextValue {
  status: SessionStatus;
  client: ClientResponse | null;
  login: (tokens: VerifyOtpResponse) => Promise<void>;
  logout: () => Promise<void>;
  updateClient: (client: ClientResponse) => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>(() =>
    getRefreshToken() ? 'restoring' : 'anonymous',
  );
  const [client, setClient] = useState<ClientResponse | null>(null);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;

    const refreshToken = getRefreshToken();
    if (!refreshToken) return; // initial state already reflects 'anonymous'

    let cancelled = false;
    void (async () => {
      try {
        const tokens = await apiRefresh({ refreshToken });
        setTokens(tokens);
        const me = await getMe();
        if (cancelled) return;
        setClient(me);
        setStatus('authenticated');
      } catch {
        clearTokens();
        if (!cancelled) {
          setClient(null);
          setStatus('anonymous');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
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
    <SessionContext.Provider value={{ status, client, login, logout, updateClient }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

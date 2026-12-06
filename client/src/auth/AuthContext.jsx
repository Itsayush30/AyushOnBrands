import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, uauth } from '../api.js';
import AuthModal from '../components/AuthModal.jsx';

// Login is optional: visitors can read everything without an account.
// Logging in is only needed to comment.
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const KEY = 'iub-user';
const cached = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (uauth.get() ? cached() : null));
  const [modal, setModal] = useState(null); // { mode: 'login' | 'signup', reason: string, after?: () => void }

  const store = (token, u) => { uauth.set(token); localStorage.setItem(KEY, JSON.stringify(u)); setUser(u); };
  const logout = useCallback(() => { uauth.clear(); localStorage.removeItem(KEY); setUser(null); }, []);

  // Re-check a saved session on page load; expired or invalid tokens are dropped.
  useEffect(() => {
    if (!uauth.get()) return;
    api.me()
      .then((r) => { localStorage.setItem(KEY, JSON.stringify(r.user)); setUser(r.user); })
      .catch(() => { if (!uauth.get()) logout(); });
  }, [logout]);

  // api.js fires this when the server says the session is no longer valid.
  useEffect(() => {
    window.addEventListener('iub-logout', logout);
    return () => window.removeEventListener('iub-logout', logout);
  }, [logout]);

  const value = {
    user,
    logout,
    login: async (b) => { const r = await api.userLogin(b); store(r.token, r.user); },
    signup: async (b) => { const r = await api.signup(b); store(r.token, r.user); },
    // `after` runs once the visitor has logged in or signed up (e.g. to open the feedback form).
    openAuth: (mode = 'login', reason = '', after) => setModal({ mode, reason, after }),
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {modal && (
        <AuthModal initialMode={modal.mode} reason={modal.reason}
          onLogin={value.login} onSignup={value.signup} onSuccess={modal.after} close={() => setModal(null)} />
      )}
    </Ctx.Provider>
  );
}

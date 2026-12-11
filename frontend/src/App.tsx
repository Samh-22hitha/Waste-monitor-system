import { useEffect, useState } from 'react';
import { LogOut, Recycle, Shield, Truck, User } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import { AuthScreen } from './components/AuthScreen';
import { AdminDashboard } from './pages/AdminDashboard';
import { CollectorScreen } from './pages/CollectorScreen';
import { ResidentScreen } from './pages/ResidentScreen';
import type { AuthUser } from './types';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .me()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  function handleAuthenticated(authUser: AuthUser, token: string) {
    setStoredToken(token);
    setUser(authUser);
  }

  function handleSignOut() {
    setStoredToken(null);
    setUser(null);
  }

  if (checkingAuth) {
    return (
      <div className="auth-wrap">
        <div className="muted">Loading Waste Monitor...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const role = user.roles[0] ?? 'resident';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Recycle size={18} />
          </div>
          <span>Waste Monitor</span>
          <span className="badge badge-info" style={{ marginLeft: 4 }}>
            {role === 'admin' && <Shield size={12} />}
            {role === 'collector' && <Truck size={12} />}
            {role === 'resident' && <User size={12} />}
            {role} workspace
          </span>
        </div>

        <div className="topbar-right">
          <div className="user-chip">{user.email}</div>
          <button type="button" className="btn btn-sm" onClick={handleSignOut}>
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </header>

      <main className="main-container">
        {role === 'admin' && <AdminDashboard />}
        {role === 'collector' && <CollectorScreen />}
        {role === 'resident' && <ResidentScreen />}
      </main>
    </div>
  );
}

export default App;

import { useState, type FormEvent } from 'react';
import { Recycle, UserPlus } from 'lucide-react';
import { api, ApiError } from '../api';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser, token: string) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userNotFound, setUserNotFound] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setUserNotFound(false);
    setLoading(true);
    try {
      const result =
        mode === 'signin'
          ? await api.signIn(email.trim(), password)
          : await api.signUp(email.trim(), password);
      onAuthenticated(result.user, result.accessToken);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404 && mode === 'signin') {
        setUserNotFound(true);
        setError('User not found. Please create a new account.');
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  }

  function switchToSignUp() {
    setMode('signup');
    setError(null);
    setUserNotFound(false);
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <div className="brand-icon">
            <Recycle size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Waste Monitor</h1>
            <p className="muted" style={{ margin: 0 }}>
              {mode === 'signin'
                ? 'Sign in to access your role workspace'
                : 'Create a resident account to report issues'}
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            className={`btn ${mode === 'signin' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('signin');
              setError(null);
              setUserNotFound(false);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === 'signup' ? 'btn-primary' : ''}`}
            onClick={switchToSignUp}
          >
            Resident Sign Up
          </button>
        </div>

        {error && (
          <div className="error-banner">
            <div>{error}</div>
            {userNotFound && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                style={{ marginTop: 8 }}
                onClick={switchToSignUp}
              >
                <UserPlus size={14} />
                Create New Account
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              className="input"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className="input"
              required
              placeholder={
                mode === 'signup'
                  ? 'Min 8 chars, upper, lower, number, symbol'
                  : 'Enter your password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Resident Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

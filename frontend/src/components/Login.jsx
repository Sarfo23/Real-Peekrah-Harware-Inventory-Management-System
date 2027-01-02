import React, { useState, useRef, useEffect, useMemo } from 'react';
import logo from '../assets/Logo.png';
import SeasonalGreeting from './SeasonalGreeting';
import BrandBackdrop from './BrandBackdrop';
import { getSeasonalGreeting } from '../utils/seasonalGreetings';

/**
 * Login Component
 * Brand-aligned split-screen authentication portal for Real Peekrah Company Limited (HIMS).
 * Features a deep plum/crimson-berry showcase panel echoing Logo.png and a crisp white sign-in surface.
 */
const Login = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [isShaking, setIsShaking] = useState(false);

  const successTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);
  const seasonalGreeting = useMemo(() => getSeasonalGreeting(), []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const triggerErrorShake = () => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    setShakeCount((c) => c + 1);
    setIsShaking(true);
    shakeTimerRef.current = setTimeout(() => {
      setIsShaking(false);
    }, 420);
  };

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || authSuccess) return;

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setError('Please enter both your username and password.');
      triggerErrorShake();
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username: cleanUsername, password })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data && data.error) || 'Unable to verify credentials. Please try again.'
        );
      }

      if (!data || !data.token) {
        throw new Error('Unexpected response from the authentication server.');
      }

      // Persist session before transitioning into the workspace
      localStorage.setItem('hims_token', data.token);
      localStorage.setItem('hims_user', JSON.stringify(data.user));
      localStorage.setItem('hims_requires_reset', data.requiresReset ? 'true' : 'false');

      setLoading(false);
      setAuthSuccess(true);

      successTimerRef.current = setTimeout(() => {
        onLoginSuccess(data.token, data.user, data.requiresReset);
      }, 450);
    } catch (err) {
      console.error('Authentication error:', err.message);
      setError(err.message || 'Unable to reach the server. Please verify your connection.');
      setLoading(false);
      triggerErrorShake();
    }
  };

  const inputsDisabled = loading || authSuccess;

  return (
    <div className="rpk-login-shell">
      <div className="rpk-login-layout">
        {/* Left Brand Showcase Panel */}
        <aside className="brand-panel">
          <div className="brand-bg-glow" aria-hidden="true"></div>
          <svg className="brand-knot-pattern" aria-hidden="true">
            <defs>
              <pattern
                id="rpk-weave"
                width="96"
                height="96"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect
                  x="16"
                  y="16"
                  width="64"
                  height="64"
                  rx="8"
                  fill="none"
                  stroke="rgba(255,255,255,0.065)"
                  strokeWidth="1.25"
                />
                <rect
                  x="30"
                  y="30"
                  width="36"
                  height="36"
                  rx="5"
                  fill="none"
                  stroke="rgba(232,121,160,0.08)"
                  strokeWidth="1.1"
                />
                <path
                  d="M0 48 H30 M66 48 H96 M48 0 V30 M48 66 V96"
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="1.1"
                />
              </pattern>
              <radialGradient id="rpk-weave-fade" cx="72%" cy="32%" r="78%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="100%" stopColor="white" stopOpacity="0.18" />
              </radialGradient>
              <mask id="rpk-weave-mask">
                <rect width="100%" height="100%" fill="url(#rpk-weave-fade)" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="url(#rpk-weave)" mask="url(#rpk-weave-mask)" />
          </svg>

          <div className="brand-content">
            <header className="brand-topbar">
              <div className="brand-logo-badge">
                <img src={logo} alt="Real Peekrah Company Limited logo" className="brand-logo-img" />
              </div>
              <div className="brand-wordmark">
                <span className="wordmark-primary">Real Peekrah</span>
                <span className="wordmark-secondary">Company Limited</span>
              </div>
            </header>

            <div className="brand-hero">
              <div className="brand-eyebrow">
                <span className="eyebrow-rule" aria-hidden="true"></span>
                <span>Hardware Inventory Management</span>
              </div>
              <h1>Precision control for every hardware asset.</h1>
              <p className="brand-lead">
                Track multi-warehouse stock balances, attribute every movement on an
                immutable ledger, and keep daily operations running smoothly.
              </p>

              <ul className="brand-pillars">
                <li>
                  <span className="pillar-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                      <line x1="12" y1="22.08" x2="12" y2="12" />
                    </svg>
                  </span>
                  <div>
                    <strong>Multi-Warehouse Visibility</strong>
                    <span>Unified stock levels across shops and storage depots</span>
                  </div>
                </li>
                <li>
                  <span className="pillar-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                  </span>
                  <div>
                    <strong>Immutable Audit Ledger</strong>
                    <span>Every receipt, transfer, and sale tied to an operator</span>
                  </div>
                </li>
                <li>
                  <span className="pillar-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                  </span>
                  <div>
                    <strong>Offline-Resilient Sync</strong>
                    <span>Queue local movements and sync automatically online</span>
                  </div>
                </li>
              </ul>
            </div>

            <footer className="brand-footer">
              <div className="gateway-status">
                <span className="status-dot" aria-hidden="true"></span>
                <span>Secured Staff Gateway</span>
              </div>
              <span className="system-version">
                HIMS &bull; v{(typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.0').replace(/\.0$/, '')}
              </span>
            </footer>
          </div>
        </aside>

        {/* Right Sign-In Surface */}
        <main className="form-panel">
          <div className="form-panel-top-accent" aria-hidden="true"></div>
          <BrandBackdrop variant="login-form" />

          <div className="form-container-outer">
            <section
              className={`form-card ${isShaking ? 'is-shaking' : ''}`}
              data-shake-tick={shakeCount}
              aria-labelledby="login-heading"
            >
              {seasonalGreeting && (
                <SeasonalGreeting greeting={seasonalGreeting} variant="login" />
              )}

              <div className="form-heading">
                <span className="form-eyebrow">Staff Sign In</span>
                <h2 id="login-heading">Welcome back</h2>
                <p>Enter your assigned HIMS credentials to access the workspace.</p>
              </div>

              {error && (
                <div key={shakeCount} className="form-error" role="alert">
                  <svg
                    className="form-error-icon"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="login-form" noValidate>
                <div className="field-group">
                  <label htmlFor="login-username">Username</label>
                  <div className="input-wrapper">
                    <span className="input-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <input
                      id="login-username"
                      type="text"
                      name="username"
                      placeholder="Enter your username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (error) setError('');
                      }}
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      autoFocus
                      required
                      disabled={inputsDisabled}
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="login-password">Password</label>
                  <div className="input-wrapper">
                    <span className="input-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      onKeyDown={handlePasswordKeyEvent}
                      onKeyUp={handlePasswordKeyEvent}
                      onBlur={() => setCapsLockOn(false)}
                      autoComplete="current-password"
                      required
                      disabled={inputsDisabled}
                      className="has-toggle"
                    />
                    <button
                      type="button"
                      className={`visibility-toggle ${showPassword ? 'is-visible' : ''}`}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      disabled={inputsDisabled}
                    >
                      {showPassword ? (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {capsLockOn && (
                    <span className="caps-warning" role="status">
                      Caps Lock is on
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className={`submit-btn ${loading ? 'is-loading' : ''} ${authSuccess ? 'is-success' : ''}`}
                  disabled={inputsDisabled}
                >
                  {loading && (
                    <>
                      <span className="btn-spinner" aria-hidden="true"></span>
                      <span>Signing in...</span>
                    </>
                  )}
                  {authSuccess && (
                    <>
                      <svg
                        className="btn-check"
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>Signed in</span>
                    </>
                  )}
                  {!loading && !authSuccess && (
                    <>
                      <span>Sign in to HIMS</span>
                      <svg
                        className="btn-arrow"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <div className="audit-notice">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <p>
                  Authorized personnel only. Sessions and inventory actions are recorded
                  for audit compliance.
                </p>
              </div>
            </section>
          </div>

          <footer className="form-footer">
            <span>&copy; 2026 Real Peekrah Company Limited</span>
            <span className="form-footer-divider" aria-hidden="true">&bull;</span>
            <span>Need access? Contact your administrator</span>
          </footer>
        </main>
      </div>

      <style jsx>{`
        .rpk-login-shell {
          --rpk-plum-deep: #24082b;
          --rpk-plum: #581860;
          --rpk-plum-bright: #6f2178;
          --rpk-berry: #b02050;
          --rpk-berry-soft: #d94c7a;
          --rpk-ink: #0f172a;
          --rpk-slate: #475569;
          --rpk-muted: #64748b;
          --rpk-border: #e2e8f0;
          --rpk-border-hover: #cbd5e1;
          --rpk-surface: #ffffff;
          --rpk-surface-subtle: #f8fafc;
          --rpk-success: #059669;

          position: fixed;
          inset: 0;
          z-index: 99999;
          overflow-y: auto;
          background-color: var(--rpk-surface);
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
            sans-serif;
          color: var(--rpk-ink);
          -webkit-font-smoothing: antialiased;
        }

        .rpk-login-shell *,
        .rpk-login-shell *::before,
        .rpk-login-shell *::after {
          box-sizing: border-box;
        }

        .rpk-login-layout {
          display: grid;
          grid-template-columns: minmax(420px, 1.08fr) minmax(420px, 1fr);
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
        }

        /* ================= Left Brand Panel ================= */
        .brand-panel {
          position: relative;
          min-width: 0;
          overflow: hidden;
          background: linear-gradient(
            152deg,
            #210726 0%,
            #3a0f42 48%,
            #581860 88%,
            #721849 100%
          );
          color: #ffffff;
          display: flex;
          flex-direction: column;
        }

        .brand-bg-glow {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            radial-gradient(
              circle at 88% 82%,
              rgba(176, 32, 80, 0.34) 0%,
              rgba(176, 32, 80, 0) 52%
            ),
            radial-gradient(
              circle at 12% 10%,
              rgba(139, 44, 152, 0.32) 0%,
              rgba(139, 44, 152, 0) 48%
            );
        }

        .brand-knot-pattern {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        .brand-content {
          position: relative;
          z-index: 1;
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 44px;
          padding: 40px 48px 36px;
          max-width: 660px;
          width: 100%;
          margin: 0 auto;
        }

        .brand-topbar {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .brand-logo-badge {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid rgba(255, 255, 255, 0.85);
          box-shadow: 0 10px 26px rgba(14, 2, 18, 0.38);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }

        .brand-logo-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .brand-wordmark {
          display: flex;
          flex-direction: column;
          line-height: 1.15;
        }

        .wordmark-primary {
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #ffffff;
        }

        .wordmark-secondary {
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #d8c7de;
          margin-top: 2px;
        }

        .brand-hero {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .brand-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #f3c1d3;
        }

        .eyebrow-rule {
          width: 24px;
          height: 2px;
          border-radius: 2px;
          background-color: var(--rpk-berry-soft);
          flex-shrink: 0;
        }

        .brand-hero h1 {
          margin: 0;
          font-size: clamp(2rem, 3.1vw, 2.75rem);
          font-weight: 700;
          line-height: 1.09;
          letter-spacing: -0.03em;
          color: #ffffff;
          max-width: 17ch;
          text-wrap: balance;
        }

        .brand-lead {
          margin: 0;
          font-size: 15px;
          line-height: 1.62;
          color: #dfd1e4;
          max-width: 44ch;
        }

        .brand-pillars {
          list-style: none;
          margin: 14px 0 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
        }

        .brand-pillars li {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 16px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .pillar-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #f5b8cd;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 1px;
        }

        .brand-pillars strong {
          display: block;
          font-size: 13.5px;
          font-weight: 600;
          color: #ffffff;
          line-height: 1.3;
        }

        .brand-pillars li div span {
          display: block;
          font-size: 12.5px;
          color: #ccb7d4;
          line-height: 1.45;
          margin-top: 2px;
        }

        .brand-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding-top: 20px;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
          font-size: 12px;
          color: #c8b2d0;
        }

        .gateway-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          color: #eadced;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: #34d399;
          box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.18);
          flex-shrink: 0;
        }

        .system-version {
          font-weight: 600;
          letter-spacing: 0.04em;
          color: #c8b2d0;
          white-space: nowrap;
        }

        /* ================= Right Form Panel ================= */
        .form-panel {
          position: relative;
          min-width: 0;
          overflow: hidden;
          background-color: #faf8fc;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .form-panel-top-accent {
          position: relative;
          z-index: 1;
          height: 3px;
          width: 100%;
          background: linear-gradient(
            90deg,
            var(--rpk-plum) 0%,
            var(--rpk-berry) 100%
          );
          flex-shrink: 0;
        }

        .form-container-outer {
          position: relative;
          z-index: 1;
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 36px;
        }

        .form-card {
          width: 100%;
          min-width: 0;
          max-width: 396px;
          animation: cardFadeIn 0.38s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .form-card.is-shaking {
          animation: subtleShake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        .form-heading {
          margin-bottom: 28px;
        }

        .form-eyebrow {
          display: inline-block;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--rpk-berry);
          margin-bottom: 10px;
        }

        .form-heading h2 {
          margin: 0;
          font-size: 30px;
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.15;
          color: var(--rpk-ink);
        }

        .form-heading p {
          margin: 8px 0 0;
          font-size: 14px;
          line-height: 1.55;
          color: var(--rpk-slate);
          text-wrap: balance;
        }

        .form-error {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          margin-bottom: 20px;
          background-color: #fef2f2;
          border: 1px solid #fecaca;
          border-left: 3px solid #dc2626;
          border-radius: 8px;
          color: #991b1b;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.45;
          animation: errorSlide 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .form-error-icon {
          flex-shrink: 0;
          color: #dc2626;
          margin-top: 1px;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .field-group label {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
        }

        .input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
          display: flex;
          align-items: center;
          pointer-events: none;
          transition: color 0.16s ease;
        }

        .input-wrapper:focus-within .input-icon {
          color: var(--rpk-plum);
        }

        .field-group input {
          width: 100%;
          height: 46px;
          padding: 0 14px 0 42px;
          font-family: inherit;
          font-size: 14.5px;
          color: var(--rpk-ink);
          background-color: var(--rpk-surface);
          border: 1.5px solid var(--rpk-border);
          border-radius: 10px;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.16s ease,
            background-color 0.16s ease;
        }

        .field-group input.has-toggle {
          padding-right: 46px;
        }

        .field-group input::placeholder {
          color: #94a3b8;
        }

        .field-group input:hover:not(:disabled):not(:focus) {
          border-color: var(--rpk-border-hover);
        }

        .field-group input:focus {
          border-color: var(--rpk-plum);
          box-shadow: 0 0 0 4px rgba(88, 24, 96, 0.11);
        }

        .field-group input:disabled {
          background-color: var(--rpk-surface-subtle);
          color: var(--rpk-muted);
          cursor: not-allowed;
        }

        .field-group input:-webkit-autofill,
        .field-group input:-webkit-autofill:hover,
        .field-group input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 100px #ffffff inset;
          -webkit-text-fill-color: #0f172a;
        }

        .visibility-toggle {
          position: absolute;
          right: 6px;
          top: 50%;
          transform: translateY(-50%);
          width: 34px;
          height: 34px;
          padding: 0;
          border: none;
          border-radius: 7px;
          background: transparent;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: color 0.15s ease, background-color 0.15s ease;
        }

        .visibility-toggle:hover:not(:disabled) {
          background-color: #f1f5f9;
          color: var(--rpk-ink);
        }

        .visibility-toggle:focus-visible {
          outline: 2px solid var(--rpk-plum);
          outline-offset: 1px;
        }

        .visibility-toggle.is-visible {
          color: var(--rpk-plum);
        }

        .visibility-toggle:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .caps-warning {
          font-size: 12px;
          font-weight: 500;
          color: #9a3412;
          margin-top: -1px;
        }

        .submit-btn {
          margin-top: 6px;
          height: 48px;
          width: 100%;
          padding: 0 20px;
          border: none;
          border-radius: 10px;
          background: linear-gradient(
            135deg,
            var(--rpk-plum) 0%,
            #881b52 58%,
            var(--rpk-berry) 100%
          );
          color: #ffffff;
          font-family: inherit;
          font-size: 14.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          box-shadow: 0 8px 20px -8px rgba(88, 24, 96, 0.55);
          transition: transform 0.16s ease, box-shadow 0.18s ease,
            filter 0.16s ease, background 0.25s ease;
        }

        .btn-arrow {
          transition: transform 0.18s ease;
        }

        .submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 12px 24px -8px rgba(88, 24, 96, 0.62);
        }

        .submit-btn:hover:not(:disabled) .btn-arrow {
          transform: translateX(3px);
        }

        .submit-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .submit-btn:focus-visible {
          outline: none;
          box-shadow:
            0 0 0 4px rgba(176, 32, 80, 0.22),
            0 8px 20px -8px rgba(88, 24, 96, 0.55);
        }

        .submit-btn:disabled {
          cursor: not-allowed;
        }

        .submit-btn.is-loading {
          background: linear-gradient(135deg, #6d3c74 0%, #a54e72 100%);
          box-shadow: none;
          opacity: 0.92;
        }

        .submit-btn.is-success {
          background: var(--rpk-success);
          box-shadow: 0 10px 22px -8px rgba(5, 150, 105, 0.5);
        }

        .btn-spinner {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          animation: spin 0.72s linear infinite;
          display: inline-block;
        }

        .btn-check {
          stroke-dasharray: 26;
          stroke-dashoffset: 26;
          animation: checkDraw 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .audit-notice {
          margin-top: 28px;
          padding-top: 20px;
          border-top: 1px solid var(--rpk-border);
          display: flex;
          align-items: flex-start;
          gap: 10px;
          color: var(--rpk-muted);
        }

        .audit-notice svg {
          flex-shrink: 0;
          color: var(--rpk-plum);
          opacity: 0.85;
          margin-top: 2px;
        }

        .audit-notice p {
          margin: 0;
          font-size: 12.5px;
          line-height: 1.5;
        }

        .form-footer {
          position: relative;
          z-index: 1;
          padding: 18px 36px 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px;
          font-size: 12px;
          color: var(--rpk-muted);
          text-align: center;
        }

        .form-footer-divider {
          color: #cbd5e1;
        }

        /* ================= Animations ================= */
        @keyframes cardFadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes errorSlide {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes subtleShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          45% { transform: translateX(5px); }
          70% { transform: translateX(-3px); }
          88% { transform: translateX(2px); }
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes checkDraw {
          to { stroke-dashoffset: 0; }
        }

        /* ================= Responsive ================= */
        @media (max-width: 900px) {
          .rpk-login-layout {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto 1fr;
          }

          .brand-content {
            padding: 28px 24px 26px;
            gap: 20px;
            max-width: none;
          }

          .brand-hero {
            gap: 10px;
          }

          .brand-hero h1 {
            font-size: 1.6rem;
            max-width: 24ch;
          }

          .brand-lead,
          .brand-pillars,
          .brand-footer {
            display: none;
          }

          .form-panel-top-accent {
            display: none;
          }

          .form-container-outer {
            align-items: flex-start;
            padding: 36px 24px 28px;
          }

          .form-card {
            max-width: 440px;
          }

          .form-footer {
            padding: 16px 24px 28px;
          }
        }

        @media (max-width: 640px) {
          .brand-logo-badge {
            width: 44px;
            height: 44px;
          }

          .wordmark-primary {
            font-size: 13.5px;
          }

          .wordmark-secondary {
            font-size: 9.5px;
          }

          .form-heading h2 {
            font-size: 26px;
          }

          /* Prevent iOS zoom on focused inputs */
          .field-group input {
            font-size: 16px;
          }

          .form-footer-divider {
            display: none;
          }

          .form-footer {
            flex-direction: column;
            gap: 4px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .form-card,
          .form-card.is-shaking,
          .form-error,
          .btn-spinner,
          .btn-check {
            animation: none !important;
          }

          .btn-check {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;

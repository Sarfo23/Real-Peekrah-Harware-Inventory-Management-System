import React, { useState, useRef, useEffect } from 'react';
import logo from '../assets/Logo.png';

// Deterministic ambient telemetry particles (defined outside render to prevent jitter)
const TELEMETRY_PARTICLES = [
  { id: 1, left: '8%', top: '18%', size: 3, duration: 14, delay: 0, tone: 'orange' },
  { id: 2, left: '19%', top: '76%', size: 2, duration: 18, delay: -4, tone: 'cyan' },
  { id: 3, left: '31%', top: '28%', size: 2, duration: 16, delay: -7, tone: 'cyan' },
  { id: 4, left: '44%', top: '84%', size: 3, duration: 20, delay: -2, tone: 'orange' },
  { id: 5, left: '58%', top: '14%', size: 2, duration: 15, delay: -9, tone: 'cyan' },
  { id: 6, left: '72%', top: '68%', size: 3, duration: 19, delay: -5, tone: 'orange' },
  { id: 7, left: '84%', top: '24%', size: 2, duration: 17, delay: -11, tone: 'cyan' },
  { id: 8, left: '91%', top: '79%', size: 3, duration: 13, delay: -3, tone: 'orange' },
  { id: 9, left: '14%', top: '48%', size: 2, duration: 21, delay: -8, tone: 'cyan' },
  { id: 10, left: '66%', top: '41%', size: 2, duration: 16, delay: -6, tone: 'orange' },
  { id: 11, left: '80%', top: '53%', size: 2, duration: 22, delay: -13, tone: 'cyan' },
  { id: 12, left: '26%', top: '62%', size: 3, duration: 17, delay: -1, tone: 'orange' }
];

/**
 * Login Component
 * Animated industrial-hardware aesthetic login portal.
 * Features animated blueprint grid, drifting ambient orbs, cursor spotlight,
 * orbital logo ring, tactile focus micro-interactions, error shake, and unlock transition.
 */
const Login = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeField, setActiveField] = useState(null);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [isShaking, setIsShaking] = useState(false);

  const wrapperRef = useRef(null);
  const successTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handleMouseLeave = () => {
    const el = wrapperRef.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
  };

  const triggerErrorShake = () => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    setShakeCount((c) => c + 1);
    setIsShaking(true);
    shakeTimerRef.current = setTimeout(() => {
      setIsShaking(false);
    }, 460);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || authSuccess) return;

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }

      // Persist credentials before triggering success transition
      localStorage.setItem('hims_token', data.token);
      localStorage.setItem('hims_user', JSON.stringify(data.user));
      localStorage.setItem('hims_requires_reset', data.requiresReset ? 'true' : 'false');

      setLoading(false);
      setAuthSuccess(true);

      // Brief unlock animation before entering control room
      successTimerRef.current = setTimeout(() => {
        onLoginSuccess(data.token, data.user, data.requiresReset);
      }, 480);
    } catch (err) {
      console.error('Authentication error:', err.message);
      setError(err.message || 'Server error. Please verify database connection.');
      setLoading(false);
      triggerErrorShake();
    }
  };

  const inputsDisabled = loading || authSuccess;

  return (
    <div
      ref={wrapperRef}
      className={`login-portal-wrapper ${authSuccess ? 'is-authenticated' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Animated Industrial Backdrop Layers */}
      <div className="backdrop-layer" aria-hidden="true">
        <div className="blueprint-grid"></div>
        <div className="ambient-orb orb-orange"></div>
        <div className="ambient-orb orb-cyan"></div>
        <div className="ambient-orb orb-ember"></div>
        <div className="scan-beam"></div>
        <div className="cursor-spotlight"></div>
        <div className="telemetry-particles">
          {TELEMETRY_PARTICLES.map((p) => (
            <span
              key={p.id}
              className={`particle particle-${p.tone}`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`
              }}
            />
          ))}
        </div>
      </div>

      {/* Main Glassmorphic Control Panel */}
      <div
        className={`login-panel-container ${isShaking ? 'panel-shake' : ''} ${authSuccess ? 'panel-success' : ''} ${loading ? 'panel-loading' : ''}`}
        data-shake-tick={shakeCount}
      >
        {/* Top Shimmering Safety Accent Bar */}
        <div className="top-accent-rail" aria-hidden="true">
          <div className="top-accent-shimmer"></div>
        </div>

        {/* Tactical HUD Corner Brackets */}
        <span className="hud-corner corner-tl" aria-hidden="true"></span>
        <span className="hud-corner corner-tr" aria-hidden="true"></span>
        <span className="hud-corner corner-bl" aria-hidden="true"></span>
        <span className="hud-corner corner-br" aria-hidden="true"></span>

        {/* Brand Banner */}
        <div className="login-brand-header stagger-1">
          <div className="logo-orbital-frame">
            <span className="logo-orbit-ring" aria-hidden="true"></span>
            <span className="logo-orbit-glow" aria-hidden="true"></span>
            <img src={logo} alt="HIMS Logo" className="login-logo-img" />
          </div>
          <div className="brand-titles">
            <h1>
              HIMS CONTROL ROOM
              <span className="terminal-cursor" aria-hidden="true"></span>
            </h1>
            <p>ASSET LIFECYCLE &amp; LEDGER GATEWAY</p>
          </div>
        </div>

        {/* Input Card */}
        <div className="login-card-body">
          <div className={`security-banner stagger-2 ${authSuccess ? 'banner-unlocked' : ''}`}>
            <div className="banner-sheen" aria-hidden="true"></div>
            <span className="secure-badge">
              {authSuccess ? (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                </svg>
              ) : (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              )}
              <span>{authSuccess ? 'CLEARANCE VERIFIED' : 'SECURED PORTAL'}</span>
            </span>
            <p>
              {authSuccess
                ? 'Identity confirmed. Initializing hardware control room telemetry...'
                : 'Access is restricted to authorized personnel only. Activities are audited.'}
            </p>
          </div>

          {error && (
            <div key={shakeCount} className="login-error-banner" role="alert">
              <svg className="error-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className={`login-form-group stagger-3 ${activeField === 'username' ? 'is-focused' : ''}`}>
              <label htmlFor="login-username">System Username</label>
              <div className="input-shell">
                <span className="input-leading-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  id="login-username"
                  type="text"
                  placeholder="e.g. superadmin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onFocus={() => setActiveField('username')}
                  onBlur={() => setActiveField(null)}
                  autoComplete="username"
                  required
                  disabled={inputsDisabled}
                />
                <span className="input-focus-line" aria-hidden="true"></span>
              </div>
            </div>

            <div className={`login-form-group stagger-4 ${activeField === 'password' ? 'is-focused' : ''}`}>
              <label htmlFor="login-password">Access Passcode</label>
              <div className="input-shell password-input-wrapper">
                <span className="input-leading-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setActiveField('password')}
                  onBlur={() => setActiveField(null)}
                  autoComplete="current-password"
                  required
                  disabled={inputsDisabled}
                  className="has-trailing-btn"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`passcode-toggle-btn ${showPassword ? 'is-visible' : ''}`}
                  title={showPassword ? 'Hide passcode' : 'Show passcode'}
                  aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                  disabled={inputsDisabled}
                >
                  {showPassword ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
                <span className="input-focus-line" aria-hidden="true"></span>
              </div>
            </div>

            <button
              type="submit"
              className={`login-submit-btn stagger-5 ${loading ? 'is-loading' : ''} ${authSuccess ? 'is-success' : ''}`}
              disabled={inputsDisabled}
            >
              <span className="btn-sheen" aria-hidden="true"></span>
              <span className="btn-content">
                {loading && (
                  <>
                    <span className="auth-spinner" aria-hidden="true"></span>
                    <span>Authenticating Gateway...</span>
                  </>
                )}
                {authSuccess && (
                  <>
                    <svg className="success-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Access Granted</span>
                  </>
                )}
                {!loading && !authSuccess && (
                  <>
                    <span>Unlock Control Room</span>
                    <svg className="btn-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </>
                )}
              </span>
              {loading && <span className="btn-progress-bar" aria-hidden="true"></span>}
            </button>
          </form>
        </div>

        {/* Console Footer */}
        <div className="login-console-footer stagger-6">
          <div className="footer-status-pill">
            <span className="radar-dot" aria-hidden="true">
              <span className="radar-ring"></span>
              <span className="pulse-indicator"></span>
            </span>
            <span>{authSuccess ? 'SESSION UNLOCKED' : 'SYSTEM AUDIT ON'}</span>
            <span className="telemetry-bars" aria-hidden="true">
              <span className="t-bar bar-1"></span>
              <span className="t-bar bar-2"></span>
              <span className="t-bar bar-3"></span>
            </span>
          </div>
          <span className="footer-version">REAL PEEKRAH CO. LTD &bull; v2.0.0</span>
        </div>
      </div>

      <style jsx>{`
        .login-portal-wrapper {
          --mx: 50%;
          --my: 50%;
          --spot-opacity: 0;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #070b14;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          z-index: 99999;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          overflow: hidden;
          transition: background-color 0.4s ease;
        }

        .login-portal-wrapper.is-authenticated {
          background-color: #061314;
        }

        /* Animated Backdrop Layers */
        .backdrop-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .blueprint-grid {
          position: absolute;
          inset: -64px;
          background-image:
            linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px),
            linear-gradient(rgba(249, 115, 22, 0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(249, 115, 22, 0.04) 1px, transparent 1px);
          background-size: 32px 32px, 32px 32px, 160px 160px, 160px 160px;
          animation: gridDrift 26s linear infinite;
          mask-image: radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.9) 18%, rgba(0, 0, 0, 0.15) 75%, transparent 100%);
          -webkit-mask-image: radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.9) 18%, rgba(0, 0, 0, 0.15) 75%, transparent 100%);
        }

        .ambient-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.45;
          will-change: transform;
        }

        .orb-orange {
          width: 460px;
          height: 460px;
          top: -150px;
          left: 50%;
          margin-left: -230px;
          background: radial-gradient(circle, rgba(249, 115, 22, 0.32) 0%, rgba(249, 115, 22, 0) 70%);
          animation: orbFloatA 16s ease-in-out infinite;
        }

        .orb-cyan {
          width: 420px;
          height: 420px;
          bottom: -140px;
          left: -100px;
          background: radial-gradient(circle, rgba(2, 132, 199, 0.28) 0%, rgba(2, 132, 199, 0) 70%);
          animation: orbFloatB 20s ease-in-out infinite;
        }

        .orb-ember {
          width: 340px;
          height: 340px;
          bottom: -100px;
          right: -80px;
          background: radial-gradient(circle, rgba(234, 88, 12, 0.22) 0%, rgba(234, 88, 12, 0) 70%);
          animation: orbFloatC 18s ease-in-out infinite;
        }

        .scan-beam {
          position: absolute;
          left: 0;
          right: 0;
          height: 140px;
          top: -140px;
          background: linear-gradient(
            180deg,
            rgba(56, 189, 248, 0) 0%,
            rgba(56, 189, 248, 0.045) 55%,
            rgba(249, 115, 22, 0.09) 96%,
            rgba(249, 115, 22, 0.22) 100%
          );
          animation: scanSweep 9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          will-change: transform;
        }

        .cursor-spotlight {
          position: absolute;
          inset: 0;
          opacity: var(--spot-opacity);
          background: radial-gradient(
            380px circle at var(--mx) var(--my),
            rgba(249, 115, 22, 0.11),
            rgba(56, 189, 248, 0.04) 40%,
            transparent 72%
          );
          transition: opacity 0.35s ease;
        }

        .telemetry-particles {
          position: absolute;
          inset: 0;
        }

        .particle {
          position: absolute;
          border-radius: 50%;
          opacity: 0;
          animation: particleRise linear infinite;
          will-change: transform, opacity;
        }

        .particle-orange {
          background-color: #fb923c;
          box-shadow: 0 0 8px rgba(249, 115, 22, 0.75);
        }

        .particle-cyan {
          background-color: #38bdf8;
          box-shadow: 0 0 8px rgba(56, 189, 248, 0.75);
        }

        /* Main Glassmorphic Panel */
        .login-panel-container {
          position: relative;
          background: linear-gradient(
            165deg,
            rgba(30, 41, 59, 0.62) 0%,
            rgba(15, 23, 42, 0.78) 100%
          );
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 10px;
          width: 100%;
          max-width: 444px;
          box-shadow:
            0 28px 50px -12px rgba(0, 0, 0, 0.72),
            0 0 0 1px rgba(249, 115, 22, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
          overflow: hidden;
          display: flex;
          flex-direction: column;
          animation: portalEntrance 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
          transition: border-color 0.3s ease, box-shadow 0.35s ease, transform 0.35s ease;
          z-index: 1;
        }

        .login-panel-container:hover {
          border-color: rgba(249, 115, 22, 0.24);
          box-shadow:
            0 32px 60px -14px rgba(0, 0, 0, 0.78),
            0 0 32px -10px rgba(249, 115, 22, 0.22),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
        }

        .login-panel-container.panel-shake {
          animation: panelShake 0.44s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
          border-color: rgba(239, 68, 68, 0.5);
        }

        .login-panel-container.panel-success {
          border-color: rgba(16, 185, 129, 0.55);
          box-shadow:
            0 28px 55px -12px rgba(0, 0, 0, 0.75),
            0 0 42px -6px rgba(16, 185, 129, 0.38);
          transform: scale(1.015);
        }

        /* Top Accent Rail */
        .top-accent-rail {
          position: relative;
          height: 4px;
          width: 100%;
          background: linear-gradient(90deg, #ea580c 0%, #f97316 50%, #fb923c 100%);
          overflow: hidden;
          transition: background 0.35s ease;
        }

        .panel-success .top-accent-rail {
          background: linear-gradient(90deg, #059669 0%, #10b981 50%, #34d399 100%);
        }

        .top-accent-shimmer {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 45%;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.7) 50%,
            transparent 100%
          );
          animation: railShimmer 3.6s ease-in-out infinite;
          will-change: transform;
        }

        /* HUD Corner Brackets */
        .hud-corner {
          position: absolute;
          width: 10px;
          height: 10px;
          pointer-events: none;
          z-index: 3;
          opacity: 0.45;
          transition: opacity 0.25s ease, border-color 0.25s ease, transform 0.25s ease;
        }

        .corner-tl {
          top: 10px;
          left: 10px;
          border-top: 2px solid #f97316;
          border-left: 2px solid #f97316;
        }

        .corner-tr {
          top: 10px;
          right: 10px;
          border-top: 2px solid #f97316;
          border-right: 2px solid #f97316;
        }

        .corner-bl {
          bottom: 10px;
          left: 10px;
          border-bottom: 2px solid #38bdf8;
          border-left: 2px solid #38bdf8;
        }

        .corner-br {
          bottom: 10px;
          right: 10px;
          border-bottom: 2px solid #38bdf8;
          border-right: 2px solid #38bdf8;
        }

        .login-panel-container:hover .hud-corner {
          opacity: 0.9;
        }

        .panel-success .hud-corner {
          opacity: 1;
          border-color: #10b981;
        }

        /* Staggered Entrance Choreography */
        .stagger-1 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.06s both; }
        .stagger-2 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.14s both; }
        .stagger-3 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.21s both; }
        .stagger-4 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.28s both; }
        .stagger-5 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.35s both; }
        .stagger-6 { animation: fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.42s both; }

        /* Header Section */
        .login-brand-header {
          background-color: rgba(15, 23, 42, 0.82);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          padding: 20px 24px;
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .logo-orbital-frame {
          position: relative;
          width: 52px;
          height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .logo-orbit-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 1.5px dashed rgba(249, 115, 22, 0.55);
          animation: orbitSpin 18s linear infinite;
          transition: border-color 0.3s ease;
        }

        .panel-loading .logo-orbit-ring {
          animation-duration: 3s;
          border-color: rgba(56, 189, 248, 0.8);
        }

        .panel-success .logo-orbit-ring {
          border-style: solid;
          border-color: #10b981;
        }

        .logo-orbit-glow {
          position: absolute;
          inset: 6px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(249, 115, 22, 0.3) 0%, transparent 72%);
          animation: haloBreath 3.5s ease-in-out infinite;
        }

        .login-logo-img {
          position: relative;
          z-index: 1;
          width: 40px;
          height: 40px;
          object-fit: contain;
          border-radius: 50%;
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .login-panel-container:hover .login-logo-img {
          transform: scale(1.06);
        }

        .brand-titles h1 {
          margin: 0;
          font-size: 14px;
          font-weight: 900;
          color: #ffffff;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .terminal-cursor {
          display: inline-block;
          width: 6px;
          height: 13px;
          background-color: #f97316;
          border-radius: 1px;
          animation: cursorBlink 1.1s steps(2, start) infinite;
        }

        .panel-success .terminal-cursor {
          background-color: #10b981;
        }

        .brand-titles p {
          margin: 4px 0 0 0;
          font-size: 9px;
          color: #94a3b8;
          font-weight: 700;
          letter-spacing: 0.09em;
        }

        /* Body Card */
        .login-card-body {
          padding: 26px 24px 28px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .security-banner {
          position: relative;
          overflow: hidden;
          background-color: rgba(2, 132, 199, 0.07);
          border: 1px dashed rgba(56, 189, 248, 0.28);
          padding: 11px 13px;
          border-radius: 6px;
          transition: background-color 0.3s ease, border-color 0.3s ease;
        }

        .security-banner.banner-unlocked {
          background-color: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.45);
          border-style: solid;
        }

        .banner-sheen {
          position: absolute;
          top: 0;
          bottom: 0;
          left: -40%;
          width: 35%;
          background: linear-gradient(
            100deg,
            transparent 0%,
            rgba(56, 189, 248, 0.12) 50%,
            transparent 100%
          );
          animation: bannerSweep 5.5s ease-in-out infinite;
          pointer-events: none;
        }

        .secure-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 9px;
          font-weight: 900;
          color: #38bdf8;
          letter-spacing: 0.06em;
          margin-bottom: 4px;
          transition: color 0.3s ease;
        }

        .banner-unlocked .secure-badge {
          color: #34d399;
        }

        .security-banner p {
          margin: 0;
          font-size: 11px;
          color: #94a3b8;
          line-height: 1.45;
        }

        .login-error-banner {
          display: flex;
          align-items: center;
          gap: 9px;
          background-color: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.38);
          color: #fca5a5;
          padding: 10px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          animation: errorPopIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .error-icon {
          flex-shrink: 0;
          color: #f87171;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .login-form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .login-form-group label {
          font-size: 10px;
          font-weight: 800;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .login-form-group.is-focused label {
          color: #fb923c;
        }

        .input-shell {
          position: relative;
          display: flex;
          align-items: center;
          border-radius: 6px;
          overflow: hidden;
        }

        .input-leading-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          color: #64748b;
          pointer-events: none;
          z-index: 2;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .login-form-group.is-focused .input-leading-icon {
          color: #f97316;
          transform: translateY(-50%) scale(1.08);
        }

        .login-form-group input {
          background-color: rgba(15, 23, 42, 0.7) !important;
          border: 1px solid rgba(255, 255, 255, 0.11) !important;
          color: #ffffff !important;
          padding: 11px 12px 11px 38px !important;
          font-size: 13px !important;
          border-radius: 6px !important;
          transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }

        .login-form-group input.has-trailing-btn {
          padding-right: 42px !important;
        }

        .login-form-group input:hover:not(:disabled) {
          border-color: rgba(255, 255, 255, 0.22) !important;
          background-color: rgba(15, 23, 42, 0.85) !important;
        }

        .login-form-group input:focus {
          border-color: rgba(249, 115, 22, 0.75) !important;
          background-color: rgba(15, 23, 42, 0.92) !important;
          outline: none !important;
          box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.14) !important;
        }

        .login-form-group input:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .input-focus-line {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 2px;
          background: linear-gradient(90deg, #f97316, #fb923c, #38bdf8);
          transform: scaleX(0);
          transform-origin: center;
          transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          pointer-events: none;
          z-index: 2;
        }

        .login-form-group.is-focused .input-focus-line {
          transform: scaleX(1);
        }

        .passcode-toggle-btn {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: none;
          cursor: pointer;
          color: #94a3b8;
          width: 30px;
          height: 30px;
          border-radius: 4px;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          outline: none;
          z-index: 2;
          transition: color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
        }

        .passcode-toggle-btn:hover:not(:disabled) {
          color: #ffffff;
          background-color: rgba(255, 255, 255, 0.08);
        }

        .passcode-toggle-btn:active:not(:disabled) {
          transform: translateY(-50%) scale(0.92);
        }

        .passcode-toggle-btn.is-visible {
          color: #f97316;
        }

        .passcode-toggle-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        /* Submit Button */
        .login-submit-btn {
          position: relative;
          overflow: hidden;
          margin-top: 8px;
          background: linear-gradient(135deg, #f97316 0%, #ea580c 100%) !important;
          color: #ffffff !important;
          border: none !important;
          padding: 13px 16px !important;
          font-size: 13px !important;
          font-weight: 800 !important;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          border-radius: 6px !important;
          cursor: pointer;
          box-shadow: 0 8px 20px -6px rgba(249, 115, 22, 0.55);
          transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, filter 0.2s ease, background 0.3s ease !important;
        }

        .btn-content {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
        }

        .btn-arrow {
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .btn-sheen {
          position: absolute;
          top: 0;
          bottom: 0;
          left: -75%;
          width: 50%;
          background: linear-gradient(
            110deg,
            transparent 0%,
            rgba(255, 255, 255, 0.32) 50%,
            transparent 100%
          );
          transform: skewX(-18deg);
          pointer-events: none;
        }

        .login-submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 12px 26px -6px rgba(249, 115, 22, 0.68);
          filter: brightness(1.06);
        }

        .login-submit-btn:hover:not(:disabled) .btn-sheen {
          animation: buttonSheen 0.75s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .login-submit-btn:hover:not(:disabled) .btn-arrow {
          transform: translateX(4px);
        }

        .login-submit-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.985);
        }

        .login-submit-btn:disabled {
          cursor: not-allowed;
        }

        .login-submit-btn.is-loading {
          background: linear-gradient(135deg, rgba(249, 115, 22, 0.28) 0%, rgba(234, 88, 12, 0.22) 100%) !important;
          border: 1px solid rgba(249, 115, 22, 0.4) !important;
          color: #fed7aa !important;
          box-shadow: none;
        }

        .login-submit-btn.is-success {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
          color: #ffffff !important;
          box-shadow: 0 10px 26px -6px rgba(16, 185, 129, 0.65);
        }

        .auth-spinner {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid rgba(254, 215, 170, 0.25);
          border-top-color: #f97316;
          border-right-color: #fb923c;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }

        .btn-progress-bar {
          position: absolute;
          left: 0;
          bottom: 0;
          height: 3px;
          width: 45%;
          background: linear-gradient(90deg, transparent, #f97316, #fbbf24, transparent);
          animation: loadingSlide 1.15s ease-in-out infinite;
        }

        .success-check {
          stroke-dasharray: 28;
          stroke-dashoffset: 28;
          animation: checkDraw 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Console Footer */
        .login-console-footer {
          background-color: rgba(15, 23, 42, 0.72);
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          padding: 12px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          font-size: 10px;
          color: #64748b;
          font-weight: 700;
        }

        .footer-status-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #10b981;
          letter-spacing: 0.04em;
        }

        .radar-dot {
          position: relative;
          width: 10px;
          height: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .radar-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 1px solid #10b981;
          animation: sonarPing 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }

        .pulse-indicator {
          width: 6px;
          height: 6px;
          background-color: #10b981;
          border-radius: 50%;
          display: inline-block;
          box-shadow: 0 0 8px #10b981;
          animation: pulse 1.8s infinite;
        }

        .telemetry-bars {
          display: inline-flex;
          align-items: flex-end;
          gap: 2px;
          height: 10px;
          margin-left: 2px;
        }

        .t-bar {
          width: 2px;
          background-color: rgba(16, 185, 129, 0.8);
          border-radius: 1px;
          animation: eqBounce 1.2s ease-in-out infinite;
        }

        .bar-1 { height: 4px; animation-delay: 0s; }
        .bar-2 { height: 9px; animation-delay: 0.2s; }
        .bar-3 { height: 6px; animation-delay: 0.4s; }

        .footer-version {
          white-space: nowrap;
        }

        /* Keyframes */
        @keyframes gridDrift {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(32px, 32px, 0); }
        }

        @keyframes orbFloatA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(42px, 32px, 0) scale(1.1); }
        }

        @keyframes orbFloatB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(55px, -38px, 0) scale(1.12); }
        }

        @keyframes orbFloatC {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-44px, -28px, 0) scale(1.08); }
        }

        @keyframes scanSweep {
          0% { transform: translateY(0); opacity: 0; }
          10% { opacity: 1; }
          85% { opacity: 0.85; }
          100% { transform: translateY(calc(100vh + 160px)); opacity: 0; }
        }

        @keyframes particleRise {
          0% { transform: translate3d(0, 24px, 0) scale(0.7); opacity: 0; }
          15% { opacity: 0.7; }
          85% { opacity: 0.55; }
          100% { transform: translate3d(14px, -90px, 0) scale(1.1); opacity: 0; }
        }

        @keyframes portalEntrance {
          0% { opacity: 0; transform: translateY(22px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes fadeSlideUp {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        @keyframes panelShake {
          0%, 100% { transform: translateX(0); }
          18% { transform: translateX(-8px); }
          36% { transform: translateX(7px); }
          54% { transform: translateX(-5px); }
          72% { transform: translateX(4px); }
          88% { transform: translateX(-2px); }
        }

        @keyframes railShimmer {
          0% { transform: translateX(-140%); }
          60%, 100% { transform: translateX(340%); }
        }

        @keyframes orbitSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes haloBreath {
          0%, 100% { opacity: 0.45; transform: scale(0.92); }
          50% { opacity: 0.9; transform: scale(1.08); }
        }

        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        @keyframes bannerSweep {
          0% { transform: translateX(0); opacity: 0; }
          15% { opacity: 1; }
          55% { transform: translateX(430%); opacity: 0; }
          100% { transform: translateX(430%); opacity: 0; }
        }

        @keyframes errorPopIn {
          0% { opacity: 0; transform: translateY(-6px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes buttonSheen {
          0% { left: -75%; }
          100% { left: 135%; }
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes loadingSlide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(260%); }
        }

        @keyframes checkDraw {
          to { stroke-dashoffset: 0; }
        }

        @keyframes sonarPing {
          0% { transform: scale(0.7); opacity: 0.9; }
          80%, 100% { transform: scale(2.1); opacity: 0; }
        }

        @keyframes pulse {
          0%, 100% { transform: scale(0.95); opacity: 0.65; }
          50% { transform: scale(1.1); opacity: 1; box-shadow: 0 0 10px #10b981; }
        }

        @keyframes eqBounce {
          0%, 100% { transform: scaleY(0.45); }
          50% { transform: scaleY(1); }
        }

        /* Responsive adjustments */
        @media (max-width: 480px) {
          .login-brand-header,
          .login-card-body,
          .login-console-footer {
            padding-left: 18px;
            padding-right: 18px;
          }

          .login-console-footer {
            flex-direction: column;
            align-items: flex-start;
            gap: 6px;
          }
        }

        /* Reduced motion accessibility */
        @media (prefers-reduced-motion: reduce) {
          .blueprint-grid,
          .ambient-orb,
          .scan-beam,
          .particle,
          .login-panel-container,
          .top-accent-shimmer,
          .logo-orbit-ring,
          .logo-orbit-glow,
          .terminal-cursor,
          .banner-sheen,
          .radar-ring,
          .pulse-indicator,
          .t-bar,
          .stagger-1,
          .stagger-2,
          .stagger-3,
          .stagger-4,
          .stagger-5,
          .stagger-6 {
            animation: none !important;
          }

          .particle {
            opacity: 0.35;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;

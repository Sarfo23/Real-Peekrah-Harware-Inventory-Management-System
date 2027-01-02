import React from 'react';

const SeasonalIcon = ({ name, size = 18 }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  };

  switch (name) {
    case 'sparkles':
      return (
        <svg {...props}>
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          <path d="M5 3v4" />
          <path d="M19 17v4" />
          <path d="M3 5h4" />
          <path d="M17 19h4" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...props}>
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      );
    case 'award':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      );
    case 'star':
    default:
      return (
        <svg {...props}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
  }
};

/**
 * SeasonalGreeting Component
 * Displays a compact, brand-aligned seasonal greeting card on the Login portal
 * (`variant="login"`) or a dismissible personalized banner in the workspace
 * (`variant="banner"`).
 */
const SeasonalGreeting = ({
  greeting,
  variant = 'banner',
  userName = '',
  onDismiss,
  darkMode = false
}) => {
  if (!greeting) return null;

  const isLogin = variant === 'login';
  const cleanName = typeof userName === 'string' ? userName.trim() : '';
  const displayHeadline =
    !isLogin && cleanName ? `${greeting.headline}, ${cleanName}!` : greeting.headline;

  return (
    <aside
      className={`rpk-seasonal rpk-seasonal--${variant} theme-${greeting.theme} ${darkMode ? 'is-dark' : ''}`}
      role="note"
      aria-label={`${greeting.eyebrow}: ${greeting.headline}`}
    >
      <svg className="rpk-seasonal-ornament" viewBox="0 0 180 96" fill="none" aria-hidden="true">
        <path
          d="M142 12l2.6 7.4L152 22l-7.4 2.6L142 32l-2.6-7.4L132 22l7.4-2.6L142 12Z"
          fill="currentColor"
          opacity="0.22"
        />
        <path
          d="M114 48l1.7 4.8L120.5 54.5l-4.8 1.7L114 61l-1.7-4.8L107.5 54.5l4.8-1.7L114 48Z"
          fill="currentColor"
          opacity="0.16"
        />
        <path
          d="M164 58l1.5 4.2L170 63.7l-4.5 1.5L164 69.5l-1.5-4.3-4.5-1.5 4.5-1.5L164 58Z"
          fill="currentColor"
          opacity="0.14"
        />
        <circle cx="96" cy="24" r="2.2" fill="currentColor" opacity="0.16" />
        <circle cx="152" cy="44" r="1.8" fill="currentColor" opacity="0.18" />
        <circle cx="128" cy="76" r="2.2" fill="currentColor" opacity="0.12" />
      </svg>

      <div className="rpk-seasonal-icon" aria-hidden="true">
        <SeasonalIcon name={greeting.icon} size={isLogin ? 17 : 19} />
      </div>

      <div className="rpk-seasonal-copy">
        <span className="rpk-seasonal-eyebrow">{greeting.eyebrow}</span>
        <strong className="rpk-seasonal-headline">{displayHeadline}</strong>
        <p className="rpk-seasonal-message">{greeting.message}</p>
      </div>

      {!isLogin && typeof onDismiss === 'function' && (
        <button
          type="button"
          className="rpk-btn-plain rpk-seasonal-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss seasonal greeting"
          title="Dismiss greeting"
        >
          <svg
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
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}

      <style jsx>{`
        .rpk-seasonal {
          --sg-bg: linear-gradient(135deg, #fffbeb 0%, #faf3fb 56%, #fdf2f6 100%);
          --sg-border: #edd39a;
          --sg-accent-bar: linear-gradient(180deg, #d97706 0%, #b02050 100%);
          --sg-icon-bg: linear-gradient(135deg, #b45309 0%, #d97706 52%, #b02050 100%);
          --sg-eyebrow: #92400e;
          --sg-title: #24082b;
          --sg-text: #5b4b60;
          --sg-ornament: #d97706;
          --sg-dismiss-hover: rgba(146, 64, 14, 0.1);

          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 13px;
          overflow: hidden;
          border-radius: 13px;
          border: 1px solid var(--sg-border);
          background: var(--sg-bg);
          box-shadow: 0 6px 18px -12px rgba(36, 8, 43, 0.2);
          animation: sgFadeIn 0.34s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .rpk-seasonal::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3.5px;
          background: var(--sg-accent-bar);
          pointer-events: none;
        }

        .rpk-seasonal--login {
          padding: 13px 14px 13px 16px;
          margin-bottom: 22px;
        }

        .rpk-seasonal--banner {
          align-items: center;
          padding: 14px 18px 14px 20px;
          border-radius: 14px;
        }

        /* ================= Themes ================= */
        .rpk-seasonal.theme-berry {
          --sg-bg: linear-gradient(135deg, #fff1f5 0%, #fdf2f8 58%, #f8f0fa 100%);
          --sg-border: #f3bfd1;
          --sg-accent-bar: linear-gradient(180deg, #b02050 0%, #db2777 100%);
          --sg-icon-bg: linear-gradient(135deg, #9d174d 0%, #b02050 60%, #e11d48 100%);
          --sg-eyebrow: #9d174d;
          --sg-ornament: #b02050;
          --sg-dismiss-hover: rgba(176, 32, 80, 0.1);
        }

        .rpk-seasonal.theme-spring {
          --sg-bg: linear-gradient(135deg, #f0fdf4 0%, #f5f3ff 58%, #fdf2f6 100%);
          --sg-border: #bbf7d0;
          --sg-accent-bar: linear-gradient(180deg, #059669 0%, #581860 100%);
          --sg-icon-bg: linear-gradient(135deg, #047857 0%, #059669 60%, #0d9488 100%);
          --sg-eyebrow: #047857;
          --sg-ornament: #059669;
          --sg-dismiss-hover: rgba(5, 150, 105, 0.11);
        }

        .rpk-seasonal.theme-plum {
          --sg-bg: linear-gradient(135deg, #f8f1fa 0%, #fdf2f6 100%);
          --sg-border: #dec8e4;
          --sg-accent-bar: linear-gradient(180deg, #581860 0%, #b02050 100%);
          --sg-icon-bg: linear-gradient(135deg, #581860 0%, #881b52 60%, #b02050 100%);
          --sg-eyebrow: #581860;
          --sg-ornament: #581860;
          --sg-dismiss-hover: rgba(88, 24, 96, 0.1);
        }

        .rpk-seasonal.theme-festive {
          --sg-bg: linear-gradient(135deg, #ecfdf5 0%, #fffbeb 54%, #fef2f2 100%);
          --sg-border: #b7e4c7;
          --sg-accent-bar: linear-gradient(180deg, #047857 0%, #d97706 50%, #b02050 100%);
          --sg-icon-bg: linear-gradient(135deg, #047857 0%, #065f46 52%, #b02050 100%);
          --sg-eyebrow: #065f46;
          --sg-ornament: #059669;
          --sg-dismiss-hover: rgba(4, 120, 87, 0.11);
        }

        /* ================= Dark Theme ================= */
        .rpk-seasonal.is-dark {
          --sg-bg: linear-gradient(135deg, rgba(180, 83, 9, 0.2) 0%, rgba(88, 24, 96, 0.34) 60%, rgba(176, 32, 80, 0.22) 100%);
          --sg-border: rgba(245, 198, 92, 0.34);
          --sg-eyebrow: #fcd34d;
          --sg-title: #f8f5fa;
          --sg-text: #d6cde0;
          --sg-ornament: #fcd34d;
          --sg-dismiss-hover: rgba(255, 255, 255, 0.1);
          box-shadow: 0 8px 22px -10px rgba(0, 0, 0, 0.48);
        }

        .rpk-seasonal.is-dark.theme-berry {
          --sg-bg: linear-gradient(135deg, rgba(176, 32, 80, 0.24) 0%, rgba(88, 24, 96, 0.34) 100%);
          --sg-border: rgba(244, 140, 176, 0.32);
          --sg-eyebrow: #f9a8d4;
          --sg-ornament: #f48cb0;
        }

        .rpk-seasonal.is-dark.theme-spring {
          --sg-bg: linear-gradient(135deg, rgba(5, 150, 105, 0.2) 0%, rgba(88, 24, 96, 0.28) 100%);
          --sg-border: rgba(110, 231, 183, 0.3);
          --sg-eyebrow: #6ee7b7;
          --sg-ornament: #6ee7b7;
        }

        .rpk-seasonal.is-dark.theme-plum {
          --sg-bg: linear-gradient(135deg, rgba(88, 24, 96, 0.38) 0%, rgba(176, 32, 80, 0.22) 100%);
          --sg-border: rgba(216, 180, 254, 0.28);
          --sg-eyebrow: #e9d5ff;
          --sg-ornament: #e9d5ff;
        }

        .rpk-seasonal.is-dark.theme-festive {
          --sg-bg: linear-gradient(135deg, rgba(4, 120, 87, 0.25) 0%, rgba(180, 83, 9, 0.18) 54%, rgba(176, 32, 80, 0.22) 100%);
          --sg-border: rgba(110, 231, 183, 0.32);
          --sg-eyebrow: #6ee7b7;
          --sg-ornament: #fcd34d;
        }

        /* ================= Inner Elements ================= */
        .rpk-seasonal-ornament {
          position: absolute;
          right: -6px;
          top: 50%;
          transform: translateY(-50%);
          width: 170px;
          height: 92px;
          color: var(--sg-ornament);
          pointer-events: none;
        }

        .rpk-seasonal--login .rpk-seasonal-ornament {
          width: 132px;
          height: 76px;
          opacity: 0.9;
        }

        .rpk-seasonal-icon {
          position: relative;
          z-index: 1;
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: var(--sg-icon-bg);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 6px 14px -6px rgba(36, 8, 43, 0.45);
        }

        .rpk-seasonal--login .rpk-seasonal-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          margin-top: 2px;
        }

        .rpk-seasonal-copy {
          position: relative;
          z-index: 1;
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .rpk-seasonal-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--sg-eyebrow);
          line-height: 1.25;
        }

        .rpk-seasonal-headline {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: -0.015em;
          color: var(--sg-title);
          line-height: 1.25;
        }

        .rpk-seasonal--login .rpk-seasonal-headline {
          font-size: 14px;
        }

        .rpk-seasonal-message {
          margin: 1px 0 0;
          font-size: 12.5px;
          line-height: 1.45;
          color: var(--sg-text);
        }

        .rpk-seasonal--login .rpk-seasonal-message {
          font-size: 12px;
          line-height: 1.42;
        }

        .rpk-seasonal-dismiss {
          position: relative;
          z-index: 1;
          width: 30px;
          height: 30px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--sg-text);
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .rpk-seasonal-dismiss:hover {
          background-color: var(--sg-dismiss-hover);
          color: var(--sg-title);
        }

        .rpk-seasonal-dismiss:focus-visible {
          outline: 2px solid var(--sg-eyebrow);
          outline-offset: 1px;
        }

        @keyframes sgFadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 640px) {
          .rpk-seasonal--banner {
            align-items: flex-start;
            padding: 13px 12px 13px 16px;
          }

          .rpk-seasonal-ornament {
            width: 112px;
            opacity: 0.65;
          }

          .rpk-seasonal-headline {
            font-size: 14px;
          }

          .rpk-seasonal-message {
            font-size: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .rpk-seasonal {
            animation: none !important;
          }
        }
      `}</style>
    </aside>
  );
};

export default SeasonalGreeting;

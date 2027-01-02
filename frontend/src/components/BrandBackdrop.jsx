import React from 'react';

/**
 * BrandBackdrop Component
 * Signature Real Peekrah ambient background combining soft plum/berry radial
 * washes, a subtle diamond-weave geometric motif echoing Logo.png & Login.jsx,
 * and delicate architectural corner arcs. Pure static SVG/CSS (offline-safe, zero animation jank).
 */
const BrandBackdrop = ({ variant = 'workspace', darkMode = false }) => {
  const isLogin = variant === 'login-form';
  const patternId = `rpk-bg-weave-${variant}`;
  const gradId = `rpk-bg-fade-${variant}`;
  const maskId = `rpk-bg-mask-${variant}`;
  const arcGradId = `rpk-bg-arc-${variant}`;

  const outerStroke = darkMode
    ? 'rgba(216, 180, 254, 0.085)'
    : isLogin
      ? 'rgba(88, 24, 96, 0.075)'
      : 'rgba(88, 24, 96, 0.095)';
  const innerStroke = darkMode
    ? 'rgba(244, 140, 176, 0.075)'
    : isLogin
      ? 'rgba(176, 32, 80, 0.06)'
      : 'rgba(176, 32, 80, 0.078)';
  const crossStroke = darkMode
    ? 'rgba(255, 255, 255, 0.045)'
    : isLogin
      ? 'rgba(88, 24, 96, 0.042)'
      : 'rgba(88, 24, 96, 0.055)';
  const dotFill = darkMode
    ? 'rgba(244, 140, 176, 0.14)'
    : isLogin
      ? 'rgba(176, 32, 80, 0.09)'
      : 'rgba(176, 32, 80, 0.12)';
  const arcColorA = darkMode ? 'rgba(216, 180, 254, 0.13)' : 'rgba(88, 24, 96, 0.09)';
  const arcColorB = darkMode ? 'rgba(244, 140, 176, 0.12)' : 'rgba(176, 32, 80, 0.085)';

  return (
    <div
      className={`rpk-ambient-bg rpk-ambient-bg--${variant} ${darkMode ? 'is-dark' : ''}`}
      aria-hidden="true"
    >
      <div className="rpk-bg-glow" />

      <svg className="rpk-bg-weave" width="100%" height="100%">
        <defs>
          <pattern
            id={patternId}
            width="92"
            height="92"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect
              x="15"
              y="15"
              width="62"
              height="62"
              rx="8"
              fill="none"
              stroke={outerStroke}
              strokeWidth="1.2"
            />
            <rect
              x="29"
              y="29"
              width="34"
              height="34"
              rx="5"
              fill="none"
              stroke={innerStroke}
              strokeWidth="1.05"
            />
            <path
              d="M0 46 H29 M63 46 H92 M46 0 V29 M46 63 V92"
              stroke={crossStroke}
              strokeWidth="1"
            />
            <circle cx="46" cy="46" r="1.6" fill={dotFill} />
          </pattern>

          <radialGradient id={gradId} cx="50%" cy="46%" r="72%">
            <stop offset="0%" stopColor="white" stopOpacity={isLogin ? '0.16' : '0.42'} />
            <stop offset="55%" stopColor="white" stopOpacity={isLogin ? '0.42' : '0.72'} />
            <stop offset="100%" stopColor="white" stopOpacity="1" />
          </radialGradient>

          <mask id={maskId}>
            <rect width="100%" height="100%" fill={`url(#${gradId})`} />
          </mask>
        </defs>

        <rect width="100%" height="100%" fill={`url(#${patternId})`} mask={`url(#${maskId})`} />
      </svg>

      <svg
        className="rpk-bg-arcs"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={arcColorA} />
            <stop offset="100%" stopColor={arcColorB} />
          </linearGradient>
        </defs>
        <circle cx="1360" cy="70" r="260" stroke={`url(#${arcGradId})`} strokeWidth="1.2" />
        <circle cx="1360" cy="70" r="340" stroke={`url(#${arcGradId})`} strokeWidth="0.9" strokeDasharray="6 8" />
        <circle cx="60" cy="850" r="240" stroke={`url(#${arcGradId})`} strokeWidth="1.15" />
        <circle cx="60" cy="850" r="315" stroke={`url(#${arcGradId})`} strokeWidth="0.85" strokeDasharray="4 10" />
      </svg>

      <style jsx>{`
        .rpk-ambient-bg {
          pointer-events: none;
          overflow: hidden;
        }

        .rpk-ambient-bg--workspace {
          position: fixed;
          inset: 0;
          z-index: 0;
        }

        .rpk-ambient-bg--login-form {
          position: absolute;
          inset: 0;
          z-index: 0;
        }

        .rpk-bg-glow {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              ellipse 68% 52% at 92% -4%,
              rgba(88, 24, 96, 0.125) 0%,
              rgba(88, 24, 96, 0) 68%
            ),
            radial-gradient(
              ellipse 52% 48% at 0% 34%,
              rgba(176, 32, 80, 0.088) 0%,
              rgba(176, 32, 80, 0) 68%
            ),
            radial-gradient(
              ellipse 58% 46% at 88% 100%,
              rgba(124, 45, 132, 0.095) 0%,
              rgba(124, 45, 132, 0) 66%
            ),
            radial-gradient(
              ellipse 38% 30% at 18% 0%,
              rgba(217, 119, 6, 0.048) 0%,
              rgba(217, 119, 6, 0) 64%
            );
        }

        .rpk-ambient-bg--login-form .rpk-bg-glow {
          background:
            radial-gradient(
              ellipse 72% 50% at 100% 0%,
              rgba(88, 24, 96, 0.09) 0%,
              rgba(88, 24, 96, 0) 66%
            ),
            radial-gradient(
              ellipse 62% 46% at 0% 100%,
              rgba(176, 32, 80, 0.08) 0%,
              rgba(176, 32, 80, 0) 66%
            ),
            radial-gradient(
              ellipse 40% 34% at 12% 10%,
              rgba(217, 119, 6, 0.042) 0%,
              rgba(217, 119, 6, 0) 64%
            );
        }

        .rpk-ambient-bg.is-dark .rpk-bg-glow {
          background:
            radial-gradient(
              ellipse 66% 52% at 90% -4%,
              rgba(111, 33, 120, 0.34) 0%,
              rgba(111, 33, 120, 0) 68%
            ),
            radial-gradient(
              ellipse 50% 48% at 2% 38%,
              rgba(176, 32, 80, 0.2) 0%,
              rgba(176, 32, 80, 0) 66%
            ),
            radial-gradient(
              ellipse 56% 48% at 88% 100%,
              rgba(88, 24, 96, 0.3) 0%,
              rgba(88, 24, 96, 0) 66%
            ),
            radial-gradient(
              ellipse 34% 28% at 22% 2%,
              rgba(217, 119, 6, 0.075) 0%,
              rgba(217, 119, 6, 0) 64%
            );
        }

        .rpk-bg-weave,
        .rpk-bg-arcs {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
        }

        .rpk-ambient-bg--login-form .rpk-bg-arcs {
          opacity: 0.78;
        }
      `}</style>
    </div>
  );
};

export default BrandBackdrop;

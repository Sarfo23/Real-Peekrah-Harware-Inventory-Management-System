import React from 'react';

/**
 * BrandBackdrop Component
 * Vibrant Real Peekrah ambient background combining a bright multi-color
 * aurora mesh wash (magenta, amber-gold, violet, sky-cyan, coral, emerald),
 * a colorful diamond-weave geometric motif echoing Logo.png & Login.jsx,
 * and luminous architectural corner arcs. Pure static SVG/CSS (offline-safe).
 */
const BrandBackdrop = ({ variant = 'workspace', darkMode = false }) => {
  const isLogin = variant === 'login-form';
  const patternId = `rpk-bg-weave-${variant}`;
  const gradId = `rpk-bg-fade-${variant}`;
  const maskId = `rpk-bg-mask-${variant}`;
  const arcGradTopId = `rpk-bg-arc-top-${variant}`;
  const arcGradBotId = `rpk-bg-arc-bot-${variant}`;

  const outerStroke = darkMode
    ? 'rgba(192, 132, 252, 0.16)'
    : isLogin
      ? 'rgba(168, 85, 247, 0.13)'
      : 'rgba(147, 51, 234, 0.14)';
  const innerStroke = darkMode
    ? 'rgba(244, 114, 182, 0.15)'
    : isLogin
      ? 'rgba(236, 72, 153, 0.11)'
      : 'rgba(236, 72, 153, 0.13)';
  const crossStroke = darkMode
    ? 'rgba(56, 189, 248, 0.1)'
    : isLogin
      ? 'rgba(14, 165, 233, 0.08)'
      : 'rgba(14, 165, 233, 0.1)';
  const dotFill = darkMode
    ? 'rgba(251, 191, 36, 0.28)'
    : isLogin
      ? 'rgba(245, 158, 11, 0.2)'
      : 'rgba(245, 158, 11, 0.26)';

  const arcTopA = darkMode ? 'rgba(244, 114, 182, 0.28)' : 'rgba(236, 72, 153, 0.22)';
  const arcTopB = darkMode ? 'rgba(251, 191, 36, 0.26)' : 'rgba(245, 158, 11, 0.24)';
  const arcTopC = darkMode ? 'rgba(192, 132, 252, 0.26)' : 'rgba(168, 85, 247, 0.2)';

  const arcBotA = darkMode ? 'rgba(56, 189, 248, 0.28)' : 'rgba(14, 165, 233, 0.22)';
  const arcBotB = darkMode ? 'rgba(52, 211, 153, 0.24)' : 'rgba(16, 185, 129, 0.2)';
  const arcBotC = darkMode ? 'rgba(251, 113, 133, 0.24)' : 'rgba(244, 63, 94, 0.2)';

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
              strokeWidth="1.25"
            />
            <rect
              x="29"
              y="29"
              width="34"
              height="34"
              rx="5"
              fill="none"
              stroke={innerStroke}
              strokeWidth="1.1"
            />
            <path
              d="M0 46 H29 M63 46 H92 M46 0 V29 M46 63 V92"
              stroke={crossStroke}
              strokeWidth="1"
            />
            <circle cx="46" cy="46" r="2" fill={dotFill} />
          </pattern>

          <radialGradient id={gradId} cx="50%" cy="46%" r="72%">
            <stop offset="0%" stopColor="white" stopOpacity={isLogin ? '0.18' : '0.45'} />
            <stop offset="55%" stopColor="white" stopOpacity={isLogin ? '0.46' : '0.76'} />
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
          <linearGradient id={arcGradTopId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={arcTopA} />
            <stop offset="50%" stopColor={arcTopB} />
            <stop offset="100%" stopColor={arcTopC} />
          </linearGradient>
          <linearGradient id={arcGradBotId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={arcBotA} />
            <stop offset="50%" stopColor={arcBotB} />
            <stop offset="100%" stopColor={arcBotC} />
          </linearGradient>
        </defs>
        <circle cx="1360" cy="70" r="255" stroke={`url(#${arcGradTopId})`} strokeWidth="1.6" />
        <circle cx="1360" cy="70" r="340" stroke={`url(#${arcGradTopId})`} strokeWidth="1.15" strokeDasharray="7 9" />
        <circle cx="65" cy="845" r="245" stroke={`url(#${arcGradBotId})`} strokeWidth="1.6" />
        <circle cx="65" cy="845" r="325" stroke={`url(#${arcGradBotId})`} strokeWidth="1.15" strokeDasharray="5 10" />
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

        /* Vibrant multi-color aurora mesh (light workspace) */
        .rpk-bg-glow {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              ellipse 52% 46% at 6% 8%,
              rgba(236, 72, 153, 0.24) 0%,
              rgba(236, 72, 153, 0) 66%
            ),
            radial-gradient(
              ellipse 48% 42% at 54% -6%,
              rgba(251, 191, 36, 0.24) 0%,
              rgba(251, 191, 36, 0) 66%
            ),
            radial-gradient(
              ellipse 54% 48% at 96% 12%,
              rgba(168, 85, 247, 0.22) 0%,
              rgba(168, 85, 247, 0) 66%
            ),
            radial-gradient(
              ellipse 50% 48% at 4% 88%,
              rgba(56, 189, 248, 0.22) 0%,
              rgba(56, 189, 248, 0) 66%
            ),
            radial-gradient(
              ellipse 44% 42% at 92% 60%,
              rgba(52, 211, 153, 0.17) 0%,
              rgba(52, 211, 153, 0) 65%
            ),
            radial-gradient(
              ellipse 54% 46% at 88% 98%,
              rgba(244, 63, 94, 0.2) 0%,
              rgba(244, 63, 94, 0) 66%
            );
        }

        /* Slightly softer behind the login sign-in inputs while keeping vivid edges */
        .rpk-ambient-bg--login-form .rpk-bg-glow {
          background:
            radial-gradient(
              ellipse 58% 46% at 96% 4%,
              rgba(168, 85, 247, 0.2) 0%,
              rgba(168, 85, 247, 0) 66%
            ),
            radial-gradient(
              ellipse 52% 40% at 8% 4%,
              rgba(251, 191, 36, 0.2) 0%,
              rgba(251, 191, 36, 0) 65%
            ),
            radial-gradient(
              ellipse 56% 46% at 6% 96%,
              rgba(56, 189, 248, 0.19) 0%,
              rgba(56, 189, 248, 0) 66%
            ),
            radial-gradient(
              ellipse 54% 44% at 94% 96%,
              rgba(236, 72, 153, 0.2) 0%,
              rgba(236, 72, 153, 0) 66%
            ),
            radial-gradient(
              ellipse 42% 36% at 88% 48%,
              rgba(52, 211, 153, 0.12) 0%,
              rgba(52, 211, 153, 0) 64%
            );
        }

        /* Vivid jewel-tone aurora mesh (dark workspace) */
        .rpk-ambient-bg.is-dark .rpk-bg-glow {
          background:
            radial-gradient(
              ellipse 54% 48% at 6% 10%,
              rgba(236, 72, 153, 0.3) 0%,
              rgba(236, 72, 153, 0) 66%
            ),
            radial-gradient(
              ellipse 48% 42% at 54% -4%,
              rgba(251, 191, 36, 0.2) 0%,
              rgba(251, 191, 36, 0) 66%
            ),
            radial-gradient(
              ellipse 56% 50% at 96% 12%,
              rgba(168, 85, 247, 0.32) 0%,
              rgba(168, 85, 247, 0) 66%
            ),
            radial-gradient(
              ellipse 52% 48% at 4% 88%,
              rgba(56, 189, 248, 0.24) 0%,
              rgba(56, 189, 248, 0) 66%
            ),
            radial-gradient(
              ellipse 46% 42% at 92% 58%,
              rgba(45, 212, 191, 0.18) 0%,
              rgba(45, 212, 191, 0) 65%
            ),
            radial-gradient(
              ellipse 54% 48% at 88% 98%,
              rgba(244, 63, 94, 0.24) 0%,
              rgba(244, 63, 94, 0) 66%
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
          opacity: 0.85;
        }
      `}</style>
    </div>
  );
};

export default BrandBackdrop;

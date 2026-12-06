import { useEffect, useState } from 'react';

export default function CaLoader({ ready }) {
  const [mounted, setMounted] = useState(!ready);

  useEffect(() => {
    if (!ready) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), 620);
    return () => clearTimeout(t);
  }, [ready]);

  if (!mounted) return null;

  return (
    <div
      className={`ca-loader ${ready ? 'out' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Preparing your wedding invitation"
    >
      <div className="ca-loader-inner">
        <div className="ca-crest" aria-hidden="true">
          <svg className="ca-svg" viewBox="0 0 160 160" fill="none">
            <defs>
              <radialGradient id="ca-seal-bg" cx="42%" cy="36%" r="65%">
                <stop offset="0%" stopColor="#382a24" />
                <stop offset="65%" stopColor="#211815" />
                <stop offset="100%" stopColor="#120d0b" />
              </radialGradient>
              <linearGradient id="ca-brass" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f6efe6" />
                <stop offset="45%" stopColor="#dcb98a" />
                <stop offset="100%" stopColor="#8a5d34" />
              </linearGradient>
              <linearGradient id="ca-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f6efe6" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#e8b992" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#b8895a" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="ca-gold" x1="15%" y1="10%" x2="85%" y2="90%">
                <stop offset="0%" stopColor="#fbf6ee" />
                <stop offset="48%" stopColor="#e8b992" />
                <stop offset="100%" stopColor="#b8895a" />
              </linearGradient>
            </defs>

            {/* Outer celestial brass orbit with cardinal diamond facets */}
            <g className="ca-orbit-outer">
              <circle
                cx="80"
                cy="80"
                r="69"
                stroke="url(#ca-brass)"
                strokeWidth="0.9"
                strokeDasharray="2.5 6.5"
                strokeOpacity="0.45"
              />
              <path d="M80 8.5L82.2 11L80 13.5L77.8 11Z" fill="#dcb98a" fillOpacity="0.7" />
              <path d="M80 146.5L82.2 149L80 151.5L77.8 149Z" fill="#dcb98a" fillOpacity="0.7" />
              <path d="M8.5 80L11 77.8L13.5 80L11 82.2Z" fill="#dcb98a" fillOpacity="0.7" />
              <path d="M146.5 80L149 77.8L151.5 80L149 82.2Z" fill="#dcb98a" fillOpacity="0.7" />
            </g>

            {/* Intuitive loading orbital sweep */}
            <circle
              cx="80"
              cy="80"
              r="59"
              stroke="#dcb98a"
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />
            <g className="ca-orbit-inner">
              <circle
                cx="80"
                cy="80"
                r="59"
                stroke="url(#ca-arc)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray="112 259"
              />
            </g>

            {/* Wax seal medallion */}
            <circle cx="80" cy="80" r="49" fill="url(#ca-seal-bg)" stroke="url(#ca-brass)" strokeWidth="1.1" strokeOpacity="0.65" />
            <circle cx="80" cy="80" r="45" stroke="#dcb98a" strokeWidth="0.6" strokeOpacity="0.3" />

            {/* Bespoke C · A monogram with envelope-fold crossbar */}
            <g className="ca-monogram">
              {/* Sculpted serif C */}
              <path
                d="M74.5 64C71.5 59 67.5 57 62.5 57C53 57 47 66.8 47 80C47 93.2 53 103 62.5 103C68 103 72.2 100.5 75.2 96.2L73.8 94.8C71 98.5 67.5 100.6 63.2 100.6C56.2 100.6 52.2 92 52.2 80C52.2 68 56.2 59.4 63.2 59.4C67.2 59.4 70 61.5 72.2 65.2C73.2 66.2 75.2 65.6 74.5 64Z"
                fill="url(#ca-gold)"
              />
              {/* 4-point star jewel between C and A */}
              <path
                className="ca-star"
                d="M77.5 76.2L78.5 79L81.3 80L78.5 81L77.5 83.8L76.5 81L73.7 80L76.5 79Z"
                fill="#f6efe6"
              />
              {/* Architectural serif A with envelope-chevron crossbar */}
              <path
                d="M96 57H97.2L111.4 101.4L114.2 101.7V102.8H103.6V101.7L106.6 101.4L95.4 65.5L83.2 101.4L86 101.7V102.8H78.2V101.7L80.8 101.4L96 57Z"
                fill="url(#ca-gold)"
                fillRule="evenodd"
              />
              <path
                d="M87.8 84.6L95 90.6L102.2 84.6"
                stroke="url(#ca-gold)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        <span className="ca-brand">CHI-AMARA26</span>
        <p className="ca-status">Unsealing your invitation…</p>
        <div className="ca-bar" aria-hidden="true"><i /></div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';

const formatNumber = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
};

/**
 * DailyLedgerSummary Component
 * Displays Opening/Closing stock, Today's IN/OUT metrics, and optionally today's warehouse throughput table.
 * Accepts optional `data` and `loading` props when managed by the parent shell to avoid duplicate requests.
 */
const DailyLedgerSummary = ({ data: propData, loading: propLoading, showThroughput = true }) => {
  const isControlled = propData !== undefined;
  const [internalData, setInternalData] = useState(null);
  const [internalLoading, setInternalLoading] = useState(!isControlled);

  useEffect(() => {
    if (isControlled) return;
    const fetchSummary = async () => {
      try {
        const response = await fetch('/api/analytics/daily-summary');
        if (response.ok) {
          const result = await response.json();
          setInternalData(result);
        }
      } catch (err) {
        console.error('Failed to fetch ledger summary', err);
      } finally {
        setInternalLoading(false);
      }
    };
    fetchSummary();
  }, [isControlled]);

  const data = isControlled ? propData : internalData;
  const loading = isControlled ? Boolean(propLoading) : internalLoading;

  if (loading && !data) {
    return (
      <div className="kpi-skeleton-grid" aria-busy="true" aria-label="Loading daily ledger metrics">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="kpi-skeleton-card">
            <div className="sk-line sk-short"></div>
            <div className="sk-line sk-tall"></div>
            <div className="sk-line sk-med"></div>
          </div>
        ))}
        <style jsx>{`
          .kpi-skeleton-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 18px;
          }
          .kpi-skeleton-card {
            background: var(--hw-panel-bg, #ffffff);
            border: 1px solid var(--hw-border, #e4e1ea);
            border-radius: 14px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 12px;
          }
          .sk-line {
            border-radius: 6px;
            background: linear-gradient(90deg, var(--hw-bg, #f1eef5) 25%, var(--hw-bg-light, #faf9fc) 50%, var(--hw-bg, #f1eef5) 75%);
            background-size: 200% 100%;
            animation: skPulse 1.4s ease-in-out infinite;
          }
          .sk-short { height: 12px; width: 55%; }
          .sk-tall { height: 30px; width: 42%; }
          .sk-med { height: 11px; width: 72%; }
          @keyframes skPulse {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
          @media (max-width: 1100px) {
            .kpi-skeleton-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
          @media (max-width: 560px) {
            .kpi-skeleton-grid { grid-template-columns: 1fr; }
          }
        `}</style>
      </div>
    );
  }

  if (!data) return null;

  const cards = [
    {
      key: 'opening',
      label: 'Opening Stock',
      sublabel: 'Snapshot at 00:00',
      value: formatNumber(data.openingStock),
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      )
    },
    {
      key: 'inbound',
      label: "Today's Inbound",
      sublabel: 'Units received today',
      value: `+${formatNumber(data.todayIn)}`,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="5 12 12 5 19 12" />
        </svg>
      )
    },
    {
      key: 'outbound',
      label: "Today's Outbound",
      sublabel: 'Units dispatched today',
      value: `-${formatNumber(data.todayOut)}`,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="12" y1="5" x2="12" y2="19" />
          <polyline points="19 12 12 19 5 12" />
        </svg>
      )
    },
    {
      key: 'closing',
      label: 'Live Closing Stock',
      sublabel: 'Real-time asset total',
      value: formatNumber(data.closingStock),
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      )
    }
  ];

  const breakdown = Array.isArray(data.warehouseBreakdown) ? data.warehouseBreakdown : [];

  return (
    <div className="daily-ledger-wrapper">
      <div className="daily-ledger-grid">
        {cards.map((card) => (
          <article key={card.key} className={`kpi-card kpi-${card.key}`}>
            <div className="kpi-header">
              <span className="kpi-label">{card.label}</span>
              <span className="kpi-icon">{card.icon}</span>
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-footer">{card.sublabel}</div>
          </article>
        ))}
      </div>

      {showThroughput && (
        <div className="daily-ops-feed">
          <h3>Today&apos;s Warehouse Throughput</h3>
          {breakdown.length === 0 ? (
            <p className="ops-empty">No warehouse activity recorded today.</p>
          ) : (
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>Transactions</th>
                    <th>Inbound</th>
                    <th>Outbound</th>
                    <th>Net Flow</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map((wb, idx) => {
                    const net = Number(wb.total_in) - Number(wb.total_out);
                    return (
                      <tr key={idx}>
                        <td><strong>{wb.warehouse_name}</strong></td>
                        <td>{wb.transaction_count}</td>
                        <td className="text-in">+{formatNumber(wb.total_in)}</td>
                        <td className="text-out">-{formatNumber(wb.total_out)}</td>
                        <td className={net >= 0 ? 'pos' : 'neg'}>
                          {net > 0 ? '+' : ''}{formatNumber(net)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        .daily-ledger-wrapper {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .daily-ledger-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }

        @media (max-width: 1100px) {
          .daily-ledger-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .daily-ledger-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
        }

        .kpi-card {
          position: relative;
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 14px;
          padding: 20px;
          box-shadow: var(--hw-shadow);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
          transition: transform 0.16s ease, box-shadow 0.18s ease, border-color 0.16s ease;
        }

        .kpi-card:hover {
          transform: translateY(-2px);
          border-color: rgba(88, 24, 96, 0.24);
          box-shadow: 0 10px 22px -12px rgba(33, 7, 38, 0.18);
        }

        .kpi-closing {
          background: linear-gradient(145deg, #2b0933 0%, #581860 68%, #7e1c4d 100%);
          border-color: transparent;
          color: #ffffff;
          box-shadow: 0 10px 24px -10px rgba(88, 24, 96, 0.55);
        }

        .kpi-closing:hover {
          border-color: transparent;
          box-shadow: 0 14px 28px -10px rgba(88, 24, 96, 0.65);
        }

        .kpi-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .kpi-label {
          font-size: 12px;
          font-weight: 600;
          color: var(--hw-steel, #475569);
          letter-spacing: 0.01em;
        }

        .kpi-closing .kpi-label {
          color: #eadced;
        }

        .kpi-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .kpi-opening .kpi-icon {
          background: var(--rpk-plum-soft, #f5eef7);
          color: var(--rpk-accent-text, #581860);
        }

        .kpi-inbound .kpi-icon {
          background: #ecfdf5;
          color: #059669;
        }

        .kpi-outbound .kpi-icon {
          background: var(--rpk-berry-soft, #fdf2f6);
          color: var(--rpk-berry, #b02050);
        }

        .kpi-closing .kpi-icon {
          background: rgba(255, 255, 255, 0.14);
          color: #f8d2e0;
        }

        .kpi-value {
          font-size: 30px;
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1.1;
          font-variant-numeric: tabular-nums;
          color: var(--hw-charcoal, #0f172a);
        }

        .kpi-inbound .kpi-value {
          color: #047857;
        }

        .kpi-outbound .kpi-value {
          color: var(--rpk-berry, #b02050);
        }

        .kpi-closing .kpi-value {
          color: #ffffff;
        }

        .kpi-footer {
          font-size: 12px;
          color: var(--hw-steel, #64748b);
        }

        .kpi-closing .kpi-footer {
          color: #d7c0de;
        }

        /* Dark Mode Tweaks */
        :global(.dark-theme) .kpi-inbound .kpi-icon {
          background: rgba(5, 150, 105, 0.18);
          color: #34d399;
        }

        :global(.dark-theme) .kpi-inbound .kpi-value {
          color: #34d399;
        }

        :global(.dark-theme) .kpi-outbound .kpi-icon {
          color: #f48cb0;
        }

        :global(.dark-theme) .kpi-outbound .kpi-value {
          color: #f48cb0;
        }

        :global(.dark-theme) .kpi-card:not(.kpi-closing):hover {
          border-color: rgba(217, 76, 122, 0.4);
        }

        /* Standalone Throughput Card */
        .daily-ops-feed {
          background: var(--hw-panel-bg, #ffffff);
          padding: 20px;
          border-radius: 14px;
          border: 1px solid var(--hw-border, #e4e1ea);
          box-shadow: var(--hw-shadow);
        }

        .daily-ops-feed h3 {
          margin: 0 0 14px;
          font-size: 13px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--hw-steel, #475569);
          letter-spacing: 0.05em;
        }

        .ops-empty {
          margin: 0;
          padding: 16px 0;
          font-size: 13px;
          color: var(--hw-steel, #64748b);
          text-align: center;
        }

        .ops-table-wrap {
          overflow-x: auto;
        }

        .ops-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          font-variant-numeric: tabular-nums;
        }

        .ops-table th {
          text-align: left;
          color: var(--hw-steel);
          font-weight: 600;
          padding: 10px 12px;
          background: var(--hw-bg-light);
        }

        .ops-table td {
          padding: 11px 12px;
          border-bottom: 1px solid var(--hw-border);
        }

        .text-in, .pos { color: #059669; font-weight: 600; }
        .text-out, .neg { color: var(--rpk-berry, #b02050); font-weight: 600; }
        :global(.dark-theme) .text-in,
        :global(.dark-theme) .pos { color: #34d399; }
        :global(.dark-theme) .text-out,
        :global(.dark-theme) .neg { color: #f48cb0; }
      `}</style>
    </div>
  );
};

export default DailyLedgerSummary;

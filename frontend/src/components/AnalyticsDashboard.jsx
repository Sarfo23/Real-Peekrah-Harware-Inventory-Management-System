import React, { useState, useEffect, useRef } from 'react';

const toLocalDateValue = (timestamp) => {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatGHS = (value) => {
  const num = parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return `GH₵${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * AnalyticsDashboard Component
 * Displays flexible sales reporting with summary, warehouse breakdown,
 * invoice timeline, monthly output leader, and printable executive PDF summary.
 */
const AnalyticsDashboard = ({
  focusTarget = null,
  onClearFocusTarget,
  onTargetFallback
}) => {
  const [report, setReport] = useState(null);
  const [bestProduct, setBestProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [highlightedTxId, setHighlightedTxId] = useState(null);

  const timelineContainerRef = useRef(null);
  const pendingTargetRef = useRef(null);
  const lastHandledNonceRef = useRef(null);
  const highlightTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // Query States
  const [queryType, setQueryType] = useState('day');
  const [queryDate, setQueryDate] = useState('');
  const [queryMonth, setQueryMonth] = useState('');
  const [queryYear, setQueryYear] = useState('');
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const handlePrintReport = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatPeriodDisplay = (type, val) => {
    if (!val) return '';
    try {
      if (type === 'day') {
        const parts = val.split('-');
        if (parts.length === 3) {
          const d = new Date(parts[0], parts[1] - 1, parts[2]);
          return d.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        }
      }
      if (type === 'month') {
        const parts = val.split('-');
        if (parts.length === 2) {
          const d = new Date(parts[0], parts[1] - 1, 1);
          return d.toLocaleDateString([], { year: 'numeric', month: 'long' });
        }
      }
      if (type === 'year') {
        return `Year ${val}`;
      }
    } catch (e) {
      console.error(e);
    }
    return val;
  };

  const fetchSalesReport = async (type, val) => {
    setLoading(true);
    setError(null);
    try {
      let url = '/api/analytics/sales-report';
      if (type && val) {
        url += `?queryType=${type}&queryValue=${val}`;
      }
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to load sales report');
      const data = await response.json();
      setReport(data);

      setQueryType(data.queryType);
      if (data.queryType === 'day') {
        setQueryDate(data.queryValue);
      } else if (data.queryType === 'month') {
        setQueryMonth(data.queryValue);
      } else if (data.queryType === 'year') {
        setQueryYear(data.queryValue);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchBestProduct = async () => {
    try {
      const bestRes = await fetch('/api/analytics/best-product');
      if (bestRes.ok) {
        const data = await bestRes.json();
        setBestProduct(data);
      } else if (bestRes.status === 404) {
        setBestProduct(null);
      }
    } catch (err) {
      console.error('Error fetching best product:', err);
    }
  };

  useEffect(() => {
    const initialDate = focusTarget?.timestamp ? toLocalDateValue(focusTarget.timestamp) : '';
    if (focusTarget?.transactionId && initialDate) {
      lastHandledNonceRef.current = focusTarget.nonce;
      pendingTargetRef.current = { ...focusTarget, dateKey: initialDate };
    }

    const loadInitial = async () => {
      await Promise.all([
        initialDate ? fetchSalesReport('day', initialDate) : fetchSalesReport(),
        fetchBestProduct()
      ]);
    };
    loadInitial();
  }, []);

  // Deep-link to a specific sale invoice when already mounted
  useEffect(() => {
    if (!focusTarget || !focusTarget.transactionId) return;
    if (lastHandledNonceRef.current === focusTarget.nonce) return;

    const dateKey = focusTarget.timestamp ? toLocalDateValue(focusTarget.timestamp) : '';
    if (!dateKey) {
      lastHandledNonceRef.current = focusTarget.nonce;
      if (onTargetFallback) onTargetFallback(focusTarget);
      if (onClearFocusTarget) onClearFocusTarget();
      return;
    }

    lastHandledNonceRef.current = focusTarget.nonce;
    pendingTargetRef.current = { ...focusTarget, dateKey };

    if (
      !report ||
      report.queryType !== 'day' ||
      report.queryValue !== dateKey
    ) {
      fetchSalesReport('day', dateKey);
    }
  }, [focusTarget, report, onClearFocusTarget, onTargetFallback]);

  // Scroll & highlight the targeted sale invoice once loaded
  useEffect(() => {
    const pending = pendingTargetRef.current;
    if (!pending || loading || !report) return;
    if (report.queryType !== 'day' || report.queryValue !== pending.dateKey) return;

    pendingTargetRef.current = null;
    const targetId = Number(pending.transactionId);
    const found =
      Array.isArray(report.transactions) &&
      report.transactions.some((tx) => Number(tx.id) === targetId);

    if (!found) {
      if (onTargetFallback) onTargetFallback(pending);
      if (onClearFocusTarget) onClearFocusTarget();
      return;
    }

    setHighlightedTxId(targetId);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightedTxId(null), 4000);

    requestAnimationFrame(() => {
      const container = timelineContainerRef.current;
      if (container) {
        const item = container.querySelector(`[data-sale-tx-id="${targetId}"]`);
        if (item) {
          item.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });

    if (onClearFocusTarget) onClearFocusTarget();
  }, [loading, report, onClearFocusTarget, onTargetFallback]);

  const handleQuerySubmit = (e) => {
    e.preventDefault();
    let val = '';
    if (queryType === 'day') val = queryDate;
    else if (queryType === 'month') val = queryMonth;
    else if (queryType === 'year') val = queryYear;

    if (!val) {
      setError('Please select a valid query value.');
      setTimeout(() => setError(null), 3000);
      return;
    }
    fetchSalesReport(queryType, val);
  };

  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');

    if (!queryDate) setQueryDate(`${yyyy}-${mm}-${dd}`);
    if (!queryMonth) setQueryMonth(`${yyyy}-${mm}`);
    if (!queryYear) setQueryYear(String(yyyy));
  }, [queryType]);

  if (loading && !report) {
    return (
      <div className="analytics-loading">
        Loading sales performance and profitability metrics…
        <style jsx>{`
          .analytics-loading {
            padding: 36px 20px;
            text-align: center;
            color: var(--hw-steel);
            font-size: 13.5px;
          }
        `}</style>
      </div>
    );
  }

  const summary = report ? report.summary : { revenue: 0, cost: 0, profit: 0, units_sold: 0 };
  const revenueVal = parseFloat(summary.revenue || 0);
  const costVal = parseFloat(summary.cost || 0);
  const profitVal = parseFloat(summary.profit || 0);
  const unitsSold = parseInt(summary.units_sold || 0, 10);

  const costPercent = revenueVal > 0 ? Math.min(100, (costVal / revenueVal) * 100) : (costVal > 0 ? 100 : 0);
  const profitPercent = revenueVal > 0 ? Math.max(0, 100 - costPercent) : 0;

  return (
    <div className="analytics-container">
      {/* Period Query Toolbar */}
      <div className="sales-query-card">
        <form onSubmit={handleQuerySubmit} className="query-form-row">
          <div className="query-fields">
            <div className="query-group">
              <label htmlFor="analytics-scope">Scope</label>
              <select
                id="analytics-scope"
                value={queryType}
                onChange={(e) => setQueryType(e.target.value)}
              >
                <option value="day">Day</option>
                <option value="month">Month</option>
                <option value="year">Year</option>
              </select>
            </div>

            <div className="query-group">
              <label htmlFor="analytics-period">Period</label>
              {queryType === 'day' && (
                <input
                  id="analytics-period"
                  type="date"
                  value={queryDate}
                  onChange={(e) => setQueryDate(e.target.value)}
                  required
                />
              )}
              {queryType === 'month' && (
                <input
                  id="analytics-period"
                  type="month"
                  value={queryMonth}
                  onChange={(e) => setQueryMonth(e.target.value)}
                  required
                />
              )}
              {queryType === 'year' && (
                <input
                  id="analytics-period"
                  type="number"
                  min="2020"
                  max="2100"
                  value={queryYear}
                  onChange={(e) => setQueryYear(e.target.value)}
                  required
                />
              )}
            </div>
          </div>

          <div className="query-actions">
            <button type="submit" className="rpk-btn-plain btn-query-apply" disabled={loading}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{loading ? 'Loading…' : 'Apply Filter'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintReport}
              className="rpk-btn-plain btn-query-pdf"
              disabled={loading || !report}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>PDF Report</span>
            </button>
          </div>
        </form>

        {report && (
          <div className="active-period-label">
            Showing results for <strong>{formatPeriodDisplay(report.queryType, report.queryValue)}</strong>
          </div>
        )}
      </div>

      {error && (
        <div className="analytics-error" role="alert">
          {error}
        </div>
      )}

      {/* Printable Executive PDF Preview */}
      {isPrinting && (
        <div className="printable-executive-report">
          <div className="print-control-bar no-print">
            <button type="button" onClick={() => window.print()} className="rpk-btn-plain btn-print-confirm">
              Print / Save PDF
            </button>
            <button type="button" onClick={() => setIsPrinting(false)} className="rpk-btn-plain btn-print-close">
              Close Preview
            </button>
          </div>

          <div className="report-paper">
            <div className="report-header">
              <div className="report-title-block">
                <h1>REAL PEEKRAH COMPANY LIMITED</h1>
                <h3>EXECUTIVE INVENTORY &amp; SALES PERFORMANCE SUMMARY</h3>
                <p className="report-meta">HIMS Systems Report Room &bull; Confidential Boardroom Briefing</p>
              </div>
            </div>

            <div className="report-metadata-grid">
              <div className="meta-item">
                <strong>Reporting Period:</strong> {formatPeriodDisplay(report.queryType, report.queryValue)}
              </div>
              <div className="meta-item">
                <strong>Date Generated:</strong> {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
              </div>
              <div className="meta-item">
                <strong>Generated By:</strong> HIMS Ledger Administrator
              </div>
              <div className="meta-item">
                <strong>Security Status:</strong> Internal Use Only
              </div>
            </div>

            <hr className="report-divider" />

            <div className="report-section">
              <h4>1. Financial Profitability Metrics</h4>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Metric Description</th>
                    <th>Value (GHS / Units)</th>
                    <th>% Proportion / Margin</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Gross Sales Revenue</td>
                    <td><strong>{formatGHS(revenueVal)}</strong></td>
                    <td>100.00% of Gross Yield</td>
                  </tr>
                  <tr>
                    <td>Asset Acquisition Cost</td>
                    <td>{formatGHS(costVal)}</td>
                    <td>{costPercent.toFixed(2)}% of Gross Revenue</td>
                  </tr>
                  <tr className="highlight-row">
                    <td>Net Profit Margin</td>
                    <td><strong>{formatGHS(profitVal)}</strong></td>
                    <td>{profitPercent.toFixed(2)}% Net Operational Profit</td>
                  </tr>
                  <tr>
                    <td>Outbound Inventory Volume</td>
                    <td>{unitsSold.toLocaleString()} Units</td>
                    <td>Cumulative Dispatches</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="report-section">
              <h4>2. Outlet &amp; Shop Performance Breakdown</h4>
              {report.shopsBreakdown.length === 0 ? (
                <p className="report-no-data">No outlet transactions recorded for this period.</p>
              ) : (
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Warehouse / Shop Outlet</th>
                      <th>Location Details</th>
                      <th>Quantity Dispatched</th>
                      <th>Gross Revenue</th>
                      <th>Net Profit Yield</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.shopsBreakdown.map(s => (
                      <tr key={s.warehouse_id}>
                        <td><strong>{s.warehouse_name}</strong></td>
                        <td>{s.warehouse_location || 'Not Specified'}</td>
                        <td>{s.units_sold} units</td>
                        <td>{formatGHS(s.revenue)}</td>
                        <td>{formatGHS(s.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {bestProduct && (
              <div className="report-section">
                <h4>3. Monthly Output Asset Leader</h4>
                <div className="report-callout-box">
                  <p>
                    The highest performing stock asset for this reporting cycle is <strong>{bestProduct.name}</strong> (UMO: <strong>{bestProduct.sku}</strong>) with a cumulative monthly volume of <strong>{bestProduct.total_units_sold} units</strong>.
                  </p>
                </div>
              </div>
            )}

            <div className="report-section">
              <h4>4. Chronological Outbound Invoice Ledger (Latest 15)</h4>
              {report.transactions.length === 0 ? (
                <p className="report-no-data">No invoice records present.</p>
              ) : (
                <table className="report-table mini-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Asset Name</th>
                      <th>Shop / Source</th>
                      <th>Volume</th>
                      <th>Revenue</th>
                      <th>Discount</th>
                      <th>Net Yield</th>
                      <th>Sourced From</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.transactions.slice(0, 15).map(tx => (
                      <tr key={tx.id}>
                        <td>{new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        <td>{tx.product_name}</td>
                        <td>{tx.warehouse_name}</td>
                        <td>{tx.quantity}</td>
                        <td>{formatGHS(parseFloat(tx.revenue) + parseFloat(tx.discount_amount || 0))}</td>
                        <td>{parseFloat(tx.discount_amount) > 0 ? formatGHS(tx.discount_amount) : '-'}</td>
                        <td>{formatGHS(tx.profit)}</td>
                        <td>{tx.is_competitor_sourced === 1 ? 'Competitor' : 'Internal'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="report-signatures">
              <div className="signature-block">
                <div className="sig-line"></div>
                <p><strong>Prepared By:</strong></p>
                <p>HIMS Ledger &amp; Operations Administrator</p>
              </div>
              <div className="signature-block">
                <div className="sig-line"></div>
                <p><strong>Approved By:</strong></p>
                <p>Chief Operations Officer (COO)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Financial Summary Grid */}
      <div className="financial-ledger">
        <div className="section-eyebrow">Financial Summary</div>
        <div className="financial-grid">
          <div className="fin-metric">
            <div className="fin-label">Sales Revenue</div>
            <div className="fin-value">{formatGHS(revenueVal)}</div>
          </div>
          <div className="fin-metric">
            <div className="fin-label">Acquisition Cost</div>
            <div className="fin-value cost-value">{formatGHS(costVal)}</div>
          </div>
          <div className={`fin-metric profit-card ${profitVal < 0 ? 'is-loss' : ''}`}>
            <div className="fin-label profit-label">Net Sales Profit</div>
            <div className={`fin-value ${profitVal >= 0 ? 'profit-positive' : 'profit-negative'}`}>
              {formatGHS(profitVal)}
            </div>
          </div>
          <div className="fin-metric">
            <div className="fin-label">Total Outflow</div>
            <div className="fin-value units-value">{unitsSold.toLocaleString()} Units</div>
          </div>
        </div>

        {(revenueVal > 0 || costVal > 0) && (
          <div className="ratio-meter-wrapper">
            <div className="ratio-bar" role="img" aria-label={`Cost ${costPercent.toFixed(0)} percent, Profit ${profitPercent.toFixed(0)} percent`}>
              <div
                className="ratio-segment cost-segment"
                style={{ width: `${costPercent}%` }}
                title={`Cost: ${costPercent.toFixed(1)}%`}
              ></div>
              {profitPercent > 0 && (
                <div
                  className="ratio-segment profit-segment"
                  style={{ width: `${profitPercent}%` }}
                  title={`Profit: ${profitPercent.toFixed(1)}%`}
                ></div>
              )}
            </div>
            <div className="ratio-legend">
              <span className="legend-item">
                <span className="legend-dot cost"></span>
                Acquisition Cost ({costPercent.toFixed(1)}%)
              </span>
              <span className="legend-item">
                <span className="legend-dot profit"></span>
                Net Margin ({profitPercent.toFixed(1)}%)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Breakdown & Timeline Split */}
      {report && (
        <div className="analytics-details-grid">
          <div className="sub-panel">
            <div className="sub-section-title">Performance by Shop / Warehouse</div>
            {report.shopsBreakdown.length === 0 ? (
              <div className="no-data-sub">No sales recorded across active outlets for this period.</div>
            ) : (
              <div className="table-container">
                <table className="summary-table">
                  <thead>
                    <tr>
                      <th>Outlet</th>
                      <th>Units</th>
                      <th>Revenue</th>
                      <th>Net Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.shopsBreakdown.map(s => (
                      <tr key={s.warehouse_id}>
                        <td>
                          <strong>{s.warehouse_name}</strong>
                          <span className="shop-loc-sub">{s.warehouse_location || 'Location not specified'}</span>
                        </td>
                        <td className="tabular">{s.units_sold}</td>
                        <td className="tabular">{formatGHS(s.revenue)}</td>
                        <td className="profit-text tabular">{formatGHS(s.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="sub-panel">
            <div className="sub-section-title">Sales Invoice Timeline</div>
            {report.transactions.length === 0 ? (
              <div className="no-data-sub">No sales invoices logged for this period.</div>
            ) : (
              <div className="timeline-container" ref={timelineContainerRef}>
                {report.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    data-sale-tx-id={tx.id}
                    className={`timeline-item ${Number(highlightedTxId) === Number(tx.id) ? 'is-highlighted' : ''}`}
                  >
                    <div className="timeline-marker" aria-hidden="true"></div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <div className="timeline-title-wrap">
                          <strong>{tx.product_name}</strong>
                          <span className="timeline-qty">&times;{tx.quantity}</span>
                          {tx.is_competitor_sourced === 1 && (
                            <span className="timeline-badge-competitor">Competitor</span>
                          )}
                        </div>
                        <span className="timeline-time">
                          {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="timeline-shop-detail">{tx.warehouse_name}</div>
                      <div className="timeline-financials">
                        <span>Rev: <strong>{formatGHS(tx.revenue)}</strong></span>
                        <span className="dot-sep">&bull;</span>
                        <span>Profit: <span className="profit-text">{formatGHS(tx.profit)}</span></span>
                        {parseFloat(tx.discount_amount) > 0 && (
                          <>
                            <span className="dot-sep">&bull;</span>
                            <span className="discount-tag">-{formatGHS(tx.discount_amount)} disc.</span>
                          </>
                        )}
                      </div>
                      {tx.is_competitor_sourced === 1 && tx.competitor_cost_price !== null && (
                        <div className="timeline-shop-detail">
                          Competitor cost: {formatGHS(tx.competitor_cost_price)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Monthly Output Leader (Real data only — no placeholder sparkline) */}
      <div className="best-product-section">
        {bestProduct ? (
          <div className="leader-banner">
            <div className="leader-left">
              <div className="leader-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="6" />
                  <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                </svg>
              </div>
              <div className="leader-info">
                <span className="leader-eyebrow">Monthly Output Leader</span>
                <div className="leader-name-row">
                  <strong className="leader-name">{bestProduct.name}</strong>
                  <code className="leader-sku">{bestProduct.sku}</code>
                </div>
              </div>
            </div>

            <div className="leader-metric">
              <span className="leader-value">{Number(bestProduct.total_units_sold).toLocaleString()}</span>
              <span className="leader-unit">units dispatched this month</span>
            </div>
          </div>
        ) : (
          <div className="no-sales-state">
            No outbound sales recorded for the current month yet.
          </div>
        )}
      </div>

      <style jsx>{`
        .analytics-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .analytics-error {
          padding: 12px 14px;
          background-color: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
          border-left: 3px solid #dc2626;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
        }

        /* Query Toolbar */
        .sales-query-card {
          background: var(--hw-bg-light, #faf9fc);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 12px;
          padding: 14px 16px;
        }

        .query-form-row {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }

        .query-fields {
          display: flex;
          align-items: flex-end;
          gap: 12px;
          flex-wrap: wrap;
        }

        .query-group {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .query-group label {
          font-size: 11px;
          font-weight: 600;
          color: var(--hw-steel, #475569);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .query-group select,
        .query-group input {
          min-width: 150px;
          height: 38px;
          padding: 0 12px;
          border: 1px solid var(--hw-border, #d8d3e0);
          border-radius: 8px;
          font-family: inherit;
          font-size: 13px;
          color: var(--hw-charcoal);
          background-color: var(--hw-panel-bg, #ffffff);
          box-sizing: border-box;
        }

        .query-group select:focus,
        .query-group input:focus {
          outline: none;
          border-color: var(--rpk-plum, #581860);
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.12);
        }

        .query-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .btn-query-apply,
        .btn-query-pdf {
          height: 38px;
          padding: 0 15px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .btn-query-apply {
          background-color: var(--rpk-plum, #581860);
          color: #ffffff;
        }

        .btn-query-apply:hover:not(:disabled) {
          background-color: var(--rpk-berry, #b02050);
        }

        .btn-query-pdf {
          background-color: var(--hw-panel-bg, #ffffff);
          color: var(--hw-charcoal);
          border: 1px solid var(--hw-border, #d8d3e0);
        }

        .btn-query-pdf:hover:not(:disabled) {
          border-color: var(--rpk-plum, #581860);
          color: var(--rpk-accent-text, #581860);
          background-color: var(--rpk-plum-soft, #f5eef7);
        }

        .btn-query-apply:disabled,
        .btn-query-pdf:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .active-period-label {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid var(--hw-border, #e4e1ea);
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .active-period-label strong {
          color: var(--rpk-accent-text, #581860);
          font-weight: 600;
        }

        /* Financial Summary */
        .financial-ledger {
          background: var(--hw-bg-light, #faf9fc);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 12px;
          padding: 18px;
        }

        .section-eyebrow {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--hw-steel);
          letter-spacing: 0.06em;
          margin-bottom: 12px;
        }

        .financial-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        @media (max-width: 900px) {
          .financial-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .financial-grid {
            grid-template-columns: 1fr;
          }
        }

        .fin-metric {
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 10px;
          padding: 14px 16px;
        }

        .fin-label {
          font-size: 11px;
          font-weight: 600;
          color: var(--hw-steel);
          margin-bottom: 6px;
        }

        .fin-value {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
          color: var(--hw-charcoal);
        }

        .cost-value {
          color: var(--hw-steel);
        }

        .units-value {
          color: var(--rpk-accent-text, #581860);
        }

        .profit-card {
          border-left: 3px solid #059669;
          border-radius: 4px 10px 10px 4px;
        }

        .profit-card.is-loss {
          border-left-color: #dc2626;
        }

        .profit-label {
          color: #059669;
        }

        .profit-card.is-loss .profit-label {
          color: #dc2626;
        }

        .profit-positive {
          color: #047857;
        }

        .profit-negative {
          color: #dc2626;
        }

        :global(.dark-theme) .profit-positive,
        :global(.dark-theme) .profit-label {
          color: #34d399;
        }

        :global(.dark-theme) .profit-negative,
        :global(.dark-theme) .profit-card.is-loss .profit-label {
          color: #f87171;
        }

        /* Ratio Bar */
        .ratio-meter-wrapper {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px dashed var(--hw-border);
        }

        .ratio-bar {
          display: flex;
          height: 8px;
          background-color: var(--hw-border, #e4e1ea);
          border-radius: 999px;
          overflow: hidden;
          margin-bottom: 8px;
        }

        .ratio-segment {
          height: 100%;
          transition: width 0.3s ease;
        }

        .cost-segment {
          background-color: #7c6b8a;
        }

        .profit-segment {
          background: linear-gradient(90deg, #059669 0%, #10b981 100%);
        }

        .ratio-legend {
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
          font-size: 12px;
          font-weight: 500;
          color: var(--hw-steel);
        }

        .legend-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }

        .legend-dot.cost { background-color: #7c6b8a; }
        .legend-dot.profit { background-color: #059669; }

        /* Shop Breakdown + Timeline */
        .analytics-details-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr;
          gap: 18px;
        }

        @media (max-width: 960px) {
          .analytics-details-grid {
            grid-template-columns: 1fr;
          }
        }

        .sub-panel {
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 12px;
          padding: 18px;
          min-width: 0;
        }

        .sub-section-title {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--hw-steel);
          letter-spacing: 0.05em;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--hw-border);
          margin-bottom: 12px;
        }

        .no-data-sub {
          font-size: 13px;
          color: var(--hw-steel);
          padding: 28px 12px;
          text-align: center;
        }

        .table-container {
          overflow-x: auto;
        }

        .summary-table {
          width: 100%;
          min-width: 420px;
          border-collapse: collapse;
          font-size: 13px;
          text-align: left;
        }

        .summary-table th {
          background: var(--hw-bg-light);
          padding: 9px 10px;
          font-weight: 600;
          font-size: 11px;
          color: var(--hw-steel);
          border-bottom: 1px solid var(--hw-border);
        }

        .summary-table td {
          padding: 11px 10px;
          border-bottom: 1px solid var(--hw-border);
        }

        .summary-table tbody tr:last-child td {
          border-bottom: none;
        }

        .shop-loc-sub {
          display: block;
          font-size: 11.5px;
          color: var(--hw-steel);
          font-weight: 400;
          margin-top: 2px;
        }

        .tabular {
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .profit-text {
          font-weight: 600;
          color: #059669;
        }

        :global(.dark-theme) .profit-text {
          color: #34d399;
        }

        /* Timeline */
        .timeline-container {
          max-height: 290px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding-left: 8px;
          padding-right: 4px;
        }

        .timeline-item {
          position: relative;
          padding-left: 16px;
          border-left: 2px solid var(--hw-border);
        }

        .timeline-marker {
          position: absolute;
          left: -5px;
          top: 5px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: var(--rpk-berry, #b02050);
          box-shadow: 0 0 0 2px var(--hw-panel-bg, #ffffff);
        }

        .timeline-content {
          display: flex;
          flex-direction: column;
          gap: 3px;
          font-size: 12.5px;
        }

        .timeline-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .timeline-title-wrap {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
          color: var(--hw-charcoal);
        }

        .timeline-qty {
          font-size: 11.5px;
          font-weight: 600;
          color: var(--rpk-accent-text, #581860);
          background: var(--rpk-plum-soft, #f5eef7);
          padding: 1px 6px;
          border-radius: 999px;
          font-variant-numeric: tabular-nums;
        }

        .timeline-badge-competitor {
          background-color: #fffbeb;
          color: #92400e;
          border: 1px solid #fde68a;
          font-size: 10px;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
        }

        :global(.dark-theme) .timeline-badge-competitor {
          background-color: rgba(217, 119, 6, 0.18);
          border-color: rgba(245, 158, 11, 0.35);
          color: #fde68a;
        }

        .timeline-time {
          font-size: 11px;
          color: var(--hw-steel);
          white-space: nowrap;
        }

        .timeline-shop-detail {
          font-size: 11.5px;
          color: var(--hw-steel);
        }

        .timeline-financials {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          font-size: 12px;
          color: var(--hw-slate-dark);
          font-variant-numeric: tabular-nums;
        }

        .dot-sep {
          color: var(--hw-border);
        }

        .discount-tag {
          color: var(--rpk-berry, #b02050);
          font-weight: 600;
        }

        :global(.dark-theme) .discount-tag {
          color: #f48cb0;
        }

        .timeline-item.is-highlighted .timeline-content {
          border-color: var(--rpk-berry, #b02050);
          background-color: #fdf2f6;
          animation: saleItemPulse 1.2s ease-in-out 3;
        }

        :global(.dark-theme) .timeline-item.is-highlighted .timeline-content {
          border-color: #f48cb0;
          background-color: rgba(176, 32, 80, 0.22);
          animation-name: saleItemPulseDark;
        }

        @keyframes saleItemPulse {
          0%, 100% {
            box-shadow: 0 0 0 2px rgba(176, 32, 80, 0.14);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(176, 32, 80, 0.28);
          }
        }

        @keyframes saleItemPulseDark {
          0%, 100% {
            box-shadow: 0 0 0 2px rgba(244, 140, 176, 0.2);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(244, 140, 176, 0.36);
          }
        }

        /* Monthly Output Leader Banner */
        .leader-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          padding: 20px 24px;
          border-radius: 12px;
          background: linear-gradient(125deg, #24082b 0%, #581860 64%, #8d1b51 100%);
          color: #ffffff;
          box-shadow: 0 10px 24px -12px rgba(88, 24, 96, 0.6);
        }

        .leader-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .leader-icon {
          width: 44px;
          height: 44px;
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #f8c4d6;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .leader-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .leader-eyebrow {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #ebc3d4;
        }

        .leader-name-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .leader-name {
          font-size: 17px;
          font-weight: 700;
          color: #ffffff;
        }

        .leader-sku {
          font-size: 11.5px;
          font-weight: 600;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          color: #ffffff;
          background: rgba(255, 255, 255, 0.16);
          padding: 2px 8px;
          border-radius: 6px;
        }

        .leader-metric {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          line-height: 1.2;
        }

        .leader-value {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
          color: #ffffff;
        }

        .leader-unit {
          font-size: 11.5px;
          color: #e4cfe9;
        }

        .no-sales-state {
          padding: 22px;
          background: var(--hw-bg-light);
          border: 1px dashed var(--hw-border);
          border-radius: 10px;
          text-align: center;
          color: var(--hw-steel);
          font-size: 13px;
        }

        @media (max-width: 640px) {
          .query-fields,
          .query-group,
          .query-group select,
          .query-group input,
          .query-actions {
            width: 100%;
          }

          .btn-query-apply,
          .btn-query-pdf {
            flex: 1;
            justify-content: center;
          }

          .leader-metric {
            align-items: flex-start;
          }
        }

        /* Printable Paper Styling */
        .printable-executive-report {
          position: fixed;
          inset: 0;
          background-color: #f6f5f8;
          z-index: 9999;
          padding: 40px 20px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          color: #0f172a;
        }

        .print-control-bar {
          display: flex;
          gap: 12px;
          margin-bottom: 22px;
          max-width: 850px;
          width: 100%;
          justify-content: flex-end;
        }

        .btn-print-confirm {
          background-color: #581860;
          color: #ffffff;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 13px;
        }

        .btn-print-confirm:hover {
          background-color: #b02050;
        }

        .btn-print-close {
          background-color: #ffffff;
          color: #334155;
          border: 1px solid #cbd5e1;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 13px;
        }

        .report-paper {
          background-color: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 48px 56px;
          max-width: 850px;
          width: 100%;
          box-shadow: 0 12px 30px -10px rgba(33, 7, 38, 0.14);
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .report-header {
          border-bottom: 3px solid #581860;
          padding-bottom: 16px;
          text-align: center;
        }

        .report-title-block h1 {
          font-size: 22px;
          font-weight: 800;
          margin: 0 0 5px;
          color: #210726;
          letter-spacing: -0.01em;
        }

        .report-title-block h3 {
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 5px;
          color: #b02050;
          letter-spacing: 0.06em;
        }

        .report-meta {
          font-size: 11px;
          color: #64748b;
          margin: 0;
          font-weight: 600;
          text-transform: uppercase;
        }

        .report-metadata-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          font-size: 12px;
          background-color: #faf9fc;
          border: 1px solid #e4e1ea;
          border-radius: 8px;
          padding: 14px 16px;
        }

        .meta-item { color: #475569; text-align: left; }
        .meta-item strong { color: #0f172a; }
        .report-divider { border: none; border-top: 1px dashed #cbd5e1; margin: 0; }
        .report-section { display: flex; flex-direction: column; gap: 10px; text-align: left; }

        .report-section h4 {
          margin: 0;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          color: #210726;
          letter-spacing: 0.04em;
          border-bottom: 1px solid #e4e1ea;
          padding-bottom: 6px;
        }

        .report-table { width: 100%; border-collapse: collapse; font-size: 12px; }
        .report-table th, .report-table td {
          padding: 9px 11px;
          border-bottom: 1px solid #e2e8f0;
          text-align: left;
          color: #0f172a;
        }
        .report-table th { font-weight: 700; color: #475569; background-color: #faf9fc; }
        .highlight-row { background-color: #f0fdf4; font-weight: 700; }
        .highlight-row td { border-top: 1px solid #bbf7d0; border-bottom: 2px solid #86efac; }

        .report-callout-box {
          background-color: #f5eef7;
          border-left: 4px solid #581860;
          padding: 14px 16px;
          border-radius: 6px;
          font-size: 12.5px;
          color: #2d0a34;
          line-height: 1.5;
        }

        .report-callout-box p { margin: 0; }
        .mini-table { font-size: 11px; }
        .mini-table th, .mini-table td { padding: 6px 8px; }
        .report-no-data { font-size: 12px; font-style: italic; color: #64748b; margin: 8px 0; }

        .report-signatures {
          display: flex;
          justify-content: space-between;
          margin-top: 36px;
          padding-top: 20px;
          border-top: 1px solid #cbd5e1;
        }

        .signature-block {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 40%;
          font-size: 11px;
          color: #64748b;
        }

        .sig-line {
          width: 100%;
          border-bottom: 1px solid #475569;
          margin-bottom: 8px;
          height: 28px;
        }

        .signature-block p { margin: 2px 0; }

        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          .printable-executive-report {
            position: static !important;
            background-color: #ffffff !important;
            padding: 0 !important;
            width: 100% !important;
            z-index: 99999 !important;
          }
          .no-print {
            display: none !important;
          }
          .report-paper {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AnalyticsDashboard;

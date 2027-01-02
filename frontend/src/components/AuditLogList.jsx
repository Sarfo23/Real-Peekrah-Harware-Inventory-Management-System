import React, { useState, useEffect, useRef } from 'react';

const formatGHS = (value) => {
  const num = parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return `GH₵${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatCount = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
};

/**
 * AuditLogList Component
 * Unified tabbed hub for:
 *  - Transaction Ledger Audit (IN / OUT stock history + CSV export)
 *  - Daily Shop Sales Ledger (aggregated outlet sales + CSV export)
 *  - Today's Warehouse Throughput (optional live breakdown passed from dashboard shell)
 */
const AuditLogList = ({
  warehouseBreakdown = null,
  throughputLoading = false,
  focusTarget = null,
  onClearFocusTarget
}) => {
  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'sales' | 'throughput'
  const [logs, setLogs] = useState([]);
  const [salesSummary, setSalesSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [highlightedTxId, setHighlightedTxId] = useState(null);

  const sectionRef = useRef(null);
  const tableWrapperRef = useRef(null);
  const pendingTxRef = useRef(null);
  const lastHandledNonceRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const refetchedForPendingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/transactions/history');
      if (!response.ok) {
        throw new Error('Failed to fetch transaction logs');
      }
      const data = await response.json();
      setLogs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/sales/daily-summary');
      if (!response.ok) {
        throw new Error('Failed to fetch daily sales summary');
      }
      const data = await response.json();
      setSalesSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'ledger') {
      fetchLogs();
    } else if (activeTab === 'sales') {
      fetchSalesSummary();
    }
  }, [activeTab]);

  // Accept deep-link focus target for a specific transaction row
  useEffect(() => {
    if (!focusTarget || !focusTarget.transactionId) return;
    if (lastHandledNonceRef.current === focusTarget.nonce) return;

    lastHandledNonceRef.current = focusTarget.nonce;
    pendingTxRef.current = focusTarget;
    refetchedForPendingRef.current = false;

    if (activeTab !== 'ledger') {
      setActiveTab('ledger');
    } else if (!loading && logs.length > 0 && !logs.some((l) => Number(l.id) === Number(focusTarget.transactionId))) {
      refetchedForPendingRef.current = true;
      fetchLogs();
    }
  }, [focusTarget, activeTab, loading, logs]);

  // Scroll & pulse-highlight the targeted transaction row once loaded
  useEffect(() => {
    const pending = pendingTxRef.current;
    if (!pending || activeTab !== 'ledger' || loading) return;

    const targetId = Number(pending.transactionId);
    const matched = logs.find((l) => Number(l.id) === targetId);

    if (!matched) {
      if (!refetchedForPendingRef.current && logs.length > 0) {
        refetchedForPendingRef.current = true;
        fetchLogs();
        return;
      }
      pendingTxRef.current = null;
      if (onClearFocusTarget) onClearFocusTarget();
      return;
    }

    pendingTxRef.current = null;
    setHighlightedTxId(targetId);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightedTxId(null), 4000);

    requestAnimationFrame(() => {
      const wrapper = tableWrapperRef.current;
      if (wrapper) {
        const row = wrapper.querySelector(`tr[data-tx-id="${targetId}"]`);
        if (row) {
          const wrapperRect = wrapper.getBoundingClientRect();
          const rowRect = row.getBoundingClientRect();
          const top =
            wrapper.scrollTop +
            (rowRect.top - wrapperRect.top) -
            wrapper.clientHeight / 2 +
            rowRect.height / 2;
          wrapper.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }
      if (sectionRef.current) {
        sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    if (onClearFocusTarget) onClearFocusTarget();
  }, [activeTab, loading, logs, onClearFocusTarget]);

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Product Name', 'UMO', 'Warehouse', 'Type', 'Quantity', 'Competitor Sourced', 'Competitor Cost', 'Competitor Selling Price', 'Discount (GH₵)'];
    const rows = logs.map(log => [
      new Date(log.timestamp).toLocaleString(),
      log.product_name,
      log.sku,
      log.warehouse_name,
      log.type,
      log.quantity,
      log.is_competitor_sourced ? 'YES' : 'NO',
      log.is_competitor_sourced && log.competitor_cost_price !== null ? parseFloat(log.competitor_cost_price).toFixed(2) : '',
      log.is_competitor_sourced && log.competitor_selling_price !== null ? parseFloat(log.competitor_selling_price).toFixed(2) : '',
      parseFloat(log.discount_amount || 0).toFixed(2)
    ]);

    const csvContent = [headers, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `HIMS_Transaction_Ledger_Audit_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportSalesToCSV = () => {
    const headers = ['Date', 'Shop Name', 'Location', 'Transactions Count', 'Total Units Sold', 'Total Revenue (GH₵)', 'Total Profit (GH₵)'];
    const rows = salesSummary.map(row => [
      new Date(row.sale_date).toLocaleDateString(),
      row.shop_name,
      row.shop_location || 'N/A',
      row.transactions_count,
      row.total_units_sold,
      parseFloat(row.total_revenue).toFixed(2),
      parseFloat(row.total_profit).toFixed(2)
    ]);

    const csvContent = [headers, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `HIMS_Daily_Shop_Sales_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasThroughputTab = Array.isArray(warehouseBreakdown);

  return (
    <div className="audit-hub" ref={sectionRef}>
      <div className="hub-toolbar">
        <div className="hub-tabs" role="tablist" aria-label="Audit ledger views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ledger'}
            className={`rpk-btn-plain hub-tab ${activeTab === 'ledger' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('ledger')}
          >
            <span>Transaction Ledger</span>
            {logs.length > 0 && <span className="tab-count">{logs.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sales'}
            className={`rpk-btn-plain hub-tab ${activeTab === 'sales' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('sales')}
          >
            <span>Daily Shop Sales</span>
            {salesSummary.length > 0 && <span className="tab-count">{salesSummary.length}</span>}
          </button>
          {hasThroughputTab && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'throughput'}
              className={`rpk-btn-plain hub-tab ${activeTab === 'throughput' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('throughput')}
            >
              <span>Warehouse Throughput</span>
              {warehouseBreakdown.length > 0 && <span className="tab-count">{warehouseBreakdown.length}</span>}
            </button>
          )}
        </div>

        {activeTab === 'ledger' && !loading && !error && logs.length > 0 && (
          <button type="button" onClick={exportToCSV} className="rpk-btn-plain btn-export">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export CSV</span>
          </button>
        )}

        {activeTab === 'sales' && !loading && !error && salesSummary.length > 0 && (
          <button type="button" onClick={exportSalesToCSV} className="rpk-btn-plain btn-export is-berry">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'throughput' && hasThroughputTab ? (
        throughputLoading && warehouseBreakdown.length === 0 ? (
          <p className="state-text">Loading today&apos;s warehouse flow…</p>
        ) : warehouseBreakdown.length === 0 ? (
          <p className="state-text">No warehouse movements logged yet today.</p>
        ) : (
          <div className="table-wrapper">
            <table className="audit-table">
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
                {warehouseBreakdown.map((wb, idx) => {
                  const net = Number(wb.total_in) - Number(wb.total_out);
                  return (
                    <tr key={idx}>
                      <td><strong>{wb.warehouse_name}</strong></td>
                      <td className="tabular">{wb.transaction_count}</td>
                      <td className="in-text tabular">+{formatCount(wb.total_in)}</td>
                      <td className="out-text tabular">-{formatCount(wb.total_out)}</td>
                      <td className={`tabular strong-flow ${net >= 0 ? 'in-text' : 'out-text'}`}>
                        {net > 0 ? '+' : ''}{formatCount(net)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <>
          {loading && <p className="state-text">Loading ledger records…</p>}
          {error && <p className="error-text" role="alert">{error}</p>}

          {!loading && !error && activeTab === 'ledger' && logs.length === 0 && (
            <p className="state-text">No transaction history recorded yet.</p>
          )}

          {!loading && !error && activeTab === 'sales' && salesSummary.length === 0 && (
            <p className="state-text">No sales transactions recorded yet.</p>
          )}

          {!loading && !error && activeTab === 'ledger' && logs.length > 0 && (
            <div className="table-wrapper" ref={tableWrapperRef}>
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Product</th>
                    <th>UMO</th>
                    <th>Warehouse</th>
                    <th>Type</th>
                    <th>Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      data-tx-id={log.id}
                      className={Number(highlightedTxId) === Number(log.id) ? 'is-highlighted' : ''}
                    >
                      <td className="timestamp-cell">{new Date(log.timestamp).toLocaleString()}</td>
                      <td>
                        <div className="product-cell">
                          <strong>{log.product_name}</strong>
                          {log.is_competitor_sourced === 1 && (
                            <span className="badge badge-competitor">Competitor</span>
                          )}
                        </div>
                      </td>
                      <td><code className="sku-code">{log.sku}</code></td>
                      <td>{log.warehouse_name}</td>
                      <td>
                        <span className={`badge ${log.type === 'IN' ? 'badge-in' : 'badge-out'}`}>
                          {log.type}
                        </span>
                      </td>
                      <td className="quantity-cell tabular">
                        <span>{formatCount(log.quantity)}</span>
                        {log.is_competitor_sourced === 1 && log.competitor_selling_price !== null && (
                          <div className="meta-sub">
                            Cost: {formatGHS(log.competitor_cost_price)} &bull; Sale: {formatGHS(log.competitor_selling_price)}
                          </div>
                        )}
                        {parseFloat(log.discount_amount) > 0 && (
                          <div className="discount-sub">
                            Discount: -{formatGHS(log.discount_amount)}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && activeTab === 'sales' && salesSummary.length > 0 && (
            <div className="table-wrapper">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Shop Name</th>
                    <th>Location</th>
                    <th>Transactions</th>
                    <th>Units Sold</th>
                    <th>Revenue</th>
                    <th>Gross Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {salesSummary.map((row, idx) => (
                    <tr key={idx}>
                      <td className="timestamp-cell">{new Date(row.sale_date).toLocaleDateString()}</td>
                      <td><strong>{row.shop_name}</strong></td>
                      <td className="muted-cell">{row.shop_location || 'Not specified'}</td>
                      <td className="tabular">{row.transactions_count} sales</td>
                      <td className="quantity-cell tabular">{formatCount(row.total_units_sold)}</td>
                      <td className="revenue-cell tabular">{formatGHS(row.total_revenue)}</td>
                      <td className="profit-cell tabular">{formatGHS(row.total_profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <style jsx>{`
        .audit-hub {
          width: 100%;
          min-width: 0;
        }

        .hub-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          border-bottom: 1px solid var(--hw-border);
          margin-bottom: 16px;
        }

        .hub-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          overflow-x: auto;
          max-width: 100%;
        }

        .hub-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 12px 14px;
          font-size: 13px;
          font-weight: 600;
          color: var(--hw-steel);
          border-bottom: 2px solid transparent;
          white-space: nowrap;
          margin-bottom: -1px;
          transition: color 0.15s ease, border-color 0.15s ease;
        }

        .hub-tab:hover {
          color: var(--hw-charcoal);
        }

        .hub-tab.is-active {
          color: var(--rpk-accent-text, #581860);
          border-bottom-color: var(--rpk-berry, #b02050);
        }

        .tab-count {
          font-size: 11px;
          font-weight: 600;
          padding: 1px 7px;
          border-radius: 999px;
          background: var(--hw-bg);
          color: var(--hw-steel);
          font-variant-numeric: tabular-nums;
        }

        .hub-tab.is-active .tab-count {
          background: var(--rpk-berry-soft, #fdf2f6);
          color: var(--rpk-berry, #b02050);
        }

        :global(.dark-theme) .hub-tab.is-active .tab-count {
          color: #f48cb0;
        }

        .btn-export {
          height: 34px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
          white-space: nowrap;
          transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
        }

        .btn-export:hover {
          border-color: var(--rpk-plum, #581860);
          color: var(--rpk-accent-text, #581860);
          background: var(--rpk-plum-soft, #f5eef7);
        }

        .btn-export.is-berry:hover {
          border-color: var(--rpk-berry, #b02050);
          color: var(--rpk-berry, #b02050);
          background: var(--rpk-berry-soft, #fdf2f6);
        }

        .table-wrapper {
          max-height: 440px;
          overflow: auto;
          border: 1px solid var(--hw-border);
          border-radius: 10px;
        }

        .audit-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          min-width: 600px;
        }

        .audit-table th,
        .audit-table td {
          padding: 11px 14px;
          text-align: left;
          border-bottom: 1px solid var(--hw-border);
        }

        .audit-table th {
          background-color: var(--hw-bg-light);
          color: var(--hw-steel);
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          position: sticky;
          top: 0;
          z-index: 1;
        }

        .audit-table tbody tr:last-child td {
          border-bottom: none;
        }

        .audit-table tbody tr.is-highlighted {
          background-color: #fdf2f6;
          animation: ledgerRowPulse 1.2s ease-in-out 3;
        }

        .audit-table tbody tr.is-highlighted td:first-child {
          box-shadow: inset 3px 0 0 var(--rpk-berry, #b02050);
        }

        :global(.dark-theme) .audit-table tbody tr.is-highlighted {
          background-color: rgba(176, 32, 80, 0.22);
        }

        @keyframes ledgerRowPulse {
          0%, 100% {
            background-color: #fdf2f6;
          }
          50% {
            background-color: #fce7f3;
          }
        }

        :global(.dark-theme) .audit-table tbody tr.is-highlighted {
          animation-name: ledgerRowPulseDark;
        }

        @keyframes ledgerRowPulseDark {
          0%, 100% {
            background-color: rgba(176, 32, 80, 0.16);
          }
          50% {
            background-color: rgba(217, 76, 122, 0.34);
          }
        }

        .product-cell {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .timestamp-cell {
          color: var(--hw-steel);
          font-size: 12.5px;
          white-space: nowrap;
        }

        .muted-cell {
          color: var(--hw-steel);
        }

        .sku-code {
          background: var(--rpk-plum-soft, #f5eef7);
          color: var(--rpk-accent-text, #581860);
          padding: 2px 7px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        .quantity-cell {
          font-weight: 600;
          color: var(--hw-charcoal);
        }

        .meta-sub {
          font-size: 11px;
          color: var(--hw-steel);
          font-weight: 400;
          margin-top: 2px;
        }

        .discount-sub {
          font-size: 11px;
          color: var(--rpk-berry, #b02050);
          font-weight: 600;
          margin-top: 2px;
        }

        :global(.dark-theme) .discount-sub {
          color: #f48cb0;
        }

        .revenue-cell {
          color: var(--hw-charcoal);
          font-weight: 600;
        }

        .profit-cell,
        .in-text {
          color: #059669;
          font-weight: 600;
        }

        .out-text {
          color: var(--rpk-berry, #b02050);
          font-weight: 600;
        }

        .strong-flow {
          font-weight: 700;
        }

        :global(.dark-theme) .profit-cell,
        :global(.dark-theme) .in-text {
          color: #34d399;
        }

        :global(.dark-theme) .out-text {
          color: #f48cb0;
        }

        .tabular {
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          font-size: 11px;
          font-weight: 600;
          border-radius: 999px;
          letter-spacing: 0.02em;
        }

        .badge-in {
          background-color: #ecfdf5;
          color: #047857;
          border: 1px solid #a7f3d0;
        }

        .badge-out {
          background-color: #fdf2f6;
          color: #9d174d;
          border: 1px solid #f4cad8;
        }

        .badge-competitor {
          background-color: #fffbeb;
          color: #92400e;
          border: 1px solid #fde68a;
          font-size: 10px;
        }

        :global(.dark-theme) .badge-in {
          background-color: rgba(5, 150, 105, 0.18);
          color: #34d399;
          border-color: rgba(16, 185, 129, 0.35);
        }

        :global(.dark-theme) .badge-out {
          background-color: rgba(176, 32, 80, 0.2);
          color: #f48cb0;
          border-color: rgba(217, 76, 122, 0.35);
        }

        :global(.dark-theme) .badge-competitor {
          background-color: rgba(217, 119, 6, 0.18);
          color: #fde68a;
          border-color: rgba(245, 158, 11, 0.35);
        }

        .state-text {
          padding: 28px 16px;
          text-align: center;
          color: var(--hw-steel);
          font-size: 13px;
          margin: 0;
        }

        .error-text {
          padding: 12px 14px;
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          margin: 0;
        }

        @media (max-width: 640px) {
          .hub-tab {
            padding: 10px 10px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default AuditLogList;

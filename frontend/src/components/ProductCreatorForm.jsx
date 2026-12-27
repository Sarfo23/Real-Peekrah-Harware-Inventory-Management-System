import React, { useState, useEffect } from 'react';

const formatGHS = (value) => {
  const num = parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return `GH₵${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * ProductCreatorForm Component — Friendly Asset Registration Workspace
 * Left: Structured registration form (details, pricing, optional initial stock).
 * Right: Sticky live preview card, margin summary, and readiness checklist.
 */
const ProductCreatorForm = ({ onProductCreated }) => {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('PCS');
  const [categoryId, setCategoryId] = useState('');
  const [threshold, setThreshold] = useState('10');

  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');

  const [addInitialStock, setAddInitialStock] = useState(false);
  const [warehouseId, setWarehouseId] = useState('');
  const [quantity, setQuantity] = useState('1');

  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const loadMetadata = async () => {
    setMetaLoading(true);
    try {
      const [catRes, wareRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/warehouses')
      ]);
      if (catRes.ok) {
        setCategories(await catRes.json());
      }
      if (wareRes.ok) {
        const wareData = await wareRes.json();
        setWarehouses(wareData);
        if (wareData.length > 0) {
          setWarehouseId((prev) => prev || String(wareData[0].id));
        }
      }
    } catch (err) {
      console.error('Failed to load form options metadata', err);
    } finally {
      setMetaLoading(false);
    }
  };

  useEffect(() => {
    loadMetadata();
  }, []);

  const selectedCategory = categories.find((c) => String(c.id) === String(categoryId));
  const selectedWarehouse = warehouses.find((w) => String(w.id) === String(warehouseId));

  const costNum = parseFloat(costPrice) || 0;
  const sellNum = parseFloat(sellingPrice) || 0;
  const hasPricing = costPrice !== '' || sellingPrice !== '';
  const unitProfit = sellNum - costNum;
  const marginPct = sellNum > 0 ? (unitProfit / sellNum) * 100 : null;
  const isBelowCost = sellNum > 0 && costNum > 0 && sellNum < costNum;

  const thresholdNum = Math.max(0, parseInt(threshold, 10) || 0);
  const initialQtyNum =
    addInitialStock && warehouseId ? Math.max(0, parseInt(quantity, 10) || 0) : 0;
  const stockValuation = initialQtyNum * costNum;

  const hasName = name.trim().length > 0;
  const hasSku = Boolean(sku);
  const hasCategory = Boolean(categoryId);
  const isReady = hasName && hasSku && hasCategory;

  const adjustThreshold = (delta) => {
    setThreshold((prev) => String(Math.max(0, (parseInt(prev, 10) || 0) + delta)));
  };

  const adjustQuantity = (delta) => {
    setQuantity((prev) => String(Math.max(0, (parseInt(prev, 10) || 0) + delta)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isReady || loading) return;

    setLoading(true);
    setMessage(null);

    const payload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      categoryId: parseInt(categoryId, 10),
      lowStockThreshold: thresholdNum,
      initialWarehouseId: addInitialStock && warehouseId ? parseInt(warehouseId, 10) : null,
      initialQuantity: initialQtyNum,
      cost_price: costNum,
      selling_price: sellNum
    };

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const successText =
          addInitialStock && initialQtyNum > 0 && selectedWarehouse
            ? `"${name.trim()}" registered with ${initialQtyNum.toLocaleString()} units at ${selectedWarehouse.name}.`
            : `"${name.trim()}" registered in the catalog successfully.`;

        setMessage({ type: 'success', text: successText });
        setName('');
        setSku('PCS');
        setCategoryId('');
        setThreshold('10');
        setCostPrice('');
        setSellingPrice('');
        setAddInitialStock(false);
        setQuantity('1');
        loadMetadata();
        if (onProductCreated) onProductCreated(successText);
      } else {
        throw new Error(data.error || 'Could not register product. Please try again.');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  const previewStatus =
    initialQtyNum <= 0
      ? { cls: 'is-out', text: 'No stock yet' }
      : initialQtyNum < thresholdNum
        ? { cls: 'is-low', text: `Low (${initialQtyNum.toLocaleString()})` }
        : { cls: 'is-ok', text: `${initialQtyNum.toLocaleString()} in stock` };

  return (
    <form onSubmit={handleSubmit} className="reg-grid" noValidate>
      {/* LEFT COLUMN: Structured Registration Form */}
      <div className="reg-form-card">
        <div className="reg-card-header">
          <span className="reg-header-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
          </span>
          <div>
            <h3>Register New Hardware Asset</h3>
            <p>Add a product to the master catalog, set unit pricing, and optionally allocate starting stock.</p>
          </div>
        </div>

        <div className="reg-sections">
          {/* Section 1: Item Details */}
          <section className="reg-section" aria-labelledby="sec-details">
            <div className="section-heading">
              <span className="step-num">1</span>
              <h4 id="sec-details">Item Details</h4>
            </div>

            <div className="field-block">
              <label htmlFor="reg-name">
                Product Name <span className="req-star">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Allen Keys 8mm Heavy Duty"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (message?.type === 'error') setMessage(null);
                }}
                required
              />
            </div>

            <div className="two-col">
              <div className="field-block">
                <label>
                  Unit Type (SKU) <span className="req-star">*</span>
                </label>
                <div className="unit-segmented" role="group" aria-label="Unit type">
                  <button
                    type="button"
                    className={`rpk-btn-plain unit-btn ${sku === 'PCS' ? 'is-active' : ''}`}
                    onClick={() => setSku('PCS')}
                  >
                    Pieces (PCS)
                  </button>
                  <button
                    type="button"
                    className={`rpk-btn-plain unit-btn ${sku === 'BX' ? 'is-active' : ''}`}
                    onClick={() => setSku('BX')}
                  >
                    Boxes (BX)
                  </button>
                </div>
              </div>

              <div className="field-block">
                <label htmlFor="reg-threshold">Low Stock Alert Limit</label>
                <div className="stepper-control">
                  <button
                    type="button"
                    className="rpk-btn-plain stepper-btn"
                    onClick={() => adjustThreshold(-5)}
                    disabled={thresholdNum <= 0}
                    aria-label="Decrease alert limit"
                  >
                    −
                  </button>
                  <input
                    id="reg-threshold"
                    type="number"
                    min="0"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                  />
                  <button
                    type="button"
                    className="rpk-btn-plain stepper-btn"
                    onClick={() => adjustThreshold(5)}
                    aria-label="Increase alert limit"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="field-block">
              <label htmlFor="reg-category">
                Category <span className="req-star">*</span>
              </label>
              <select
                id="reg-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (message?.type === 'error') setMessage(null);
                }}
                required
                disabled={metaLoading}
              >
                <option value="">
                  {metaLoading ? 'Loading categories…' : '-- Choose category --'}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parent_name ? `${c.parent_name} › ${c.name}` : c.name}
                  </option>
                ))}
              </select>
              {!metaLoading && categories.length === 0 && (
                <span className="field-hint">
                  No categories yet — create one under the <strong>Categories</strong> tab first.
                </span>
              )}
            </div>
          </section>

          {/* Section 2: Pricing */}
          <section className="reg-section" aria-labelledby="sec-pricing">
            <div className="section-heading">
              <span className="step-num">2</span>
              <h4 id="sec-pricing">Unit Pricing</h4>
            </div>

            <div className="two-col">
              <div className="field-block">
                <label htmlFor="reg-cost">
                  Cost Price <span className="opt-tag">(per {sku})</span>
                </label>
                <div className="money-wrap">
                  <span className="money-prefix">GH₵</span>
                  <input
                    id="reg-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                  />
                </div>
              </div>
              <div className="field-block">
                <label htmlFor="reg-sell">
                  Selling Price <span className="opt-tag">(per {sku})</span>
                </label>
                <div className="money-wrap">
                  <span className="money-prefix">GH₵</span>
                  <input
                    id="reg-sell"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {isBelowCost && (
              <div className="inline-warn" role="status">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>Selling price is lower than cost price — each unit sold will record a loss.</span>
              </div>
            )}
          </section>

          {/* Section 3: Optional Initial Stock */}
          <section className="reg-section is-last" aria-labelledby="sec-stock">
            <div className="stock-toggle-row">
              <div className="section-heading">
                <span className="step-num">3</span>
                <div>
                  <h4 id="sec-stock">Initial Stock Allocation</h4>
                  <p className="section-sub">Optional — add opening units into a warehouse right away.</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={addInitialStock}
                aria-label="Add initial warehouse stock"
                className={`rpk-btn-plain switch-track ${addInitialStock ? 'is-on' : ''}`}
                onClick={() => setAddInitialStock((prev) => !prev)}
              >
                <span className="switch-thumb"></span>
              </button>
            </div>

            {addInitialStock && (
              <div className="allocation-drawer">
                <div className="field-block">
                  <label>Target Warehouse</label>
                  {warehouses.length === 0 ? (
                    <span className="field-hint">
                      No warehouses found — add one under the <strong>Facilities</strong> tab.
                    </span>
                  ) : warehouses.length <= 4 ? (
                    <div className="wh-pills" role="group" aria-label="Choose starting warehouse">
                      {warehouses.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          className={`rpk-btn-plain wh-pill ${String(warehouseId) === String(w.id) ? 'is-active' : ''}`}
                          onClick={() => setWarehouseId(String(w.id))}
                        >
                          {w.name}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <select
                      aria-label="Choose starting warehouse"
                      value={warehouseId}
                      onChange={(e) => setWarehouseId(e.target.value)}
                    >
                      <option value="">-- Choose warehouse --</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}{w.location ? ` (${w.location})` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="field-block">
                  <div className="qty-label-row">
                    <label htmlFor="reg-qty">Opening Quantity</label>
                    <div className="quick-chips">
                      {[10, 25, 50].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          className="rpk-btn-plain qty-chip"
                          onClick={() => setQuantity(String(amt))}
                        >
                          {amt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="stepper-control">
                    <button
                      type="button"
                      className="rpk-btn-plain stepper-btn"
                      onClick={() => adjustQuantity(-1)}
                      disabled={initialQtyNum <= 0}
                      aria-label="Decrease opening quantity"
                    >
                      −
                    </button>
                    <input
                      id="reg-qty"
                      type="number"
                      min="0"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                    <button
                      type="button"
                      className="rpk-btn-plain stepper-btn"
                      onClick={() => adjustQuantity(1)}
                      aria-label="Increase opening quantity"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* RIGHT COLUMN: Live Asset Card Preview & Margin Summary */}
      <aside className="reg-preview-card" aria-label="Live asset preview">
        <div className="preview-header">
          <div>
            <h3>Live Catalog Preview</h3>
            <p>How this item appears across HIMS</p>
          </div>
          <span className="preview-sku-tag">{sku}</span>
        </div>

        <div className="preview-body">
          {/* Mock Catalog Card */}
          <div className="mock-product-card">
            <div className="mock-top">
              <span className="mock-sku">{sku}</span>
              <span className={`mock-status ${previewStatus.cls}`}>
                {previewStatus.text}
              </span>
            </div>
            <div className={`mock-name ${hasName ? '' : 'is-placeholder'}`}>
              {hasName ? name.trim() : 'New Hardware Product'}
            </div>
            <div className="mock-meta">
              <span>{selectedCategory ? selectedCategory.name : 'Unassigned category'}</span>
              <span>Min: {thresholdNum.toLocaleString()}</span>
            </div>
            <div className="mock-price-row">
              <strong>{formatGHS(sellNum)}</strong>
              <span>per {sku === 'BX' ? 'box' : 'unit'}</span>
            </div>
          </div>

          {/* Margin & Valuation Summary */}
          <div className="summary-card">
            <div className="summary-title">Unit Economics</div>
            <div className="summary-row">
              <span>Cost price</span>
              <strong>{formatGHS(costNum)}</strong>
            </div>
            <div className="summary-row">
              <span>Selling price</span>
              <strong>{formatGHS(sellNum)}</strong>
            </div>
            <div className="summary-divider" aria-hidden="true"></div>
            <div className={`profit-pill ${hasPricing && unitProfit < 0 ? 'is-neg' : 'is-pos'}`}>
              <span>Unit profit</span>
              <strong>
                {formatGHS(unitProfit)}
                {marginPct !== null && ` (${marginPct.toFixed(0)}%)`}
              </strong>
            </div>
            {addInitialStock && initialQtyNum > 0 && selectedWarehouse && (
              <div className="opening-val-row">
                <span>Opening stock value ({initialQtyNum.toLocaleString()} &times; cost)</span>
                <strong>{formatGHS(stockValuation)}</strong>
              </div>
            )}
          </div>

          {/* Readiness Checklist */}
          <div className="checklist">
            <div className={`check-item ${hasName ? 'is-done' : ''}`}>
              <span className="check-dot" aria-hidden="true">
                {hasName && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
              <span>Product name entered</span>
            </div>
            <div className={`check-item ${hasCategory ? 'is-done' : ''}`}>
              <span className="check-dot" aria-hidden="true">
                {hasCategory && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
              <span>Category selected</span>
            </div>
          </div>

          {/* Inline Result Banner */}
          {message && (
            <div className={`reg-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {message.type === 'success' ? (
                  <polyline points="20 6 9 17 4 12" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </>
                )}
              </svg>
              <span>{message.text}</span>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={!isReady || loading}
            className="rpk-btn-plain btn-register-submit"
          >
            {loading ? (
              <>
                <span className="reg-spinner" aria-hidden="true"></span>
                <span>Registering Product…</span>
              </>
            ) : (
              <span>Register Hardware Product</span>
            )}
          </button>
        </div>
      </aside>

      <style jsx>{`
        .reg-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.38fr) minmax(320px, 395px);
          gap: 20px;
          align-items: start;
          width: 100%;
          min-width: 0;
        }

        @media (max-width: 1120px) {
          .reg-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Left Form Card */
        .reg-form-card {
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .reg-card-header {
          padding: 20px 24px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: flex-start;
          gap: 13px;
        }

        .reg-header-icon {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: var(--rpk-plum-soft, #f5eef7);
          color: var(--rpk-accent-text, #581860);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .reg-card-header h3 {
          margin: 0;
          font-size: 16.5px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .reg-card-header p {
          margin: 3px 0 0;
          font-size: 13px;
          color: var(--hw-steel);
        }

        .reg-sections {
          display: flex;
          flex-direction: column;
        }

        .reg-section {
          padding: 22px 24px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .reg-section.is-last {
          border-bottom: none;
        }

        .section-heading {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .step-num {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--rpk-plum, #581860);
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        :global(.dark-theme) .step-num {
          background: var(--rpk-berry, #b02050);
        }

        .section-heading h4 {
          margin: 0;
          font-size: 14px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .section-sub {
          margin: 2px 0 0;
          font-size: 12px;
          color: var(--hw-steel);
        }

        .two-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        @media (max-width: 600px) {
          .two-col {
            grid-template-columns: 1fr;
          }
        }

        .field-block {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-block label {
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
        }

        .req-star {
          color: var(--rpk-berry, #b02050);
        }

        .opt-tag {
          font-weight: 400;
          opacity: 0.78;
        }

        .field-block input,
        .field-block select {
          width: 100%;
          height: 42px;
          padding: 0 12px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-panel-bg) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
          font-family: inherit;
          box-sizing: border-box;
        }

        .field-block input:focus,
        .field-block select:focus {
          outline: none;
          border-color: var(--rpk-plum) !important;
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.11);
        }

        .field-hint {
          font-size: 12px;
          color: var(--hw-steel);
        }

        .unit-segmented {
          display: grid;
          grid-template-columns: 1fr 1fr;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg);
          border: 1px solid var(--hw-border);
          gap: 4px;
          height: 42px;
          box-sizing: border-box;
        }

        .unit-btn {
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
          transition: all 0.15s ease;
        }

        .unit-btn.is-active {
          background: var(--hw-panel-bg);
          color: var(--rpk-accent-text);
          box-shadow: 0 1px 4px rgba(33, 7, 38, 0.1);
        }

        .money-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .money-prefix {
          position: absolute;
          left: 12px;
          font-size: 13px;
          font-weight: 600;
          color: var(--hw-steel);
          pointer-events: none;
        }

        .money-wrap input {
          padding-left: 48px !important;
          font-variant-numeric: tabular-nums;
        }

        .stepper-control {
          display: grid;
          grid-template-columns: 42px 1fr 42px;
          gap: 6px;
          align-items: center;
        }

        .stepper-control input {
          text-align: center;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .stepper-btn {
          height: 42px;
          border-radius: 9px;
          border: 1.5px solid var(--hw-border);
          background: var(--hw-bg-light);
          color: var(--hw-charcoal);
          font-size: 18px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .stepper-btn:hover:not(:disabled) {
          border-color: var(--rpk-plum);
          color: var(--rpk-accent-text);
          background: var(--rpk-plum-soft);
        }

        .stepper-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .inline-warn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 9px;
          background: #fffbeb;
          border: 1px solid #fde68a;
          color: #92400e;
          font-size: 12.5px;
          font-weight: 500;
        }

        :global(.dark-theme) .inline-warn {
          background: rgba(217, 119, 6, 0.16);
          border-color: rgba(245, 158, 11, 0.35);
          color: #fde68a;
        }

        /* Toggle Switch for Initial Stock */
        .stock-toggle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .switch-track {
          position: relative;
          width: 46px;
          height: 26px;
          border-radius: 999px;
          background: var(--hw-border, #cbd5e1);
          padding: 3px;
          flex-shrink: 0;
          transition: background-color 0.18s ease;
        }

        .switch-track.is-on {
          background: var(--rpk-plum, #581860);
        }

        :global(.dark-theme) .switch-track.is-on {
          background: var(--rpk-berry, #b02050);
        }

        .switch-thumb {
          display: block;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
          transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .switch-track.is-on .switch-thumb {
          transform: translateX(20px);
        }

        .allocation-drawer {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .wh-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .wh-pill {
          height: 34px;
          padding: 0 13px;
          border-radius: 999px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-steel);
          font-size: 12.5px;
          font-weight: 500;
        }

        .wh-pill:hover {
          border-color: var(--rpk-plum);
          color: var(--rpk-accent-text);
        }

        .wh-pill.is-active {
          background: var(--rpk-plum);
          border-color: var(--rpk-plum);
          color: #ffffff;
          font-weight: 600;
        }

        :global(.dark-theme) .wh-pill.is-active {
          background: var(--rpk-berry);
          border-color: var(--rpk-berry);
        }

        .qty-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .quick-chips {
          display: flex;
          gap: 5px;
        }

        .qty-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 6px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .qty-chip:hover {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        /* Right Live Preview Card */
        .reg-preview-card {
          position: sticky;
          top: 86px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .reg-preview-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        @media (max-width: 1120px) {
          .reg-preview-card {
            position: static;
          }
        }

        .preview-header {
          padding: 18px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .preview-header h3 {
          margin: 0;
          font-size: 15.5px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .preview-header p {
          margin: 2px 0 0;
          font-size: 12px;
          color: var(--hw-steel);
        }

        .preview-sku-tag {
          font-size: 11px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 999px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        .preview-body {
          padding: 18px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        /* Mock Catalog Card */
        .mock-product-card {
          border: 1.5px solid var(--rpk-plum);
          background: var(--rpk-plum-soft);
          border-radius: 12px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        :global(.dark-theme) .mock-product-card {
          border-color: rgba(217, 76, 122, 0.55);
          background: rgba(176, 32, 80, 0.14);
        }

        .mock-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .mock-sku {
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--hw-panel-bg);
          color: var(--hw-steel);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        .mock-status {
          font-size: 10.5px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
        }

        .mock-status.is-ok { background: #ecfdf5; color: #047857; }
        .mock-status.is-low { background: #fffbeb; color: #b45309; }
        .mock-status.is-out { background: var(--hw-panel-bg); color: var(--hw-steel); }

        :global(.dark-theme) .mock-status.is-ok { background: rgba(5, 150, 105, 0.22); color: #34d399; }
        :global(.dark-theme) .mock-status.is-low { background: rgba(217, 119, 6, 0.22); color: #fcd34d; }

        .mock-name {
          font-size: 15px;
          font-weight: 700;
          color: var(--hw-charcoal);
          line-height: 1.3;
          word-break: break-word;
        }

        .mock-name.is-placeholder {
          color: var(--hw-steel);
          font-weight: 500;
          font-style: italic;
        }

        .mock-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 11.5px;
          color: var(--hw-steel);
        }

        .mock-price-row {
          display: flex;
          align-items: baseline;
          gap: 5px;
          padding-top: 8px;
          border-top: 1px dashed rgba(88, 24, 96, 0.18);
          font-variant-numeric: tabular-nums;
        }

        :global(.dark-theme) .mock-price-row {
          border-top-color: rgba(255, 255, 255, 0.14);
        }

        .mock-price-row strong {
          font-size: 19px;
          font-weight: 800;
          color: var(--rpk-accent-text);
        }

        .mock-price-row span {
          font-size: 11.5px;
          color: var(--hw-steel);
        }

        /* Unit Economics Summary */
        .summary-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-variant-numeric: tabular-nums;
        }

        .summary-title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--hw-steel);
          margin-bottom: 2px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          color: var(--hw-steel);
        }

        .summary-row strong {
          color: var(--hw-charcoal);
        }

        .summary-divider {
          border-top: 1px dashed var(--hw-border);
          margin: 4px 0;
        }

        .profit-pill {
          padding: 7px 10px;
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12.5px;
          font-weight: 600;
        }

        .profit-pill.is-pos {
          background: #ecfdf5;
          color: #047857;
        }

        .profit-pill.is-neg {
          background: #fef2f2;
          color: #b91c1c;
        }

        :global(.dark-theme) .profit-pill.is-pos {
          background: rgba(5, 150, 105, 0.18);
          color: #34d399;
        }

        :global(.dark-theme) .profit-pill.is-neg {
          background: rgba(220, 38, 38, 0.2);
          color: #fca5a5;
        }

        .opening-val-row {
          margin-top: 4px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          font-size: 11.5px;
          color: var(--hw-steel);
        }

        .opening-val-row strong {
          color: var(--hw-charcoal);
        }

        /* Checklist */
        .checklist {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .check-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .check-item.is-done {
          color: #047857;
          font-weight: 500;
        }

        :global(.dark-theme) .check-item.is-done {
          color: #34d399;
        }

        .check-dot {
          width: 17px;
          height: 17px;
          border-radius: 50%;
          border: 1.5px solid var(--hw-border);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .check-item.is-done .check-dot {
          background: #059669;
          border-color: #059669;
          color: #ffffff;
        }

        /* Feedback */
        .reg-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 13px;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1.4;
        }

        .reg-feedback svg { flex-shrink: 0; margin-top: 1px; }
        .reg-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .reg-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        :global(.dark-theme) .reg-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .reg-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        /* Submit CTA */
        .btn-register-submit {
          height: 48px;
          width: 100%;
          border-radius: 11px;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 58%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 14.5px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          box-shadow: 0 10px 22px -8px rgba(88, 24, 96, 0.58);
          transition: transform 0.14s ease, box-shadow 0.18s ease, filter 0.14s ease;
        }

        .btn-register-submit:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
        }

        .btn-register-submit:disabled {
          background: var(--hw-border, #cbd5e1);
          color: var(--hw-steel, #64748b);
          box-shadow: none;
          cursor: not-allowed;
        }

        .reg-spinner {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          animation: spin 0.72s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 640px) {
          .reg-card-header,
          .reg-section,
          .preview-header,
          .preview-body {
            padding-left: 16px;
            padding-right: 16px;
          }
        }
      `}</style>
    </form>
  );
};

export default ProductCreatorForm;

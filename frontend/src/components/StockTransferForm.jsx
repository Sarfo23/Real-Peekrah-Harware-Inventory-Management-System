import React, { useState, useEffect, useMemo } from 'react';

const formatCount = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
};

/**
 * StockTransferForm Component — Friendly Two-Column Transfer Workspace
 * Top bar: Source -> Swap -> Destination route selector.
 * Left: Searchable, filterable click-to-select hardware catalog cards.
 * Right: Sticky transfer ticket with live before -> after route preview on both ends.
 */
function StockTransferForm({ onTransferComplete }) {
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);

  const [formData, setFormData] = useState({
    productId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: 1
  });

  const [inventoryRows, setInventoryRows] = useState([]);
  const [fetchingStock, setFetchingStock] = useState(false);
  const [stockTick, setStockTick] = useState(0);

  const [catalogSearch, setCatalogSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out'

  // Unit input states
  const [inputUnit, setInputUnit] = useState('PCS'); // 'PCS' | 'BX'
  const [numBoxes, setNumBoxes] = useState(1);
  const [qtyPerBox, setQtyPerBox] = useState(10);

  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch products, warehouses, and shops
  useEffect(() => {
    const fetchData = async () => {
      setInitialLoading(true);
      try {
        const [prodRes, whRes, shopRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/warehouses'),
          fetch('/api/shops')
        ]);
        if (prodRes.ok && whRes.ok && shopRes.ok) {
          const prodData = await prodRes.json();
          const whData = (await whRes.json()).map((w) => ({ ...w, type: 'WAREHOUSE' }));
          const shopData = (await shopRes.json()).map((s) => ({ ...s, type: 'SHOP' }));
          const combined = [...whData, ...shopData];
          setProducts(prodData);
          setLocations(combined);

          if (prodData.length > 0 || combined.length > 0) {
            setFormData((prev) => ({
              ...prev,
              productId: prev.productId || (prodData[0]?.id ?? ''),
              fromWarehouseId: prev.fromWarehouseId || (combined[0]?.id ?? ''),
              toWarehouseId: prev.toWarehouseId || (combined[1]?.id ?? '')
            }));
            const firstProd = prodData[0];
            if (firstProd && (firstProd.sku === 'BX' || firstProd.sku === 'PCS')) {
              setInputUnit(firstProd.sku);
            }
          }
        }
      } catch (err) {
        console.error('Error fetching data for transfers:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, []);

  // Fetch exact per-location stock for the selected product (with cancellation guard)
  useEffect(() => {
    if (!formData.productId) {
      setInventoryRows([]);
      return;
    }

    let cancelled = false;
    const fetchStock = async () => {
      setFetchingStock(true);
      try {
        const res = await fetch(`/api/products/${formData.productId}/inventory`);
        if (cancelled) return;
        if (res.ok) {
          setInventoryRows(await res.json());
        } else {
          setInventoryRows([]);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error querying product inventory:', err);
          setInventoryRows([]);
        }
      } finally {
        if (!cancelled) setFetchingStock(false);
      }
    };

    fetchStock();
    return () => {
      cancelled = true;
    };
  }, [formData.productId, stockTick]);

  const filterCounts = useMemo(() => {
    let low = 0;
    let out = 0;
    products.forEach((p) => {
      const qty = Number(p.quantity || 0);
      const min = Number(p.low_stock_threshold || 0);
      if (qty <= 0) out += 1;
      else if (qty < min) low += 1;
    });
    return { all: products.length, low, out };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      const qty = Number(p.quantity || 0);
      const min = Number(p.low_stock_threshold || 0);
      const matchesQuery =
        !q ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q));
      if (!matchesQuery) return false;
      if (stockFilter === 'low') return qty > 0 && qty < min;
      if (stockFilter === 'out') return qty <= 0;
      return true;
    });
  }, [products, catalogSearch, stockFilter]);

  const selectedProduct = products.find((p) => Number(p.id) === Number(formData.productId));
  const selectedSource = locations.find((w) => Number(w.id) === Number(formData.fromWarehouseId));
  const selectedDest = locations.find((w) => Number(w.id) === Number(formData.toWarehouseId));

  const getStockAt = (locId) => {
    if (!locId) return null;
    const entry = inventoryRows.find((r) => Number(r.warehouse_id) === Number(locId));
    return entry ? Number(entry.quantity) : 0;
  };

  const sourceStock = selectedSource ? getStockAt(selectedSource.id) : null;
  const destStock = selectedDest ? getStockAt(selectedDest.id) : null;

  const qtyNumber = parseInt(formData.quantity, 10) || 0;
  const finalQuantity = inputUnit === 'BX' ? numBoxes * qtyPerBox : qtyNumber;

  const sameLocation =
    formData.fromWarehouseId &&
    formData.toWarehouseId &&
    Number(formData.fromWarehouseId) === Number(formData.toWarehouseId);

  const insufficientStock =
    sourceStock !== null && !fetchingStock && finalQuantity > sourceStock;

  const projectedSource = sourceStock !== null ? sourceStock - finalQuantity : null;
  const projectedDest = destStock !== null ? destStock + finalQuantity : null;

  const selectProduct = (product) => {
    setFormData((prev) => ({ ...prev, productId: product.id, quantity: 1 }));
    setNumBoxes(1);
    setInputUnit(product.sku === 'BX' ? 'BX' : 'PCS');
    if (message?.type === 'error') setMessage(null);
  };

  const swapLocations = () => {
    setFormData((prev) => ({
      ...prev,
      fromWarehouseId: prev.toWarehouseId,
      toWarehouseId: prev.fromWarehouseId
    }));
    setMessage(null);
  };

  const adjustQuantity = (delta) => {
    if (inputUnit === 'BX') {
      setNumBoxes((prev) => Math.max(1, prev + delta));
    } else {
      setFormData((prev) => {
        const current = parseInt(prev.quantity, 10) || 0;
        const next = Math.max(1, current + delta);
        if (sourceStock !== null && sourceStock > 0) {
          return { ...prev, quantity: Math.min(sourceStock, next) };
        }
        return { ...prev, quantity: next };
      });
    }
  };

  const setMaxTransfer = () => {
    if (sourceStock && sourceStock > 0) {
      setInputUnit('PCS');
      setFormData((prev) => ({ ...prev, quantity: sourceStock }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    const { productId, fromWarehouseId, toWarehouseId } = formData;
    if (!productId || !fromWarehouseId || !toWarehouseId || finalQuantity <= 0) {
      setMessage({ type: 'error', text: 'Select a product, route, and valid quantity.' });
      return;
    }

    if (sameLocation) {
      setMessage({ type: 'error', text: 'Source and destination must be different locations.' });
      return;
    }

    if (sourceStock === null || sourceStock < finalQuantity) {
      setMessage({
        type: 'error',
        text: `Only ${formatCount(sourceStock || 0)} unit${sourceStock === 1 ? '' : 's'} available at ${selectedSource?.name || 'source'}.`
      });
      return;
    }

    const payload = {
      productId: parseInt(productId, 10),
      fromWarehouseId: parseInt(fromWarehouseId, 10),
      toWarehouseId: parseInt(toWarehouseId, 10),
      quantity: parseInt(finalQuantity, 10)
    };

    const prodName = selectedProduct?.name || `Product #${productId}`;

    const resetQty = () => {
      setFormData((prev) => ({ ...prev, quantity: 1 }));
      setNumBoxes(1);
      setStockTick((t) => t + 1);
    };

    // Offline check
    if (window.HIMS_isOnline && !window.HIMS_isOnline()) {
      const itemLabel = `Transfer: ${finalQuantity} units of ${prodName}`;
      if (window.HIMS_queueTransaction) {
        window.HIMS_queueTransaction('/api/inventory/transfer', payload, itemLabel);
        const successText = `Saved offline: Transfer of ${formatCount(finalQuantity)} × ${prodName} queued and will sync when back online.`;
        setMessage({ type: 'success', text: successText });
        if (onTransferComplete) onTransferComplete(successText);
        resetQty();
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch('/api/inventory/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const successText =
          data.message ||
          `Transferred ${formatCount(finalQuantity)} × ${prodName} from ${selectedSource?.name} to ${selectedDest?.name}.`;
        setMessage({ type: 'success', text: successText });
        resetQty();
        if (onTransferComplete) onTransferComplete(successText);
      } else {
        setMessage({ type: 'error', text: data.error || 'Could not complete transfer.' });
      }
    } catch (err) {
      const isNetworkError =
        err.name === 'TypeError' ||
        String(err.message).includes('fetch') ||
        String(err.message).includes('NetworkError');

      if (isNetworkError && window.HIMS_queueTransaction) {
        const itemLabel = `Transfer: ${finalQuantity} units of ${prodName}`;
        window.HIMS_queueTransaction('/api/inventory/transfer', payload, itemLabel);
        const successText = `Saved offline: Connection dropped, so transfer of ${formatCount(finalQuantity)} × ${prodName} was queued.`;
        setMessage({ type: 'success', text: successText });
        resetQty();
        if (onTransferComplete) onTransferComplete(successText);
      } else {
        setMessage({ type: 'error', text: 'Network error. Please try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled =
    loading ||
    !formData.productId ||
    !formData.fromWarehouseId ||
    !formData.toWarehouseId ||
    sameLocation ||
    finalQuantity <= 0 ||
    insufficientStock;

  return (
    <div className="tr-workspace">
      {/* Top Route Selector Bar */}
      <div className="tr-topbar">
        <div className="route-select-group">
          <label htmlFor="tr-from">From (Source)</label>
          <select
            id="tr-from"
            value={formData.fromWarehouseId}
            onChange={(e) => {
              setFormData((prev) => ({
                ...prev,
                fromWarehouseId: parseInt(e.target.value, 10) || ''
              }));
              setMessage(null);
            }}
            disabled={initialLoading}
          >
            <option value="">{initialLoading ? 'Loading locations…' : 'Choose source…'}</option>
            {locations.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.type === 'SHOP' ? 'Shop' : 'Warehouse'})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="rpk-btn-plain swap-route-btn"
          onClick={swapLocations}
          disabled={!formData.fromWarehouseId && !formData.toWarehouseId}
          title="Swap source and destination"
          aria-label="Swap source and destination"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="17 1 21 5 17 9" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <polyline points="7 23 3 19 7 15" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        </button>

        <div className="route-select-group">
          <label htmlFor="tr-to">To (Destination)</label>
          <select
            id="tr-to"
            value={formData.toWarehouseId}
            onChange={(e) => {
              setFormData((prev) => ({
                ...prev,
                toWarehouseId: parseInt(e.target.value, 10) || ''
              }));
              setMessage(null);
            }}
            disabled={initialLoading}
          >
            <option value="">{initialLoading ? 'Loading locations…' : 'Choose destination…'}</option>
            {locations.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.type === 'SHOP' ? 'Shop' : 'Warehouse'})
              </option>
            ))}
          </select>
        </div>

        {sameLocation && (
          <div className="same-loc-warn" role="alert">
            Source and destination must be different locations.
          </div>
        )}
      </div>

      {/* Main 2-Column Grid */}
      <div className="tr-grid">
        {/* LEFT COLUMN: Searchable Tap-to-Select Hardware Catalog */}
        <section className="tr-catalog-card" aria-label="Select item to transfer">
          <div className="catalog-header">
            <div className="catalog-header-top">
              <div>
                <h3>Select Hardware Asset</h3>
                <p>
                  {initialLoading
                    ? 'Loading hardware catalog…'
                    : `${filteredProducts.length} item${filteredProducts.length === 1 ? '' : 's'} shown — tap any card to transfer`}
                </p>
              </div>
              <div className="stock-filter-pills" role="group" aria-label="Filter by stock level">
                <button
                  type="button"
                  className={`rpk-btn-plain filter-pill ${stockFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('all')}
                >
                  All <span>{filterCounts.all}</span>
                </button>
                <button
                  type="button"
                  className={`rpk-btn-plain filter-pill is-low ${stockFilter === 'low' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('low')}
                >
                  Low <span>{filterCounts.low}</span>
                </button>
                <button
                  type="button"
                  className={`rpk-btn-plain filter-pill is-out ${stockFilter === 'out' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('out')}
                >
                  Out <span>{filterCounts.out}</span>
                </button>
              </div>
            </div>

            <div className="catalog-search-wrap">
              <svg className="catalog-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search by product name or SKU…"
                className="catalog-search-input"
                aria-label="Search hardware items"
              />
              {catalogSearch && (
                <button
                  type="button"
                  className="rpk-btn-plain catalog-clear-btn"
                  onClick={() => setCatalogSearch('')}
                  aria-label="Clear search"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="catalog-body">
            {initialLoading ? (
              <div className="catalog-grid">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="asset-skeleton">
                    <div className="sk-bar w-45"></div>
                    <div className="sk-bar w-80"></div>
                    <div className="sk-bar w-50"></div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="catalog-empty">
                <div className="empty-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  </svg>
                </div>
                <h4>No products registered yet</h4>
                <p>Register products first under the <strong>Register Asset</strong> tab.</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="catalog-empty">
                <div className="empty-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h4>No matching assets</h4>
                <p>Try clearing your search or switching back to <strong>All</strong> items.</p>
                <button
                  type="button"
                  className="rpk-btn-plain empty-action-btn"
                  onClick={() => {
                    setCatalogSearch('');
                    setStockFilter('all');
                  }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="catalog-grid">
                {filteredProducts.map((product) => {
                  const isSelected = Number(product.id) === Number(formData.productId);
                  const qty = Number(product.quantity || 0);
                  const min = Number(product.low_stock_threshold || 0);
                  const statusClass = qty <= 0 ? 'is-out' : qty < min ? 'is-low' : 'is-ok';
                  const statusText =
                    qty <= 0 ? 'Out (0)' : qty < min ? `Low (${formatCount(qty)})` : `${formatCount(qty)} total`;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      aria-pressed={isSelected}
                      className={`rpk-btn-plain asset-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => selectProduct(product)}
                    >
                      <div className="asset-card-top">
                        <span className="asset-sku-pill">{product.sku}</span>
                        {isSelected ? (
                          <span className="selected-check" aria-hidden="true">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </span>
                        ) : (
                          <span className={`stock-pill ${statusClass}`}>{statusText}</span>
                        )}
                      </div>
                      <div className="asset-card-name">{product.name}</div>
                      <div className="asset-card-meta">
                        <span>Total across network: {formatCount(qty)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Sticky Transfer Ticket & Live Route Preview */}
        <aside className="tr-action-card" aria-label="Transfer summary">
          <div className="action-header">
            <div className="action-title-wrap">
              <span className="action-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="3" width="15" height="13" rx="1" />
                  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                  <circle cx="5.5" cy="18.5" r="2.5" />
                  <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
              </span>
              <div>
                <h3>Internal Transfer</h3>
                <p>{selectedProduct ? selectedProduct.name : 'Select an asset'}</p>
              </div>
            </div>
            {selectedProduct && <span className="sku-chip">{selectedProduct.sku}</span>}
          </div>

          <form onSubmit={handleSubmit} className="action-form">
            {/* Live Dual-Ended Route Card */}
            <div className="route-preview">
              <div className="route-end is-source">
                <span className="end-badge">From</span>
                {selectedSource ? (
                  <>
                    <strong>{selectedSource.name}</strong>
                    <span className="end-meta">
                      {selectedSource.type === 'SHOP' ? 'Shop' : 'Warehouse'}
                      {selectedSource.location ? ` · ${selectedSource.location}` : ''}
                    </span>
                    <div className="end-balance">
                      <span>{fetchingStock || sourceStock === null ? '…' : formatCount(sourceStock)}</span>
                      <span className="bal-arrow">→</span>
                      <strong className={insufficientStock ? 'is-err' : 'is-out'}>
                        {fetchingStock || projectedSource === null ? '…' : formatCount(projectedSource)}
                      </strong>
                    </div>
                  </>
                ) : (
                  <span className="end-placeholder">Choose source</span>
                )}
              </div>

              <div className="route-mid-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>

              <div className="route-end is-dest">
                <span className="end-badge">To</span>
                {selectedDest ? (
                  <>
                    <strong>{selectedDest.name}</strong>
                    <span className="end-meta">
                      {selectedDest.type === 'SHOP' ? 'Shop' : 'Warehouse'}
                      {selectedDest.location ? ` · ${selectedDest.location}` : ''}
                    </span>
                    <div className="end-balance">
                      <span>{fetchingStock || destStock === null ? '…' : formatCount(destStock)}</span>
                      <span className="bal-arrow">→</span>
                      <strong className="is-in">
                        {fetchingStock || projectedDest === null ? '…' : formatCount(projectedDest)}
                      </strong>
                    </div>
                  </>
                ) : (
                  <span className="end-placeholder">Choose destination</span>
                )}
              </div>
            </div>

            {selectedSource && sourceStock !== null && !fetchingStock && (
              <div className={`source-stock-pill ${insufficientStock || sourceStock === 0 ? 'is-warn' : 'is-ok'}`}>
                <span className="fb-dot" aria-hidden="true"></span>
                {sourceStock === 0
                  ? `No stock available at ${selectedSource.name}`
                  : insufficientStock
                    ? `Only ${formatCount(sourceStock)} available at ${selectedSource.name}`
                    : `${formatCount(sourceStock)} available at ${selectedSource.name}`}
              </div>
            )}

            {/* Unit Toggle */}
            <div className="field-block">
              <label>Transfer Unit</label>
              <div className="unit-segmented" role="group" aria-label="Unit type">
                <button
                  type="button"
                  className={`rpk-btn-plain unit-btn ${inputUnit === 'PCS' ? 'is-active' : ''}`}
                  onClick={() => setInputUnit('PCS')}
                >
                  Pieces (PCS)
                </button>
                <button
                  type="button"
                  className={`rpk-btn-plain unit-btn ${inputUnit === 'BX' ? 'is-active' : ''}`}
                  onClick={() => setInputUnit('BX')}
                >
                  Boxes (BX)
                </button>
              </div>
            </div>

            {/* Quantity Controls */}
            {inputUnit === 'BX' ? (
              <div className="box-calc-card">
                <div className="two-col-fields">
                  <div className="field-block">
                    <label htmlFor="tr-boxes">Boxes</label>
                    <div className="stepper-control">
                      <button
                        type="button"
                        className="rpk-btn-plain stepper-btn"
                        onClick={() => adjustQuantity(-1)}
                        disabled={numBoxes <= 1}
                        aria-label="Decrease boxes"
                      >
                        −
                      </button>
                      <input
                        id="tr-boxes"
                        type="number"
                        min="1"
                        value={numBoxes}
                        onChange={(e) => setNumBoxes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        required
                      />
                      <button
                        type="button"
                        className="rpk-btn-plain stepper-btn"
                        onClick={() => adjustQuantity(1)}
                        aria-label="Increase boxes"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="field-block">
                    <label htmlFor="tr-qty-box">Pieces / Box</label>
                    <input
                      id="tr-qty-box"
                      type="number"
                      min="1"
                      value={qtyPerBox}
                      onChange={(e) => setQtyPerBox(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      required
                    />
                  </div>
                </div>
                <div className="box-total-note">
                  Total transfer: <strong>{formatCount(finalQuantity)} pieces</strong>
                </div>
              </div>
            ) : (
              <div className="field-block">
                <div className="qty-label-row">
                  <label htmlFor="tr-qty">Transfer Quantity</label>
                  {sourceStock > 1 && (
                    <div className="quick-chips">
                      {sourceStock >= 5 && (
                        <button
                          type="button"
                          className="rpk-btn-plain qty-chip"
                          onClick={() => adjustQuantity(5)}
                        >
                          +5
                        </button>
                      )}
                      {sourceStock >= 10 && (
                        <button
                          type="button"
                          className="rpk-btn-plain qty-chip"
                          onClick={() => adjustQuantity(10)}
                        >
                          +10
                        </button>
                      )}
                      <button
                        type="button"
                        className="rpk-btn-plain qty-chip"
                        onClick={setMaxTransfer}
                      >
                        Max ({formatCount(sourceStock)})
                      </button>
                    </div>
                  )}
                </div>
                <div className="stepper-control">
                  <button
                    type="button"
                    className="rpk-btn-plain stepper-btn"
                    onClick={() => adjustQuantity(-1)}
                    disabled={qtyNumber <= 1}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <input
                    id="tr-qty"
                    type="number"
                    name="quantity"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        quantity: val === '' ? '' : Math.max(1, parseInt(val, 10) || 1)
                      }));
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="rpk-btn-plain stepper-btn"
                    onClick={() => adjustQuantity(1)}
                    disabled={sourceStock !== null && qtyNumber >= sourceStock}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Inline Status Feedback */}
            {message && (
              <div className={`tr-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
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

            {/* Primary Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className="rpk-btn-plain btn-commit-transfer"
            >
              {loading ? (
                <>
                  <span className="tr-spinner" aria-hidden="true"></span>
                  <span>Transferring Stock…</span>
                </>
              ) : (
                <>
                  <span>Initiate Transfer</span>
                  {selectedProduct && finalQuantity > 0 && !sameLocation && (
                    <span className="btn-qty-pill">{formatCount(finalQuantity)} units</span>
                  )}
                </>
              )}
            </button>
          </form>
        </aside>
      </div>

      <style jsx>{`
        .tr-workspace {
          display: flex;
          flex-direction: column;
          gap: 18px;
          width: 100%;
          min-width: 0;
        }

        /* Top Route Bar */
        .tr-topbar {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: end;
          gap: 14px;
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 14px;
          padding: 14px 18px;
          box-shadow: var(--hw-shadow);
        }

        @media (max-width: 720px) {
          .tr-topbar {
            grid-template-columns: 1fr;
            align-items: stretch;
          }

          .swap-route-btn {
            justify-self: center;
            transform: rotate(90deg);
          }
        }

        .route-select-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }

        .route-select-group label {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--hw-steel);
        }

        .route-select-group select {
          width: 100%;
          height: 40px;
          padding: 0 12px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 13.5px !important;
          font-weight: 500;
          font-family: inherit;
        }

        .route-select-group select:focus {
          outline: none;
          border-color: var(--rpk-plum) !important;
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.11);
        }

        .swap-route-btn {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1.5px solid var(--hw-border);
          background: var(--hw-bg-light);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.16s ease;
          flex-shrink: 0;
        }

        .swap-route-btn:hover:not(:disabled) {
          background: var(--rpk-plum-soft);
          border-color: var(--rpk-plum);
        }

        .swap-route-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .same-loc-warn {
          grid-column: 1 / -1;
          padding: 9px 12px;
          border-radius: 8px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
          font-size: 12.5px;
          font-weight: 500;
        }

        :global(.dark-theme) .same-loc-warn {
          background: rgba(220, 38, 38, 0.18);
          border-color: rgba(239, 68, 68, 0.35);
          color: #fecaca;
        }

        /* 2-Column Grid */
        .tr-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.32fr) minmax(350px, 430px);
          gap: 20px;
          align-items: start;
        }

        @media (max-width: 1120px) {
          .tr-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Left Asset Catalog */
        .tr-catalog-card {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .catalog-header {
          padding: 20px 22px 16px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .catalog-header-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .catalog-header h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--hw-charcoal); }
        .catalog-header p { margin: 3px 0 0; font-size: 12.5px; color: var(--hw-steel); }

        .stock-filter-pills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

        .filter-pill {
          height: 30px;
          padding: 0 10px;
          border-radius: 999px;
          border: 1px solid var(--hw-border);
          background: var(--hw-bg-light);
          color: var(--hw-steel);
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .filter-pill span { font-size: 11px; opacity: 0.78; font-variant-numeric: tabular-nums; }
        .filter-pill.is-active { background: var(--rpk-plum); border-color: var(--rpk-plum); color: #ffffff; }
        .filter-pill.is-low.is-active { background: #d97706; border-color: #d97706; color: #ffffff; }
        .filter-pill.is-out.is-active { background: #dc2626; border-color: #dc2626; color: #ffffff; }

        .catalog-search-wrap { position: relative; display: flex; align-items: center; }
        .catalog-search-icon { position: absolute; left: 13px; color: var(--hw-steel); pointer-events: none; }

        .catalog-search-input {
          width: 100%;
          height: 42px;
          padding: 0 38px 0 40px !important;
          border-radius: 10px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
          font-family: inherit;
          box-sizing: border-box;
        }

        .catalog-search-input:focus {
          outline: none;
          border-color: var(--rpk-plum) !important;
          background: var(--hw-panel-bg) !important;
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.11);
        }

        .catalog-clear-btn {
          position: absolute;
          right: 10px;
          width: 26px;
          height: 26px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--hw-steel);
        }

        .catalog-clear-btn:hover { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }

        .catalog-body {
          padding: 18px 22px 22px;
          max-height: 600px;
          overflow-y: auto;
        }

        .catalog-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
          gap: 12px;
        }

        .asset-card {
          text-align: left;
          background: var(--hw-panel-bg);
          border: 1.5px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
          min-height: 112px;
          transition: transform 0.14s ease, border-color 0.15s ease, box-shadow 0.16s ease, background-color 0.15s ease;
        }

        .asset-card:hover {
          transform: translateY(-2px);
          border-color: rgba(88, 24, 96, 0.45);
          box-shadow: 0 8px 18px -10px rgba(33, 7, 38, 0.22);
        }

        .asset-card.is-selected {
          border-color: var(--rpk-plum);
          background: var(--rpk-plum-soft);
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.12);
        }

        :global(.dark-theme) .asset-card.is-selected {
          border-color: #d94c7a;
          background: rgba(176, 32, 80, 0.16);
          box-shadow: 0 0 0 3px rgba(217, 76, 122, 0.18);
        }

        .asset-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }

        .asset-sku-pill,
        .sku-chip {
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--hw-bg);
          color: var(--hw-steel);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          white-space: nowrap;
        }

        .stock-pill {
          font-size: 10.5px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .stock-pill.is-ok { background: #ecfdf5; color: #047857; }
        .stock-pill.is-low { background: #fffbeb; color: #b45309; }
        .stock-pill.is-out { background: #fef2f2; color: #b91c1c; }

        :global(.dark-theme) .stock-pill.is-ok { background: rgba(5, 150, 105, 0.2); color: #34d399; }
        :global(.dark-theme) .stock-pill.is-low { background: rgba(217, 119, 6, 0.22); color: #fcd34d; }
        :global(.dark-theme) .stock-pill.is-out { background: rgba(220, 38, 38, 0.22); color: #fca5a5; }

        .selected-check {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: var(--rpk-plum);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        :global(.dark-theme) .selected-check { background: var(--rpk-berry); }

        .asset-card-name {
          font-size: 14px;
          font-weight: 600;
          color: var(--hw-charcoal);
          line-height: 1.32;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .asset-card-meta { font-size: 11.5px; color: var(--hw-steel); margin-top: auto; }

        /* Skeletons & Empty */
        .asset-skeleton {
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px;
          min-height: 112px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .sk-bar {
          height: 12px;
          border-radius: 6px;
          background: linear-gradient(90deg, var(--hw-bg) 25%, var(--hw-bg-light) 50%, var(--hw-bg) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.3s infinite;
        }
        .sk-bar.w-45 { width: 45%; }
        .sk-bar.w-80 { width: 80%; height: 15px; }
        .sk-bar.w-50 { width: 50%; }

        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        .catalog-empty {
          padding: 52px 24px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .empty-icon {
          width: 54px;
          height: 54px;
          border-radius: 14px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }

        .catalog-empty h4 { margin: 0; font-size: 16px; font-weight: 700; color: var(--hw-charcoal); }
        .catalog-empty p { margin: 0; max-width: 36ch; font-size: 13.5px; line-height: 1.5; color: var(--hw-steel); }

        .empty-action-btn {
          margin-top: 8px;
          height: 36px;
          padding: 0 16px;
          border-radius: 8px;
          border: 1px solid var(--rpk-plum);
          color: var(--rpk-accent-text);
          background: var(--rpk-plum-soft);
          font-size: 13px;
          font-weight: 600;
        }

        /* Right Transfer Ticket */
        .tr-action-card {
          position: sticky;
          top: 86px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .tr-action-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        @media (max-width: 1120px) {
          .tr-action-card { position: static; }
        }

        .action-header {
          padding: 18px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .action-title-wrap { display: flex; align-items: center; gap: 11px; min-width: 0; }

        .action-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .action-header h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .action-header p {
          margin: 1px 0 0;
          font-size: 12px;
          color: var(--hw-steel);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 240px;
        }

        .action-form {
          padding: 18px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        /* Live Dual-Ended Route Card */
        .route-preview {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: stretch;
          gap: 10px;
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px;
        }

        .route-end {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .end-badge {
          width: max-content;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 2px 7px;
          border-radius: 999px;
        }

        .route-end.is-source .end-badge {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        .route-end.is-dest .end-badge {
          background: #ecfdf5;
          color: #047857;
        }

        :global(.dark-theme) .route-end.is-source .end-badge { color: #f48cb0; }
        :global(.dark-theme) .route-end.is-dest .end-badge {
          background: rgba(5, 150, 105, 0.2);
          color: #34d399;
        }

        .route-end strong {
          font-size: 13px;
          color: var(--hw-charcoal);
          line-height: 1.25;
          word-break: break-word;
        }

        .end-meta,
        .end-placeholder {
          font-size: 11px;
          color: var(--hw-steel);
        }

        .end-balance {
          margin-top: 6px;
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 13px;
          font-variant-numeric: tabular-nums;
          color: var(--hw-steel);
        }

        .bal-arrow { color: var(--hw-steel); opacity: 0.65; }
        .end-balance strong.is-out { color: var(--rpk-berry) !important; }
        .end-balance strong.is-in { color: #059669 !important; }
        .end-balance strong.is-err { color: #dc2626 !important; }

        :global(.dark-theme) .end-balance strong.is-out { color: #f48cb0 !important; }
        :global(.dark-theme) .end-balance strong.is-in { color: #34d399 !important; }
        :global(.dark-theme) .end-balance strong.is-err { color: #f87171 !important; }

        .route-mid-arrow {
          align-self: center;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        @media (max-width: 460px) {
          .route-preview {
            grid-template-columns: 1fr;
          }

          .route-mid-arrow {
            justify-self: center;
            transform: rotate(90deg);
          }
        }

        .source-stock-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 500;
        }

        .fb-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
        .source-stock-pill.is-ok { background: #ecfdf5; color: #047857; }
        .source-stock-pill.is-ok .fb-dot { background: #10b981; }
        .source-stock-pill.is-warn { background: #fef2f2; color: #b91c1c; }
        .source-stock-pill.is-warn .fb-dot { background: #ef4444; }

        :global(.dark-theme) .source-stock-pill.is-ok { background: rgba(5, 150, 105, 0.18); color: #34d399; }
        :global(.dark-theme) .source-stock-pill.is-warn { background: rgba(220, 38, 38, 0.2); color: #fca5a5; }

        .field-block { display: flex; flex-direction: column; gap: 6px; }
        .field-block label { font-size: 12px; font-weight: 600; color: var(--hw-steel); }
        .two-col-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

        .field-block input {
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

        .field-block input:focus {
          outline: none;
          border-color: var(--rpk-plum) !important;
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.11);
        }

        .unit-segmented {
          display: grid;
          grid-template-columns: 1fr 1fr;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg);
          border: 1px solid var(--hw-border);
          gap: 4px;
        }

        .unit-btn {
          height: 34px;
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

        .qty-label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .quick-chips { display: flex; align-items: center; gap: 5px; }

        .qty-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .qty-chip:hover { background: var(--rpk-berry-soft); color: var(--rpk-berry); }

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

        .stepper-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .box-calc-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 10px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .box-total-note { font-size: 12px; color: var(--hw-steel); text-align: right; }
        .box-total-note strong { color: var(--rpk-accent-text); }

        /* Feedback */
        .tr-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 13px;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1.4;
        }

        .tr-feedback svg { flex-shrink: 0; margin-top: 1px; }
        .tr-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .tr-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        :global(.dark-theme) .tr-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .tr-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        /* Submit CTA */
        .btn-commit-transfer {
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
          gap: 10px;
          box-shadow: 0 10px 22px -8px rgba(88, 24, 96, 0.58);
          transition: transform 0.14s ease, box-shadow 0.18s ease, filter 0.14s ease;
        }

        .btn-commit-transfer:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
        }

        .btn-commit-transfer:disabled {
          background: var(--hw-border, #cbd5e1);
          color: var(--hw-steel, #64748b);
          box-shadow: none;
          cursor: not-allowed;
        }

        .btn-qty-pill {
          background: rgba(255, 255, 255, 0.2);
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .tr-spinner {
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
          .tr-topbar { padding: 12px; }
          .catalog-header, .catalog-body, .action-header, .action-form { padding-left: 14px; padding-right: 14px; }
          .catalog-body { max-height: 440px; }
          .catalog-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
          .two-col-fields { grid-template-columns: 1fr; }
        }

        @media (max-width: 420px) {
          .catalog-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}

export default StockTransferForm;

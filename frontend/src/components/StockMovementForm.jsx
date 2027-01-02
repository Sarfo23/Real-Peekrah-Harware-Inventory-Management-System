import React, { useState, useEffect, useMemo, useRef } from 'react';

const formatCount = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
};

/**
 * StockMovementForm Component — Friendly Warehouse Workspace
 * Matches the Sales Terminal's approachable two-column layout:
 * Left: Searchable, filterable click-to-select hardware catalog cards.
 * Right: Sticky action card with IN/OUT safety toggle, steppers, and live before -> after stock preview.
 */
const StockMovementForm = ({
  onTransactionComplete,
  preselectedProductId,
  focusTarget,
  onClearFocusTarget
}) => {
  const [formData, setFormData] = useState({
    productId: '',
    warehouseId: '',
    type: 'IN',
    quantity: 1
  });

  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [currentStock, setCurrentStock] = useState(null);
  const [fetchingStock, setFetchingStock] = useState(false);
  const [highlightedProductId, setHighlightedProductId] = useState(null);

  const catalogBodyRef = useRef(null);
  const actionCardRef = useRef(null);
  const qtyInputRef = useRef(null);
  const lastHandledNonceRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const focusTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  // Catalog search & stock status filters
  const [catalogSearch, setCatalogSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out'

  // Unit input states
  const [inputUnit, setInputUnit] = useState('PCS'); // 'PCS' | 'BX'
  const [numBoxes, setNumBoxes] = useState(1);
  const [qtyPerBox, setQtyPerBox] = useState(10);

  // Fetch products & warehouses
  useEffect(() => {
    const fetchData = async () => {
      setInitialLoading(true);
      try {
        const [prodRes, wareRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/warehouses')
        ]);

        if (prodRes.ok && wareRes.ok) {
          const prods = await prodRes.json();
          const wares = await wareRes.json();
          setProducts(prods);
          setWarehouses(wares);

          if (prods.length > 0 || wares.length > 0) {
            const targetProdId = focusTarget?.productId || preselectedProductId;
            const hasPreselected =
              targetProdId && prods.some((p) => Number(p.id) === Number(targetProdId));
            const initialId = hasPreselected ? Number(targetProdId) : (prods[0]?.id ?? '');
            const initialWarehouseId =
              focusTarget?.warehouseId && wares.some((w) => Number(w.id) === Number(focusTarget.warehouseId))
                ? Number(focusTarget.warehouseId)
                : (wares[0]?.id ?? '');

            setFormData((prev) => ({
              ...prev,
              productId: initialId,
              warehouseId: initialWarehouseId,
              type: focusTarget?.mode || (hasPreselected ? 'IN' : prev.type)
            }));

            const initialProd = prods.find((p) => Number(p.id) === Number(initialId));
            if (initialProd && (initialProd.sku === 'BX' || initialProd.sku === 'PCS')) {
              setInputUnit(initialProd.sku);
            }
          }
        }
      } catch (err) {
        console.error('Error loading form data:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, []);

  // Deep-link focus handler (from notifications / low-stock banner)
  useEffect(() => {
    if (!focusTarget || !focusTarget.productId || initialLoading || products.length === 0) return;
    if (lastHandledNonceRef.current === focusTarget.nonce) return;

    const activeNonce = focusTarget.nonce;
    lastHandledNonceRef.current = activeNonce;

    const prod = products.find((p) => Number(p.id) === Number(focusTarget.productId));
    if (!prod) {
      setMessage({
        text: 'That item could not be found in the active catalog.',
        type: 'error'
      });
      if (onClearFocusTarget) onClearFocusTarget();
      return;
    }

    // Clear filters so the targeted product card is guaranteed visible
    setCatalogSearch('');
    setStockFilter('all');
    setMessage({ text: '', type: '' });
    setNumBoxes(1);
    setInputUnit(prod.sku === 'BX' ? 'BX' : 'PCS');

    const desiredMode = focusTarget.mode === 'OUT' ? 'OUT' : 'IN';

    const applyTarget = (resolvedWarehouseId) => {
      if (lastHandledNonceRef.current !== activeNonce) return;

      setFormData((prev) => ({
        ...prev,
        productId: prod.id,
        warehouseId: resolvedWarehouseId || prev.warehouseId || warehouses[0]?.id || '',
        type: desiredMode,
        quantity: 1
      }));

      setHighlightedProductId(prod.id);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedProductId(null);
      }, 3600);

      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(() => {
        const container = catalogBodyRef.current;
        if (container) {
          const card = container.querySelector(`[data-product-id="${prod.id}"]`);
          if (card) {
            const containerRect = container.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            const top =
              container.scrollTop +
              (cardRect.top - containerRect.top) -
              container.clientHeight / 2 +
              cardRect.height / 2;
            container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
          }
        }

        if (window.innerWidth <= 1120 && actionCardRef.current) {
          actionCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        if (qtyInputRef.current) {
          qtyInputRef.current.focus({ preventScroll: true });
          if (typeof qtyInputRef.current.select === 'function') {
            qtyInputRef.current.select();
          }
        }
      }, 90);

      if (onClearFocusTarget) onClearFocusTarget();
    };

    const explicitWh =
      focusTarget.warehouseId &&
      warehouses.find((w) => Number(w.id) === Number(focusTarget.warehouseId));

    if (explicitWh) {
      applyTarget(explicitWh.id);
      return;
    }

    // For low-stock replenishment alerts, auto-select the warehouse with the lowest stock
    const resolveLowestStockWarehouse = async () => {
      try {
        const res = await fetch(`/api/products/${prod.id}/inventory`);
        if (res.ok) {
          const invRows = await res.json();
          if (Array.isArray(invRows) && invRows.length > 0) {
            const sorted = [...invRows].sort(
              (a, b) => Number(a.quantity) - Number(b.quantity)
            );
            applyTarget(sorted[0].warehouse_id);
            return;
          }
        }
      } catch (err) {
        console.error('Error selecting lowest-stock warehouse:', err);
      }
      applyTarget(warehouses[0]?.id ?? '');
    };

    resolveLowestStockWarehouse();
  }, [focusTarget, initialLoading, products, warehouses, onClearFocusTarget]);

  // Fetch exact target warehouse stock when product or warehouse changes
  useEffect(() => {
    if (!formData.productId || !formData.warehouseId) {
      setCurrentStock(null);
      return;
    }

    let cancelled = false;
    const fetchStock = async () => {
      setFetchingStock(true);
      try {
        const res = await fetch(`/api/products/${formData.productId}/inventory`);
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          const entry = data.find((w) => Number(w.warehouse_id) === Number(formData.warehouseId));
          setCurrentStock(entry ? Number(entry.quantity) : 0);
        } else {
          setCurrentStock(0);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching stock:', err);
          setCurrentStock(0);
        }
      } finally {
        if (!cancelled) setFetchingStock(false);
      }
    };

    fetchStock();
    return () => {
      cancelled = true;
    };
  }, [formData.productId, formData.warehouseId]);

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
      if (stockFilter === 'out') return qty <= 0;
      if (stockFilter === 'low') return qty > 0 && qty < min;
      return true;
    });
  }, [products, catalogSearch, stockFilter]);

  const selectedProduct = products.find((p) => Number(p.id) === Number(formData.productId));
  const selectedWarehouse = warehouses.find((w) => Number(w.id) === Number(formData.warehouseId));

  const isInbound = formData.type === 'IN';
  const qtyNumber = parseInt(formData.quantity, 10) || 0;
  const finalQuantity = inputUnit === 'BX' ? numBoxes * qtyPerBox : qtyNumber;

  const insufficientForDispatch =
    !isInbound && currentStock !== null && !fetchingStock && finalQuantity > currentStock;

  const projectedStock =
    currentStock !== null
      ? isInbound
        ? currentStock + finalQuantity
        : currentStock - finalQuantity
      : null;

  const selectProduct = (product) => {
    setFormData((prev) => ({ ...prev, productId: product.id, quantity: 1 }));
    setNumBoxes(1);
    setInputUnit(product.sku === 'BX' ? 'BX' : 'PCS');
    if (message.type === 'error') setMessage({ text: '', type: '' });
  };

  const switchMovementType = (type) => {
    setFormData((prev) => ({ ...prev, type }));
    if (message.type === 'error') setMessage({ text: '', type: '' });
  };

  const adjustQuantity = (delta) => {
    if (inputUnit === 'BX') {
      setNumBoxes((prev) => Math.max(1, prev + delta));
    } else {
      setFormData((prev) => {
        const current = parseInt(prev.quantity, 10) || 0;
        const next = Math.max(1, current + delta);
        if (!isInbound && currentStock !== null && currentStock > 0) {
          return { ...prev, quantity: Math.min(currentStock, next) };
        }
        return { ...prev, quantity: next };
      });
    }
  };

  const setMaxDispatch = () => {
    if (!isInbound && currentStock && currentStock > 0) {
      setInputUnit('PCS');
      setFormData((prev) => ({ ...prev, quantity: currentStock }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (insufficientForDispatch) {
      setMessage({
        text: `Only ${formatCount(currentStock)} unit${currentStock === 1 ? '' : 's'} available at this warehouse to dispatch.`,
        type: 'error'
      });
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });

    const payload = {
      ...formData,
      quantity: parseInt(finalQuantity, 10) || 0
    };

    const prodName = selectedProduct?.name || `Product #${formData.productId}`;
    const actionWord = isInbound ? 'Restock' : 'Dispatch';

    const clearForm = () => {
      setFormData((prev) => ({ ...prev, quantity: 1 }));
      setNumBoxes(1);
    };

    // Offline check
    if (window.HIMS_isOnline && !window.HIMS_isOnline()) {
      const itemLabel = `Movement: ${formData.type} ${finalQuantity} units of ${prodName}`;
      if (window.HIMS_queueTransaction) {
        window.HIMS_queueTransaction('/api/inventory/move', payload, itemLabel);
        const successText = `Saved offline: ${actionWord} of ${formatCount(finalQuantity)} × ${prodName} queued and will sync when back online.`;
        setMessage({ text: successText, type: 'success' });
        if (onTransactionComplete) onTransactionComplete(successText);
        clearForm();
        setLoading(false);
        return;
      }
    }

    try {
      const response = await fetch('/api/inventory/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        const successText =
          result.message ||
          `${actionWord} logged! ${formatCount(finalQuantity)} × ${prodName} at ${selectedWarehouse?.name || 'warehouse'}.`;
        setMessage({ text: successText, type: 'success' });
        if (onTransactionComplete) onTransactionComplete(successText);
        clearForm();
      } else {
        throw new Error(result.error || 'Could not record stock movement.');
      }
    } catch (err) {
      const isNetworkError =
        err.name === 'TypeError' ||
        String(err.message).includes('fetch') ||
        String(err.message).includes('NetworkError');

      if (isNetworkError && window.HIMS_queueTransaction) {
        const itemLabel = `Movement: ${formData.type} ${finalQuantity} units of ${prodName}`;
        window.HIMS_queueTransaction('/api/inventory/move', payload, itemLabel);
        const successText = `Saved offline: Connection dropped, so ${actionWord.toLowerCase()} of ${formatCount(finalQuantity)} × ${prodName} was queued.`;
        setMessage({ text: successText, type: 'success' });
        if (onTransactionComplete) onTransactionComplete(successText);
        clearForm();
      } else {
        setMessage({ text: err.message || 'Transaction failed.', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled =
    loading ||
    !formData.productId ||
    !formData.warehouseId ||
    finalQuantity <= 0 ||
    insufficientForDispatch;

  return (
    <div className="mv-workspace">
      {/* Top Warehouse & IN/OUT Toggle Bar */}
      <div className="mv-topbar">
        <div className="mv-warehouse-selector">
          <span className="mv-bar-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 21h18" />
              <path d="M5 21V7l8-4v18" />
              <path d="M19 21V11l-6-4" />
            </svg>
            Warehouse
          </span>

          {initialLoading ? (
            <span className="mv-muted">Loading warehouses…</span>
          ) : warehouses.length === 0 ? (
            <span className="mv-muted">No warehouses configured yet</span>
          ) : warehouses.length <= 4 ? (
            <div className="mv-warehouse-pills" role="group" aria-label="Select warehouse">
              {warehouses.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={`rpk-btn-plain mv-wh-pill ${Number(formData.warehouseId) === Number(w.id) ? 'is-active' : ''}`}
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, warehouseId: w.id }));
                    setMessage({ text: '', type: '' });
                  }}
                >
                  {w.name}
                </button>
              ))}
            </div>
          ) : (
            <select
              aria-label="Select warehouse"
              value={formData.warehouseId}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  warehouseId: parseInt(e.target.value, 10) || ''
                }));
                setMessage({ text: '', type: '' });
              }}
              className="mv-wh-select"
            >
              <option value="">Choose warehouse…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* High-Visibility Safety Toggle: IN (Restock) vs OUT (Dispatch) */}
        <div className="mv-type-switch" role="group" aria-label="Movement direction">
          <button
            type="button"
            className={`rpk-btn-plain mv-type-btn is-in ${isInbound ? 'is-active' : ''}`}
            onClick={() => switchMovementType('IN')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
            <span>Restock (IN)</span>
          </button>
          <button
            type="button"
            className={`rpk-btn-plain mv-type-btn is-out ${!isInbound ? 'is-active' : ''}`}
            onClick={() => switchMovementType('OUT')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <polyline points="19 12 12 19 5 12" />
            </svg>
            <span>Dispatch (OUT)</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Warehouse Movement Grid */}
      <div className="mv-grid">
        {/* LEFT COLUMN: Searchable Hardware Catalog */}
        <section className="mv-catalog-card" aria-label="Hardware asset picker">
          <div className="catalog-header">
            <div className="catalog-header-top">
              <div>
                <h3>Select Hardware Asset</h3>
                <p>
                  {initialLoading
                    ? 'Loading hardware catalog…'
                    : `${filteredProducts.length} item${filteredProducts.length === 1 ? '' : 's'} shown — tap any card to log stock`}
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
                aria-label="Search hardware assets"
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

          <div className="catalog-body" ref={catalogBodyRef}>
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
                <p>Switch to the <strong>Register Asset</strong> tab above to add your first hardware item.</p>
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
                <p>Try clearing your search or switching back to <strong>All</strong> stock levels.</p>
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
                      data-product-id={product.id}
                      aria-pressed={isSelected}
                      className={`rpk-btn-plain asset-card ${isSelected ? 'is-selected' : ''} ${Number(highlightedProductId) === Number(product.id) ? 'is-highlighted' : ''}`}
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
                        <span>Min limit: {formatCount(min)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Sticky Movement Action Card */}
        <aside
          ref={actionCardRef}
          className={`mv-action-card ${isInbound ? 'mode-in' : 'mode-out'}`}
          aria-label="Stock movement entry"
        >
          <div className="action-header">
            <div className="action-title-wrap">
              <span className={`action-icon ${isInbound ? 'is-in' : 'is-out'}`} aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  {isInbound ? (
                    <>
                      <line x1="12" y1="19" x2="12" y2="5" />
                      <polyline points="5 12 12 5 19 12" />
                    </>
                  ) : (
                    <>
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <polyline points="19 12 12 19 5 12" />
                    </>
                  )}
                </svg>
              </span>
              <div>
                <h3>{isInbound ? 'Restock Inventory' : 'Dispatch Inventory'}</h3>
                <p>{selectedWarehouse ? selectedWarehouse.name : 'Choose a warehouse'}</p>
              </div>
            </div>
            <span className={`dir-chip ${isInbound ? 'is-in' : 'is-out'}`}>
              {isInbound ? 'IN' : 'OUT'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="action-form">
            {/* Selected Asset Summary */}
            <div className={`selected-asset-box ${selectedProduct ? 'has-item' : ''}`}>
              {selectedProduct ? (
                <>
                  <div className="selected-asset-row">
                    <strong>{selectedProduct.name}</strong>
                    <span className="asset-sku-pill">{selectedProduct.sku}</span>
                  </div>
                  <div className="selected-asset-stock">
                    {fetchingStock ? (
                      <span className="muted-stock">Checking warehouse stock…</span>
                    ) : (
                      <span
                        className={`wh-stock-status ${
                          currentStock === 0
                            ? 'is-out'
                            : currentStock < 10
                              ? 'is-low'
                              : 'is-good'
                        }`}
                      >
                        <span className="status-dot" aria-hidden="true"></span>
                        {formatCount(currentStock)} unit{currentStock === 1 ? '' : 's'} currently at{' '}
                        {selectedWarehouse?.name || 'target'}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <div className="selected-placeholder">
                  Tap any hardware asset card on the left to record a stock movement.
                </div>
              )}
            </div>

            {/* Unit Toggle */}
            <div className="field-block">
              <label>Measure By</label>
              <div className="unit-segmented" role="group" aria-label="Input unit">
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
                    <label htmlFor="mv-boxes">Boxes</label>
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
                        id="mv-boxes"
                        ref={qtyInputRef}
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
                    <label htmlFor="mv-qty-box">Pieces / Box</label>
                    <input
                      id="mv-qty-box"
                      type="number"
                      min="1"
                      value={qtyPerBox}
                      onChange={(e) => setQtyPerBox(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      required
                    />
                  </div>
                </div>
                <div className="box-total-note">
                  Total units to {isInbound ? 'add' : 'remove'}:{' '}
                  <strong>{formatCount(finalQuantity)} pieces</strong>
                </div>
              </div>
            ) : (
              <div className="field-block">
                <div className="qty-label-row">
                  <label htmlFor="mv-qty">Quantity</label>
                  <div className="quick-chips">
                    <button
                      type="button"
                      className="rpk-btn-plain qty-chip"
                      onClick={() => adjustQuantity(5)}
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      className="rpk-btn-plain qty-chip"
                      onClick={() => adjustQuantity(10)}
                    >
                      +10
                    </button>
                    {isInbound ? (
                      <button
                        type="button"
                        className="rpk-btn-plain qty-chip"
                        onClick={() => adjustQuantity(25)}
                      >
                        +25
                      </button>
                    ) : (
                      currentStock > 0 && (
                        <button
                          type="button"
                          className="rpk-btn-plain qty-chip"
                          onClick={setMaxDispatch}
                        >
                          Max ({formatCount(currentStock)})
                        </button>
                      )
                    )}
                  </div>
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
                    id="mv-qty"
                    ref={qtyInputRef}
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
                    disabled={!isInbound && currentStock !== null && qtyNumber >= currentStock}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Live Stock Projection Card */}
            {selectedProduct && selectedWarehouse && (
              <div className="projection-card">
                <div className="proj-row">
                  <span>Current stock</span>
                  <strong>
                    {fetchingStock || currentStock === null ? '…' : `${formatCount(currentStock)} units`}
                  </strong>
                </div>
                <div className={`proj-row ${isInbound ? 'is-in' : 'is-out'}`}>
                  <span>{isInbound ? 'Adding (IN)' : 'Removing (OUT)'}</span>
                  <strong>
                    {isInbound ? '+' : '−'}
                    {formatCount(finalQuantity)} units
                  </strong>
                </div>
                <div className="proj-divider" aria-hidden="true"></div>
                <div className={`proj-total-row ${insufficientForDispatch ? 'is-error' : ''}`}>
                  <span>Projected Balance</span>
                  <strong>
                    {fetchingStock || projectedStock === null
                      ? '…'
                      : `${formatCount(projectedStock)} units`}
                  </strong>
                </div>
                {insufficientForDispatch && (
                  <div className="proj-warning">
                    Not enough stock at {selectedWarehouse.name} to dispatch {formatCount(finalQuantity)} units.
                  </div>
                )}
              </div>
            )}

            {/* Inline Status Feedback */}
            {message.text && (
              <div className={`mv-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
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

            {/* Primary Action Button */}
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className={`rpk-btn-plain btn-commit-mv ${isInbound ? 'is-in' : 'is-out'}`}
            >
              {loading ? (
                <>
                  <span className="mv-spinner" aria-hidden="true"></span>
                  <span>Saving Movement…</span>
                </>
              ) : (
                <>
                  <span>{isInbound ? 'Confirm Restock' : 'Confirm Dispatch'}</span>
                  {selectedProduct && finalQuantity > 0 && (
                    <span className="btn-qty-pill">
                      {isInbound ? '+' : '−'}
                      {formatCount(finalQuantity)}
                    </span>
                  )}
                </>
              )}
            </button>
          </form>
        </aside>
      </div>

      <style jsx>{`
        .mv-workspace {
          display: flex;
          flex-direction: column;
          gap: 18px;
          width: 100%;
          min-width: 0;
        }

        /* Top Bar */
        .mv-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 14px;
          padding: 12px 16px;
          box-shadow: var(--hw-shadow);
        }

        .mv-warehouse-selector {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          min-width: 0;
        }

        .mv-bar-label {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--hw-steel, #475569);
        }

        .mv-warehouse-pills {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }

        .mv-wh-pill {
          height: 34px;
          padding: 0 13px;
          border-radius: 999px;
          border: 1px solid var(--hw-border, #e4e1ea);
          background: var(--hw-bg-light, #faf9fc);
          color: var(--hw-steel, #475569);
          font-size: 13px;
          font-weight: 500;
          transition: all 0.15s ease;
        }

        .mv-wh-pill:hover {
          border-color: var(--rpk-plum, #581860);
          color: var(--rpk-accent-text, #581860);
        }

        .mv-wh-pill.is-active {
          background: var(--rpk-plum, #581860);
          border-color: var(--rpk-plum, #581860);
          color: #ffffff;
          font-weight: 600;
        }

        :global(.dark-theme) .mv-wh-pill.is-active {
          background: var(--rpk-berry, #b02050);
          border-color: var(--rpk-berry, #b02050);
        }

        .mv-wh-select {
          min-width: 200px;
          height: 36px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--hw-border);
          background: var(--hw-bg-light);
          color: var(--hw-charcoal);
          font-size: 13px;
          font-weight: 500;
        }

        .mv-muted {
          font-size: 13px;
          color: var(--hw-steel);
        }

        /* IN / OUT Safety Toggle */
        .mv-type-switch {
          display: inline-flex;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg, #f4f2f7);
          border: 1px solid var(--hw-border, #e4e1ea);
          gap: 3px;
        }

        .mv-type-btn {
          height: 32px;
          padding: 0 13px;
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          transition: all 0.15s ease;
        }

        .mv-type-btn:hover {
          color: var(--hw-charcoal);
        }

        .mv-type-btn.is-in.is-active {
          background: #059669;
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.3);
        }

        .mv-type-btn.is-out.is-active {
          background: var(--rpk-berry, #b02050);
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(176, 32, 80, 0.3);
        }

        /* 2-Column Layout */
        .mv-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.38fr) minmax(340px, 410px);
          gap: 20px;
          align-items: start;
        }

        @media (max-width: 1120px) {
          .mv-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Left Asset Catalog Card */
        .mv-catalog-card {
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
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

        .catalog-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .catalog-header p {
          margin: 3px 0 0;
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .stock-filter-pills {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }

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
          transition: all 0.14s ease;
        }

        .filter-pill span {
          font-size: 11px;
          opacity: 0.78;
          font-variant-numeric: tabular-nums;
        }

        .filter-pill.is-active {
          background: var(--rpk-plum, #581860);
          border-color: var(--rpk-plum, #581860);
          color: #ffffff;
        }

        .filter-pill.is-low.is-active {
          background: #d97706;
          border-color: #d97706;
          color: #ffffff;
        }

        .filter-pill.is-out.is-active {
          background: #dc2626;
          border-color: #dc2626;
          color: #ffffff;
        }

        .catalog-search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .catalog-search-icon {
          position: absolute;
          left: 13px;
          color: var(--hw-steel);
          pointer-events: none;
        }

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

        .catalog-clear-btn:hover {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .catalog-body {
          padding: 18px 22px 22px;
          max-height: 620px;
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

        .asset-card.is-highlighted {
          animation: mvCardPulse 1.15s ease-in-out 3;
        }

        @keyframes mvCardPulse {
          0%, 100% {
            box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.16);
          }
          50% {
            box-shadow: 0 0 0 7px rgba(176, 32, 80, 0.28);
          }
        }

        .asset-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .asset-sku-pill {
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

        :global(.dark-theme) .selected-check {
          background: var(--rpk-berry);
        }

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

        .asset-card-meta {
          font-size: 11.5px;
          color: var(--hw-steel);
          margin-top: auto;
        }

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

        /* Right Action Card */
        .mv-action-card {
          position: sticky;
          top: 86px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .mv-action-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          transition: background 0.2s ease;
        }

        .mv-action-card.mode-in::before {
          background: linear-gradient(90deg, #047857 0%, #10b981 100%);
        }

        .mv-action-card.mode-out::before {
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        @media (max-width: 1120px) {
          .mv-action-card { position: static; }
        }

        .action-header {
          padding: 18px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .action-title-wrap {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .action-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .action-icon.is-in { background: #ecfdf5; color: #059669; }
        .action-icon.is-out { background: var(--rpk-berry-soft); color: var(--rpk-berry); }

        :global(.dark-theme) .action-icon.is-in { background: rgba(5, 150, 105, 0.2); color: #34d399; }
        :global(.dark-theme) .action-icon.is-out { color: #f48cb0; }

        .action-header h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .action-header p { margin: 1px 0 0; font-size: 12px; color: var(--hw-steel); }

        .dir-chip {
          font-size: 11px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 999px;
          letter-spacing: 0.04em;
        }

        .dir-chip.is-in { background: #ecfdf5; color: #047857; }
        .dir-chip.is-out { background: var(--rpk-berry-soft); color: var(--rpk-berry); }

        :global(.dark-theme) .dir-chip.is-in { background: rgba(5, 150, 105, 0.2); color: #34d399; }
        :global(.dark-theme) .dir-chip.is-out { color: #f48cb0; }

        .action-form {
          padding: 18px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .selected-asset-box {
          padding: 13px 14px;
          border-radius: 10px;
          background: var(--hw-bg-light);
          border: 1px dashed var(--hw-border);
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .selected-asset-box.has-item {
          border-style: solid;
        }

        .selected-asset-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .selected-asset-row strong {
          font-size: 14px;
          color: var(--hw-charcoal);
          line-height: 1.3;
        }

        .selected-placeholder,
        .muted-stock {
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .wh-stock-status {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 500;
        }

        .status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
        .wh-stock-status.is-good { color: #047857; }
        .wh-stock-status.is-good .status-dot { background: #10b981; }
        .wh-stock-status.is-low { color: #b45309; }
        .wh-stock-status.is-low .status-dot { background: #f59e0b; }
        .wh-stock-status.is-out { color: #b91c1c; }
        .wh-stock-status.is-out .status-dot { background: #ef4444; }

        :global(.dark-theme) .wh-stock-status.is-good { color: #34d399; }
        :global(.dark-theme) .wh-stock-status.is-low { color: #fcd34d; }
        :global(.dark-theme) .wh-stock-status.is-out { color: #f87171; }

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

        /* Stock Projection Card */
        .projection-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-variant-numeric: tabular-nums;
        }

        .proj-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          color: var(--hw-steel);
        }

        .proj-row strong { color: var(--hw-charcoal); }
        .proj-row.is-in strong { color: #059669; }
        .proj-row.is-out strong { color: var(--rpk-berry); }

        :global(.dark-theme) .proj-row.is-in strong { color: #34d399; }
        :global(.dark-theme) .proj-row.is-out strong { color: #f48cb0; }

        .proj-divider { border-top: 1px dashed var(--hw-border); margin: 4px 0; }

        .proj-total-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          font-size: 14px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .proj-total-row strong {
          font-size: 20px;
          font-weight: 800;
          color: var(--rpk-accent-text);
        }

        .proj-total-row.is-error strong {
          color: #dc2626;
        }

        .proj-warning {
          margin-top: 4px;
          padding: 7px 10px;
          border-radius: 8px;
          background: #fef2f2;
          color: #991b1b;
          font-size: 12px;
          font-weight: 500;
        }

        :global(.dark-theme) .proj-warning {
          background: rgba(220, 38, 38, 0.2);
          color: #fca5a5;
        }

        /* Feedback */
        .mv-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 13px;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1.4;
        }

        .mv-feedback svg { flex-shrink: 0; margin-top: 1px; }
        .mv-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .mv-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        :global(.dark-theme) .mv-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .mv-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        /* Submit CTA */
        .btn-commit-mv {
          height: 48px;
          width: 100%;
          border-radius: 11px;
          color: #ffffff;
          font-size: 14.5px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: transform 0.14s ease, box-shadow 0.18s ease, filter 0.14s ease;
        }

        .btn-commit-mv.is-in {
          background: linear-gradient(135deg, #047857 0%, #059669 60%, #10b981 100%);
          box-shadow: 0 10px 22px -8px rgba(5, 150, 105, 0.55);
        }

        .btn-commit-mv.is-out {
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 58%, var(--rpk-berry) 100%);
          box-shadow: 0 10px 22px -8px rgba(88, 24, 96, 0.58);
        }

        .btn-commit-mv:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.05);
        }

        .btn-commit-mv:disabled {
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

        .mv-spinner {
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
          .mv-topbar { padding: 12px; }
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
};

export default StockMovementForm;

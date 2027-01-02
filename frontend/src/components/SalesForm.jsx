import React, { useState, useEffect, useMemo, useRef } from 'react';

const formatGHS = (value) => {
  const num = parseFloat(value);
  const safe = Number.isFinite(num) ? num : 0;
  return `GH₵${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * SalesForm Component — Friendly POS Workspace
 * Left: Shop switcher, live search, and click-to-select in-stock product cards.
 * Right: Streamlined checkout controls, quantity steppers, and live receipt summary.
 * Preserves full offline queueing and competitor-sourced sale workflows.
 */
const SalesForm = ({
  onTransactionComplete,
  focusTarget,
  onClearFocusTarget,
  onTargetMissing
}) => {
  const [formData, setFormData] = useState({
    productId: '',
    productName: '',
    warehouseId: '',
    quantity: 1
  });

  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [currentStock, setCurrentStock] = useState(null);
  const [fetchingStock, setFetchingStock] = useState(false);

  // Unit input states
  const [inputUnit, setInputUnit] = useState('PCS'); // 'PCS' | 'BX'
  const [numBoxes, setNumBoxes] = useState(1);
  const [qtyPerBox, setQtyPerBox] = useState(10);

  // Competitor-sourced states
  const [isCompetitorSourced, setIsCompetitorSourced] = useState(false);
  const [competitorCostPrice, setCompetitorCostPrice] = useState('');
  const [competitorSellingPrice, setCompetitorSellingPrice] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [highlightedProductId, setHighlightedProductId] = useState(null);
  const [loadedShopId, setLoadedShopId] = useState(null);

  const catalogBodyRef = useRef(null);
  const qtyInputRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const lastHandledNonceRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const focusTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  // Fetch initial shops
  useEffect(() => {
    const fetchInitialShops = async () => {
      setShopsLoading(true);
      try {
        const res = await fetch('/api/shops');
        if (res.ok) {
          const shopData = await res.json();
          setShops(shopData);
          if (shopData.length > 0) {
            setFormData((prev) => ({ ...prev, warehouseId: shopData[0].id }));
          }
        }
      } catch (err) {
        console.error('Error loading shops:', err);
      } finally {
        setShopsLoading(false);
      }
    };
    fetchInitialShops();
  }, []);

  // Fetch in-stock products for selected Shop when in Shop Stock mode
  useEffect(() => {
    if (formData.warehouseId && !isCompetitorSourced) {
      const fetchProductsData = async () => {
        setFetchingStock(true);
        try {
          const res = await fetch(`/api/warehouses/${formData.warehouseId}/inventory`);
          if (res.ok) {
            const data = await res.json();
            setProducts(data);
            setLoadedShopId(Number(formData.warehouseId));
            if (data.length > 0) {
              setFormData((prev) => {
                const stillExists = data.find((p) => p.id === prev.productId);
                return { ...prev, productId: stillExists ? stillExists.id : data[0].id };
              });
            } else {
              setFormData((prev) => ({ ...prev, productId: '' }));
              setCurrentStock(0);
            }
          } else {
            setProducts([]);
            setLoadedShopId(Number(formData.warehouseId));
            setFormData((prev) => ({ ...prev, productId: '' }));
            setCurrentStock(0);
          }
        } catch (err) {
          console.error('Error fetching shop inventory:', err);
          setProducts([]);
          setLoadedShopId(Number(formData.warehouseId));
          setFormData((prev) => ({ ...prev, productId: '' }));
          setCurrentStock(0);
        } finally {
          setFetchingStock(false);
        }
      };
      fetchProductsData();
    } else if (isCompetitorSourced) {
      setProducts([]);
      setFormData((prev) => ({ ...prev, productId: '' }));
      setCurrentStock(null);
    }
  }, [formData.warehouseId, isCompetitorSourced]);

  // Sync currentStock and unit type when selected product changes
  useEffect(() => {
    if (!isCompetitorSourced) {
      const selectedProd = products.find((p) => p.id === formData.productId);
      if (selectedProd) {
        setCurrentStock(selectedProd.quantity);
        if (selectedProd.sku === 'BX' || selectedProd.sku === 'PCS') {
          setInputUnit(selectedProd.sku);
        }
      } else {
        setCurrentStock(null);
      }
    }
  }, [formData.productId, products, isCompetitorSourced]);

  // Accept deep-link target from notifications (e.g., Sales-only user clicking a sale alert)
  useEffect(() => {
    if (!focusTarget || !focusTarget.productId || shopsLoading) return;
    if (lastHandledNonceRef.current === focusTarget.nonce) return;

    lastHandledNonceRef.current = focusTarget.nonce;
    pendingFocusRef.current = focusTarget;

    setIsCompetitorSourced(false);
    setCatalogSearch('');
    setMessage({ text: '', type: '' });

    const matchingShop =
      focusTarget.warehouseId &&
      shops.find((s) => Number(s.id) === Number(focusTarget.warehouseId));

    if (matchingShop && Number(formData.warehouseId) !== Number(matchingShop.id)) {
      setFormData((prev) => ({ ...prev, warehouseId: matchingShop.id, quantity: 1 }));
    } else if (!matchingShop && focusTarget.warehouseId) {
      pendingFocusRef.current = null;
      if (onTargetMissing) onTargetMissing(focusTarget);
      if (onClearFocusTarget) onClearFocusTarget();
    }
  }, [focusTarget, shopsLoading, shops, formData.warehouseId, onClearFocusTarget, onTargetMissing]);

  // Apply pending product selection once the target shop's inventory has finished loading
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending || fetchingStock || isCompetitorSourced) return;
    if (pending.warehouseId && Number(loadedShopId) !== Number(pending.warehouseId)) return;

    pendingFocusRef.current = null;
    const prod = products.find((p) => Number(p.id) === Number(pending.productId));

    if (prod) {
      setFormData((prev) => ({ ...prev, productId: prod.id, quantity: 1 }));
      setCurrentStock(prod.quantity);
      setInputUnit(prod.sku === 'BX' ? 'BX' : 'PCS');
      setHighlightedProductId(prod.id);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedProductId(null), 3600);

      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(() => {
        const container = catalogBodyRef.current;
        if (container) {
          const card = container.querySelector(`[data-sales-product-id="${prod.id}"]`);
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
        if (qtyInputRef.current) {
          qtyInputRef.current.focus({ preventScroll: true });
        }
      }, 90);
    } else if (onTargetMissing) {
      onTargetMissing(pending);
    }

    if (onClearFocusTarget) onClearFocusTarget();
  }, [fetchingStock, isCompetitorSourced, loadedShopId, products, onClearFocusTarget, onTargetMissing]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    );
  }, [products, catalogSearch]);

  const selectedShop = shops.find((s) => s.id === formData.warehouseId);
  const selectedProduct = products.find((p) => p.id === formData.productId);

  const qtyNumber = parseInt(formData.quantity, 10) || 0;
  const finalQuantity = inputUnit === 'BX' ? numBoxes * qtyPerBox : qtyNumber;

  const activeSellingPrice = isCompetitorSourced
    ? parseFloat(competitorSellingPrice) || 0
    : selectedProduct
      ? parseFloat(selectedProduct.selling_price || 0)
      : 0;

  const activeCostPrice = isCompetitorSourced
    ? parseFloat(competitorCostPrice) || 0
    : selectedProduct
      ? parseFloat(selectedProduct.cost_price || 0)
      : 0;

  const subtotal = finalQuantity * activeSellingPrice;
  const discount = Math.max(0, parseFloat(discountAmount) || 0);
  const discountExceedsSubtotal = discount > subtotal && subtotal > 0;
  const totalCost = Math.max(0, subtotal - discount);
  const expectedProfit = totalCost - finalQuantity * activeCostPrice;
  const remainingStock =
    !isCompetitorSourced && currentStock !== null
      ? currentStock - finalQuantity
      : null;

  const hasSelectedItem = isCompetitorSourced
    ? Boolean(formData.productName.trim())
    : Boolean(selectedProduct);

  const selectProduct = (product) => {
    setFormData((prev) => ({
      ...prev,
      productId: product.id,
      quantity: 1
    }));
    setNumBoxes(1);
    setCurrentStock(product.quantity);
    setInputUnit(product.sku === 'BX' ? 'BX' : 'PCS');
    if (message.type === 'error') setMessage({ text: '', type: '' });
  };

  const switchMode = (competitor) => {
    setIsCompetitorSourced(competitor);
    setFormData((prev) => ({ ...prev, productId: '', productName: '', quantity: 1 }));
    setNumBoxes(1);
    setCompetitorCostPrice('');
    setCompetitorSellingPrice('');
    setDiscountAmount('');
    setMessage({ text: '', type: '' });
  };

  const adjustQuantity = (delta) => {
    if (inputUnit === 'BX') {
      setNumBoxes((prev) => Math.max(1, prev + delta));
    } else {
      setFormData((prev) => {
        const current = parseInt(prev.quantity, 10) || 0;
        const next = Math.max(1, current + delta);
        if (!isCompetitorSourced && currentStock !== null && currentStock > 0) {
          return { ...prev, quantity: Math.min(currentStock, next) };
        }
        return { ...prev, quantity: next };
      });
    }
  };

  const setMaxStock = () => {
    if (!isCompetitorSourced && currentStock && currentStock > 0) {
      setInputUnit('PCS');
      setFormData((prev) => ({ ...prev, quantity: currentStock }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    if (!isCompetitorSourced && (currentStock === null || currentStock < finalQuantity)) {
      setMessage({
        text: `Only ${currentStock || 0} unit${currentStock === 1 ? '' : 's'} available at this shop.`,
        type: 'error'
      });
      setLoading(false);
      return;
    }

    const payload = {
      productId: isCompetitorSourced ? null : formData.productId,
      productName: isCompetitorSourced ? formData.productName.trim() : null,
      warehouseId: formData.warehouseId,
      type: 'OUT',
      quantity: finalQuantity,
      isSale: true,
      isCompetitorSourced: isCompetitorSourced ? 1 : 0,
      competitorCostPrice: isCompetitorSourced ? parseFloat(competitorCostPrice) : null,
      competitorSellingPrice: isCompetitorSourced ? parseFloat(competitorSellingPrice) : null,
      discountAmount: discount
    };

    const recordedName = isCompetitorSourced
      ? formData.productName.trim()
      : selectedProduct?.name || 'Item';

    const clearForm = () => {
      setFormData((prev) => ({ ...prev, quantity: 1, productName: '' }));
      setNumBoxes(1);
      setCompetitorCostPrice('');
      setCompetitorSellingPrice('');
      setDiscountAmount('');
    };

    // Offline check
    if (window.HIMS_isOnline && !window.HIMS_isOnline()) {
      const itemLabel = isCompetitorSourced
        ? `Sale: ${recordedName} (${finalQuantity} units) - Competitor Sourced`
        : `Sale: ${recordedName} (${finalQuantity} units)`;

      if (window.HIMS_queueTransaction) {
        window.HIMS_queueTransaction('/api/inventory/move', payload, itemLabel);
        const successText = `Saved offline: ${finalQuantity} × ${recordedName} (${formatGHS(totalCost)}). Will sync automatically when back online.`;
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
        const successText = `Sale complete! ${finalQuantity} × ${recordedName} recorded for ${formatGHS(totalCost)}.`;
        setMessage({ text: successText, type: 'success' });
        if (onTransactionComplete) onTransactionComplete(successText);
        clearForm();
      } else {
        throw new Error(result.error || 'Could not complete the sale. Please try again.');
      }
    } catch (err) {
      const isNetworkError =
        err.name === 'TypeError' ||
        String(err.message).includes('fetch') ||
        String(err.message).includes('NetworkError');

      if (isNetworkError && window.HIMS_queueTransaction) {
        const itemLabel = isCompetitorSourced
          ? `Sale: ${recordedName} (${finalQuantity} units) - Competitor Sourced`
          : `Sale: ${recordedName} (${finalQuantity} units)`;
        window.HIMS_queueTransaction('/api/inventory/move', payload, itemLabel);
        const successText = `Saved offline: Connection dropped, so ${finalQuantity} × ${recordedName} was queued and will sync automatically.`;
        setMessage({ text: successText, type: 'success' });
        if (onTransactionComplete) onTransactionComplete(successText);
        clearForm();
      } else {
        setMessage({ text: err.message || 'Sale transaction failed.', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled =
    loading ||
    !formData.warehouseId ||
    finalQuantity <= 0 ||
    (!isCompetitorSourced &&
      (!formData.productId || (currentStock !== null && currentStock < finalQuantity))) ||
    (isCompetitorSourced &&
      (!formData.productName.trim() ||
        competitorCostPrice === '' ||
        competitorSellingPrice === ''));

  return (
    <div className="pos-workspace">
      {/* Top Shop & Sale Mode Bar */}
      <div className="pos-topbar">
        <div className="pos-shop-selector">
          <span className="pos-bar-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Shop
          </span>
          {shopsLoading ? (
            <span className="pos-muted-pill">Loading shops…</span>
          ) : shops.length === 0 ? (
            <span className="pos-muted-pill">No retail shops configured yet</span>
          ) : shops.length <= 4 ? (
            <div className="pos-shop-pills" role="group" aria-label="Select shop">
              {shops.map((shop) => (
                <button
                  key={shop.id}
                  type="button"
                  className={`rpk-btn-plain pos-shop-pill ${formData.warehouseId === shop.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, warehouseId: shop.id, quantity: 1 }));
                    setCatalogSearch('');
                    setMessage({ text: '', type: '' });
                  }}
                >
                  {shop.name}
                </button>
              ))}
            </div>
          ) : (
            <select
              aria-label="Select shop"
              value={formData.warehouseId}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  warehouseId: parseInt(e.target.value, 10) || '',
                  quantity: 1
                }));
                setCatalogSearch('');
                setMessage({ text: '', type: '' });
              }}
              className="pos-shop-select"
            >
              <option value="">Choose a shop…</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Friendly Segmented Mode Switch */}
        <div className="pos-mode-switch" role="group" aria-label="Sale source">
          <button
            type="button"
            className={`rpk-btn-plain pos-mode-btn ${!isCompetitorSourced ? 'is-active' : ''}`}
            onClick={() => switchMode(false)}
          >
            Shop Stock
          </button>
          <button
            type="button"
            className={`rpk-btn-plain pos-mode-btn ${isCompetitorSourced ? 'is-active' : ''}`}
            onClick={() => switchMode(true)}
          >
            Competitor Item
          </button>
        </div>
      </div>

      {/* Main 2-Column POS Grid */}
      <div className="pos-grid">
        {/* LEFT COLUMN: Tap-to-Select Catalog or Competitor Item Helper */}
        <section className="pos-catalog-card" aria-label="Product catalog">
          {!isCompetitorSourced ? (
            <>
              <div className="catalog-header">
                <div className="catalog-title-row">
                  <div>
                    <h3>{selectedShop ? selectedShop.name : 'Shop'} Catalog</h3>
                    <p>
                      {fetchingStock
                        ? 'Checking available stock…'
                        : `${filteredProducts.length} in-stock item${filteredProducts.length === 1 ? '' : 's'} — tap any card to select`}
                    </p>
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
                    placeholder="Search product name or SKU…"
                    className="catalog-search-input"
                    aria-label="Search shop products"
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
                {fetchingStock ? (
                  <div className="catalog-grid">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="product-card-skeleton">
                        <div className="sk-bar w-70"></div>
                        <div className="sk-bar w-40"></div>
                        <div className="sk-bar w-55"></div>
                      </div>
                    ))}
                  </div>
                ) : !formData.warehouseId ? (
                  <div className="catalog-empty">
                    <div className="empty-icon">
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    </div>
                    <h4>Choose a shop to start</h4>
                    <p>Select a retail shop above to browse available products.</p>
                  </div>
                ) : products.length === 0 ? (
                  <div className="catalog-empty">
                    <div className="empty-icon">
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      </svg>
                    </div>
                    <h4>No active stock at this shop</h4>
                    <p>Transfer stock here from a warehouse, or switch to <strong>Competitor Item</strong> to record an external sale.</p>
                    <button
                      type="button"
                      className="rpk-btn-plain empty-action-btn"
                      onClick={() => switchMode(true)}
                    >
                      Sell a Competitor Item
                    </button>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="catalog-empty">
                    <div className="empty-icon">
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <h4>No items match &ldquo;{catalogSearch}&rdquo;</h4>
                    <p>Try another keyword or clear your search to view all stock.</p>
                    <button
                      type="button"
                      className="rpk-btn-plain empty-action-btn"
                      onClick={() => setCatalogSearch('')}
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  <div className="catalog-grid">
                    {filteredProducts.map((product) => {
                      const isSelected = product.id === formData.productId;
                      const isLow = product.quantity <= 5;
                      return (
                        <button
                          key={product.id}
                          type="button"
                          data-sales-product-id={product.id}
                          aria-pressed={isSelected}
                          className={`rpk-btn-plain product-card ${isSelected ? 'is-selected' : ''} ${Number(highlightedProductId) === Number(product.id) ? 'is-highlighted' : ''}`}
                          onClick={() => selectProduct(product)}
                        >
                          <div className="product-card-top">
                            <span className="product-sku-pill">{product.sku}</span>
                            {isSelected ? (
                              <span className="selected-check" aria-hidden="true">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              </span>
                            ) : (
                              <span className={`stock-pill ${isLow ? 'is-low' : 'is-ok'}`}>
                                {isLow ? `${product.quantity} left` : `${product.quantity} in stock`}
                              </span>
                            )}
                          </div>
                          <div className="product-card-name">{product.name}</div>
                          <div className="product-card-bottom">
                            <span className="product-card-price">{formatGHS(product.selling_price)}</span>
                            <span className="product-card-unit">per unit</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Competitor Item Friendly Form Panel */
            <div className="competitor-panel">
              <div className="competitor-hero">
                <div className="competitor-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                </div>
                <div>
                  <h3>Competitor-Sourced Item</h3>
                  <p>Sell an item sourced externally without deducting local shop inventory. Enter its name and pricing below.</p>
                </div>
              </div>

              <div className="competitor-fields">
                <div className="field-block">
                  <label htmlFor="comp-name">Product Name</label>
                  <input
                    id="comp-name"
                    type="text"
                    name="productName"
                    placeholder="e.g. Galvanized Coupling 2 inch"
                    value={formData.productName}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, productName: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="two-col-fields">
                  <div className="field-block">
                    <label htmlFor="comp-cost">Cost Price (per unit)</label>
                    <div className="money-input-wrap">
                      <span className="money-prefix">GH₵</span>
                      <input
                        id="comp-cost"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={competitorCostPrice}
                        onChange={(e) => setCompetitorCostPrice(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="field-block">
                    <label htmlFor="comp-sell">Selling Price (per unit)</label>
                    <div className="money-input-wrap">
                      <span className="money-prefix">GH₵</span>
                      <input
                        id="comp-sell"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={competitorSellingPrice}
                        onChange={(e) => setCompetitorSellingPrice(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="competitor-tip">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  <span>Local stock limits are bypassed for this sale. Profit is calculated automatically from the prices you enter.</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Friendly Checkout & Live Receipt */}
        <aside className="pos-checkout-card" aria-label="Checkout ticket">
          <div className="checkout-header">
            <div className="checkout-title-wrap">
              <span className="checkout-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
              </span>
              <div>
                <h3>Sale Checkout</h3>
                <p>{selectedShop ? selectedShop.name : 'Select a shop'}</p>
              </div>
            </div>
            <span className={`mode-chip ${isCompetitorSourced ? 'is-comp' : 'is-stock'}`}>
              {isCompetitorSourced ? 'External' : 'In-Stock'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="checkout-form">
            {/* Selected Product Preview */}
            <div className={`selected-item-box ${hasSelectedItem ? 'has-item' : ''}`}>
              {hasSelectedItem ? (
                <>
                  <div className="selected-item-main">
                    <strong>{isCompetitorSourced ? formData.productName : selectedProduct?.name}</strong>
                    <span className="selected-item-price">
                      {formatGHS(activeSellingPrice)} <small>/ unit</small>
                    </span>
                  </div>
                  {!isCompetitorSourced && currentStock !== null && (
                    <div className={`stock-feedback ${currentStock === 0 || currentStock < finalQuantity ? 'is-warn' : 'is-good'}`}>
                      <span className="fb-dot" aria-hidden="true"></span>
                      {currentStock < finalQuantity
                        ? `Only ${currentStock} available — please lower the quantity`
                        : `${currentStock} in stock · ${remainingStock} remaining after sale`}
                    </div>
                  )}
                </>
              ) : (
                <div className="selected-item-placeholder">
                  {isCompetitorSourced
                    ? 'Enter the competitor item details on the left to build this receipt.'
                    : 'Tap any product card on the left to add it to this sale.'}
                </div>
              )}
            </div>

            {/* Unit Toggle */}
            <div className="field-block">
              <label>Sell By</label>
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
                    <label htmlFor="sale-boxes">Boxes</label>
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
                        id="sale-boxes"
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
                    <label htmlFor="sale-qty-box">Pieces / Box</label>
                    <input
                      id="sale-qty-box"
                      type="number"
                      min="1"
                      value={qtyPerBox}
                      onChange={(e) => setQtyPerBox(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      required
                    />
                  </div>
                </div>
                <div className="box-total-note">
                  Total quantity: <strong>{finalQuantity.toLocaleString()} pieces</strong>
                </div>
              </div>
            ) : (
              <div className="field-block">
                <div className="qty-label-row">
                  <label htmlFor="sale-qty">Quantity</label>
                  {!isCompetitorSourced && currentStock > 1 && (
                    <div className="quick-chips">
                      {currentStock >= 5 && (
                        <button
                          type="button"
                          className="rpk-btn-plain qty-chip"
                          onClick={() => adjustQuantity(5)}
                        >
                          +5
                        </button>
                      )}
                      {currentStock >= 10 && (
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
                        onClick={setMaxStock}
                      >
                        Max ({currentStock})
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
                    id="sale-qty"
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
                    disabled={!isCompetitorSourced && currentStock !== null && qtyNumber >= currentStock}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Discount */}
            <div className="field-block">
              <div className="qty-label-row">
                <label htmlFor="sale-discount">Discount <span className="optional-tag">(optional)</span></label>
                {discount > 0 && subtotal > 0 && !discountExceedsSubtotal && (
                  <span className="discount-pct">
                    {((discount / subtotal) * 100).toFixed(0)}% off
                  </span>
                )}
              </div>
              <div className="money-input-wrap">
                <span className="money-prefix">GH₵</span>
                <input
                  id="sale-discount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>
              {discountExceedsSubtotal && (
                <span className="field-hint-warn">Discount exceeds subtotal — total will be GH₵0.00.</span>
              )}
            </div>

            {/* Live Receipt Summary */}
            <div className="receipt-card">
              <div className="receipt-row">
                <span>
                  {finalQuantity.toLocaleString()} &times; {formatGHS(activeSellingPrice)}
                </span>
                <strong>{formatGHS(subtotal)}</strong>
              </div>
              {isCompetitorSourced && (
                <div className="receipt-row subtle">
                  <span>Competitor cost ({finalQuantity} &times; {formatGHS(activeCostPrice)})</span>
                  <span>{formatGHS(finalQuantity * activeCostPrice)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="receipt-row is-discount">
                  <span>Discount</span>
                  <strong>−{formatGHS(discount)}</strong>
                </div>
              )}

              <div className="receipt-divider" aria-hidden="true"></div>

              <div className="receipt-total-row">
                <span>Total to Collect</span>
                <strong>{formatGHS(totalCost)}</strong>
              </div>

              {hasSelectedItem && (
                <div className={`receipt-profit-pill ${expectedProfit >= 0 ? 'is-pos' : 'is-neg'}`}>
                  <span>Estimated Profit</span>
                  <strong>{formatGHS(expectedProfit)}</strong>
                </div>
              )}
            </div>

            {/* Inline Confirmation / Error Message */}
            {message.text && (
              <div className={`sale-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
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

            {/* Primary Checkout Button */}
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className="rpk-btn-plain btn-finalize-sale"
            >
              {loading ? (
                <>
                  <span className="sale-spinner" aria-hidden="true"></span>
                  <span>Recording Sale…</span>
                </>
              ) : (
                <>
                  <span>Complete Sale</span>
                  {hasSelectedItem && finalQuantity > 0 && (
                    <span className="btn-total-pill">{formatGHS(totalCost)}</span>
                  )}
                </>
              )}
            </button>
          </form>
        </aside>
      </div>

      <style jsx>{`
        .pos-workspace {
          display: flex;
          flex-direction: column;
          gap: 18px;
          width: 100%;
          min-width: 0;
        }

        /* Top Bar */
        .pos-topbar {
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

        .pos-shop-selector {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          min-width: 0;
        }

        .pos-bar-label {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--hw-steel, #475569);
        }

        .pos-shop-pills {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }

        .pos-shop-pill {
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

        .pos-shop-pill:hover {
          border-color: var(--rpk-plum, #581860);
          color: var(--rpk-accent-text, #581860);
        }

        .pos-shop-pill.is-active {
          background: var(--rpk-plum, #581860);
          border-color: var(--rpk-plum, #581860);
          color: #ffffff;
          font-weight: 600;
        }

        :global(.dark-theme) .pos-shop-pill.is-active {
          background: var(--rpk-berry, #b02050);
          border-color: var(--rpk-berry, #b02050);
        }

        .pos-shop-select {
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

        .pos-muted-pill {
          font-size: 13px;
          color: var(--hw-steel);
        }

        .pos-mode-switch {
          display: inline-flex;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg, #f4f2f7);
          border: 1px solid var(--hw-border, #e4e1ea);
          gap: 3px;
        }

        .pos-mode-btn {
          height: 30px;
          padding: 0 13px;
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
          transition: all 0.15s ease;
          white-space: nowrap;
        }

        .pos-mode-btn:hover {
          color: var(--hw-charcoal);
        }

        .pos-mode-btn.is-active {
          background: var(--hw-panel-bg, #ffffff);
          color: var(--rpk-accent-text, #581860);
          box-shadow: 0 1px 4px rgba(33, 7, 38, 0.1);
        }

        /* 2-Column POS Layout */
        .pos-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.38fr) minmax(340px, 410px);
          gap: 20px;
          align-items: start;
        }

        @media (max-width: 1120px) {
          .pos-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Left Catalog Card */
        .pos-catalog-card {
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .catalog-header {
          padding: 20px 22px 16px;
          border-bottom: 1px solid var(--hw-border, #e4e1ea);
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .catalog-title-row h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .catalog-title-row p {
          margin: 3px 0 0;
          font-size: 12.5px;
          color: var(--hw-steel);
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
          border: 1.5px solid var(--hw-border, #e4e1ea) !important;
          background: var(--hw-bg-light, #faf9fc) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
          font-family: inherit;
          box-sizing: border-box;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .catalog-search-input:focus {
          outline: none;
          border-color: var(--rpk-plum, #581860) !important;
          background: var(--hw-panel-bg, #ffffff) !important;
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

        .product-card {
          text-align: left;
          background: var(--hw-panel-bg, #ffffff);
          border: 1.5px solid var(--hw-border, #e4e1ea);
          border-radius: 12px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
          min-height: 118px;
          transition: transform 0.14s ease, border-color 0.15s ease, box-shadow 0.16s ease, background-color 0.15s ease;
        }

        .product-card:hover {
          transform: translateY(-2px);
          border-color: rgba(88, 24, 96, 0.45);
          box-shadow: 0 8px 18px -10px rgba(33, 7, 38, 0.22);
        }

        .product-card.is-selected {
          border-color: var(--rpk-plum, #581860);
          background: var(--rpk-plum-soft, #f5eef7);
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.12);
        }

        :global(.dark-theme) .product-card.is-selected {
          border-color: #d94c7a;
          background: rgba(176, 32, 80, 0.16);
          box-shadow: 0 0 0 3px rgba(217, 76, 122, 0.18);
        }

        .product-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .product-sku-pill {
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--hw-bg, #f4f2f7);
          color: var(--hw-steel);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        .stock-pill {
          font-size: 10.5px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .stock-pill.is-ok {
          background: #ecfdf5;
          color: #047857;
        }

        .stock-pill.is-low {
          background: #fffbeb;
          color: #b45309;
        }

        :global(.dark-theme) .stock-pill.is-ok {
          background: rgba(5, 150, 105, 0.2);
          color: #34d399;
        }

        :global(.dark-theme) .stock-pill.is-low {
          background: rgba(217, 119, 6, 0.22);
          color: #fcd34d;
        }

        .selected-check {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: var(--rpk-plum, #581860);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        :global(.dark-theme) .selected-check {
          background: var(--rpk-berry, #b02050);
        }

        .product-card.is-highlighted {
          animation: posCardPulse 1.15s ease-in-out 3;
        }

        @keyframes posCardPulse {
          0%, 100% {
            box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.16);
          }
          50% {
            box-shadow: 0 0 0 7px rgba(176, 32, 80, 0.28);
          }
        }

        .product-card-name {
          font-size: 14px;
          font-weight: 600;
          color: var(--hw-charcoal);
          line-height: 1.32;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .product-card-bottom {
          display: flex;
          align-items: baseline;
          gap: 5px;
          margin-top: auto;
        }

        .product-card-price {
          font-size: 15.5px;
          font-weight: 700;
          color: var(--rpk-accent-text, #581860);
          font-variant-numeric: tabular-nums;
        }

        .product-card-unit {
          font-size: 11px;
          color: var(--hw-steel);
        }

        /* Skeletons */
        .product-card-skeleton {
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px;
          min-height: 118px;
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
        .sk-bar.w-70 { width: 70%; height: 15px; }
        .sk-bar.w-40 { width: 40%; }
        .sk-bar.w-55 { width: 55%; height: 18px; }

        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Empty States */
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
          background: var(--rpk-plum-soft, #f5eef7);
          color: var(--rpk-accent-text, #581860);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }

        .catalog-empty h4 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .catalog-empty p {
          margin: 0;
          max-width: 36ch;
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--hw-steel);
        }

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

        /* Competitor Item Panel */
        .competitor-panel {
          padding: 26px 24px;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .competitor-hero {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }

        .competitor-icon {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          background: var(--rpk-berry-soft, #fdf2f6);
          color: var(--rpk-berry, #b02050);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        :global(.dark-theme) .competitor-icon {
          color: #f48cb0;
        }

        .competitor-hero h3 {
          margin: 0;
          font-size: 17px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .competitor-hero p {
          margin: 4px 0 0;
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--hw-steel);
        }

        .competitor-fields {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .competitor-tip {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 10px;
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          font-size: 12.5px;
          line-height: 1.45;
          color: var(--hw-steel);
        }

        .competitor-tip svg {
          flex-shrink: 0;
          margin-top: 1px;
          color: var(--rpk-accent-text);
        }

        /* Right Checkout Card */
        .pos-checkout-card {
          position: sticky;
          top: 86px;
          background: var(--hw-panel-bg, #ffffff);
          border: 1px solid var(--hw-border, #e4e1ea);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .pos-checkout-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum, #581860) 0%, var(--rpk-berry, #b02050) 100%);
        }

        @media (max-width: 1120px) {
          .pos-checkout-card {
            position: static;
          }
        }

        .checkout-header {
          padding: 18px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .checkout-title-wrap {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .checkout-icon {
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

        .checkout-header h3 {
          margin: 0;
          font-size: 15.5px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .checkout-header p {
          margin: 1px 0 0;
          font-size: 12px;
          color: var(--hw-steel);
        }

        .mode-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .mode-chip.is-stock {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .mode-chip.is-comp {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        :global(.dark-theme) .mode-chip.is-comp {
          color: #f48cb0;
        }

        .checkout-form {
          padding: 18px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .selected-item-box {
          padding: 13px 14px;
          border-radius: 10px;
          background: var(--hw-bg-light);
          border: 1px dashed var(--hw-border);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .selected-item-box.has-item {
          border-style: solid;
          border-color: var(--hw-border);
        }

        .selected-item-main {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 10px;
        }

        .selected-item-main strong {
          font-size: 14px;
          color: var(--hw-charcoal);
        }

        .selected-item-price {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--rpk-accent-text);
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }

        .selected-item-price small {
          font-weight: 500;
          color: var(--hw-steel);
        }

        .selected-item-placeholder {
          font-size: 12.5px;
          color: var(--hw-steel);
          line-height: 1.45;
        }

        .stock-feedback {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 500;
        }

        .fb-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .stock-feedback.is-good { color: #047857; }
        .stock-feedback.is-good .fb-dot { background: #10b981; }
        .stock-feedback.is-warn { color: #b91c1c; }
        .stock-feedback.is-warn .fb-dot { background: #ef4444; }

        :global(.dark-theme) .stock-feedback.is-good { color: #34d399; }
        :global(.dark-theme) .stock-feedback.is-warn { color: #f87171; }

        .field-block {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-block label {
          font-size: 12px;
          font-weight: 600;
          color: var(--hw-steel);
        }

        .optional-tag {
          font-weight: 400;
          opacity: 0.78;
        }

        .two-col-fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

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

        .money-input-wrap {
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

        .money-input-wrap input {
          padding-left: 48px !important;
          font-variant-numeric: tabular-nums;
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

        .qty-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .quick-chips {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .qty-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          transition: background-color 0.15s ease;
        }

        .qty-chip:hover {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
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
          transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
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

        .box-calc-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 10px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .box-total-note {
          font-size: 12px;
          color: var(--hw-steel);
          text-align: right;
        }

        .box-total-note strong {
          color: var(--rpk-accent-text);
        }

        .discount-pct {
          font-size: 11px;
          font-weight: 600;
          color: var(--rpk-berry);
          background: var(--rpk-berry-soft);
          padding: 1px 7px;
          border-radius: 999px;
        }

        :global(.dark-theme) .discount-pct {
          color: #f48cb0;
        }

        .field-hint-warn {
          font-size: 11.5px;
          color: #b45309;
          font-weight: 500;
        }

        /* Live Receipt */
        .receipt-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-variant-numeric: tabular-nums;
        }

        .receipt-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          color: var(--hw-steel);
        }

        .receipt-row strong {
          color: var(--hw-charcoal);
        }

        .receipt-row.subtle {
          font-size: 12px;
        }

        .receipt-row.is-discount strong {
          color: var(--rpk-berry);
        }

        :global(.dark-theme) .receipt-row.is-discount strong {
          color: #f48cb0;
        }

        .receipt-divider {
          border-top: 1px dashed var(--hw-border);
          margin: 4px 0;
        }

        .receipt-total-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 10px;
          font-size: 14px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .receipt-total-row strong {
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--rpk-accent-text);
        }

        .receipt-profit-pill {
          margin-top: 4px;
          padding: 7px 10px;
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          font-weight: 600;
        }

        .receipt-profit-pill.is-pos {
          background: #ecfdf5;
          color: #047857;
        }

        .receipt-profit-pill.is-neg {
          background: #fef2f2;
          color: #b91c1c;
        }

        :global(.dark-theme) .receipt-profit-pill.is-pos {
          background: rgba(5, 150, 105, 0.18);
          color: #34d399;
        }

        :global(.dark-theme) .receipt-profit-pill.is-neg {
          background: rgba(220, 38, 38, 0.2);
          color: #fca5a5;
        }

        /* Feedback Alert */
        .sale-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 13px;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1.4;
        }

        .sale-feedback svg {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .sale-feedback.success {
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
        }

        .sale-feedback.error {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        :global(.dark-theme) .sale-feedback.success {
          background: rgba(5, 150, 105, 0.18);
          color: #a7f3d0;
          border-color: rgba(16, 185, 129, 0.35);
        }

        :global(.dark-theme) .sale-feedback.error {
          background: rgba(220, 38, 38, 0.18);
          color: #fecaca;
          border-color: rgba(239, 68, 68, 0.35);
        }

        /* Primary Submit CTA */
        .btn-finalize-sale {
          height: 48px;
          width: 100%;
          border-radius: 11px;
          background: linear-gradient(135deg, var(--rpk-plum, #581860) 0%, #861a51 58%, var(--rpk-berry, #b02050) 100%);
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

        .btn-finalize-sale:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 14px 26px -8px rgba(88, 24, 96, 0.65);
        }

        .btn-finalize-sale:disabled {
          background: var(--hw-border, #cbd5e1);
          color: var(--hw-steel, #64748b);
          box-shadow: none;
          cursor: not-allowed;
        }

        .btn-total-pill {
          background: rgba(255, 255, 255, 0.18);
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .sale-spinner {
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
          .pos-topbar {
            padding: 12px;
          }

          .catalog-body {
            max-height: 440px;
          }

          .catalog-header,
          .catalog-body,
          .competitor-panel,
          .checkout-header,
          .checkout-form {
            padding-left: 14px;
            padding-right: 14px;
          }

          .catalog-grid {
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .two-col-fields {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 420px) {
          .catalog-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default SalesForm;

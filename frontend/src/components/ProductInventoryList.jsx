import React, { useState, useEffect, useMemo } from 'react';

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
 * ProductInventoryList Component — Friendly Catalog Registry
 * Features one-click stock-status KPI filters, clean search & category toolbar,
 * dark-mode-ready table, split Manage Asset modal, and 2-step Decommission modal (no window.confirm).
 */
const ProductInventoryList = ({ preselectedProductId, onClearPreselected }) => {
  const currentUser = JSON.parse(localStorage.getItem('hims_user') || '{}');
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('all'); // 'all' | 'normal' | 'low' | 'out'

  // Edit / Manage Modal
  const [editingProduct, setEditingProduct] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    sku: 'PCS',
    categoryId: '',
    lowStockThreshold: 10,
    cost_price: 0,
    selling_price: 0
  });
  const [editMessage, setEditMessage] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [productInventory, setProductInventory] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Quick Stock Movement inside Manage modal
  const [quickMovement, setQuickMovement] = useState({
    warehouseId: '',
    type: 'IN',
    quantity: 1
  });
  const [movementLoading, setMovementLoading] = useState(false);
  const [movementMessage, setMovementMessage] = useState(null);
  const [quickInputUnit, setQuickInputUnit] = useState('PCS');
  const [quickNumBoxes, setQuickNumBoxes] = useState(1);
  const [quickQtyPerBox, setQuickQtyPerBox] = useState(10);

  // 2-Step Decommission Modal
  const [decomProduct, setDecomProduct] = useState(null);
  const [decomChoice, setDecomChoice] = useState(null); // null | 'keepHistory' | 'deleteHistory'
  const [decomLoading, setDecomLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes, wareRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/categories'),
        fetch('/api/warehouses')
      ]);

      if (!prodRes.ok || !catRes.ok || !wareRes.ok) {
        throw new Error('Failed to fetch catalog registry data.');
      }

      setProducts(await prodRes.json());
      setCategories(await catRes.json());
      setWarehouses(await wareRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (isSuperAdmin && preselectedProductId && products.length > 0) {
      const prod = products.find((p) => Number(p.id) === Number(preselectedProductId));
      if (prod) {
        handleEditClick(prod);
        if (onClearPreselected) onClearPreselected();
      }
    }
  }, [preselectedProductId, products, onClearPreselected, isSuperAdmin]);

  const fetchProductInventory = async (productId) => {
    setInventoryLoading(true);
    try {
      const res = await fetch(`/api/products/${productId}/inventory`);
      if (!res.ok) throw new Error('Failed to load warehouse stock levels');
      setProductInventory(await res.json());
    } catch (err) {
      console.error(err);
      setProductInventory([]);
    } finally {
      setInventoryLoading(false);
    }
  };

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      map.set(Number(c.id), c.parent_name ? `${c.parent_name} › ${c.name}` : c.name);
    });
    return map;
  }, [categories]);

  const statusCounts = useMemo(() => {
    let normal = 0;
    let low = 0;
    let out = 0;
    products.forEach((p) => {
      const qty = Number(p.quantity || 0);
      const min = Number(p.low_stock_threshold || 0);
      if (qty <= 0) out += 1;
      else if (qty < min) low += 1;
      else normal += 1;
    });
    return { all: products.length, normal, low, out };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const qty = Number(p.quantity || 0);
      const min = Number(p.low_stock_threshold || 0);

      const matchesSearch =
        !q ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q));

      const matchesCategory =
        !selectedCategory || Number(p.category_id) === Number(selectedCategory);

      let matchesStatus = true;
      if (stockStatusFilter === 'low') matchesStatus = qty > 0 && qty < min;
      else if (stockStatusFilter === 'out') matchesStatus = qty <= 0;
      else if (stockStatusFilter === 'normal') matchesStatus = qty >= min && qty > 0;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, searchQuery, selectedCategory, stockStatusFilter]);

  const executeDecom = async () => {
    if (!decomProduct || !decomChoice) return;
    setDecomLoading(true);

    try {
      const res = await fetch(`/api/products/${decomProduct.id}?option=${decomChoice}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Decommissioning failed.');
      }

      const msg =
        decomChoice === 'keepHistory'
          ? `"${decomProduct.name}" decommissioned — historical reports preserved.`
          : `"${decomProduct.name}" and all its history were permanently deleted.`;

      setSuccessBanner(msg);
      setTimeout(() => setSuccessBanner(null), 4500);
      setProducts((prev) => prev.filter((p) => p.id !== decomProduct.id));
      setDecomProduct(null);
      setDecomChoice(null);
    } catch (err) {
      setError(`Decommissioning error: ${err.message}`);
      setTimeout(() => setError(null), 4500);
      setDecomProduct(null);
      setDecomChoice(null);
    } finally {
      setDecomLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['UMO', 'Name', 'Category', 'Stock Status', 'Closing Stock', 'Unit Cost (GH₵)', 'Unit Price (GH₵)', 'Total Valuation (GH₵)'];
    const rows = filteredProducts.map((p) => {
      const qty = Number(p.quantity || 0);
      const min = Number(p.low_stock_threshold || 0);
      const stockStatus = qty <= 0 ? 'OUT' : qty < min ? 'LOW' : 'OK';
      const val = qty * parseFloat(p.cost_price || 0);
      return [
        p.sku,
        p.name,
        categoryMap.get(Number(p.category_id)) || 'Unassigned',
        stockStatus,
        qty,
        p.cost_price,
        p.selling_price,
        val.toFixed(2)
      ];
    });

    const csvContent = [headers, ...rows]
      .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `HIMS_Catalog_Registry_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setEditFormData({
      name: product.name,
      sku: product.sku,
      categoryId: product.category_id || '',
      lowStockThreshold: product.low_stock_threshold ?? 10,
      cost_price: product.cost_price ?? 0,
      selling_price: product.selling_price ?? 0
    });
    setEditMessage(null);
    setMovementMessage(null);
    setQuickMovement({
      warehouseId: warehouses[0]?.id ? String(warehouses[0].id) : '',
      type: 'IN',
      quantity: 1
    });
    setQuickInputUnit(product.sku === 'BX' ? 'BX' : 'PCS');
    setQuickNumBoxes(1);
    setQuickQtyPerBox(10);
    fetchProductInventory(product.id);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editFormData.name.trim() || !editFormData.sku || !editFormData.categoryId) {
      setEditMessage({ type: 'error', text: 'Name, unit type, and category are required.' });
      return;
    }

    setEditLoading(true);
    setEditMessage(null);

    try {
      const response = await fetch(`/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editFormData.name.trim(),
          sku: editFormData.sku.trim().toUpperCase(),
          categoryId: parseInt(editFormData.categoryId, 10),
          lowStockThreshold: parseInt(editFormData.lowStockThreshold, 10) || 0,
          cost_price: parseFloat(editFormData.cost_price) || 0,
          selling_price: parseFloat(editFormData.selling_price) || 0
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setEditMessage({ type: 'success', text: 'Asset details saved.' });
        await fetchData();
        setTimeout(() => setEditMessage(null), 2000);
      } else {
        throw new Error(data.error || 'Failed to update asset.');
      }
    } catch (err) {
      setEditMessage({ type: 'error', text: err.message });
    } finally {
      setEditLoading(false);
    }
  };

  const handleQuickMovementSubmit = async (e) => {
    e.preventDefault();
    if (!quickMovement.warehouseId) {
      setMovementMessage({ type: 'error', text: 'Please select a warehouse.' });
      return;
    }

    setMovementLoading(true);
    setMovementMessage(null);

    const finalQty =
      quickInputUnit === 'BX'
        ? quickNumBoxes * quickQtyPerBox
        : parseInt(quickMovement.quantity, 10) || 0;

    try {
      const response = await fetch('/api/inventory/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: editingProduct.id,
          warehouseId: parseInt(quickMovement.warehouseId, 10),
          type: quickMovement.type,
          quantity: finalQty
        })
      });

      const result = await response.json().catch(() => ({}));
      if (response.ok) {
        setMovementMessage({ type: 'success', text: result.message || 'Stock movement logged.' });
        setQuickMovement((prev) => ({ ...prev, quantity: 1 }));
        setQuickNumBoxes(1);
        await Promise.all([fetchProductInventory(editingProduct.id), fetchData()]);
        setTimeout(() => setMovementMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Transaction failed.');
      }
    } catch (err) {
      setMovementMessage({ type: 'error', text: err.message });
    } finally {
      setMovementLoading(false);
    }
  };

  const editUnitProfit =
    (parseFloat(editFormData.selling_price) || 0) - (parseFloat(editFormData.cost_price) || 0);
  const editMarginPct =
    parseFloat(editFormData.selling_price) > 0
      ? (editUnitProfit / parseFloat(editFormData.selling_price)) * 100
      : null;

  const hasActiveFilters = Boolean(searchQuery || selectedCategory || stockStatusFilter !== 'all');

  return (
    <div className="catreg-workspace">
      {/* Clickable Stock Health Filter Tiles */}
      <div className="catreg-stats-row" role="group" aria-label="Filter catalog by stock health">
        {[
          { key: 'all', label: 'All Assets', value: statusCounts.all, cls: 'is-all' },
          { key: 'normal', label: 'Healthy Stock', value: statusCounts.normal, cls: 'is-ok' },
          { key: 'low', label: 'Low Stock', value: statusCounts.low, cls: 'is-low' },
          { key: 'out', label: 'Out of Stock', value: statusCounts.out, cls: 'is-out' }
        ].map((stat) => (
          <button
            key={stat.key}
            type="button"
            className={`rpk-btn-plain stat-tile ${stat.cls} ${stockStatusFilter === stat.key ? 'is-active' : ''}`}
            onClick={() => setStockStatusFilter(stat.key)}
            aria-pressed={stockStatusFilter === stat.key}
          >
            <span className="stat-tile-label">{stat.label}</span>
            <strong className="stat-tile-val">{formatCount(stat.value)}</strong>
          </button>
        ))}
      </div>

      {/* Search, Category Filter & CSV Export Toolbar */}
      <div className="catreg-toolbar">
        <div className="toolbar-search">
          <svg className="search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search product name or SKU…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search catalog"
          />
          {searchQuery && (
            <button
              type="button"
              className="rpk-btn-plain clear-x"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
          className="toolbar-select"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.parent_name ? `${c.parent_name} › ${c.name}` : c.name}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            className="rpk-btn-plain btn-reset-filters"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('');
              setStockStatusFilter('all');
            }}
          >
            Reset
          </button>
        )}

        <button
          type="button"
          className="rpk-btn-plain btn-export-csv"
          onClick={exportToCSV}
          disabled={filteredProducts.length === 0}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Export CSV</span>
        </button>
      </div>

      {successBanner && (
        <div className="catreg-feedback success" role="status">{successBanner}</div>
      )}
      {error && (
        <div className="catreg-feedback error" role="alert">{error}</div>
      )}

      {/* Registry Table */}
      {loading && products.length === 0 ? (
        <p className="state-note">Loading catalog registry…</p>
      ) : products.length === 0 ? (
        <p className="state-note">No hardware assets registered yet.</p>
      ) : filteredProducts.length === 0 ? (
        <p className="state-note">No assets match the current filters.</p>
      ) : (
        <div className="catreg-table-wrap">
          <table className="catreg-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>UMO</th>
                <th>Stock Status</th>
                <th>Cum. Qty</th>
                <th>Cost</th>
                <th>Selling Price</th>
                {isSuperAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const qty = Number(p.quantity || 0);
                const min = Number(p.low_stock_threshold || 0);
                const status =
                  qty <= 0
                    ? { cls: 'is-out', text: 'Out (0)' }
                    : qty < min
                      ? { cls: 'is-low', text: `Low (${formatCount(qty)})` }
                      : { cls: 'is-ok', text: `OK (${formatCount(qty)})` };
                const catName = categoryMap.get(Number(p.category_id));

                return (
                  <tr key={p.id}>
                    <td>
                      <div className="prod-cell">
                        <strong>{p.name}</strong>
                        <span>{catName || 'Unassigned category'}</span>
                      </div>
                    </td>
                    <td><code className="sku-pill">{p.sku}</code></td>
                    <td>
                      <span className={`status-pill ${status.cls}`}>
                        <span className="pill-dot" aria-hidden="true"></span>
                        {status.text}
                      </span>
                    </td>
                    <td className="tabular">{formatCount(p.cumulative_quantity)}</td>
                    <td className="tabular muted-num">{formatGHS(p.cost_price)}</td>
                    <td className="tabular strong-price">{formatGHS(p.selling_price)}</td>
                    {isSuperAdmin && (
                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="rpk-btn-plain btn-row-manage"
                            onClick={() => handleEditClick(p)}
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            className="rpk-btn-plain btn-row-decom"
                            onClick={() => {
                              setDecomProduct(p);
                              setDecomChoice(null);
                            }}
                          >
                            Decom
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2-Step Decommission Modal (No browser window.confirm) */}
      {decomProduct && (
        <div
          className="cr-modal-overlay"
          onClick={() => {
            if (!decomLoading) {
              setDecomProduct(null);
              setDecomChoice(null);
            }
          }}
        >
          <div className="cr-modal is-danger" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="decom-title">
            <div className="cr-modal-head">
              <div>
                <h3 id="decom-title">Decommission Asset</h3>
                <p>&ldquo;{decomProduct.name}&rdquo; ({decomProduct.sku})</p>
              </div>
              <button
                type="button"
                className="rpk-btn-plain modal-x"
                onClick={() => {
                  setDecomProduct(null);
                  setDecomChoice(null);
                }}
                disabled={decomLoading}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <div className="cr-modal-body">
              {!decomChoice ? (
                <>
                  <p className="decom-lead">
                    Choose how to handle this product&apos;s historical records. This action cannot be undone.
                  </p>
                  <div className="decom-options">
                    <button
                      type="button"
                      className="rpk-btn-plain decom-option is-safe"
                      onClick={() => setDecomChoice('keepHistory')}
                    >
                      <strong>Keep History (Recommended)</strong>
                      <span>Removes the item from active listings while keeping past sales and ledger analytics intact.</span>
                    </button>
                    <button
                      type="button"
                      className="rpk-btn-plain decom-option is-wipe"
                      onClick={() => setDecomChoice('deleteHistory')}
                    >
                      <strong>Permanent Wipe</strong>
                      <span>Deletes the product, its stock balances, and all associated transaction logs permanently.</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className={`decom-confirm-box ${decomChoice === 'deleteHistory' ? 'is-wipe' : ''}`}>
                  <strong>
                    {decomChoice === 'keepHistory'
                      ? 'Confirm decommissioning (history preserved)'
                      : 'Confirm permanent wipe'}
                  </strong>
                  <p>
                    {decomChoice === 'keepHistory'
                      ? `"${decomProduct.name}" will be hidden from active catalogs and sales screens, while its historical data stays visible in reports.`
                      : `This permanently erases "${decomProduct.name}" along with every transaction and sales log referencing it.`}
                  </p>
                </div>
              )}
            </div>

            <div className="cr-modal-foot">
              {decomChoice ? (
                <>
                  <button
                    type="button"
                    className="rpk-btn-plain btn-modal-cancel"
                    onClick={() => setDecomChoice(null)}
                    disabled={decomLoading}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className={`rpk-btn-plain ${decomChoice === 'deleteHistory' ? 'btn-modal-danger' : 'btn-modal-primary'}`}
                    onClick={executeDecom}
                    disabled={decomLoading}
                  >
                    {decomLoading
                      ? 'Processing…'
                      : decomChoice === 'deleteHistory'
                        ? 'Permanently Delete'
                        : 'Confirm Decommission'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="rpk-btn-plain btn-modal-cancel"
                  onClick={() => setDecomProduct(null)}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Split Manage Asset Modal */}
      {editingProduct && (
        <div className="cr-modal-overlay" onClick={() => setEditingProduct(null)}>
          <div className="cr-modal is-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="manage-title">
            <div className="cr-modal-head">
              <div>
                <h3 id="manage-title">Manage Asset</h3>
                <p>{editingProduct.name} &bull; {editingProduct.sku}</p>
              </div>
              <button type="button" className="rpk-btn-plain modal-x" onClick={() => setEditingProduct(null)} aria-label="Close">
                &times;
              </button>
            </div>

            <div className="manage-split">
              {/* Left: Metadata Editor */}
              <div className="manage-col">
                <h4>Asset Details &amp; Pricing</h4>
                <form onSubmit={handleEditSubmit} className="manage-form">
                  <div className="field-block">
                    <label htmlFor="ed-name">Product Name</label>
                    <input
                      id="ed-name"
                      type="text"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData((prev) => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="two-col">
                    <div className="field-block">
                      <label>Unit Type (SKU)</label>
                      <div className="unit-seg">
                        <button
                          type="button"
                          className={`rpk-btn-plain seg-btn ${editFormData.sku === 'PCS' ? 'is-active' : ''}`}
                          onClick={() => setEditFormData((prev) => ({ ...prev, sku: 'PCS' }))}
                        >
                          PCS
                        </button>
                        <button
                          type="button"
                          className={`rpk-btn-plain seg-btn ${editFormData.sku === 'BX' ? 'is-active' : ''}`}
                          onClick={() => setEditFormData((prev) => ({ ...prev, sku: 'BX' }))}
                        >
                          BX
                        </button>
                      </div>
                    </div>
                    <div className="field-block">
                      <label htmlFor="ed-limit">Low Stock Limit</label>
                      <input
                        id="ed-limit"
                        type="number"
                        min="0"
                        value={editFormData.lowStockThreshold}
                        onChange={(e) => setEditFormData((prev) => ({ ...prev, lowStockThreshold: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="field-block">
                    <label htmlFor="ed-cat">Category</label>
                    <select
                      id="ed-cat"
                      value={editFormData.categoryId}
                      onChange={(e) => setEditFormData((prev) => ({ ...prev, categoryId: e.target.value }))}
                      required
                    >
                      <option value="">-- Choose category --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.parent_name ? `${c.parent_name} › ${c.name}` : c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="two-col">
                    <div className="field-block">
                      <label htmlFor="ed-cost">Cost (GH₵)</label>
                      <input
                        id="ed-cost"
                        type="number"
                        min="0"
                        step="0.01"
                        value={editFormData.cost_price}
                        onChange={(e) => setEditFormData((prev) => ({ ...prev, cost_price: e.target.value }))}
                      />
                    </div>
                    <div className="field-block">
                      <label htmlFor="ed-sell">Selling Price (GH₵)</label>
                      <input
                        id="ed-sell"
                        type="number"
                        min="0"
                        step="0.01"
                        value={editFormData.selling_price}
                        onChange={(e) => setEditFormData((prev) => ({ ...prev, selling_price: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className={`margin-strip ${editUnitProfit < 0 ? 'is-neg' : 'is-pos'}`}>
                    <span>Unit profit</span>
                    <strong>
                      {formatGHS(editUnitProfit)}
                      {editMarginPct !== null ? ` (${editMarginPct.toFixed(0)}%)` : ''}
                    </strong>
                  </div>

                  {editMessage && (
                    <div className={`catreg-feedback ${editMessage.type}`}>{editMessage.text}</div>
                  )}

                  <button type="submit" className="rpk-btn-plain btn-modal-primary w-full" disabled={editLoading}>
                    {editLoading ? 'Saving…' : 'Save Changes'}
                  </button>
                </form>
              </div>

              {/* Right: Warehouse Distribution + Quick Move */}
              <div className="manage-col">
                <h4>Warehouse Distribution</h4>
                <div className="dist-box">
                  {inventoryLoading ? (
                    <p className="dist-note">Loading warehouse balances…</p>
                  ) : productInventory.length === 0 ? (
                    <p className="dist-note">No stock assigned to any location yet.</p>
                  ) : (
                    <table className="dist-table">
                      <thead>
                        <tr>
                          <th>Location</th>
                          <th style={{ textAlign: 'right' }}>Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productInventory.map((w) => (
                          <tr key={w.warehouse_id}>
                            <td>
                              <strong>{w.warehouse_name}</strong>
                              <span className="dist-loc">{w.warehouse_location || 'No address'}</span>
                            </td>
                            <td style={{ textAlign: 'right' }} className="tabular">
                              <strong>{formatCount(w.quantity)}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="quick-move-card">
                  <h5>Quick Stock Adjustment</h5>
                  <form onSubmit={handleQuickMovementSubmit} className="manage-form">
                    <div className="field-block">
                      <label htmlFor="qm-wh">Warehouse</label>
                      <select
                        id="qm-wh"
                        value={quickMovement.warehouseId}
                        onChange={(e) => setQuickMovement((prev) => ({ ...prev, warehouseId: e.target.value }))}
                        required
                      >
                        <option value="">-- Choose warehouse --</option>
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="two-col">
                      <div className="field-block">
                        <label>Direction</label>
                        <div className="unit-seg">
                          <button
                            type="button"
                            className={`rpk-btn-plain seg-btn ${quickMovement.type === 'IN' ? 'is-in' : ''}`}
                            onClick={() => setQuickMovement((prev) => ({ ...prev, type: 'IN' }))}
                          >
                            IN
                          </button>
                          <button
                            type="button"
                            className={`rpk-btn-plain seg-btn ${quickMovement.type === 'OUT' ? 'is-out' : ''}`}
                            onClick={() => setQuickMovement((prev) => ({ ...prev, type: 'OUT' }))}
                          >
                            OUT
                          </button>
                        </div>
                      </div>
                      <div className="field-block">
                        <label>Unit</label>
                        <div className="unit-seg">
                          <button
                            type="button"
                            className={`rpk-btn-plain seg-btn ${quickInputUnit === 'PCS' ? 'is-active' : ''}`}
                            onClick={() => setQuickInputUnit('PCS')}
                          >
                            PCS
                          </button>
                          <button
                            type="button"
                            className={`rpk-btn-plain seg-btn ${quickInputUnit === 'BX' ? 'is-active' : ''}`}
                            onClick={() => setQuickInputUnit('BX')}
                          >
                            BX
                          </button>
                        </div>
                      </div>
                    </div>

                    {quickInputUnit === 'BX' ? (
                      <div className="two-col">
                        <div className="field-block">
                          <label htmlFor="qm-bx">Boxes</label>
                          <input
                            id="qm-bx"
                            type="number"
                            min="1"
                            value={quickNumBoxes}
                            onChange={(e) => setQuickNumBoxes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            required
                          />
                        </div>
                        <div className="field-block">
                          <label htmlFor="qm-qpb">Qty / Box</label>
                          <input
                            id="qm-qpb"
                            type="number"
                            min="1"
                            value={quickQtyPerBox}
                            onChange={(e) => setQuickQtyPerBox(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            required
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="field-block">
                        <label htmlFor="qm-qty">Quantity (Pieces)</label>
                        <input
                          id="qm-qty"
                          type="number"
                          min="1"
                          value={quickMovement.quantity}
                          onChange={(e) =>
                            setQuickMovement((prev) => ({
                              ...prev,
                              quantity: Math.max(1, parseInt(e.target.value, 10) || 1)
                            }))
                          }
                          required
                        />
                      </div>
                    )}

                    {quickInputUnit === 'BX' && (
                      <div className="bx-note">
                        Total: <strong>{formatCount(quickNumBoxes * quickQtyPerBox)}</strong> pieces
                      </div>
                    )}

                    <button
                      type="submit"
                      className={`rpk-btn-plain w-full ${quickMovement.type === 'IN' ? 'btn-qm-in' : 'btn-qm-out'}`}
                      disabled={movementLoading || !quickMovement.warehouseId}
                    >
                      {movementLoading ? 'Logging…' : `Log ${quickMovement.type} Movement`}
                    </button>
                  </form>

                  {movementMessage && (
                    <div className={`catreg-feedback ${movementMessage.type}`} style={{ marginTop: 10 }}>
                      {movementMessage.text}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="cr-modal-foot">
              <button type="button" className="rpk-btn-plain btn-modal-cancel" onClick={() => setEditingProduct(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .catreg-workspace { display: flex; flex-direction: column; gap: 16px; width: 100%; min-width: 0; }

        /* Stat Filter Tiles */
        .catreg-stats-row {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 820px) { .catreg-stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

        .stat-tile {
          background: var(--hw-bg-light);
          border: 1.5px solid var(--hw-border);
          border-radius: 12px;
          padding: 12px 15px;
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 3px;
          transition: all 0.14s ease;
        }
        .stat-tile:hover { border-color: rgba(88, 24, 96, 0.35); }
        .stat-tile-label { font-size: 11.5px; font-weight: 600; color: var(--hw-steel); }
        .stat-tile-val { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--hw-charcoal); }

        .stat-tile.is-all.is-active { background: var(--rpk-plum-soft); border-color: var(--rpk-plum); }
        .stat-tile.is-ok.is-active { background: #ecfdf5; border-color: #059669; }
        .stat-tile.is-low.is-active { background: #fffbeb; border-color: #d97706; }
        .stat-tile.is-out.is-active { background: #fef2f2; border-color: #dc2626; }

        :global(.dark-theme) .stat-tile.is-all.is-active { background: rgba(176, 32, 80, 0.16); border-color: #d94c7a; }
        :global(.dark-theme) .stat-tile.is-ok.is-active { background: rgba(5, 150, 105, 0.16); border-color: #34d399; }
        :global(.dark-theme) .stat-tile.is-low.is-active { background: rgba(217, 119, 6, 0.16); border-color: #fbbf24; }
        :global(.dark-theme) .stat-tile.is-out.is-active { background: rgba(220, 38, 38, 0.18); border-color: #f87171; }

        /* Toolbar */
        .catreg-toolbar {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .toolbar-search { position: relative; flex: 1; min-width: 220px; display: flex; align-items: center; }
        .search-ico { position: absolute; left: 13px; color: var(--hw-steel); pointer-events: none; }
        .toolbar-search input {
          width: 100%;
          height: 40px;
          padding: 0 36px 0 38px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 13.5px !important;
          box-sizing: border-box;
        }
        .clear-x { position: absolute; right: 10px; font-size: 18px; color: var(--hw-steel); }
        .toolbar-select {
          height: 40px;
          min-width: 180px;
          padding: 0 12px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 13px !important;
        }
        .btn-reset-filters {
          height: 40px;
          padding: 0 13px;
          border-radius: 9px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-steel);
          font-size: 12.5px;
          font-weight: 600;
        }
        .btn-export-csv {
          height: 40px;
          padding: 0 15px;
          border-radius: 9px;
          border: 1px solid var(--rpk-plum);
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          font-size: 12.5px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
        }
        .btn-export-csv:hover:not(:disabled) { background: var(--rpk-plum); color: #ffffff; }
        .btn-export-csv:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Table */
        .catreg-table-wrap {
          max-height: 560px;
          overflow: auto;
          border: 1px solid var(--hw-border);
          border-radius: 12px;
        }
        @media (max-width: 640px) {
          .toolbar-search { flex: 1 1 100%; min-width: 0; }
          .toolbar-select { flex: 1 1 140px; min-width: 0; }
          .btn-export-csv { justify-content: center; }
          .catreg-table-wrap { max-height: none; overflow-y: visible; overflow-x: auto; }
        }
        .catreg-table { width: 100%; border-collapse: collapse; min-width: 720px; font-size: 13px; }
        .catreg-table th, .catreg-table td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--hw-border); vertical-align: middle; }
        .catreg-table th { background: var(--hw-bg-light); color: var(--hw-steel); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; position: sticky; top: 0; z-index: 2; }
        .catreg-table tbody tr:hover td { background: var(--hw-bg-light); }
        .catreg-table tbody tr:last-child td { border-bottom: none; }

        .prod-cell { display: flex; flex-direction: column; gap: 2px; }
        .prod-cell strong { font-size: 13.5px; color: var(--hw-charcoal); }
        .prod-cell span { font-size: 11.5px; color: var(--hw-steel); }
        .sku-pill {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          padding: 2px 7px;
          border-radius: 6px;
          font-size: 11.5px;
          font-weight: 600;
          white-space: nowrap;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 600;
          white-space: nowrap;
        }
        .pill-dot { width: 6px; height: 6px; border-radius: 50%; }
        .status-pill.is-ok { background: #ecfdf5; color: #047857; }
        .status-pill.is-ok .pill-dot { background: #10b981; }
        .status-pill.is-low { background: #fffbeb; color: #b45309; }
        .status-pill.is-low .pill-dot { background: #f59e0b; }
        .status-pill.is-out { background: #fef2f2; color: #b91c1c; }
        .status-pill.is-out .pill-dot { background: #ef4444; }
        :global(.dark-theme) .status-pill.is-ok { background: rgba(5, 150, 105, 0.2); color: #34d399; }
        :global(.dark-theme) .status-pill.is-low { background: rgba(217, 119, 6, 0.22); color: #fcd34d; }
        :global(.dark-theme) .status-pill.is-out { background: rgba(220, 38, 38, 0.22); color: #fca5a5; }

        .tabular { font-variant-numeric: tabular-nums; white-space: nowrap; }
        .muted-num { color: var(--hw-steel); }
        .strong-price { font-weight: 700; color: var(--hw-charcoal); }

        .row-actions { display: inline-flex; gap: 6px; justify-content: flex-end; }
        .btn-row-manage, .btn-row-decom {
          height: 30px;
          padding: 0 11px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 600;
        }
        .btn-row-manage { border: 1px solid var(--hw-border); background: var(--hw-panel-bg); color: var(--hw-charcoal); }
        .btn-row-manage:hover { border-color: var(--rpk-plum); background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }
        .btn-row-decom { border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; }
        .btn-row-decom:hover { background: #dc2626; border-color: #dc2626; color: #ffffff; }
        :global(.dark-theme) .btn-row-decom { background: rgba(220, 38, 38, 0.14); border-color: rgba(239, 68, 68, 0.3); color: #fca5a5; }

        .state-note { padding: 32px 16px; text-align: center; color: var(--hw-steel); font-size: 13.5px; margin: 0; }
        .catreg-feedback { padding: 10px 12px; border-radius: 9px; font-size: 12.5px; font-weight: 500; }
        .catreg-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .catreg-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        :global(.dark-theme) .catreg-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .catreg-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        /* Modals */
        .cr-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(21, 7, 26, 0.58);
          backdrop-filter: blur(5px);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .cr-modal {
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 26px 56px -14px rgba(0, 0, 0, 0.4);
        }
        .cr-modal.is-wide { max-width: 880px; }
        .cr-modal::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
          flex-shrink: 0;
        }
        .cr-modal.is-danger::before { background: #dc2626; }
        .cr-modal-head {
          padding: 16px 22px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .cr-modal-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--hw-charcoal); }
        .cr-modal-head p { margin: 2px 0 0; font-size: 12.5px; color: var(--hw-steel); }
        .modal-x { font-size: 24px; color: var(--hw-steel); line-height: 1; }
        .cr-modal-body { padding: 20px 22px; overflow-y: auto; }
        .cr-modal-foot {
          padding: 14px 22px;
          border-top: 1px solid var(--hw-border);
          background: var(--hw-bg-light);
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }

        /* Decom options */
        .decom-lead { margin: 0 0 14px; font-size: 13.5px; color: var(--hw-steel); line-height: 1.5; }
        .decom-options { display: flex; flex-direction: column; gap: 10px; }
        .decom-option {
          padding: 14px 16px;
          border-radius: 11px;
          border: 1.5px solid var(--hw-border);
          background: var(--hw-bg-light);
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .decom-option strong { font-size: 14px; color: var(--hw-charcoal); }
        .decom-option span { font-size: 12.5px; color: var(--hw-steel); line-height: 1.45; }
        .decom-option.is-safe:hover { border-color: var(--rpk-plum); background: var(--rpk-plum-soft); }
        .decom-option.is-wipe:hover { border-color: #dc2626; background: #fef2f2; }
        :global(.dark-theme) .decom-option.is-wipe:hover { background: rgba(220, 38, 38, 0.16); }

        .decom-confirm-box {
          padding: 16px;
          border-radius: 11px;
          border: 1px solid var(--rpk-plum);
          background: var(--rpk-plum-soft);
        }
        .decom-confirm-box.is-wipe { border-color: #dc2626; background: #fef2f2; }
        :global(.dark-theme) .decom-confirm-box.is-wipe { background: rgba(220, 38, 38, 0.16); }
        .decom-confirm-box strong { display: block; font-size: 14px; color: var(--hw-charcoal); margin-bottom: 6px; }
        .decom-confirm-box p { margin: 0; font-size: 13px; color: var(--hw-steel); line-height: 1.5; }

        /* Manage Split */
        .manage-split {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px;
          padding: 20px 22px;
          overflow-y: auto;
        }
        @media (max-width: 760px) { .manage-split { grid-template-columns: 1fr; } }
        .manage-col h4 { margin: 0 0 12px; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--hw-steel); }
        .manage-form { display: flex; flex-direction: column; gap: 12px; }
        .field-block { display: flex; flex-direction: column; gap: 5px; }
        .field-block label { font-size: 12px; font-weight: 600; color: var(--hw-steel); }
        .field-block input, .field-block select {
          width: 100%;
          height: 38px;
          padding: 0 11px !important;
          border-radius: 8px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-panel-bg) !important;
          color: var(--hw-charcoal) !important;
          font-size: 13.5px !important;
          box-sizing: border-box;
        }
        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .unit-seg {
          display: grid;
          grid-template-columns: 1fr 1fr;
          padding: 2px;
          border-radius: 8px;
          background: var(--hw-bg);
          border: 1px solid var(--hw-border);
          gap: 2px;
          height: 38px;
          box-sizing: border-box;
        }
        .seg-btn { border-radius: 6px; font-size: 12px; font-weight: 600; color: var(--hw-steel); }
        .seg-btn.is-active { background: var(--hw-panel-bg); color: var(--rpk-accent-text); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .seg-btn.is-in { background: #059669; color: #ffffff; }
        .seg-btn.is-out { background: var(--rpk-berry); color: #ffffff; }

        .margin-strip {
          padding: 8px 11px;
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          font-size: 12.5px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .margin-strip.is-pos { background: #ecfdf5; color: #047857; }
        .margin-strip.is-neg { background: #fef2f2; color: #b91c1c; }
        :global(.dark-theme) .margin-strip.is-pos { background: rgba(5, 150, 105, 0.18); color: #34d399; }
        :global(.dark-theme) .margin-strip.is-neg { background: rgba(220, 38, 38, 0.2); color: #fca5a5; }

        .dist-box {
          border: 1px solid var(--hw-border);
          border-radius: 10px;
          max-height: 210px;
          overflow-y: auto;
          margin-bottom: 14px;
        }
        .dist-note { margin: 0; padding: 16px; text-align: center; font-size: 12.5px; color: var(--hw-steel); }
        .dist-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .dist-table th, .dist-table td { padding: 8px 12px; text-align: left; border-bottom: 1px solid var(--hw-border); }
        .dist-table th { background: var(--hw-bg-light); font-size: 10.5px; text-transform: uppercase; color: var(--hw-steel); position: sticky; top: 0; z-index: 1; }
        .dist-table tbody tr:last-child td { border-bottom: none; }
        .dist-loc { display: block; font-size: 11px; color: var(--hw-steel); }

        .quick-move-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px;
        }
        .quick-move-card h5 { margin: 0 0 10px; font-size: 12.5px; font-weight: 700; color: var(--hw-charcoal); }
        .bx-note { font-size: 12px; color: var(--hw-steel); text-align: right; }

        .w-full { width: 100%; }
        .btn-modal-primary, .btn-modal-danger, .btn-modal-cancel, .btn-qm-in, .btn-qm-out {
          height: 38px;
          padding: 0 16px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 600;
        }
        .btn-modal-primary { background: linear-gradient(135deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%); color: #ffffff; }
        .btn-modal-danger { background: #dc2626; color: #ffffff; }
        .btn-modal-cancel { border: 1px solid var(--hw-border); background: var(--hw-panel-bg); color: var(--hw-charcoal); }
        .btn-qm-in { background: #059669; color: #ffffff; }
        .btn-qm-out { background: var(--rpk-berry); color: #ffffff; }
        .btn-modal-primary:disabled, .btn-modal-danger:disabled, .btn-qm-in:disabled, .btn-qm-out:disabled { opacity: 0.55; cursor: not-allowed; }
      `}</style>
    </div>
  );
};

export default ProductInventoryList;

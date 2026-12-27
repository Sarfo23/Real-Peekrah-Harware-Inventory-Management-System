import React, { useState, useEffect } from 'react';

/**
 * LocationManager Component — Friendly Facilities Workspace
 * Top: Real-time facility inventory search with visual stock preview cards.
 * Below: Left registration form (Shop / Warehouse cards) + Right facility directory lists.
 * Full dark-mode modals for edit and deletion (including transaction purge warning).
 */
const LocationManager = ({ onLocationAdded }) => {
  const [warehouses, setWarehouses] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem('hims_user') || '{}');
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  // Form states
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [locType, setLocType] = useState('SHOP'); // 'SHOP' | 'WAREHOUSE'
  const [formMessage, setFormMessage] = useState(null);
  const [creating, setCreating] = useState(false);

  // Edit modal states
  const [editingFacility, setEditingFacility] = useState(null);
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editType, setEditType] = useState('SHOP');
  const [editMessage, setEditMessage] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  // Custom Delete Confirm Modal
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const refreshSearchResults = async (query, currentWarehouses, currentShops) => {
    const q = query.trim().toLowerCase();
    const allFacs = [
      ...currentWarehouses.map((w) => ({ ...w, type: 'WAREHOUSE' })),
      ...currentShops.map((s) => ({ ...s, type: 'SHOP' }))
    ];
    const matches = allFacs.filter(
      (fac) =>
        fac.name.toLowerCase().includes(q) ||
        (fac.location && fac.location.toLowerCase().includes(q))
    );

    try {
      const updatedMatches = await Promise.all(
        matches.map(async (fac) => {
          const res = await fetch(`/api/warehouses/${fac.id}/inventory`);
          if (res.ok) {
            return { ...fac, inventory: await res.json() };
          }
          return { ...fac, inventory: [] };
        })
      );
      setSearchResults(updatedMatches);
    } catch (err) {
      console.error('Error refreshing search results:', err);
    }
  };

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }
    setSearchLoading(true);
    setHasSearched(true);
    await refreshSearchResults(searchQuery, warehouses, shops);
    setSearchLoading(false);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
  };

  const handleEditClick = (fac, defaultType) => {
    setEditingFacility(fac);
    setEditName(fac.name);
    setEditLocation(fac.location || '');
    setEditType(fac.type || defaultType);
    setEditMessage(null);
  };

  const fetchLocations = async () => {
    setLoading(true);
    setError(null);
    try {
      const [whRes, shopRes] = await Promise.all([
        fetch('/api/warehouses'),
        fetch('/api/shops')
      ]);
      if (!whRes.ok || !shopRes.ok) throw new Error('Failed to load locations');
      const whData = await whRes.json();
      const shopData = await shopRes.json();
      setWarehouses(whData);
      setShops(shopData);

      if (searchQuery.trim() !== '' && hasSearched) {
        refreshSearchResults(searchQuery, whData, shopData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || creating) return;

    setCreating(true);
    setFormMessage(null);
    const endpoint = locType === 'SHOP' ? '/api/shops' : '/api/warehouses';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim()
        })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const successText = `${locType === 'SHOP' ? 'Retail shop' : 'Storage warehouse'} "${name.trim()}" registered.`;
        setFormMessage({ type: 'success', text: successText });
        setName('');
        setLocation('');
        fetchLocations();
        if (onLocationAdded) onLocationAdded(successText);
      } else {
        throw new Error(data.error || 'Failed to create facility');
      }
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editName.trim() || !editingFacility) return;

    setEditLoading(true);
    setEditMessage(null);

    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch(`/api/warehouses/${editingFacility.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName.trim(),
          location: editLocation.trim(),
          type: editType
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const successText = 'Facility updated successfully.';
        setEditMessage({ type: 'success', text: successText });
        fetchLocations();
        if (onLocationAdded) onLocationAdded(successText);
        setTimeout(() => setEditingFacility(null), 850);
      } else {
        throw new Error(data.error || 'Failed to update facility');
      }
    } catch (err) {
      setEditMessage({ type: 'error', text: err.message });
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteFacility = (forcePurge = false) => {
    if (!editingFacility) return;
    if (!forcePurge) {
      setDeleteConfirm({
        title: 'Delete Facility',
        message: `Are you sure you want to permanently delete "${editingFacility.name}"? This action cannot be undone.`,
        confirmLabel: 'Yes, Delete',
        cancelLabel: 'Cancel',
        onConfirm: () => performDelete(false)
      });
    } else {
      setDeleteConfirm({
        title: 'Purge Audit Trail & Delete',
        message: `This will permanently delete "${editingFacility.name}" and ALL of its associated transaction history. This cannot be undone.`,
        confirmLabel: 'Purge & Delete',
        cancelLabel: 'Cancel',
        onConfirm: () => performDelete(true)
      });
    }
  };

  const performDelete = async (forcePurge) => {
    if (!editingFacility) return;
    setEditLoading(true);
    setEditMessage(null);
    setDeleteConfirm(null);

    try {
      const token = localStorage.getItem('hims_token');
      const url = `/api/warehouses/${editingFacility.id}${forcePurge ? '?purgeHistory=true' : ''}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const successText = 'Facility deleted successfully.';
        setEditMessage({ type: 'success', text: successText });
        fetchLocations();
        if (onLocationAdded) onLocationAdded(successText);
        setTimeout(() => setEditingFacility(null), 700);
      } else if (data.code === 'HAS_TRANSACTIONS' || (data.error && data.error.includes('transaction history'))) {
        setEditLoading(false);
        setDeleteConfirm({
          title: 'Transaction History Found',
          message: `"${editingFacility.name}" has historical audit logs. Would you like to permanently remove those logs and delete the facility?`,
          confirmLabel: 'Delete Everything',
          cancelLabel: 'Keep Facility',
          onConfirm: () => handleDeleteFacility(true)
        });
        return;
      } else {
        throw new Error(data.error || 'Failed to delete facility');
      }
    } catch (err) {
      setEditMessage({ type: 'error', text: err.message });
    } finally {
      setEditLoading(false);
    }
  };

  return (
    <div className="fac-workspace">
      {/* Real-Time Facility Inventory Search */}
      <section className="fac-search-card" aria-label="Facility inventory lookup">
        <div className="search-head">
          <span className="head-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <div>
            <h3>Facility Inventory Lookup</h3>
            <p>Search any shop or warehouse by name or address to inspect its live stock list.</p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="search-bar-row">
          <input
            type="text"
            className="fac-search-input"
            placeholder="Search shop or warehouse (e.g. Accra, Tema, Spintex)…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search facilities"
          />
          <button type="submit" className="rpk-btn-plain btn-fac-search" disabled={searchLoading}>
            {searchLoading ? 'Searching…' : 'Search Stock'}
          </button>
          {(hasSearched || searchQuery) && (
            <button type="button" className="rpk-btn-plain btn-fac-clear" onClick={handleClearSearch}>
              Clear
            </button>
          )}
        </form>

        {searchLoading && <p className="state-note">Checking facility inventory…</p>}

        {!searchLoading && hasSearched && searchResults.length === 0 && (
          <p className="state-note">No facilities matched &ldquo;{searchQuery}&rdquo;.</p>
        )}

        {!searchLoading && searchResults.length > 0 && (
          <div className="results-grid">
            {searchResults.map((fac) => (
              <article key={fac.id} className={`result-card ${fac.type === 'SHOP' ? 'is-shop' : 'is-wh'}`}>
                <div className="result-head">
                  <div className="result-title">
                    <strong>{fac.name}</strong>
                    <span>{fac.location || 'No address specified'}</span>
                  </div>
                  <span className={`fac-type-badge ${fac.type === 'SHOP' ? 'is-shop' : 'is-wh'}`}>
                    {fac.type === 'SHOP' ? 'Retail Shop' : 'Warehouse'}
                  </span>
                </div>
                <div className="result-body">
                  {fac.inventory && fac.inventory.length > 0 ? (
                    <table className="mini-inv-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>SKU</th>
                          <th style={{ textAlign: 'right' }}>Qty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fac.inventory.map((item) => (
                          <tr key={item.id}>
                            <td>{item.name}</td>
                            <td><code className="sku-tag">{item.sku}</code></td>
                            <td style={{ textAlign: 'right' }}>
                              <span className={`qty-pill ${item.quantity < 10 ? 'is-low' : 'is-ok'}`}>
                                {item.quantity.toLocaleString()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="empty-inv-note">No active stock in this facility.</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {error && <div className="fac-feedback error" role="alert">{error}</div>}

      {/* Main 2-Column Grid */}
      <div className="fac-grid">
        {/* Left: Register New Facility */}
        <section className="fac-form-card" aria-label="Register facility">
          <div className="card-head">
            <h3>Register New Facility</h3>
            <p>Add a retail sales shop or a central storage warehouse.</p>
          </div>
          <form onSubmit={handleSubmit} className="fac-form">
            {formMessage && (
              <div className={`fac-feedback ${formMessage.type}`} role={formMessage.type === 'error' ? 'alert' : 'status'}>
                {formMessage.text}
              </div>
            )}

            <div className="field-block">
              <label>Facility Type</label>
              <div className="type-cards">
                <button
                  type="button"
                  className={`rpk-btn-plain type-card ${locType === 'SHOP' ? 'is-active' : ''}`}
                  onClick={() => setLocType('SHOP')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <strong>Retail Shop</strong>
                  <span>Customer sales</span>
                </button>
                <button
                  type="button"
                  className={`rpk-btn-plain type-card ${locType === 'WAREHOUSE' ? 'is-active' : ''}`}
                  onClick={() => setLocType('WAREHOUSE')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                  </svg>
                  <strong>Warehouse</strong>
                  <span>Bulk storage</span>
                </button>
              </div>
            </div>

            <div className="field-block">
              <label htmlFor="fac-name">{locType === 'SHOP' ? 'Shop Name' : 'Warehouse Name'}</label>
              <input
                id="fac-name"
                type="text"
                placeholder={locType === 'SHOP' ? 'e.g. Accra Mall Outlet' : 'e.g. Tema Port Depot'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field-block">
              <label htmlFor="fac-addr">Address / Location <span className="opt-tag">(optional)</span></label>
              <input
                id="fac-addr"
                type="text"
                placeholder="e.g. Spintex Road, Accra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <button type="submit" className="rpk-btn-plain btn-fac-submit" disabled={creating || !name.trim()}>
              {creating ? 'Registering…' : `Register ${locType === 'SHOP' ? 'Retail Shop' : 'Warehouse'}`}
            </button>
          </form>
        </section>

        {/* Right: Active Directory */}
        <section className="fac-directory-col" aria-label="Facility directory">
          <div className="dir-card">
            <div className="dir-head">
              <h3>Retail Shops</h3>
              <span className="dir-count">{shops.length}</span>
            </div>
            {loading && shops.length === 0 ? (
              <p className="state-note">Loading shops…</p>
            ) : shops.length === 0 ? (
              <p className="state-note">No retail shops registered yet.</p>
            ) : (
              <ul className="dir-list">
                {shops.map((s) => (
                  <li key={s.id} className="dir-item">
                    <span className="dir-icon is-shop" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    </span>
                    <div className="dir-info">
                      <strong>{s.name}</strong>
                      <span>{s.location || 'No address specified'}</span>
                    </div>
                    {isSuperAdmin && (
                      <button type="button" className="rpk-btn-plain btn-manage" onClick={() => handleEditClick(s, 'SHOP')}>
                        Manage
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="dir-card">
            <div className="dir-head">
              <h3>Storage Warehouses</h3>
              <span className="dir-count">{warehouses.length}</span>
            </div>
            {loading && warehouses.length === 0 ? (
              <p className="state-note">Loading warehouses…</p>
            ) : warehouses.length === 0 ? (
              <p className="state-note">No storage warehouses registered yet.</p>
            ) : (
              <ul className="dir-list">
                {warehouses.map((w) => (
                  <li key={w.id} className="dir-item">
                    <span className="dir-icon is-wh" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 21h18" />
                        <path d="M5 21V7l8-4v18" />
                        <path d="M19 21V11l-6-4" />
                      </svg>
                    </span>
                    <div className="dir-info">
                      <strong>{w.name}</strong>
                      <span>{w.location || 'No address specified'}</span>
                    </div>
                    {isSuperAdmin && (
                      <button type="button" className="rpk-btn-plain btn-manage" onClick={() => handleEditClick(w, 'WAREHOUSE')}>
                        Manage
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Edit Facility Modal */}
      {editingFacility && (
        <div className="fac-modal-overlay" onClick={() => !editLoading && setEditingFacility(null)}>
          <div className="fac-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="fac-edit-title">
            <div className="fac-modal-head">
              <h3 id="fac-edit-title">Manage Facility</h3>
              <button type="button" className="rpk-btn-plain modal-x" onClick={() => setEditingFacility(null)} aria-label="Close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit} className="fac-modal-body">
              {editMessage && (
                <div className={`fac-feedback ${editMessage.type}`}>{editMessage.text}</div>
              )}
              <div className="field-block">
                <label htmlFor="edit-fac-type">Facility Type</label>
                <select id="edit-fac-type" value={editType} onChange={(e) => setEditType(e.target.value)}>
                  <option value="SHOP">Retail Shop</option>
                  <option value="WAREHOUSE">Storage Warehouse</option>
                </select>
              </div>
              <div className="field-block">
                <label htmlFor="edit-fac-name">Facility Name</label>
                <input id="edit-fac-name" type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required />
              </div>
              <div className="field-block">
                <label htmlFor="edit-fac-loc">Address / Location</label>
                <input id="edit-fac-loc" type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} />
              </div>
              <div className="fac-modal-actions">
                {isSuperAdmin && (
                  <button
                    type="button"
                    className="rpk-btn-plain btn-danger"
                    onClick={() => handleDeleteFacility(false)}
                    disabled={editLoading}
                  >
                    Delete
                  </button>
                )}
                <div className="actions-right">
                  <button type="button" className="rpk-btn-plain btn-cancel" onClick={() => setEditingFacility(null)} disabled={editLoading}>
                    Cancel
                  </button>
                  <button type="submit" className="rpk-btn-plain btn-save" disabled={editLoading}>
                    {editLoading ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fac-modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="fac-modal is-danger" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="fac-del-title">
            <div className="fac-modal-head">
              <h3 id="fac-del-title">{deleteConfirm.title}</h3>
              <button type="button" className="rpk-btn-plain modal-x" onClick={() => setDeleteConfirm(null)} aria-label="Close">&times;</button>
            </div>
            <div className="fac-modal-body">
              <p className="confirm-text">{deleteConfirm.message}</p>
              <div className="fac-modal-actions end">
                <button type="button" className="rpk-btn-plain btn-cancel" onClick={() => setDeleteConfirm(null)}>
                  {deleteConfirm.cancelLabel || 'Cancel'}
                </button>
                <button type="button" className="rpk-btn-plain btn-danger" onClick={() => deleteConfirm.onConfirm()}>
                  {deleteConfirm.confirmLabel || 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .fac-workspace { display: flex; flex-direction: column; gap: 20px; width: 100%; min-width: 0; }

        .fac-search-card,
        .fac-form-card,
        .dir-card {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }
        .fac-search-card { padding: 20px 22px; }
        .search-head { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
        .head-icon {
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
        .search-head h3, .card-head h3, .dir-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .search-head p, .card-head p { margin: 2px 0 0; font-size: 12.5px; color: var(--hw-steel); }

        .search-bar-row { display: flex; gap: 10px; flex-wrap: wrap; }
        .fac-search-input {
          flex: 1;
          min-width: 200px;
          height: 42px;
          padding: 0 14px !important;
          border-radius: 10px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
        }
        .btn-fac-search {
          height: 42px;
          padding: 0 18px;
          border-radius: 10px;
          background: var(--rpk-plum);
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
        }
        .btn-fac-search:hover:not(:disabled) { background: var(--rpk-berry); }
        .btn-fac-clear {
          height: 42px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-steel);
          font-size: 13px;
          font-weight: 600;
        }

        .state-note { margin: 14px 0 0; font-size: 13px; color: var(--hw-steel); }
        .results-grid {
          margin-top: 18px;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 14px;
        }
        .result-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          overflow: hidden;
        }
        .result-head {
          padding: 12px 14px;
          background: var(--hw-panel-bg);
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }
        .result-title { display: flex; flex-direction: column; min-width: 0; }
        .result-title strong { font-size: 14px; color: var(--hw-charcoal); }
        .result-title span { font-size: 11.5px; color: var(--hw-steel); }
        .fac-type-badge {
          font-size: 10.5px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 999px;
          white-space: nowrap;
        }
        .fac-type-badge.is-shop { background: var(--rpk-berry-soft); color: var(--rpk-berry); }
        .fac-type-badge.is-wh { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }
        :global(.dark-theme) .fac-type-badge.is-shop { color: #f48cb0; }

        .result-body { padding: 10px 14px; }
        .mini-inv-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .mini-inv-table th { font-size: 10.5px; text-transform: uppercase; color: var(--hw-steel); padding: 6px 0; border-bottom: 1px solid var(--hw-border); }
        .mini-inv-table td { padding: 7px 0; border-bottom: 1px dashed var(--hw-border); color: var(--hw-charcoal); }
        .mini-inv-table tr:last-child td { border-bottom: none; }
        .sku-tag {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 5px;
          background: var(--hw-panel-bg);
          color: var(--rpk-accent-text);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .qty-pill { font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 999px; font-variant-numeric: tabular-nums; }
        .qty-pill.is-ok { background: #ecfdf5; color: #047857; }
        .qty-pill.is-low { background: #fef2f2; color: #b91c1c; }
        :global(.dark-theme) .qty-pill.is-ok { background: rgba(5, 150, 105, 0.2); color: #34d399; }
        :global(.dark-theme) .qty-pill.is-low { background: rgba(220, 38, 38, 0.2); color: #fca5a5; }
        .empty-inv-note { margin: 8px 0; font-size: 12.5px; color: var(--hw-steel); }

        /* 2-Column Main Grid */
        .fac-grid {
          display: grid;
          grid-template-columns: minmax(310px, 410px) minmax(0, 1fr);
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 980px) { .fac-grid { grid-template-columns: 1fr; } }

        .fac-form-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }
        .card-head { padding: 20px 22px; border-bottom: 1px solid var(--hw-border); }
        .fac-form { padding: 20px 22px 22px; display: flex; flex-direction: column; gap: 16px; }

        .field-block { display: flex; flex-direction: column; gap: 6px; }
        .field-block label { font-size: 12px; font-weight: 600; color: var(--hw-steel); }
        .opt-tag { font-weight: 400; opacity: 0.78; }
        .field-block input, .field-block select {
          width: 100%;
          height: 42px;
          padding: 0 12px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-panel-bg) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
          box-sizing: border-box;
        }

        .type-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .type-card {
          padding: 14px 12px;
          border-radius: 11px;
          border: 1.5px solid var(--hw-border);
          background: var(--hw-bg-light);
          color: var(--hw-steel);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          text-align: center;
          transition: all 0.15s ease;
        }
        .type-card strong { font-size: 13px; color: var(--hw-charcoal); }
        .type-card span { font-size: 11px; color: var(--hw-steel); }
        .type-card.is-active {
          border-color: var(--rpk-plum);
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.1);
        }
        :global(.dark-theme) .type-card.is-active {
          border-color: #d94c7a;
          background: rgba(176, 32, 80, 0.16);
          color: #f48cb0;
        }

        .btn-fac-submit {
          height: 44px;
          width: 100%;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 60%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 8px 18px -8px rgba(88, 24, 96, 0.55);
        }
        .btn-fac-submit:disabled { background: var(--hw-border); color: var(--hw-steel); box-shadow: none; cursor: not-allowed; }

        .fac-feedback {
          padding: 10px 12px;
          border-radius: 9px;
          font-size: 12.5px;
          font-weight: 500;
        }
        .fac-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .fac-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        :global(.dark-theme) .fac-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .fac-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        /* Right Directory */
        .fac-directory-col { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
        .dir-card { padding: 18px 20px; }
        .dir-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
        .dir-count {
          font-size: 11.5px;
          font-weight: 700;
          padding: 2px 9px;
          border-radius: 999px;
          background: var(--hw-bg);
          color: var(--hw-steel);
        }
        .dir-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
        .dir-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 13px;
          border-radius: 10px;
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
        }
        .dir-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .dir-icon.is-shop { background: var(--rpk-berry-soft); color: var(--rpk-berry); }
        .dir-icon.is-wh { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }
        :global(.dark-theme) .dir-icon.is-shop { color: #f48cb0; }

        .dir-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
        .dir-info strong { font-size: 13.5px; color: var(--hw-charcoal); }
        .dir-info span { font-size: 12px; color: var(--hw-steel); }

        .btn-manage {
          height: 30px;
          padding: 0 12px;
          border-radius: 7px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          font-size: 12px;
          font-weight: 600;
        }
        .btn-manage:hover { border-color: var(--rpk-plum); color: var(--rpk-accent-text); background: var(--rpk-plum-soft); }

        /* Modals */
        .fac-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(21, 7, 26, 0.55);
          backdrop-filter: blur(5px);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .fac-modal {
          width: 100%;
          max-width: 440px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-top: 3px solid var(--rpk-plum);
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.35);
        }
        .fac-modal.is-danger { border-top-color: #dc2626; }
        .fac-modal-head {
          padding: 16px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .fac-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .modal-x { font-size: 22px; color: var(--hw-steel); line-height: 1; }
        .fac-modal-body { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 14px; }
        .confirm-text { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--hw-steel); }
        .fac-modal-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 6px; flex-wrap: wrap; }
        .fac-modal-actions.end { justify-content: flex-end; }
        .actions-right { display: flex; gap: 8px; }
        .btn-cancel, .btn-save, .btn-danger {
          height: 38px;
          padding: 0 15px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
        }
        .btn-cancel { border: 1px solid var(--hw-border); background: var(--hw-panel-bg); color: var(--hw-charcoal); }
        .btn-save { background: var(--rpk-plum); color: #ffffff; }
        .btn-save:hover:not(:disabled) { background: var(--rpk-berry); }
        .btn-danger { background: #dc2626; color: #ffffff; }
        .btn-danger:disabled, .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
      `}</style>
    </div>
  );
};

export default LocationManager;

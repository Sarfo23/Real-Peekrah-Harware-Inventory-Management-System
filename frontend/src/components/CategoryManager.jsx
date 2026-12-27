import React, { useState, useEffect, useMemo } from 'react';

/**
 * CategoryManager Component — Friendly Two-Column Workspace
 * Left: Add top-level or sub-category form.
 * Right: Searchable category tree with sub-category counts and custom Super Admin delete modal.
 */
const CategoryManager = ({ onCategoryAdded }) => {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [isSubCategory, setIsSubCategory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem('hims_user') || '{}');
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  const fetchCategories = async () => {
    setFetching(true);
    try {
      const response = await fetch('/api/categories');
      if (response.ok) {
        setCategories(await response.json());
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const topLevel = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  const filteredTree = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topLevel
      .map((parent) => {
        const children = categories.filter((sub) => sub.parent_id === parent.id);
        if (!q) return { ...parent, children };
        const parentMatches = parent.name.toLowerCase().includes(q);
        const matchingChildren = children.filter((sub) => sub.name.toLowerCase().includes(q));
        if (parentMatches) return { ...parent, children };
        if (matchingChildren.length > 0) return { ...parent, children: matchingChildren };
        return null;
      })
      .filter(Boolean);
  }, [topLevel, categories, searchQuery]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (isSubCategory && !parentId) {
      setMessage({ type: 'error', text: 'Please select a parent category for this sub-category.' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('hims_token');
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          parentId: isSubCategory ? parentId : null
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const successText = isSubCategory
          ? `Sub-category "${name.trim()}" added successfully.`
          : `Category "${name.trim()}" created successfully.`;
        setMessage({ type: 'success', text: successText });
        setName('');
        if (!isSubCategory) setParentId('');
        fetchCategories();
        if (onCategoryAdded) onCategoryAdded(successText);
      } else {
        throw new Error(data.error || 'Failed to create category');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('hims_token');
      const response = await fetch(`/api/categories/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const successText = `Category "${deleteTarget.name}" deleted.`;
        setMessage({ type: 'success', text: successText });
        setDeleteTarget(null);
        fetchCategories();
        if (onCategoryAdded) onCategoryAdded(successText);
      } else {
        throw new Error(data.error || 'Failed to delete category');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const subCount = categories.length - topLevel.length;

  return (
    <div className="cat-workspace">
      <div className="cat-grid">
        {/* LEFT COLUMN: Create Category Card */}
        <section className="cat-form-card" aria-label="Add category">
          <div className="card-head">
            <span className="head-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                <line x1="12" y1="11" x2="12" y2="17" />
                <line x1="9" y1="14" x2="15" y2="14" />
              </svg>
            </span>
            <div>
              <h3>Add Category</h3>
              <p>Organize hardware items into top-level groups and sub-categories.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="cat-form">
            <div className="field-block">
              <label>Category Level</label>
              <div className="level-segmented" role="group" aria-label="Category level">
                <button
                  type="button"
                  className={`rpk-btn-plain level-btn ${!isSubCategory ? 'is-active' : ''}`}
                  onClick={() => {
                    setIsSubCategory(false);
                    setParentId('');
                  }}
                >
                  Top-Level
                </button>
                <button
                  type="button"
                  className={`rpk-btn-plain level-btn ${isSubCategory ? 'is-active' : ''}`}
                  onClick={() => setIsSubCategory(true)}
                >
                  Sub-Category
                </button>
              </div>
            </div>

            {isSubCategory && (
              <div className="field-block">
                <label htmlFor="cat-parent">Parent Category</label>
                <select
                  id="cat-parent"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  required
                >
                  <option value="">-- Choose parent category --</option>
                  {topLevel.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {topLevel.length === 0 && (
                  <span className="field-hint">Create a top-level category first.</span>
                )}
              </div>
            )}

            <div className="field-block">
              <label htmlFor="cat-name">{isSubCategory ? 'Sub-Category Name' : 'Category Name'}</label>
              <input
                id="cat-name"
                type="text"
                placeholder={isSubCategory ? 'e.g. Hex Bolts M12' : 'e.g. Fasteners, Plumbing…'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {message && (
              <div className={`cat-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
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

            <button
              type="submit"
              disabled={loading || !name.trim() || (isSubCategory && !parentId)}
              className="rpk-btn-plain btn-add-cat"
            >
              {loading ? 'Saving…' : isSubCategory ? 'Add Sub-Category' : 'Add Category'}
            </button>
          </form>
        </section>

        {/* RIGHT COLUMN: Searchable Category Tree */}
        <section className="cat-tree-card" aria-label="Category hierarchy">
          <div className="tree-head">
            <div className="tree-head-top">
              <div>
                <h3>Category Tree</h3>
                <p>
                  {topLevel.length} top-level &bull; {subCount} sub-categor{subCount === 1 ? 'y' : 'ies'}
                </p>
              </div>
            </div>

            <div className="tree-search-wrap">
              <svg className="tree-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter categories…"
                aria-label="Filter categories"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="rpk-btn-plain search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                >
                  &times;
                </button>
              )}
            </div>
          </div>

          <div className="tree-body">
            {fetching && categories.length === 0 ? (
              <p className="empty-state">Loading categories…</p>
            ) : filteredTree.length === 0 ? (
              <p className="empty-state">
                {searchQuery ? `No categories matching "${searchQuery}".` : 'No categories added yet. Create your first group on the left.'}
              </p>
            ) : (
              <div className="tree-groups">
                {filteredTree.map((parent) => (
                  <article key={parent.id} className="tree-group-card">
                    <div className="parent-row">
                      <div className="parent-left">
                        <span className="folder-badge" aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                          </svg>
                        </span>
                        <strong>{parent.name}</strong>
                        <span className="child-count">
                          {parent.children.length} sub
                        </span>
                      </div>
                      <div className="parent-actions">
                        <button
                          type="button"
                          className="rpk-btn-plain btn-quick-sub"
                          onClick={() => {
                            setIsSubCategory(true);
                            setParentId(String(parent.id));
                          }}
                          title={`Add sub-category inside ${parent.name}`}
                        >
                          + Sub
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            className="rpk-btn-plain btn-icon-del"
                            onClick={() => setDeleteTarget({ id: parent.id, name: parent.name, isParent: true, count: parent.children.length })}
                            aria-label={`Delete ${parent.name}`}
                            title="Delete category"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6M14 11v6" />
                              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>

                    {parent.children.length > 0 && (
                      <div className="sub-chips">
                        {parent.children.map((sub) => (
                          <span key={sub.id} className="sub-chip">
                            <span>{sub.name}</span>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                className="rpk-btn-plain chip-del"
                                onClick={() => setDeleteTarget({ id: sub.id, name: sub.name, isParent: false, count: 0 })}
                                aria-label={`Delete sub-category ${sub.name}`}
                                title="Delete sub-category"
                              >
                                &times;
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="cat-modal-overlay" onClick={() => !deleting && setDeleteTarget(null)}>
          <div className="cat-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="cat-del-title">
            <div className="cat-modal-head">
              <h3 id="cat-del-title">Delete Category</h3>
              <button type="button" className="rpk-btn-plain modal-x" onClick={() => setDeleteTarget(null)} disabled={deleting} aria-label="Close">&times;</button>
            </div>
            <div className="cat-modal-body">
              <p>
                Permanently delete <strong>&ldquo;{deleteTarget.name}&rdquo;</strong>?
                Any products assigned to it will become unassigned.
              </p>
              {deleteTarget.isParent && deleteTarget.count > 0 && (
                <p className="cat-modal-warn">
                  This category currently contains {deleteTarget.count} sub-categor{deleteTarget.count === 1 ? 'y' : 'ies'}.
                </p>
              )}
            </div>
            <div className="cat-modal-foot">
              <button type="button" className="rpk-btn-plain btn-modal-cancel" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Cancel
              </button>
              <button type="button" className="rpk-btn-plain btn-modal-danger" onClick={confirmDeleteCategory} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .cat-workspace { width: 100%; min-width: 0; }
        .cat-grid {
          display: grid;
          grid-template-columns: minmax(300px, 390px) minmax(0, 1fr);
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 980px) {
          .cat-grid { grid-template-columns: 1fr; }
        }

        .cat-form-card,
        .cat-tree-card {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }
        .cat-form-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        .card-head,
        .tree-head {
          padding: 20px 22px;
          border-bottom: 1px solid var(--hw-border);
        }
        .card-head {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }
        .head-icon {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .card-head h3,
        .tree-head h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }
        .card-head p,
        .tree-head p {
          margin: 3px 0 0;
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .cat-form {
          padding: 20px 22px 22px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .field-block { display: flex; flex-direction: column; gap: 6px; }
        .field-block label { font-size: 12px; font-weight: 600; color: var(--hw-steel); }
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
        .field-hint { font-size: 12px; color: var(--hw-steel); }

        .level-segmented {
          display: grid;
          grid-template-columns: 1fr 1fr;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg);
          border: 1px solid var(--hw-border);
          gap: 4px;
        }
        .level-btn {
          height: 34px;
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
        }
        .level-btn.is-active {
          background: var(--hw-panel-bg);
          color: var(--rpk-accent-text);
          box-shadow: 0 1px 4px rgba(33, 7, 38, 0.1);
        }

        .cat-feedback {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 9px;
          font-size: 12.5px;
          font-weight: 500;
        }
        .cat-feedback svg { flex-shrink: 0; margin-top: 1px; }
        .cat-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .cat-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        :global(.dark-theme) .cat-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .cat-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        .btn-add-cat {
          height: 44px;
          width: 100%;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 60%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 8px 18px -8px rgba(88, 24, 96, 0.55);
        }
        .btn-add-cat:disabled {
          background: var(--hw-border);
          color: var(--hw-steel);
          box-shadow: none;
          cursor: not-allowed;
        }

        /* Tree Panel */
        .tree-head { display: flex; flex-direction: column; gap: 14px; }
        .tree-search-wrap { position: relative; display: flex; align-items: center; }
        .tree-search-icon { position: absolute; left: 13px; color: var(--hw-steel); pointer-events: none; }
        .tree-search-wrap input {
          width: 100%;
          height: 40px;
          padding: 0 36px 0 38px !important;
          border-radius: 10px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 13.5px !important;
          box-sizing: border-box;
        }
        .search-clear {
          position: absolute;
          right: 10px;
          font-size: 18px;
          color: var(--hw-steel);
          width: 24px;
          height: 24px;
        }

        .tree-body { padding: 18px 22px 22px; max-height: 580px; overflow-y: auto; }
        .empty-state { margin: 0; padding: 36px 16px; text-align: center; color: var(--hw-steel); font-size: 13.5px; }

        .tree-groups { display: flex; flex-direction: column; gap: 12px; }
        .tree-group-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .parent-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .parent-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .folder-badge {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .parent-left strong { font-size: 14.5px; color: var(--hw-charcoal); }
        .child-count {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          color: var(--hw-steel);
        }
        .parent-actions { display: flex; align-items: center; gap: 6px; }
        .btn-quick-sub {
          height: 28px;
          padding: 0 10px;
          border-radius: 7px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          font-size: 11.5px;
          font-weight: 600;
        }
        .btn-quick-sub:hover { background: var(--rpk-berry-soft); color: var(--rpk-berry); }
        .btn-icon-del {
          width: 28px;
          height: 28px;
          border-radius: 7px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--hw-steel);
        }
        .btn-icon-del:hover { background: #fef2f2; color: #dc2626; }
        :global(.dark-theme) .btn-icon-del:hover { background: rgba(220, 38, 38, 0.2); color: #fca5a5; }

        .sub-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          padding-top: 10px;
          border-top: 1px dashed var(--hw-border);
        }
        .sub-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 10px;
          border-radius: 999px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          font-size: 12.5px;
          color: var(--hw-charcoal);
          font-weight: 500;
        }
        .chip-del {
          font-size: 15px;
          line-height: 1;
          color: var(--hw-steel);
          padding: 0 2px;
        }
        .chip-del:hover { color: #dc2626; }

        /* Modal */
        .cat-modal-overlay {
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
        .cat-modal {
          width: 100%;
          max-width: 420px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-top: 3px solid #dc2626;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.35);
        }
        .cat-modal-head {
          padding: 16px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .cat-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .modal-x { font-size: 22px; color: var(--hw-steel); line-height: 1; }
        .cat-modal-body { padding: 18px 20px; font-size: 13.5px; line-height: 1.5; color: var(--hw-steel); }
        .cat-modal-body p { margin: 0; }
        .cat-modal-warn { margin-top: 10px !important; color: #b91c1c; font-weight: 500; }
        :global(.dark-theme) .cat-modal-warn { color: #fca5a5; }
        .cat-modal-foot {
          padding: 14px 20px;
          border-top: 1px solid var(--hw-border);
          background: var(--hw-bg-light);
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }
        .btn-modal-cancel {
          height: 38px;
          padding: 0 16px;
          border-radius: 8px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          font-size: 13px;
          font-weight: 600;
        }
        .btn-modal-danger {
          height: 38px;
          padding: 0 16px;
          border-radius: 8px;
          background: #dc2626;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
        }
        .btn-modal-danger:disabled { opacity: 0.6; cursor: not-allowed; }
      `}</style>
    </div>
  );
};

export default CategoryManager;

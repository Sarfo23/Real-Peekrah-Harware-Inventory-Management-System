import React, { useState } from 'react';

const ManualIcon = ({ name, size = 16 }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  };
  switch (name) {
    case 'book':
      return <svg {...props}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>;
    case 'home':
      return <svg {...props}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>;
    case 'sales':
      return <svg {...props}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>;
    case 'swap':
      return <svg {...props}><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>;
    case 'plus':
      return <svg {...props}><rect x="3" y="3" width="18" height="18" rx="3" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>;
    case 'truck':
      return <svg {...props}><rect x="1" y="3" width="15" height="13" rx="1" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></svg>;
    case 'folder':
      return <svg {...props}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>;
    case 'upload':
      return <svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>;
    case 'shield':
      return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
    case 'wifi':
      return <svg {...props}><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>;
    case 'search':
      return <svg {...props}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>;
    default:
      return null;
  }
};

/**
 * SystemManual Component — Updated Real Peekrah HIMS User Guide
 * Reflects the redesigned login portal, three-dash dropdown navigation menu, dashboard,
 * POS-style Sales Terminal, Stock Movements, Asset Registration, Transfers,
 * Catalog Registry, Categories, Facilities, Bulk Import, Users & Access, and Offline Sync.
 */
const SystemManual = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const sections = [
    {
      id: 'overview',
      title: 'Workspace Overview',
      icon: 'home',
      tags: 'login portal menu dropdown navigation dark mode dashboard query alerts kpi pdf report',
      content: (
        <div className="rpk-man-content">
          <h3>Real Peekrah HIMS Workspace</h3>
          <p>
            Sign in through the split-screen Real Peekrah staff gateway using your assigned username and password.
            Once signed in, every workflow is organized by role inside the three-dash dropdown menu at the top-left of the header, giving all screens full width on desktop, tablet, and phone.
          </p>

          <div className="rpk-man-diagram">
            <h4>How Stock Moves Through HIMS</h4>
            <div className="rpk-man-flow-wrap">
              <svg viewBox="0 0 760 150" className="rpk-man-flow-svg" role="img" aria-label="Storage warehouse transfers to retail shops, which sell to clients">
                <defs>
                  <marker id="rpk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#b02050" />
                  </marker>
                </defs>
                <rect x="20" y="34" width="180" height="82" rx="10" className="rpk-man-node plum" />
                <text x="110" y="69" className="rpk-man-node-t">WAREHOUSES</text>
                <text x="110" y="90" className="rpk-man-node-s">Restock (IN) &amp; Storage</text>

                <line x1="205" y1="75" x2="282" y2="75" className="rpk-man-flow-line" markerEnd="url(#rpk-arrow)" />
                <text x="244" y="63" className="rpk-man-flow-lbl">Transfer</text>

                <rect x="290" y="34" width="180" height="82" rx="10" className="rpk-man-node berry" />
                <text x="380" y="69" className="rpk-man-node-t">RETAIL SHOPS</text>
                <text x="380" y="90" className="rpk-man-node-s">POS Sales Terminal</text>

                <line x1="475" y1="75" x2="552" y2="75" className="rpk-man-flow-line" markerEnd="url(#rpk-arrow)" />
                <text x="514" y="63" className="rpk-man-flow-lbl">Sale</text>

                <rect x="560" y="34" width="180" height="82" rx="10" className="rpk-man-node green" />
                <text x="650" y="69" className="rpk-man-node-t">CUSTOMERS</text>
                <text x="650" y="90" className="rpk-man-node-s">Revenue &amp; Audit Log</text>
              </svg>
            </div>
          </div>

          <h4>Dashboard &amp; Topbar Utilities</h4>
          <div className="rpk-man-ref-grid">
            <div className="rpk-man-ref-card">
              <span className="rpk-man-pill plum">KPI Row</span>
              <p>Tracks Opening Stock (00:00), Today&apos;s Inbound, Today&apos;s Outbound, and Live Closing Stock in one glance.</p>
            </div>
            <div className="rpk-man-ref-card">
              <span className="rpk-man-pill berry">Sales Analytics</span>
              <p>Filter revenue, cost, net profit, and shop breakdowns by Day, Month, or Year, and export a printable PDF Executive Report.</p>
            </div>
            <div className="rpk-man-ref-card">
              <span className="rpk-man-pill green">Operations Ledger</span>
              <p>Switch seamlessly between Transaction Ledger, Daily Shop Sales, and Warehouse Throughput with CSV exports.</p>
            </div>
            <div className="rpk-man-ref-card">
              <span className="rpk-man-pill slate">Topbar Tools</span>
              <p>Use Query Inventory for instant SKU lookups, the notification bell for low-stock alerts (click Restock to jump straight in), and the sun/moon icon for dark mode.</p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'sales',
      title: 'Sales Terminal',
      icon: 'sales',
      tags: 'sales pos shop stock competitor item receipt discount profit steppers boxes pieces',
      content: (
        <div className="rpk-man-content">
          <h3>Friendly POS Sales Terminal</h3>
          <p>
            Open <strong>Sales Terminal</strong> from the three-dash navigation menu or dashboard quick actions. The workspace places a
            searchable product catalog on the left beside a live checkout receipt on the right.
          </p>
          <ol className="man-steps">
            <li><strong>Choose a Shop:</strong> Click a shop pill at the top (or select from the dropdown when you have more than 4 shops).</li>
            <li><strong>Pick the Source Mode:</strong> Stay on <strong>Shop Stock</strong> to sell local inventory, or switch to <strong>Competitor Item</strong> for externally sourced orders that do not deduct local stock.</li>
            <li><strong>Tap a Product Card:</strong> Search by product name or SKU, check the live stock pill, and tap a card to load it into the receipt.</li>
            <li><strong>Adjust Units &amp; Discount:</strong> Toggle <strong>Pieces (PCS)</strong> or <strong>Boxes (BX)</strong>, use the <code>−</code> / <code>+</code> steppers or quick chips (<code>+5</code>, <code>+10</code>, <code>Max</code>), and add an optional <code>GH₵</code> discount.</li>
            <li><strong>Complete Sale:</strong> Review <strong>Total to Collect</strong> and <strong>Estimated Profit</strong>, then click <strong>Complete Sale</strong>.</li>
          </ol>
          <div className="man-note info">
            Competitor-sourced orders require a custom item name, competitor cost price, and customer selling price. Profit is calculated automatically without touching local warehouse quantities.
          </div>
        </div>
      )
    },
    {
      id: 'movements',
      title: 'Stock Movements',
      icon: 'swap',
      tags: 'stock movement restock in dispatch out projected balance warehouse filters',
      content: (
        <div className="rpk-man-content">
          <h3>Logging Restocks &amp; Dispatches</h3>
          <p>
            Navigate to <strong>Stock Movements</strong> (under Workspace) or the <strong>Log Movement</strong> tab in
            <strong>Warehouse Operations</strong>.
          </p>
          <ol className="man-steps">
            <li><strong>Select the Warehouse &amp; Direction:</strong> Choose your warehouse pill at the top, then switch cleanly between <strong>Restock (IN)</strong> (green) and <strong>Dispatch (OUT)</strong> (berry).</li>
            <li><strong>Filter &amp; Pick an Asset:</strong> Use <strong>All</strong>, <strong>Low</strong>, or <strong>Out</strong> filter pills and search to find the item you need, then tap its card.</li>
            <li><strong>Set Quantity &amp; Verify Balance:</strong> Enter pieces or boxes using the steppers and quick-add chips. Check the live <strong>Projected Balance</strong> card before confirming.</li>
          </ol>
          <div className="man-note warn">
            Outbound (<strong>OUT</strong>) dispatches are blocked whenever the entered quantity exceeds the stock currently available at that specific warehouse.
          </div>
        </div>
      )
    },
    {
      id: 'register',
      title: 'Asset Registration',
      icon: 'plus',
      tags: 'register asset new product sku pcs bx pricing margin opening stock catalog preview',
      content: (
        <div className="rpk-man-content">
          <h3>Registering a New Hardware Asset</h3>
          <p>
            Open <strong>Register Asset</strong> from the three-dash navigation menu or tab strip. The guided 3-step form pairs with a
            <strong>Live Catalog Preview</strong> and <strong>Unit Economics</strong> panel on the right.
          </p>
          <ol className="man-steps">
            <li><strong>Item Details:</strong> Enter the product name, pick <strong>PCS</strong> or <strong>BX</strong>, adjust the low-stock alert limit, and choose a category.</li>
            <li><strong>Unit Pricing:</strong> Enter <code>GH₵</code> cost and selling prices to preview live unit profit and margin %. A warning appears automatically if selling price is below cost.</li>
            <li><strong>Initial Stock Allocation (Optional):</strong> Flip the toggle switch to assign opening stock to a warehouse immediately.</li>
            <li><strong>Review &amp; Register:</strong> Confirm the readiness checklist is green and click <strong>Register Hardware Product</strong>.</li>
          </ol>
        </div>
      )
    },
    {
      id: 'transfers',
      title: 'Stock Transfers',
      icon: 'truck',
      tags: 'stock transfer route swap warehouse shop dual ended balance',
      content: (
        <div className="rpk-man-content">
          <h3>Moving Stock Between Locations</h3>
          <p>
            Use <strong>Stock Transfers</strong> whenever moving items between warehouses and shops instead of logging separate OUT and IN entries.
          </p>
          <ol className="man-steps">
            <li><strong>Build the Route:</strong> Pick <strong>From (Source)</strong> and <strong>To (Destination)</strong> in the top bar. Click the center swap button (<code>⇄</code>) anytime to reverse direction.</li>
            <li><strong>Choose an Asset:</strong> Search or filter cards and tap the item to transfer.</li>
            <li><strong>Check Both Balances:</strong> The route card shows live before → after counts on <strong>both</strong> the source and destination simultaneously.</li>
            <li><strong>Initiate Transfer:</strong> Set pieces or boxes and click <strong>Initiate Transfer</strong>. Both locations update atomically in one transaction.</li>
          </ol>
        </div>
      )
    },
    {
      id: 'categories',
      title: 'Categories & Facilities',
      icon: 'folder',
      tags: 'categories sub category tree facilities retail shop warehouse search delete catalog',
      content: (
        <div className="rpk-man-content">
          <h3>Categories, Facilities &amp; Catalog</h3>
          <div className="two-col-notes">
            <div className="note-card">
              <h5>Categories</h5>
              <p>
                Toggle between <strong>Top-Level</strong> and <strong>Sub-Category</strong> to organize hardware cleanly.
                Use the searchable Category Tree to filter groups, click <strong>+ Sub</strong> for quick nesting, or remove categories (Super Admin only) via confirmation modal.
              </p>
            </div>
            <div className="note-card">
              <h5>Facilities</h5>
              <p>
                Use <strong>Facility Inventory Lookup</strong> to inspect live stock at any shop or warehouse. Register new locations using the Retail Shop or Warehouse cards, and edit or delete facilities (Super Admin) with built-in transaction purge safeguards.
              </p>
            </div>
          </div>
          <p className="mt-sm">
            Admins can also open the <strong>Catalog Registry</strong> (from the navigation menu or the <strong>Catalog</strong> tab) to filter by stock health (All, Healthy, Low, Out), export CSVs, edit pricing and log quick stock adjustments in the split Manage modal, or retire products via the 2-step Decommission modal.
          </p>
        </div>
      )
    },
    {
      id: 'bulk',
      title: 'Bulk Import',
      icon: 'upload',
      tags: 'bulk import excel csv drag drop template validation batch',
      content: (
        <div className="rpk-man-content">
          <h3>Bulk Spreadsheet Import</h3>
          <p>
            Switch between <strong>Products Catalog</strong> and <strong>Stock Movements</strong> in the top segmented bar to upload batches from Excel (<code>.xlsx</code>, <code>.xls</code>) or <code>.csv</code> files.
          </p>
          <ol className="man-steps">
            <li>Click <strong>Download CSV Template</strong> to get the expected column headers.</li>
            <li>Fill out your rows, then drag and drop the spreadsheet into the upload zone (or click to browse).</li>
            <li>Fix any pre-validation errors highlighted in the issue list, review the preview table, and click <strong>Confirm &amp; Import</strong>.</li>
          </ol>
          <div className="man-note info">
            Bulk imports are transactional—if an error occurs during processing, the batch rolls back cleanly so your inventory stays consistent.
          </div>
        </div>
      )
    },
    {
      id: 'roles',
      title: 'Users & Access',
      icon: 'shield',
      tags: 'users access roles super admin admin operator credentials footprints audit',
      content: (
        <div className="rpk-man-content">
          <h3>Roles, Permissions &amp; Audit Footprints</h3>
          <p>
            Available to <strong>Super Admins</strong> under <strong>Users &amp; Access</strong>, with three focused tabs:
          </p>
          <div className="ref-grid">
            <div className="ref-card">
              <span className="ref-pill berry">Super Admin</span>
              <p>Full system access including managing user accounts, assigning roles/sections, deleting categories/facilities, and reviewing audit footprints.</p>
            </div>
            <div className="ref-card">
              <span className="ref-pill plum">Admin</span>
              <p>Access to the dashboard, analytics, sales, movements, transfers, catalog, categories, facilities, and bulk import tools.</p>
            </div>
            <div className="ref-card">
              <span className="ref-pill slate">User (Operator)</span>
              <p>Scoped strictly to the <strong>Warehouse</strong> and/or <strong>Sales Terminal</strong> modules enabled on their account.</p>
            </div>
            <div className="ref-card">
              <span className="ref-pill green">My Credentials</span>
              <p>Super Admins can update their own display name, username, and password anytime from the <strong>My Credentials</strong> tab.</p>
            </div>
          </div>
          <p className="mt-sm">
            Every sign-in, stock action, catalog change, and permission update is recorded inside the searchable <strong>Audit Footprints</strong> tab.
          </p>
        </div>
      )
    },
    {
      id: 'offline',
      title: 'Offline Continuity',
      icon: 'wifi',
      tags: 'offline sync queue connection lost automatic recovery',
      content: (
        <div className="rpk-man-content">
          <h3>Offline-Resilient Synchronization</h3>
          <p>
            If your internet connection drops while using the Sales Terminal, Stock Movements, or Stock Transfers, HIMS keeps operations moving without losing records.
          </p>
          <div className="two-col-notes">
            <div className="note-card">
              <h5>Local Queueing</h5>
              <p>An amber <strong>Offline Mode</strong> banner appears and completed transactions are stored safely in browser storage with their pending count shown.</p>
            </div>
            <div className="note-card">
              <h5>Automatic Sync</h5>
              <p>Once connectivity returns, a green <strong>Syncing</strong> banner runs in the background, sends queued transactions, and refreshes live stock balances.</p>
            </div>
          </div>
        </div>
      )
    }
  ];

  const filteredSections = sections.filter((sec) => {
    const q = searchQuery.trim().toLowerCase();
    return !q || sec.title.toLowerCase().includes(q) || sec.tags.toLowerCase().includes(q);
  });

  const activeData = sections.find((s) => s.id === activeSection) || sections[0];

  return (
    <div className="man-overlay" onClick={onClose}>
      <div className="man-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="man-title">
        <header className="man-header">
          <div className="man-brand">
            <span className="man-logo-badge" aria-hidden="true">
              <ManualIcon name="book" size={18} />
            </span>
            <div>
              <h2 id="man-title">HIMS User Manual</h2>
              <p>Real Peekrah Operations &amp; Quick Reference Guide</p>
            </div>
          </div>
          <button type="button" className="rpk-btn-plain man-close" onClick={onClose} aria-label="Close user manual">
            &times;
          </button>
        </header>

        <div className="man-split">
          <aside className="man-sidebar" aria-label="Manual topics">
            <div className="man-search">
              <span className="man-search-icon" aria-hidden="true">
                <ManualIcon name="search" size={14} />
              </span>
              <input
                type="text"
                placeholder="Search guide topics…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search user manual"
              />
            </div>

            <ul className="man-nav">
              {filteredSections.map((sec) => (
                <li key={sec.id}>
                  <button
                    type="button"
                    className={`rpk-btn-plain man-nav-btn ${activeSection === sec.id ? 'is-active' : ''}`}
                    onClick={() => setActiveSection(sec.id)}
                  >
                    <ManualIcon name={sec.icon} size={15} />
                    <span>{sec.title}</span>
                  </button>
                </li>
              ))}
              {filteredSections.length === 0 && (
                <li className="man-empty">No topics match &ldquo;{searchQuery}&rdquo;.</li>
              )}
            </ul>
          </aside>

          <div className="man-viewport">{activeData.content}</div>
        </div>
      </div>

      <style jsx global>{`
        .rpk-man-content h3 { margin: 0 0 10px; font-size: 20px; font-weight: 700; color: var(--rpk-accent-text, #581860); letter-spacing: -0.02em; }
        .rpk-man-content h4 { margin: 22px 0 10px; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--hw-charcoal); }
        .rpk-man-content p { margin: 0 0 14px; font-size: 13.5px; line-height: 1.6; color: var(--hw-steel); }
        .rpk-man-content code {
          background: var(--rpk-plum-soft, #f5eef7);
          color: var(--rpk-accent-text, #581860);
          padding: 1px 6px;
          border-radius: 5px;
          font-size: 12px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .rpk-man-content .mt-sm { margin-top: 14px !important; }
        .rpk-man-diagram {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 18px;
          margin: 18px 0;
        }
        .rpk-man-diagram h4 { margin-top: 0; }
        .rpk-man-flow-wrap { overflow-x: auto; }
        .rpk-man-flow-svg { width: 100%; min-width: 520px; height: auto; display: block; }
        .rpk-man-node { fill: var(--hw-panel-bg, #ffffff); stroke-width: 2; }
        .rpk-man-node.plum { stroke: #581860; }
        .rpk-man-node.berry { stroke: #b02050; }
        .rpk-man-node.green { stroke: #059669; }
        .dark-theme .rpk-man-node.plum { stroke: #b975c7; }
        .dark-theme .rpk-man-node.berry { stroke: #f08cb0; }
        .dark-theme .rpk-man-node.green { stroke: #34d399; }
        .rpk-man-node-t { font-size: 13px; font-weight: 700; fill: var(--hw-charcoal, #0f172a); text-anchor: middle; font-family: inherit; }
        .rpk-man-node-s { font-size: 11px; fill: var(--hw-steel, #475569); text-anchor: middle; font-family: inherit; }
        .rpk-man-flow-line { stroke: #b02050; stroke-width: 2; stroke-dasharray: 5 4; }
        .rpk-man-flow-lbl { font-size: 11px; font-weight: 700; fill: #b02050; text-anchor: middle; font-family: inherit; }
        .dark-theme .rpk-man-flow-lbl { fill: #f48cb0; }
        .rpk-man-ref-grid, .rpk-man-content .ref-grid, .rpk-man-content .two-col-notes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
        @media (max-width: 600px) { .rpk-man-ref-grid, .rpk-man-content .ref-grid, .rpk-man-content .two-col-notes { grid-template-columns: 1fr; } }
        .rpk-man-ref-card, .rpk-man-content .ref-card, .rpk-man-content .note-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 10px;
          padding: 14px;
        }
        .rpk-man-ref-card p, .rpk-man-content .ref-card p, .rpk-man-content .note-card p { margin: 8px 0 0 !important; font-size: 12.5px !important; line-height: 1.5 !important; }
        .rpk-man-content .note-card h5 { margin: 0; font-size: 13.5px; font-weight: 700; color: var(--hw-charcoal); }
        .rpk-man-pill, .rpk-man-content .ref-pill {
          display: inline-block;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 9px;
          border-radius: 999px;
          color: #ffffff;
        }
        .rpk-man-pill.plum, .rpk-man-content .ref-pill.plum { background: #581860; }
        .rpk-man-pill.berry, .rpk-man-content .ref-pill.berry { background: #b02050; }
        .rpk-man-pill.green, .rpk-man-content .ref-pill.green { background: #059669; }
        .rpk-man-pill.slate, .rpk-man-content .ref-pill.slate { background: #475569; }
        .rpk-man-content .man-steps { margin: 14px 0; padding-left: 20px; display: flex; flex-direction: column; gap: 9px; font-size: 13.5px; line-height: 1.55; color: var(--hw-steel); }
        .rpk-man-content .man-steps strong { color: var(--hw-charcoal); }
        .rpk-man-content .man-note {
          margin-top: 16px;
          padding: 12px 15px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.5;
          border-left: 3px solid;
        }
        .rpk-man-content .man-note.info { background: var(--rpk-plum-soft); border-color: var(--rpk-plum); color: var(--hw-charcoal); }
        .rpk-man-content .man-note.warn { background: #fef2f2; border-color: #dc2626; color: #991b1b; }
        .dark-theme .rpk-man-content .man-note.warn { background: rgba(220, 38, 38, 0.16); color: #fecaca; }
      `}</style>
      <style jsx>{`
        .man-overlay {
          position: fixed;
          inset: 0;
          background: rgba(21, 7, 26, 0.6);
          backdrop-filter: blur(6px);
          z-index: 9000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
        }
        .man-modal {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          width: 100%;
          max-width: 1080px;
          height: min(84vh, 760px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 28px 60px -16px rgba(15, 3, 20, 0.45);
        }
        .man-header {
          background: linear-gradient(125deg, #210726 0%, #4b1455 70%, #7d1b4b 100%);
          padding: 16px 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        .man-brand { display: flex; align-items: center; gap: 12px; }
        .man-logo-badge {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #f9d0df;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .man-header h2 { margin: 0; font-size: 16px; font-weight: 700; color: #ffffff; }
        .man-header p { margin: 2px 0 0; font-size: 12px; color: #dec8e4; }
        .man-close {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          color: #f2e4f6;
          font-size: 24px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .man-close:hover { background: rgba(255, 255, 255, 0.14); color: #ffffff; }

        .man-split {
          display: grid;
          grid-template-columns: 260px minmax(0, 1fr);
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .man-sidebar {
          background: var(--hw-bg-light);
          border-right: 1px solid var(--hw-border);
          display: flex;
          flex-direction: column;
          min-height: 0;
          overflow-y: auto;
        }
        .man-search {
          position: relative;
          padding: 14px;
          border-bottom: 1px solid var(--hw-border);
        }
        .man-search-icon {
          position: absolute;
          left: 25px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--hw-steel);
          pointer-events: none;
          display: inline-flex;
        }
        .man-search input {
          width: 100%;
          height: 36px;
          padding: 0 10px 0 32px !important;
          border-radius: 8px !important;
          border: 1px solid var(--hw-border) !important;
          background: var(--hw-panel-bg) !important;
          color: var(--hw-charcoal) !important;
          font-size: 12.5px !important;
          box-sizing: border-box;
        }
        .man-nav { list-style: none; padding: 10px; margin: 0; display: flex; flex-direction: column; gap: 3px; }
        .man-nav-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          color: var(--hw-steel);
          text-align: left;
          white-space: nowrap;
        }
        .man-nav-btn:hover { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }
        .man-nav-btn.is-active {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          font-weight: 700;
        }
        .man-empty { padding: 16px 12px; font-size: 12.5px; color: var(--hw-steel); text-align: center; }

        .man-viewport { padding: 26px 30px; overflow-y: auto; min-height: 0; text-align: left; }
        .man-block h3 { margin: 0 0 10px; font-size: 20px; font-weight: 700; color: var(--rpk-accent-text); letter-spacing: -0.02em; }
        .man-block h4 { margin: 22px 0 10px; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--hw-charcoal); }
        .man-block p { margin: 0 0 14px; font-size: 13.5px; line-height: 1.6; color: var(--hw-steel); }
        .mt-sm { margin-top: 14px !important; }

        .man-diagram {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 18px;
          margin: 18px 0;
        }
        .man-diagram h4 { margin-top: 0; }
        .flow-wrap { overflow-x: auto; }
        .flow-svg { width: 100%; min-width: 520px; height: auto; display: block; }
        .node-box { fill: var(--hw-panel-bg); stroke-width: 2; }
        .node-box.plum { stroke: #581860; }
        .node-box.berry { stroke: #b02050; }
        .node-box.green { stroke: #059669; }
        :global(.dark-theme) .node-box.plum { stroke: #b975c7; }
        :global(.dark-theme) .node-box.berry { stroke: #f08cb0; }
        :global(.dark-theme) .node-box.green { stroke: #34d399; }
        .node-t { font-size: 13px; font-weight: 700; fill: var(--hw-charcoal); text-anchor: middle; font-family: inherit; }
        .node-s { font-size: 11px; fill: var(--hw-steel); text-anchor: middle; font-family: inherit; }
        .flow-line { stroke: #b02050; stroke-width: 2; stroke-dasharray: 5 4; }
        .flow-lbl { font-size: 11px; font-weight: 700; fill: #b02050; text-anchor: middle; font-family: inherit; }
        :global(.dark-theme) .flow-lbl { fill: #f48cb0; }

        .ref-grid, .two-col-notes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
        @media (max-width: 600px) { .ref-grid, .two-col-notes { grid-template-columns: 1fr; } }

        .ref-card, .note-card {
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
          border-radius: 10px;
          padding: 14px;
        }
        .ref-card p, .note-card p { margin: 8px 0 0 !important; font-size: 12.5px !important; line-height: 1.5 !important; }
        .note-card h5 { margin: 0; font-size: 13.5px; font-weight: 700; color: var(--hw-charcoal); }
        .ref-pill {
          display: inline-block;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          color: #ffffff;
        }
        .ref-pill.plum { background: #581860; }
        .ref-pill.berry { background: #b02050; }
        .ref-pill.green { background: #059669; }
        .ref-pill.slate { background: #475569; }

        .man-steps { margin: 14px 0; padding-left: 20px; display: flex; flex-direction: column; gap: 9px; font-size: 13.5px; line-height: 1.55; color: var(--hw-steel); }
        .man-steps strong { color: var(--hw-charcoal); }

        .man-note {
          margin-top: 16px;
          padding: 12px 15px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.5;
          border-left: 3px solid;
        }
        .man-note.info { background: var(--rpk-plum-soft); border-color: var(--rpk-plum); color: var(--hw-charcoal); }
        .man-note.warn { background: #fef2f2; border-color: #dc2626; color: #991b1b; }
        :global(.dark-theme) .man-note.warn { background: rgba(220, 38, 38, 0.16); color: #fecaca; }

        code {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          padding: 1px 6px;
          border-radius: 5px;
          font-size: 12px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        /* Mobile: horizontal scrollable topic pills instead of hiding navigation! */
        @media (max-width: 820px) {
          .man-overlay { padding: 10px; }
          .man-modal { height: 92vh; }
          .man-split { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
          .man-sidebar { border-right: none; border-bottom: 1px solid var(--hw-border); overflow-x: auto; overflow-y: visible; }
          .man-search { display: none; }
          .man-nav { flex-direction: row; padding: 10px 12px; gap: 6px; overflow-x: auto; }
          .man-nav-btn { padding: 8px 12px; border: 1px solid var(--hw-border); background: var(--hw-panel-bg); font-size: 12px; }
          .man-nav-btn.is-active { border-color: var(--rpk-plum); background: var(--rpk-plum-soft); }
          .man-viewport { padding: 20px 18px; }
        }
      `}</style>
    </div>
  );
};

export default SystemManual;

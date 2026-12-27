import React, { useState } from 'react';
import * as XLSX from 'xlsx';

/**
 * BulkImporter Component — Friendly Spreadsheet Upload Workspace
 * Supports drag-and-drop or file picker for Excel/CSV catalog and stock movement batches.
 */
const BulkImporter = ({ onImportComplete }) => {
  const currentUser = JSON.parse(localStorage.getItem('hims_user') || '{}');
  const [importType, setImportType] = useState('products'); // 'products' | 'movements'
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [validationErrors, setValidationErrors] = useState([]);

  const normalizeKeys = (row) => {
    const normalized = {};
    const keys = Object.keys(row);
    const cleanStr = (val) => String(val !== undefined && val !== null ? val : '').trim().replace(/\s+/g, ' ');
    const cleanSku = (val) => String(val !== undefined && val !== null ? val : '').trim().replace(/\s+/g, '');

    keys.forEach((k) => {
      const lowerK = k.toLowerCase().replace(/[\s_-]/g, '');
      if (lowerK.includes('warehouse') || lowerK.includes('location') || lowerK.includes('shop')) {
        normalized.warehouseName = cleanStr(row[k]);
      } else if (lowerK.includes('category')) {
        normalized.categoryName = cleanStr(row[k]);
      } else if (lowerK.includes('productname') || lowerK.includes('product') || lowerK.includes('name')) {
        const cleaned = cleanStr(row[k]);
        normalized.name = cleaned;
        normalized.productName = cleaned;
      } else if (lowerK.includes('umo') || lowerK.includes('sku')) {
        normalized.sku = cleanSku(row[k]);
      } else if (lowerK.includes('cost')) {
        normalized.costPrice = parseFloat(row[k]) || 0;
      } else if (lowerK.includes('sell')) {
        normalized.sellingPrice = parseFloat(row[k]) || 0;
      } else if (lowerK.includes('threshold') || lowerK.includes('limit') || lowerK.includes('low')) {
        normalized.lowStockThreshold = parseInt(row[k], 10) || 10;
      } else if (lowerK.includes('qty') || lowerK.includes('quantity')) {
        normalized.quantity = parseInt(row[k], 10) || 0;
      } else if (lowerK.includes('type')) {
        normalized.type = cleanSku(row[k]).toUpperCase();
      } else if (lowerK.includes('user')) {
        normalized.userId = parseInt(row[k], 10) || (currentUser.id || null);
      }
    });

    if (!normalized.name) {
      normalized.name = '';
      normalized.productName = '';
    }
    if (!normalized.sku) normalized.sku = '';
    if (!normalized.categoryName) normalized.categoryName = '';
    if (!normalized.warehouseName) normalized.warehouseName = '';
    if (normalized.quantity === undefined) normalized.quantity = 0;
    if (!normalized.type) {
      normalized.type = normalized.quantity > 0 ? 'IN' : '';
    }
    if (!normalized.userId && currentUser.id) normalized.userId = currentUser.id;

    return normalized;
  };

  const getHeaderLabel = (h) => ({
    name: 'Product Name',
    sku: 'UMO / SKU',
    categoryName: 'Category',
    costPrice: 'Cost Price',
    sellingPrice: 'Selling Price',
    lowStockThreshold: 'Alert Limit',
    warehouseName: 'Location',
    quantity: 'Quantity',
    type: 'Type'
  }[h] || h);

  const parseFile = (selectedFile) => {
    setFile(selectedFile);
    setPreviewData([]);
    setValidationErrors([]);
    setMessage({ text: '', type: '' });
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (rawRows.length === 0) {
          setMessage({ text: 'The selected sheet is empty.', type: 'error' });
          return;
        }

        const processed = rawRows.map((row) => normalizeKeys(row));
        const order = ['name', 'sku', 'categoryName', 'costPrice', 'sellingPrice', 'lowStockThreshold', 'warehouseName', 'quantity', 'type'];
        const activeHeaders = order.filter((key) =>
          processed.some((row) => {
            const val = row[key];
            if (key === 'type') return val === 'IN' || val === 'OUT';
            if (key === 'lowStockThreshold') return val !== 10 && val !== '';
            if (key === 'costPrice' || key === 'sellingPrice' || key === 'quantity') return val !== 0 && val !== '';
            return val !== undefined && val !== '';
          })
        );
        if (!activeHeaders.includes('name')) activeHeaders.unshift('name');

        setHeaders(activeHeaders);
        setPreviewData(processed);

        const localErrors = [];
        processed.forEach((item, index) => {
          const rowNum = index + 2;
          if (importType === 'products') {
            if (!item.name) localErrors.push(`Row ${rowNum}: Product Name is missing.`);
            if (item.quantity < 0) localErrors.push(`Row ${rowNum}: Quantity cannot be negative.`);
            if (item.quantity > 0 && !item.warehouseName) {
              localErrors.push(`Row ${rowNum}: Warehouse Name is missing when Quantity is specified.`);
            }
          } else {
            if (!item.name) localErrors.push(`Row ${rowNum}: Product Name is missing.`);
            if (!item.warehouseName) localErrors.push(`Row ${rowNum}: Warehouse or Shop name is missing.`);
            if (!item.type || !['IN', 'OUT'].includes(item.type)) {
              localErrors.push(`Row ${rowNum}: Type must be "IN" or "OUT" (got "${item.type || ''}").`);
            }
            if (!item.quantity || item.quantity <= 0) {
              localErrors.push(`Row ${rowNum}: Quantity must be a positive integer.`);
            }
          }
        });

        if (localErrors.length > 0) {
          setValidationErrors(localErrors);
          setMessage({
            text: `Pre-validation found ${localErrors.length} issue${localErrors.length === 1 ? '' : 's'}. Fix them before uploading.`,
            type: 'error'
          });
        } else {
          setMessage({
            text: `Ready to import ${processed.length} validated row${processed.length === 1 ? '' : 's'}.`,
            type: 'success'
          });
        }
      } catch (err) {
        console.error(err);
        setMessage({ text: 'Could not read this file. Upload a valid .csv, .xlsx, or .xls spreadsheet.', type: 'error' });
      }
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  const resetState = (nextType) => {
    setImportType(nextType);
    setFile(null);
    setPreviewData([]);
    setValidationErrors([]);
    setMessage({ text: '', type: '' });
    const input = document.getElementById('bulk-file-input');
    if (input) input.value = '';
  };

  const handleUpload = async () => {
    if (previewData.length === 0 || validationErrors.length > 0) return;
    setLoading(true);
    setMessage({ text: '', type: '' });
    setValidationErrors([]);

    const endpoint = importType === 'products' ? '/api/products/bulk-create' : '/api/inventory/bulk-move';
    let result = null;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(previewData)
      });

      result = await response.json().catch(() => ({}));
      if (response.ok) {
        const successText = result.message || 'Batch import completed successfully.';
        setMessage({ text: successText, type: 'success' });
        setPreviewData([]);
        setFile(null);
        const input = document.getElementById('bulk-file-input');
        if (input) input.value = '';
        if (onImportComplete) onImportComplete(successText);
      } else {
        throw new Error(result.error || 'Import failed');
      }
    } catch (err) {
      setMessage({ text: err.message || 'Import failed.', type: 'error' });
      if (result && result.details) {
        setValidationErrors(result.details);
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const isProducts = importType === 'products';
    const headersArr = isProducts
      ? ['Product Name', 'UMO', 'Category Name', 'Cost Price', 'Selling Price', 'Low Stock Threshold']
      : ['Product Name', 'Warehouse Name', 'Type', 'Quantity', 'User ID'];
    const sampleRow = isProducts
      ? ['Stainless Hex Bolt Pack M12', 'PCS', 'Fasteners', '155.00', '240.00', '15']
      : ['Stainless Hex Bolt Pack M12', 'Main Accra Depot', 'IN', '25', String(currentUser.id || 1)];
    const filename = isProducts ? 'HIMS_Products_Import_Template.csv' : 'HIMS_Movements_Import_Template.csv';

    const csvContent = [headersArr, sampleRow]
      .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bulk-workspace">
      <div className="bulk-card">
        <div className="bulk-head">
          <div className="bulk-head-left">
            <span className="head-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </span>
            <div>
              <h3>Bulk Spreadsheet Import</h3>
              <p>Upload an Excel or CSV file to create products or record batch movements in one step.</p>
            </div>
          </div>

          <div className="mode-segmented" role="group" aria-label="Import type">
            <button
              type="button"
              className={`rpk-btn-plain seg-btn ${importType === 'products' ? 'is-active' : ''}`}
              onClick={() => resetState('products')}
            >
              Products Catalog
            </button>
            <button
              type="button"
              className={`rpk-btn-plain seg-btn ${importType === 'movements' ? 'is-active' : ''}`}
              onClick={() => resetState('movements')}
            >
              Stock Movements
            </button>
          </div>
        </div>

        <div className="bulk-body">
          {/* Step 1: Template Download */}
          <div className="template-strip">
            <div>
              <strong>1. Start with the matching template</strong>
              <p>
                {importType === 'products'
                  ? 'Includes columns for Product Name, UMO, Category, Cost Price, Selling Price, and Alert Limit.'
                  : 'Includes columns for Product Name, Warehouse Name, Type (IN/OUT), Quantity, and User ID.'}
              </p>
            </div>
            <button type="button" onClick={downloadTemplate} className="rpk-btn-plain btn-template">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Download CSV Template</span>
            </button>
          </div>

          {/* Step 2: Drag-and-Drop Zone */}
          <div
            className={`dropzone ${isDragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) parseFile(dropped);
            }}
          >
            <input
              id="bulk-file-input"
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => parseFile(e.target.files?.[0])}
              className="file-input-hidden"
            />
            <label htmlFor="bulk-file-input" className="dropzone-label">
              <span className="dz-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <polyline points="9 15 12 12 15 15" />
                </svg>
              </span>
              <strong>{file ? file.name : 'Drop your spreadsheet here, or click to browse'}</strong>
              <span>{file ? `${(file.size / 1024).toFixed(1)} KB — click to choose a different file` : 'Supports .xlsx, .xls, and .csv files'}</span>
            </label>
          </div>

          {message.text && (
            <div className={`bulk-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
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

          {validationErrors.length > 0 && (
            <div className="validation-box" role="alert">
              <h5>Issues to fix before uploading</h5>
              <ul>
                {validationErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {previewData.length > 0 && (
            <div className="preview-section">
              <div className="preview-head">
                <h4>Preview ({previewData.length} row{previewData.length === 1 ? '' : 's'})</h4>
                {previewData.length > 10 && <span>Showing first 10 rows</span>}
              </div>
              <div className="preview-table-wrap">
                <table className="preview-table">
                  <thead>
                    <tr>
                      <th style={{ width: 48 }}>#</th>
                      {headers.map((h) => (
                        <th key={h}>{getHeaderLabel(h)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.slice(0, 10).map((row, idx) => (
                      <tr key={idx}>
                        <td className="row-num">{idx + 1}</td>
                        {headers.map((h) => (
                          <td key={h}>
                            {h === 'type' && row[h] ? (
                              <span className={`type-pill ${row[h] === 'IN' ? 'is-in' : 'is-out'}`}>{row[h]}</span>
                            ) : (
                              String(row[h] !== undefined ? row[h] : '')
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="upload-actions">
                <button
                  type="button"
                  onClick={() => resetState(importType)}
                  className="rpk-btn-plain btn-reset"
                  disabled={loading}
                >
                  Clear File
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={loading || validationErrors.length > 0}
                  className="rpk-btn-plain btn-confirm-upload"
                >
                  {loading ? 'Importing Batch…' : `Confirm & Import ${previewData.length} Row${previewData.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .bulk-workspace { width: 100%; min-width: 0; }
        .bulk-card {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
        }
        .bulk-card::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        .bulk-head {
          padding: 20px 24px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .bulk-head-left { display: flex; align-items: flex-start; gap: 12px; }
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
        .bulk-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--hw-charcoal); }
        .bulk-head p { margin: 3px 0 0; font-size: 12.5px; color: var(--hw-steel); }

        .mode-segmented {
          display: inline-flex;
          padding: 3px;
          border-radius: 10px;
          background: var(--hw-bg);
          border: 1px solid var(--hw-border);
          gap: 3px;
        }
        .seg-btn {
          height: 32px;
          padding: 0 14px;
          border-radius: 7px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hw-steel);
          white-space: nowrap;
        }
        .seg-btn.is-active {
          background: var(--hw-panel-bg);
          color: var(--rpk-accent-text);
          box-shadow: 0 1px 4px rgba(33, 7, 38, 0.1);
        }

        .bulk-body { padding: 22px 24px 24px; display: flex; flex-direction: column; gap: 18px; }

        .template-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          padding: 16px 18px;
          border-radius: 12px;
          background: var(--hw-bg-light);
          border: 1px solid var(--hw-border);
        }
        .template-strip strong { display: block; font-size: 13.5px; color: var(--hw-charcoal); }
        .template-strip p { margin: 3px 0 0; font-size: 12.5px; color: var(--hw-steel); }
        .btn-template {
          height: 38px;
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
        .btn-template:hover { background: var(--rpk-plum); color: #ffffff; }

        .dropzone {
          position: relative;
          border: 2px dashed var(--hw-border);
          border-radius: 14px;
          background: var(--hw-bg-light);
          transition: border-color 0.16s ease, background-color 0.16s ease;
        }
        .dropzone:hover,
        .dropzone.is-dragging {
          border-color: var(--rpk-plum);
          background: var(--rpk-plum-soft);
        }
        .dropzone.has-file {
          border-style: solid;
          border-color: #059669;
          background: rgba(5, 150, 105, 0.05);
        }
        .file-input-hidden {
          position: absolute;
          inset: 0;
          opacity: 0;
          width: 100%;
          height: 100%;
          cursor: pointer;
        }
        .dropzone-label {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 40px 20px;
          text-align: center;
          cursor: pointer;
        }
        .dz-icon {
          width: 50px;
          height: 50px;
          border-radius: 14px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          color: var(--rpk-accent-text);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }
        .dropzone-label strong { font-size: 14.5px; color: var(--hw-charcoal); }
        .dropzone-label span { font-size: 12.5px; color: var(--hw-steel); }

        .bulk-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
        }
        .bulk-feedback svg { flex-shrink: 0; margin-top: 1px; }
        .bulk-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .bulk-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        :global(.dark-theme) .bulk-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .bulk-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        .validation-box {
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-left: 3px solid #dc2626;
          border-radius: 10px;
          padding: 14px 16px;
        }
        :global(.dark-theme) .validation-box { background: rgba(220, 38, 38, 0.14); border-color: rgba(239, 68, 68, 0.35); }
        .validation-box h5 { margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #991b1b; }
        :global(.dark-theme) .validation-box h5 { color: #fca5a5; }
        .validation-box ul { margin: 0; padding-left: 18px; font-size: 12.5px; color: #991b1b; display: flex; flex-direction: column; gap: 4px; }
        :global(.dark-theme) .validation-box ul { color: #fecaca; }

        .preview-section { display: flex; flex-direction: column; gap: 12px; }
        .preview-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .preview-head h4 { margin: 0; font-size: 13.5px; font-weight: 700; color: var(--hw-charcoal); }
        .preview-head span { font-size: 12px; color: var(--hw-steel); }
        .preview-table-wrap { max-height: 300px; overflow: auto; border: 1px solid var(--hw-border); border-radius: 10px; }
        .preview-table { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 560px; }
        .preview-table th, .preview-table td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--hw-border); }
        .preview-table th { background: var(--hw-bg-light); position: sticky; top: 0; font-size: 11px; color: var(--hw-steel); text-transform: uppercase; }
        .row-num { color: var(--hw-steel); font-variant-numeric: tabular-nums; }
        .type-pill { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
        .type-pill.is-in { background: #ecfdf5; color: #047857; }
        .type-pill.is-out { background: var(--rpk-berry-soft); color: var(--rpk-berry); }

        .upload-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
        .btn-reset {
          height: 42px;
          padding: 0 18px;
          border-radius: 10px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          font-size: 13.5px;
          font-weight: 600;
        }
        .btn-confirm-upload {
          height: 42px;
          padding: 0 22px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 60%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          box-shadow: 0 8px 18px -8px rgba(88, 24, 96, 0.55);
        }
        .btn-confirm-upload:disabled { background: var(--hw-border); color: var(--hw-steel); box-shadow: none; cursor: not-allowed; }

        @media (max-width: 640px) {
          .bulk-head, .bulk-body { padding-left: 16px; padding-right: 16px; }
          .upload-actions button { flex: 1; }
        }
      `}</style>
    </div>
  );
};

export default BulkImporter;

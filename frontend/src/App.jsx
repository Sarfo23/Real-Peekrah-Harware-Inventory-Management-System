import React, { useState, useEffect, useRef, useMemo } from 'react';
import ProductSearch from './components/ProductSearch';
import DailyLedgerSummary from './components/DailyLedgerSummary';
import StockMovementForm from './components/StockMovementForm';
import CategoryManager from './components/CategoryManager';
import AuditLogList from './components/AuditLogList';
import ProductCreatorForm from './components/ProductCreatorForm';
import ProductInventoryList from './components/ProductInventoryList';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import StockTransferForm from './components/StockTransferForm';
import SalesForm from './components/SalesForm';
import LocationManager from './components/LocationManager';
import BulkImporter from './components/BulkImporter';
import SystemManual from './components/SystemManual';
import Login from './components/Login';
import UserAdmin from './components/UserAdmin';
import ResetDefaultAdminForm from './components/ResetDefaultAdminForm';
import SeasonalGreeting from './components/SeasonalGreeting';
import BrandBackdrop from './components/BrandBackdrop';
import {
  getSeasonalGreeting,
  isSeasonalGreetingDismissed,
  dismissSeasonalGreeting,
  clearSeasonalDismissals
} from './utils/seasonalGreetings';
import logo from './assets/Logo.png';

// Global Fetch Interceptor to automatically inject JWT token headers and handle auto-logout
const originalFetch = window.fetch;
window.fetch = async (url, options = {}) => {
  const token = localStorage.getItem('hims_token');
  if (token) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    };
  }

  const response = await originalFetch(url, options);

  // If unauthorized, auto-clear credentials and reload (but don't do it on login requests)
  if ((response.status === 401 || response.status === 403) && !String(url).includes('/api/auth/login')) {
    if (localStorage.getItem('hims_token')) {
      localStorage.removeItem('hims_token');
      localStorage.removeItem('hims_user');
      window.location.reload();
    }
  }
  return response;
};

// Minimal crisp SVG icon set (matching Login.jsx stroke style)
const Icon = ({ name, size = 18 }) => {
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
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'sales':
      return (
        <svg {...props}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case 'warehouse':
      return (
        <svg {...props}>
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      );
    case 'swap':
      return (
        <svg {...props}>
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case 'plusBox':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...props}>
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'truck':
      return (
        <svg {...props}>
          <rect x="1" y="3" width="15" height="13" rx="1" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );
    case 'building':
      return (
        <svg {...props}>
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
          <path d="M9 9h.01M9 13h.01M9 17h.01" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...props}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      );
    case 'users':
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'search':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case 'book':
      return (
        <svg {...props}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...props}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...props}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...props}>
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      );
    case 'x':
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...props}>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'arrowRight':
      return (
        <svg {...props}>
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );
    case 'arrowLeft':
      return (
        <svg {...props}>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      );
    case 'wifiOff':
      return (
        <svg {...props}>
          <line x1="1" y1="1" x2="23" y2="23" />
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
          <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      );
    case 'sync':
      return (
        <svg {...props}>
          <polyline points="23 4 23 10 17 10" />
          <polyline points="1 20 1 14 7 14" />
          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
        </svg>
      );
    default:
      return null;
  }
};

const formatRoleLabel = (role) => {
  if (role === 'SUPER_ADMIN') return 'Super Admin';
  if (role === 'ADMIN') return 'Administrator';
  return 'Operator';
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

/**
 * Main HIMS Application Shell
 * Real Peekrah Company Limited brand identity:
 * Full-width workspace with a three-dash dropdown navigation menu, utility topbar, KPI overview, full-width analytics, and tabbed audit hub.
 */
function App() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' | 'movement' | 'sales'
  const [activeOpTab, setActiveOpTab] = useState('log'); // 'log' | 'register' | 'category' | 'transfer' | 'locations' | 'bulk' | 'users'
  const [lowStockCount, setLowStockCount] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const navMenuRef = useRef(null);
  const [dailySummary, setDailySummary] = useState(null);
  const [dailySummaryLoading, setDailySummaryLoading] = useState(false);

  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('hims_token');
    const lastActivity = localStorage.getItem('hims_last_activity');
    if (savedToken) {
      if (!lastActivity) {
        localStorage.setItem('hims_last_activity', Date.now().toString());
        return savedToken;
      }
      const inactiveTime = Date.now() - parseInt(lastActivity, 10);
      if (inactiveTime > 900000) { // 15 minutes in ms
        localStorage.removeItem('hims_token');
        localStorage.removeItem('hims_user');
        localStorage.removeItem('hims_requires_reset');
        localStorage.removeItem('hims_last_activity');
        return null;
      }
    }
    return savedToken || null;
  });

  const [user, setUser] = useState(() => {
    const savedToken = localStorage.getItem('hims_token');
    if (!savedToken) return null;
    try {
      return JSON.parse(localStorage.getItem('hims_user')) || null;
    } catch {
      return null;
    }
  });

  const [requiresReset, setRequiresReset] = useState(localStorage.getItem('hims_requires_reset') === 'true');
  const seasonalGreeting = useMemo(() => getSeasonalGreeting(), [token]);
  const [seasonalDismissed, setSeasonalDismissed] = useState(() => {
    const active = getSeasonalGreeting();
    return active ? isSeasonalGreetingDismissed(active) : false;
  });
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [preselectedProductId, setPreselectedProductId] = useState(null);
  const [movementTarget, setMovementTarget] = useState(null);
  const [salesTarget, setSalesTarget] = useState(null);
  const [ledgerTarget, setLedgerTarget] = useState(null);
  const [salesReportTarget, setSalesReportTarget] = useState(null);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [searchAutoExpandProductId, setSearchAutoExpandProductId] = useState(null);
  const navNonceRef = useRef(0);
  const readNotificationIdsRef = useRef(new Set());
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const bellRef = useRef(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('hims-dark-mode') === 'true';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hims_offline_queue')) || [];
    } catch {
      return [];
    }
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const hasAccess = (section) => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
    const sections = user.allowed_sections ? user.allowed_sections.split(',') : [];
    return sections.includes(section);
  };

  const handleLogout = async () => {
    try {
      const activeToken = localStorage.getItem('hims_token');
      if (activeToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${activeToken}`
          }
        });
      }
    } catch (err) {
      console.error('Logout log error:', err);
    }
    localStorage.removeItem('hims_token');
    localStorage.removeItem('hims_user');
    localStorage.removeItem('hims_requires_reset');
    localStorage.removeItem('hims_last_activity');
    clearSeasonalDismissals();
    readNotificationIdsRef.current.clear();
    setSeasonalDismissed(false);
    setMovementTarget(null);
    setSalesTarget(null);
    setLedgerTarget(null);
    setSalesReportTarget(null);
    setSearchInitialQuery('');
    setSearchAutoExpandProductId(null);
    setToken(null);
    setUser(null);
    setRequiresReset(false);
    window.location.reload();
  };

  useEffect(() => {
    localStorage.setItem('hims-dark-mode', darkMode);
  }, [darkMode]);

  // Inactivity session expiration effect
  useEffect(() => {
    if (!token) return;

    const updateActivity = () => {
      const now = Date.now();
      const lastActivity = localStorage.getItem('hims_last_activity');
      if (!lastActivity || now - parseInt(lastActivity, 10) > 5000) {
        localStorage.setItem('hims_last_activity', now.toString());
      }
    };

    const events = ['mousemove', 'mousedown', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      window.addEventListener(event, updateActivity, true);
    });

    const intervalId = setInterval(() => {
      const lastActivity = localStorage.getItem('hims_last_activity');
      if (lastActivity) {
        const inactiveTime = Date.now() - parseInt(lastActivity, 10);
        if (inactiveTime > 900000) {
          console.log('Session expired due to inactivity.');
          handleLogout();
        }
      } else {
        localStorage.setItem('hims_last_activity', Date.now().toString());
      }
    }, 10000);

    const initialLastActivity = localStorage.getItem('hims_last_activity');
    if (initialLastActivity) {
      const inactiveTime = Date.now() - parseInt(initialLastActivity, 10);
      if (inactiveTime > 900000) {
        handleLogout();
      }
    } else {
      localStorage.setItem('hims_last_activity', Date.now().toString());
    }

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, updateActivity, true);
      });
      clearInterval(intervalId);
    };
  }, [token]);

  const navigateTo = (view, opTab = null, skipScrollTop = false) => {
    setCurrentView(view);
    if (opTab) setActiveOpTab(opTab);
    setNavMenuOpen(false);
    if (!skipScrollTop) {
      window.scrollTo(0, 0);
    }
  };

  useEffect(() => {
    if (!user) return;
    const isStandardUser = user.role === 'USER';

    if (isStandardUser && currentView === 'dashboard') {
      if (hasAccess('WAREHOUSE')) {
        navigateTo('movement');
      } else if (hasAccess('SALES')) {
        navigateTo('sales');
      }
    }
    if (currentView === 'sales' && !hasAccess('SALES')) {
      navigateTo(isStandardUser ? 'movement' : 'dashboard');
    }
    if (currentView === 'movement' && !hasAccess('WAREHOUSE')) {
      navigateTo(isStandardUser ? 'sales' : 'dashboard');
    }
  }, [currentView, user]);

  // Handle Online/Offline Status and Queue Listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    window.HIMS_isOnline = () => navigator.onLine;
    window.HIMS_queueTransaction = (url, payload, tempLabel) => {
      const newTx = {
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        url,
        payload,
        tempLabel,
        timestamp: new Date().toISOString()
      };
      setOfflineQueue(prev => {
        const updated = [...prev, newTx];
        localStorage.setItem('hims_offline_queue', JSON.stringify(updated));
        return updated;
      });
      return true;
    };

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Background sync processor
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && !isSyncing) {
      const syncQueue = async () => {
        setIsSyncing(true);
        setSyncMessage(`Syncing ${offlineQueue.length} offline transaction(s)...`);
        const queueToSync = [...offlineQueue];

        for (const tx of queueToSync) {
          try {
            const response = await fetch(tx.url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(tx.payload)
            });

            if (response.ok) {
              setOfflineQueue(prev => {
                const updated = prev.filter(item => item.id !== tx.id);
                localStorage.setItem('hims_offline_queue', JSON.stringify(updated));
                return updated;
              });
            } else {
              console.error('Offline transaction rejected by server:', tx, await response.text());
              setOfflineQueue(prev => {
                const updated = prev.filter(item => item.id !== tx.id);
                localStorage.setItem('hims_offline_queue', JSON.stringify(updated));
                return updated;
              });
            }
          } catch (err) {
            console.error('Offline sync connection failed, will retry:', err);
            setSyncMessage('Network sync failed. Retrying when connection stabilizes.');
            break;
          }
        }
        setIsSyncing(false);
        setSyncMessage('');
        setRefreshKey(prev => prev + 1);
      };

      const timer = setTimeout(syncQueue, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, offlineQueue, isSyncing]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
      if (navMenuRef.current && !navMenuRef.current.contains(event.target)) {
        setNavMenuOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setNavMenuOpen(false);
        setBellOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Fetch notifications (guarded by auth token)
  useEffect(() => {
    if (!token || requiresReset) return;

    const fetchNotificationsData = async () => {
      try {
        const [prodRes, txRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/transactions/history')
        ]);

        if (prodRes.ok && txRes.ok) {
          const prods = await prodRes.json();
          const txs = await txRes.json();

          const alerts = [];
          const lowProds = prods.filter(p => p.quantity < p.low_stock_threshold);
          setLowStockCount(lowProds.length);
          setLowStockProducts(lowProds);

          lowProds.forEach(p => {
            const notifId = `low-stock-${p.id}`;
            const qty = Number(p.quantity || 0);
            alerts.push({
              id: notifId,
              type: 'low-stock',
              productId: p.id,
              productName: p.name,
              sku: p.sku,
              quantity: qty,
              threshold: Number(p.low_stock_threshold || 0),
              title: qty <= 0 ? 'Out of Stock Alert' : 'Critical Low Stock Alert',
              message:
                qty <= 0
                  ? `"${p.name}" (${p.sku}) is out of stock (Min: ${p.low_stock_threshold}).`
                  : `"${p.name}" (${p.sku}) is below threshold. Stock: ${qty} (Min: ${p.low_stock_threshold}).`,
              timestamp: p.created_at || new Date(),
              unread: !readNotificationIdsRef.current.has(notifId)
            });
          });

          const recentTxs = txs.slice(0, 10);
          recentTxs.forEach(t => {
            const isSale = Number(t.is_sale) === 1;
            const isInbound = t.type === 'IN';
            const qty = Number(t.quantity || 0);
            const unitLabel = qty === 1 ? 'unit' : 'units';
            alerts.push({
              id: `tx-${t.id}`,
              type: 'transaction',
              transactionId: t.id,
              productId: t.product_id,
              warehouseId: t.warehouse_id,
              productName: t.product_name,
              warehouseName: t.warehouse_name,
              warehouseType: t.warehouse_type,
              sku: t.sku,
              txType: t.type,
              isSale,
              title: isSale
                ? 'Sale Recorded'
                : isInbound
                  ? 'Replenishment Recorded'
                  : 'Outbound Dispatch',
              message: isSale
                ? `Sold ${qty} ${unitLabel} of ${t.product_name} (${t.sku}) at ${t.warehouse_name}.`
                : `${isInbound ? 'Restocked' : 'Dispatched'} ${qty} ${unitLabel} of ${t.product_name} (${t.sku}) at ${t.warehouse_name}.`,
              timestamp: t.timestamp,
              unread: false
            });
          });

          alerts.sort((a, b) => {
            if (a.type === 'low-stock' && b.type !== 'low-stock') return -1;
            if (a.type !== 'low-stock' && b.type === 'low-stock') return 1;
            return new Date(b.timestamp) - new Date(a.timestamp);
          });

          setNotifications(alerts);
        }
      } catch (err) {
        console.error('Error fetching notifications:', err);
      }
    };

    fetchNotificationsData();
  }, [refreshKey, token, requiresReset]);

  // Fetch daily summary once for KPI row + Warehouse Throughput tab
  useEffect(() => {
    if (!token || requiresReset || currentView !== 'dashboard' || (user && user.role === 'USER')) return;

    const fetchDailySummary = async () => {
      setDailySummaryLoading(true);
      try {
        const res = await fetch('/api/analytics/daily-summary');
        if (res.ok) {
          const data = await res.json();
          setDailySummary(data);
        }
      } catch (err) {
        console.error('Failed to fetch daily summary:', err);
      } finally {
        setDailySummaryLoading(false);
      }
    };

    fetchDailySummary();
  }, [refreshKey, token, requiresReset, currentView, user]);

  const nextNavNonce = () => {
    navNonceRef.current += 1;
    return navNonceRef.current;
  };

  const openBlankSearch = () => {
    setSearchInitialQuery('');
    setSearchAutoExpandProductId(null);
    setSearchOpen(true);
  };

  const closeSearchModal = () => {
    setSearchOpen(false);
    setSearchInitialQuery('');
    setSearchAutoExpandProductId(null);
  };

  const openProductInQueryModal = (productName, sku, productId, noticeText = '') => {
    const cleanName = typeof productName === 'string' ? productName.trim() : '';
    const cleanSku = typeof sku === 'string' ? sku.trim() : '';
    const query = cleanName.length >= 2 ? cleanName : (cleanSku.length >= 2 ? cleanSku : '');
    setSearchInitialQuery(query);
    setSearchAutoExpandProductId(productId || null);
    setSearchOpen(true);
    if (noticeText) {
      showToast(noticeText, 'info');
    }
  };

  const getNotificationActionLabel = (n) => {
    if (n.type === 'low-stock') {
      return hasAccess('WAREHOUSE') ? 'Restock' : 'View';
    }
    const isAdmin = user && user.role !== 'USER';
    if (isAdmin) {
      return n.isSale && hasAccess('SALES') ? 'View sale' : 'View ledger';
    }
    if ((n.isSale && hasAccess('SALES')) || hasAccess('WAREHOUSE')) {
      return 'Open item';
    }
    return 'View';
  };

  const handleNotificationClick = (n) => {
    setBellOpen(false);
    markAsRead(n.id);

    if (n.type === 'low-stock') {
      if (hasAccess('WAREHOUSE')) {
        setMovementTarget({
          productId: n.productId,
          warehouseId: null,
          mode: 'IN',
          nonce: nextNavNonce()
        });
        navigateTo('movement', 'log', true);
      } else {
        openProductInQueryModal(
          n.productName,
          n.sku,
          n.productId,
          `Warehouse access is required to restock "${n.productName || n.sku}". Showing live stock levels.`
        );
      }
      return;
    }

    if (n.type === 'transaction') {
      const isAdmin = user && user.role !== 'USER';
      if (isAdmin) {
        if (n.isSale && hasAccess('SALES')) {
          setSalesReportTarget({
            transactionId: n.transactionId,
            timestamp: n.timestamp,
            nonce: nextNavNonce()
          });
        } else {
          setLedgerTarget({
            transactionId: n.transactionId,
            nonce: nextNavNonce()
          });
        }
        navigateTo('dashboard', null, true);
        return;
      }

      // Standard USER role lands on Sales Terminal or Warehouse Operations (no Dashboard access)
      if (n.isSale && hasAccess('SALES') && n.productId && n.warehouseId) {
        setSalesTarget({
          productId: n.productId,
          warehouseId: n.warehouseId,
          productName: n.productName,
          sku: n.sku,
          nonce: nextNavNonce()
        });
        navigateTo('sales', null, true);
      } else if (hasAccess('WAREHOUSE') && n.productId) {
        setMovementTarget({
          productId: n.productId,
          warehouseId: n.warehouseId || null,
          mode: n.txType === 'OUT' ? 'OUT' : 'IN',
          nonce: nextNavNonce()
        });
        navigateTo('movement', 'log', true);
      } else {
        openProductInQueryModal(n.productName, n.sku, n.productId);
      }
    }
  };

  const handleSalesReportFallback = (target) => {
    if (target && target.transactionId) {
      setLedgerTarget({
        transactionId: target.transactionId,
        nonce: nextNavNonce()
      });
    }
  };

  const handleSalesTargetMissing = (target) => {
    openProductInQueryModal(
      target?.productName,
      target?.sku,
      target?.productId,
      `"${target?.productName || 'That item'}" is not currently in stock at that shop. Showing inventory search.`
    );
  };

  const markAsRead = (id) => {
    readNotificationIdsRef.current.add(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n));
  };

  const markAllAsRead = () => {
    setNotifications(prev => {
      prev.forEach(n => readNotificationIdsRef.current.add(n.id));
      return prev.map(n => ({ ...n, unread: false }));
    });
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => {
        if (prev && prev.message === message) return null;
        return prev;
      });
    }, 4500);
  };

  const handleTransactionComplete = (successMsg) => {
    setRefreshKey(prev => prev + 1);
    if (successMsg && typeof successMsg === 'string') {
      showToast(successMsg, 'success');
    }
  };

  const handleDismissSeasonal = () => {
    if (seasonalGreeting) {
      dismissSeasonalGreeting(seasonalGreeting);
    }
    setSeasonalDismissed(true);
  };

  if (!token) {
    return (
      <Login
        onLoginSuccess={(t, u, reset) => {
          localStorage.setItem('hims_last_activity', Date.now().toString());
          clearSeasonalDismissals();
          setSeasonalDismissed(false);
          setToken(t);
          setUser(u);
          setRequiresReset(!!reset);
        }}
      />
    );
  }

  if (requiresReset) {
    return (
      <ResetDefaultAdminForm
        onResetSuccess={(newToken, newUser) => {
          localStorage.setItem('hims_last_activity', Date.now().toString());
          setToken(newToken);
          setUser(newUser);
          setRequiresReset(false);
        }}
        onCancel={handleLogout}
      />
    );
  }

  const unreadCount = notifications.filter(n => n.unread).length;
  const userInitial = (user?.name || user?.username || 'U').charAt(0).toUpperCase();
  const displayName = user?.name || user?.username || 'User';
  const todayFormatted = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const viewMeta = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Real-time stock snapshot, sales performance, and audit ledger'
    },
    sales: {
      title: 'Sales Terminal',
      subtitle: 'Process customer orders and outbound sales invoices'
    },
    movement: {
      title: 'Warehouse Operations',
      subtitle: 'Manage stock movements, transfers, assets, and facilities'
    }
  }[currentView];

  return (
    <div className={`hardware-hims-app rpk-app-shell ${darkMode ? 'dark-theme' : ''}`}>
      <BrandBackdrop variant="workspace" darkMode={darkMode} />

      {/* Toast Notification Banner */}
      {toast && (
        <div className={`global-toast-notification ${toast.type}`} role="status">
          <span className="toast-icon">
            <Icon name={toast.type === 'success' ? 'check' : toast.type === 'info' ? 'search' : 'alert'} size={16} />
          </span>
          <span className="toast-message">{toast.message}</span>
          <button type="button" className="rpk-btn-plain toast-close" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      {/* Main Content Area (Full Width) */}
      <div className="rpk-main-area">
        {/* Clean Utility Top Bar */}
        <header className="rpk-topbar">
          <div className="rpk-topbar-left">
            <div className="rpk-nav-menu-container" ref={navMenuRef}>
              <button
                type="button"
                className={`rpk-icon-btn rpk-menu-btn ${navMenuOpen ? 'is-open' : ''}`}
                onClick={() => {
                  setNavMenuOpen(prev => {
                    const next = !prev;
                    if (next) setBellOpen(false);
                    return next;
                  });
                }}
                aria-expanded={navMenuOpen}
                aria-haspopup="menu"
                aria-label={navMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                title="Navigation menu"
              >
                <Icon name="menu" size={19} />
              </button>

              {navMenuOpen && (
                <div className="rpk-nav-dropdown" role="menu" aria-label="Primary navigation">
                  <div className="rpk-dropdown-brand">
                    <button
                      type="button"
                      className="rpk-btn-plain rpk-brand-trigger"
                      onClick={() => {
                        if (user && user.role !== 'USER') navigateTo('dashboard');
                      }}
                      style={{ cursor: user && user.role !== 'USER' ? 'pointer' : 'default' }}
                      title="Real Peekrah HIMS"
                    >
                      <span className="rpk-brand-badge">
                        <img src={logo} alt="Real Peekrah Logo" className="rpk-brand-logo" />
                      </span>
                      <span className="rpk-brand-copy">
                        <strong>Real Peekrah</strong>
                        <small>HIMS Workspace</small>
                      </span>
                    </button>
                  </div>

                  <nav className="rpk-dropdown-nav">
                    {/* Primary Workspace Links */}
                    <div className="rpk-nav-group">
                      <span className="rpk-nav-group-label">Workspace</span>
                      {user && user.role !== 'USER' && (
                        <button
                          type="button"
                          className={`rpk-nav-item ${currentView === 'dashboard' ? 'is-active' : ''}`}
                          onClick={() => navigateTo('dashboard')}
                          title="Dashboard"
                        >
                          <span className="rpk-nav-icon"><Icon name="dashboard" size={18} /></span>
                          <span className="rpk-nav-text">Dashboard</span>
                        </button>
                      )}
                      {hasAccess('SALES') && (
                        <button
                          type="button"
                          className={`rpk-nav-item ${currentView === 'sales' ? 'is-active' : ''}`}
                          onClick={() => navigateTo('sales')}
                          title="Sales Terminal"
                        >
                          <span className="rpk-nav-icon"><Icon name="sales" size={18} /></span>
                          <span className="rpk-nav-text">Sales Terminal</span>
                        </button>
                      )}
                      {hasAccess('WAREHOUSE') && (
                        <button
                          type="button"
                          className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'log' ? 'is-active' : ''}`}
                          onClick={() => navigateTo('movement', 'log')}
                          title="Log Movement"
                        >
                          <span className="rpk-nav-icon"><Icon name="swap" size={18} /></span>
                          <span className="rpk-nav-text">Stock Movements</span>
                        </button>
                      )}
                    </div>

                    {/* Direct Operations Links */}
                    {(hasAccess('WAREHOUSE') || (user && user.role !== 'USER')) && (
                      <div className="rpk-nav-group">
                        <span className="rpk-nav-group-label">Operations</span>
                        {hasAccess('WAREHOUSE') && (
                          <>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'register' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'register')}
                              title="Register Asset"
                            >
                              <span className="rpk-nav-icon"><Icon name="plusBox" size={17} /></span>
                              <span className="rpk-nav-text">Register Asset</span>
                            </button>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'transfer' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'transfer')}
                              title="Stock Transfers"
                            >
                              <span className="rpk-nav-icon"><Icon name="truck" size={17} /></span>
                              <span className="rpk-nav-text">Stock Transfers</span>
                            </button>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'category' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'category')}
                              title="Categories"
                            >
                              <span className="rpk-nav-icon"><Icon name="folder" size={17} /></span>
                              <span className="rpk-nav-text">Categories</span>
                            </button>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'catalog' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'catalog')}
                              title="Catalog Registry"
                            >
                              <span className="rpk-nav-icon"><Icon name="warehouse" size={17} /></span>
                              <span className="rpk-nav-text">Catalog Registry</span>
                            </button>
                          </>
                        )}
                        {user && user.role !== 'USER' && (
                          <>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'locations' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'locations')}
                              title="Facilities"
                            >
                              <span className="rpk-nav-icon"><Icon name="building" size={17} /></span>
                              <span className="rpk-nav-text">Facilities</span>
                            </button>
                            <button
                              type="button"
                              className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'bulk' ? 'is-active' : ''}`}
                              onClick={() => navigateTo('movement', 'bulk')}
                              title="Bulk Import"
                            >
                              <span className="rpk-nav-icon"><Icon name="upload" size={17} /></span>
                              <span className="rpk-nav-text">Bulk Import</span>
                            </button>
                          </>
                        )}
                        {user && user.role === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            className={`rpk-nav-item ${currentView === 'movement' && activeOpTab === 'users' ? 'is-active' : ''}`}
                            onClick={() => navigateTo('movement', 'users')}
                            title="User Admin"
                          >
                            <span className="rpk-nav-icon"><Icon name="users" size={17} /></span>
                            <span className="rpk-nav-text">Users &amp; Access</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Utility Tools */}
                    <div className="rpk-nav-group">
                      <span className="rpk-nav-group-label">Tools</span>
                      <button
                        type="button"
                        className="rpk-nav-item"
                        onClick={() => {
                          openBlankSearch();
                          setNavMenuOpen(false);
                        }}
                        title="Query Inventory"
                      >
                        <span className="rpk-nav-icon"><Icon name="search" size={17} /></span>
                        <span className="rpk-nav-text">Query Inventory</span>
                      </button>
                      <button
                        type="button"
                        className="rpk-nav-item"
                        onClick={() => {
                          setManualOpen(true);
                          setNavMenuOpen(false);
                        }}
                        title="User Manual"
                      >
                        <span className="rpk-nav-icon"><Icon name="book" size={17} /></span>
                        <span className="rpk-nav-text">User Manual</span>
                      </button>
                    </div>
                  </nav>

                  {/* Bottom User Profile & Sign Out */}
                  {user && (
                    <div className="rpk-dropdown-footer">
                      <div className="rpk-user-card" title={`${displayName} (${formatRoleLabel(user.role)})`}>
                        <span className="rpk-user-avatar">{userInitial}</span>
                        <div className="rpk-user-info">
                          <strong>{displayName}</strong>
                          <span>{formatRoleLabel(user.role)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="rpk-nav-item rpk-logout-btn"
                        onClick={handleLogout}
                        title="Sign out"
                      >
                        <span className="rpk-nav-icon"><Icon name="logout" size={17} /></span>
                        <span className="rpk-nav-text">Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="rpk-btn-plain rpk-topbar-brand-badge"
              onClick={() => {
                if (user && user.role !== 'USER') navigateTo('dashboard');
              }}
              style={{ cursor: user && user.role !== 'USER' ? 'pointer' : 'default' }}
              title="Real Peekrah HIMS"
              aria-label="Real Peekrah HIMS"
            >
              <img src={logo} alt="Real Peekrah Logo" className="rpk-brand-logo" />
            </button>

            <div className="rpk-topbar-title">
              <h1>{viewMeta.title}</h1>
              <p>{viewMeta.subtitle}</p>
            </div>
          </div>

          <div className="rpk-topbar-right">
            <button
              type="button"
              className="rpk-search-pill"
              onClick={openBlankSearch}
              title="Open Real-Time Inventory Query"
            >
              <Icon name="search" size={15} />
              <span>Query inventory…</span>
            </button>

            {/* Notification Bell */}
            <div className="notification-bell-container" ref={bellRef}>
              <button
                type="button"
                className="rpk-icon-btn"
                onClick={() => {
                  setBellOpen(prev => {
                    const next = !prev;
                    if (next) setNavMenuOpen(false);
                    return next;
                  });
                }}
                aria-label="System notifications"
                title="Operational alerts"
              >
                <Icon name="bell" size={18} />
                {unreadCount > 0 && (
                  <span className="bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>

              {bellOpen && (
                <div className="notifications-popover">
                  <div className="popover-header">
                    <h3>Operational Alerts</h3>
                    {notifications.some(n => n.unread) && (
                      <button type="button" onClick={markAllAsRead} className="rpk-btn-plain btn-mark-all">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="popover-body">
                    {notifications.length === 0 ? (
                      <p className="no-notifications">All clear — no operational alerts.</p>
                    ) : (
                      <div className="notifications-list">
                        {notifications.map(n => {
                          const iconType =
                            n.type === 'low-stock'
                              ? 'is-alert'
                              : n.isSale
                                ? 'is-sale'
                                : n.txType === 'IN'
                                  ? 'is-in'
                                  : 'is-tx';
                          const iconName =
                            n.type === 'low-stock'
                              ? 'alert'
                              : n.isSale
                                ? 'sales'
                                : 'swap';
                          return (
                            <div
                              key={n.id}
                              role="button"
                              tabIndex={0}
                              className={`notification-item ${n.unread ? 'unread' : ''} ${n.type}`}
                              onClick={() => handleNotificationClick(n)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleNotificationClick(n);
                                }
                              }}
                            >
                              <div className={`notification-icon ${iconType}`}>
                                <Icon name={iconName} size={15} />
                              </div>
                              <div className="notification-details">
                                <div className="notification-title-row">
                                  <span className="notification-title">{n.title}</span>
                                  {n.unread && <span className="unread-dot"></span>}
                                </div>
                                <p className="notification-msg">{n.message}</p>
                                <span className="notification-time">
                                  {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <button
                                type="button"
                                className={`rpk-btn-plain ${n.type === 'low-stock' ? 'notification-resolve-btn' : 'notification-link-btn'}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(n);
                                }}
                              >
                                {getNotificationActionLabel(n)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="rpk-icon-btn"
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <Icon name={darkMode ? 'sun' : 'moon'} size={18} />
            </button>
          </div>
        </header>

        {/* System Status Banners */}
        <div className="rpk-banners">
          {!isOnline && (
            <div className="global-alert-banner offline-banner">
              <div className="alert-content">
                <Icon name="wifiOff" size={16} />
                <span>
                  <strong>Offline Mode:</strong> Connection lost. Movements will queue locally and sync automatically. (Pending: {offlineQueue.length})
                </span>
              </div>
            </div>
          )}

          {isOnline && isSyncing && (
            <div className="global-alert-banner sync-banner">
              <div className="alert-content">
                <span className="alert-sync-spinner"><Icon name="sync" size={16} /></span>
                <span><strong>Syncing:</strong> {syncMessage}</span>
              </div>
            </div>
          )}

          {lowStockCount > 0 && (
            <div className="global-alert-banner low-stock-banner">
              <div className="alert-content">
                <Icon name="alert" size={16} />
                <span>
                  <strong>Low Stock Alert:</strong> {lowStockCount} asset{lowStockCount > 1 ? 's are' : ' is'} below minimum stock threshold.
                </span>
              </div>
              <button
                type="button"
                className="rpk-btn-plain alert-action-btn"
                onClick={() => {
                  if (lowStockProducts.length > 0) {
                    const first = lowStockProducts[0];
                    handleNotificationClick({
                      id: `low-stock-${first.id}`,
                      type: 'low-stock',
                      productId: first.id,
                      productName: first.name,
                      sku: first.sku
                    });
                  } else {
                    navigateTo('movement', 'log');
                  }
                }}
              >
                Replenish <Icon name="arrowRight" size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Main Workspace Canvas */}
        <main className="hardware-workspace">
          {seasonalGreeting && !seasonalDismissed && (
            <div className="rpk-seasonal-slot">
              <SeasonalGreeting
                greeting={seasonalGreeting}
                variant="banner"
                userName={displayName}
                onDismiss={handleDismissSeasonal}
                darkMode={darkMode}
              />
            </div>
          )}

          {currentView === 'dashboard' ? (
            <div className="rpk-dashboard-stack">
              {/* Greeting & Quick Actions Row */}
              <div className="rpk-dashboard-intro">
                <div>
                  <h2>{getGreeting()}, {displayName}</h2>
                  <p>{todayFormatted}</p>
                </div>
                <div className="rpk-quick-actions">
                  {hasAccess('SALES') && (
                    <button
                      type="button"
                      className="rpk-btn-plain rpk-cta-primary"
                      onClick={() => navigateTo('sales')}
                    >
                      <Icon name="sales" size={15} />
                      <span>Record Sale</span>
                    </button>
                  )}
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className="rpk-btn-plain rpk-cta-secondary"
                      onClick={() => navigateTo('movement', 'log')}
                    >
                      <Icon name="swap" size={15} />
                      <span>Log Movement</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4 KPI Summary Cards */}
              <section aria-label="Daily inventory metrics">
                <DailyLedgerSummary
                  key={`ledger-${refreshKey}`}
                  data={dailySummary}
                  loading={dailySummaryLoading}
                  showThroughput={false}
                />
              </section>

              {/* Full-Width Sales Performance Panel */}
              <section className="hardware-panel rpk-section-card" aria-labelledby="sales-perf-heading">
                <div className="panel-heading">
                  <div className="rpk-panel-icon-badge is-berry">
                    <Icon name="sales" size={17} />
                  </div>
                  <div>
                    <h2 id="sales-perf-heading">Sales Performance &amp; Analytics</h2>
                    <p>Filter revenue, acquisition cost, net profit, and top-performing assets by period</p>
                  </div>
                </div>
                <div className="panel-body">
                  {hasAccess('SALES') ? (
                    <AnalyticsDashboard
                      key={`analytics-${refreshKey}`}
                      focusTarget={salesReportTarget}
                      onClearFocusTarget={() => setSalesReportTarget(null)}
                      onTargetFallback={handleSalesReportFallback}
                    />
                  ) : (
                    <div className="rpk-restricted-state">
                      <Icon name="lock" size={20} />
                      <span>Sales analytics are restricted to authorized personnel.</span>
                    </div>
                  )}
                </div>
              </section>

              {/* Tabbed Ledger & Warehouse Throughput Hub */}
              <section className="hardware-panel rpk-section-card" aria-labelledby="audit-hub-heading">
                <div className="panel-heading">
                  <div className="rpk-panel-icon-badge is-plum">
                    <Icon name="warehouse" size={17} />
                  </div>
                  <div>
                    <h2 id="audit-hub-heading">Operations Ledger &amp; Throughput</h2>
                    <p>Immutable stock transactions, daily shop sales, and live warehouse flow</p>
                  </div>
                </div>
                <div className="panel-body rpk-tight-top">
                  <AuditLogList
                    key={`audit-${refreshKey}`}
                    warehouseBreakdown={dailySummary?.warehouseBreakdown || []}
                    throughputLoading={dailySummaryLoading}
                    focusTarget={ledgerTarget}
                    onClearFocusTarget={() => setLedgerTarget(null)}
                  />
                </div>
              </section>
            </div>
          ) : currentView === 'sales' ? (
            /* Dedicated Sales Terminal View — Friendly POS Workspace */
            <div className="dedicated-view-container widescreen">
              <div className="movement-header-row">
                <div className="movement-header-left">
                  <h2>Sales Terminal</h2>
                  <p>Pick items from live shop stock, adjust quantities, and record customer sales in seconds.</p>
                </div>
                {user && user.role !== 'USER' && (
                  <button
                    type="button"
                    className="rpk-btn-plain rpk-cta-secondary"
                    onClick={() => navigateTo('dashboard')}
                  >
                    <Icon name="arrowLeft" size={15} />
                    <span>Back to Dashboard</span>
                  </button>
                )}
              </div>

              <SalesForm
                key={`sales-${refreshKey}`}
                onTransactionComplete={handleTransactionComplete}
                focusTarget={salesTarget}
                onClearFocusTarget={() => setSalesTarget(null)}
                onTargetMissing={handleSalesTargetMissing}
              />

              <div className="view-footer-info">
                <p>Completed sales automatically update shop inventory, log to the Immutable Transaction Ledger, and refresh daily revenue &amp; profit analytics.</p>
              </div>
            </div>
          ) : (
            /* Dedicated Warehouse & Operations View */
            <div className="dedicated-view-container widescreen">
              <div className="movement-header-row">
                <div className="movement-header-left">
                  <h2>Warehouse Operations</h2>
                  <p>Restock or dispatch inventory, transfer between locations, and manage your hardware catalog.</p>
                </div>
                {user && user.role !== 'USER' && (
                  <button
                    type="button"
                    className="rpk-btn-plain rpk-cta-secondary"
                    onClick={() => navigateTo('dashboard')}
                  >
                    <Icon name="arrowLeft" size={15} />
                    <span>Back to Dashboard</span>
                  </button>
                )}
              </div>

              {/* Persistent Operation Tabs Strip */}
              <div className="hardware-panel rpk-op-tabs-strip">
                <div className="operation-tabs-header">
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'log' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('log')}
                    >
                      <Icon name="swap" size={14} /> Log Movement
                    </button>
                  )}
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'register' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('register')}
                    >
                      <Icon name="plusBox" size={14} /> Register Asset
                    </button>
                  )}
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'category' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('category')}
                    >
                      <Icon name="folder" size={14} /> Categories
                    </button>
                  )}
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'transfer' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('transfer')}
                    >
                      <Icon name="truck" size={14} /> Transfer
                    </button>
                  )}
                  {hasAccess('WAREHOUSE') && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'catalog' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('catalog')}
                    >
                      <Icon name="warehouse" size={14} /> Catalog
                    </button>
                  )}
                  {user && user.role !== 'USER' && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'locations' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('locations')}
                    >
                      <Icon name="building" size={14} /> Facilities
                    </button>
                  )}
                  {user && user.role !== 'USER' && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'bulk' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('bulk')}
                    >
                      <Icon name="upload" size={14} /> Bulk Import
                    </button>
                  )}
                  {user && user.role === 'SUPER_ADMIN' && (
                    <button
                      type="button"
                      className={`operation-tab-btn ${activeOpTab === 'users' ? 'active' : ''}`}
                      onClick={() => setActiveOpTab('users')}
                    >
                      <Icon name="users" size={14} /> Users
                    </button>
                  )}
                </div>
              </div>

              {activeOpTab === 'log' ? (
                <StockMovementForm
                  key={`movement-${refreshKey}`}
                  preselectedProductId={preselectedProductId}
                  focusTarget={movementTarget}
                  onClearFocusTarget={() => setMovementTarget(null)}
                  onTransactionComplete={handleTransactionComplete}
                />
              ) : activeOpTab === 'register' ? (
                <ProductCreatorForm
                  key={`creator-${refreshKey}`}
                  onProductCreated={handleTransactionComplete}
                />
              ) : activeOpTab === 'transfer' ? (
                <StockTransferForm
                  key={`transfer-${refreshKey}`}
                  onTransferComplete={handleTransactionComplete}
                />
              ) : activeOpTab === 'category' ? (
                <CategoryManager
                  key={`categories-${refreshKey}`}
                  onCategoryAdded={handleTransactionComplete}
                />
              ) : activeOpTab === 'locations' && user && user.role !== 'USER' ? (
                <LocationManager
                  key={`locations-${refreshKey}`}
                  onLocationAdded={handleTransactionComplete}
                />
              ) : activeOpTab === 'bulk' && user && user.role !== 'USER' ? (
                <BulkImporter
                  key={`bulk-${refreshKey}`}
                  onImportComplete={handleTransactionComplete}
                />
              ) : activeOpTab === 'users' && user && user.role === 'SUPER_ADMIN' ? (
                <UserAdmin key={`users-${refreshKey}`} />
              ) : (
                <div className="hardware-panel category-accent">
                  <div className="panel-heading">
                    <div className="panel-indicator"></div>
                    <div>
                      <h2>Active Hardware Registry Reference</h2>
                      <p>Search, filter, export, manage, or decommission registered hardware assets</p>
                    </div>
                  </div>
                  <div className="panel-body">
                    <ProductInventoryList
                      key={`registry-${refreshKey}`}
                      preselectedProductId={preselectedProductId}
                      onClearPreselected={() => setPreselectedProductId(null)}
                    />
                  </div>
                </div>
              )}

              <div className="view-footer-info">
                <p>Transactions recorded here are logged to the Immutable Transaction Ledger and impact real-time Closing Stock calculations.</p>
              </div>
            </div>
          )}
        </main>

        <footer className="hardware-footer">
          <p>Real Peekrah Company Limited &bull; Hardware Asset &amp; Inventory Ledger &bull; 2026</p>
        </footer>
      </div>

      {/* Real-Time Search Modal */}
      {searchOpen && (
        <div className="search-modal-overlay" onClick={closeSearchModal}>
          <div className="search-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="search-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="rpk-panel-icon-badge is-plum" style={{ width: 28, height: 28, borderRadius: 7 }}>
                  <Icon name="search" size={14} />
                </span>
                <h2>Real-Time Inventory Query</h2>
              </div>
              <button type="button" className="rpk-btn-plain close-modal-btn" onClick={closeSearchModal} aria-label="Close search modal">
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className="search-modal-body">
              <ProductSearch
                key={`global-search-${refreshKey}-${searchInitialQuery}-${searchAutoExpandProductId || ''}`}
                initialQuery={searchInitialQuery}
                autoExpandProductId={searchAutoExpandProductId}
              />
            </div>
          </div>
        </div>
      )}

      {/* Embedded Virtual User Manual */}
      <SystemManual isOpen={manualOpen} onClose={() => setManualOpen(false)} />

      <style jsx global>{`
        :root {
          /* Real Peekrah Brand Tokens (aligned with Logo.png & Login.jsx) */
          --rpk-plum-deep: #210726;
          --rpk-plum-mid: #3a0f42;
          --rpk-plum: #581860;
          --rpk-plum-soft: #f5eef7;
          --rpk-berry: #b02050;
          --rpk-berry-hover: #961942;
          --rpk-berry-soft: #fdf2f6;
          --rpk-accent-text: #581860;

          /* Legacy --hw-* variables mapped to Real Peekrah palette so all sub-views stay cohesive */
          --hw-orange: #581860;
          --hw-orange-hover: #b02050;
          --hw-steel: #475569;
          --hw-charcoal: #0f172a;
          --hw-slate-dark: #0f172a;
          --hw-bg: #f5f2f7;
          --hw-panel-bg: #ffffff;
          --hw-border: #e4e1ea;
          --hw-radius: 12px;
          --hw-shadow: 0 1px 2px rgba(33, 7, 38, 0.05), 0 8px 22px -8px rgba(33, 7, 38, 0.1);
          --hw-green: #059669;
          --hw-red: #dc2626;
          --hw-blue: #0284c7;
          --hw-indigo: #581860;
          --hw-bg-light: #faf9fc;
          --hw-dark-bg: #210726;
        }

        /* Dark Theme Tokens */
        .hardware-hims-app.dark-theme {
          --rpk-plum-soft: rgba(176, 32, 80, 0.14);
          --rpk-berry-soft: rgba(176, 32, 80, 0.16);
          --rpk-accent-text: #f08cb0;

          --hw-orange: #b02050;
          --hw-orange-hover: #cb2e62;
          --hw-bg: #0d0914;
          --hw-panel-bg: #18141f;
          --hw-border: #2c2438;
          --hw-slate-dark: #f1eff5;
          --hw-bg-light: #120f19;
          --hw-charcoal: #f8f7fa;
          --hw-steel: #a79db8;
          --hw-shadow: 0 4px 18px rgba(0, 0, 0, 0.42);
          --hw-dark-bg: #16041a;
        }

        html, body {
          margin: 0;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background-color: var(--hw-bg);
          color: var(--hw-slate-dark);
          -webkit-font-smoothing: antialiased;
          max-width: 100vw;
          overflow-x: hidden;
        }

        /* ================= Full-Width Shell + Dropdown Nav Menu ================= */
        .rpk-app-shell {
          position: relative;
          isolation: isolate;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          min-height: 100dvh;
          background-color: var(--hw-bg);
          color: var(--hw-slate-dark);
          transition: background-color 0.2s ease, color 0.2s ease;
        }

        .rpk-nav-menu-container {
          position: relative;
          flex-shrink: 0;
        }

        .rpk-menu-btn.is-open {
          color: #ffffff;
          border-color: var(--rpk-plum);
          background: linear-gradient(135deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }

        .rpk-topbar-brand-badge {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #ffffff;
          border: 1px solid var(--hw-border);
          box-shadow: 0 2px 8px rgba(33, 7, 38, 0.12);
          overflow: hidden;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .rpk-nav-dropdown {
          position: absolute;
          top: calc(100% + 10px);
          left: 0;
          width: 276px;
          max-width: calc(100vw - 24px);
          max-height: calc(100dvh - 84px);
          background: linear-gradient(180deg, #210726 0%, #2f0b36 58%, #3c1041 100%);
          color: #f3eaf5;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          box-shadow: 0 22px 48px -12px rgba(21, 7, 26, 0.5);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          z-index: 1100;
          animation: fadeIn 0.16s ease-out;
        }

        .hardware-hims-app.dark-theme .rpk-nav-dropdown {
          background: linear-gradient(180deg, #16041a 0%, #210726 62%, #2c0b31 100%);
          border-color: rgba(255, 255, 255, 0.12);
        }

        .rpk-dropdown-brand {
          height: 60px;
          padding: 0 16px;
          display: flex;
          align-items: center;
          border-bottom: 1px solid rgba(255, 255, 255, 0.09);
          flex-shrink: 0;
        }

        .rpk-brand-trigger {
          display: flex;
          align-items: center;
          gap: 11px;
          color: inherit;
          text-align: left;
          min-width: 0;
        }

        .rpk-brand-badge {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #ffffff;
          border: 1.5px solid rgba(255, 255, 255, 0.9);
          box-shadow: 0 6px 16px rgba(10, 2, 14, 0.35);
          overflow: hidden;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .rpk-brand-logo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .rpk-brand-copy {
          display: flex;
          flex-direction: column;
          line-height: 1.15;
          white-space: nowrap;
          overflow: hidden;
        }

        .rpk-brand-copy strong {
          font-size: 13.5px;
          font-weight: 700;
          letter-spacing: 0.02em;
          color: #ffffff;
        }

        .rpk-brand-copy small {
          font-size: 10.5px;
          font-weight: 500;
          color: #ceb8d4;
          letter-spacing: 0.04em;
          margin-top: 2px;
        }

        .rpk-dropdown-nav {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .rpk-nav-group {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .rpk-nav-group-label {
          padding: 0 10px 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: rgba(216, 194, 224, 0.62);
          white-space: nowrap;
        }

        .rpk-nav-item {
          position: relative;
          width: 100%;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 9px 11px;
          border: none;
          border-radius: 8px;
          background: transparent;
          color: #e2d3e7;
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          white-space: nowrap;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .rpk-nav-item:hover {
          background-color: rgba(255, 255, 255, 0.08);
          color: #ffffff;
        }

        .rpk-nav-item.is-active {
          background: linear-gradient(90deg, rgba(176, 32, 80, 0.34) 0%, rgba(176, 32, 80, 0.14) 100%);
          color: #ffffff;
          font-weight: 600;
        }

        .rpk-nav-item.is-active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 7px;
          bottom: 7px;
          width: 3px;
          border-radius: 0 3px 3px 0;
          background-color: #ec5a8a;
        }

        .rpk-nav-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          opacity: 0.9;
        }

        .rpk-nav-item.is-active .rpk-nav-icon {
          color: #f8a4c0;
          opacity: 1;
        }

        .rpk-dropdown-footer {
          padding: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex-shrink: 0;
        }

        .rpk-user-card {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 9px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.05);
          min-width: 0;
        }

        .rpk-user-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, #b02050 0%, #d94c7a 100%);
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .rpk-user-info {
          display: flex;
          flex-direction: column;
          min-width: 0;
          line-height: 1.25;
        }

        .rpk-user-info strong {
          font-size: 13px;
          font-weight: 600;
          color: #ffffff;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .rpk-user-info span {
          font-size: 11px;
          color: #cab3d1;
          white-space: nowrap;
        }

        .rpk-logout-btn {
          color: #e9c9d4;
        }

        .rpk-logout-btn:hover {
          background-color: rgba(220, 38, 38, 0.22);
          color: #fecaca;
        }

        /* ================= Main Area & Topbar ================= */
        .rpk-main-area {
          position: relative;
          z-index: 1;
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          min-height: 100dvh;
        }

        .rpk-topbar {
          position: sticky;
          top: 0;
          z-index: 30;
          height: 68px;
          padding: 0 28px;
          background-color: rgba(255, 255, 255, 0.84);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(88, 24, 96, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .hardware-hims-app.dark-theme .rpk-topbar {
          background-color: rgba(20, 15, 28, 0.82);
          border-bottom-color: rgba(255, 255, 255, 0.08);
        }

        .rpk-topbar-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .rpk-topbar-title {
          min-width: 0;
        }

        .rpk-topbar-title h1 {
          margin: 0;
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--hw-charcoal);
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .rpk-topbar-title p {
          margin: 1px 0 0;
          font-size: 12px;
          color: var(--hw-steel);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .rpk-topbar-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .rpk-icon-btn {
          position: relative;
          width: 38px;
          height: 38px;
          border-radius: 9px;
          border: 1px solid var(--hw-border);
          background-color: var(--hw-panel-bg);
          color: var(--hw-steel);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
        }

        .rpk-icon-btn:hover {
          color: var(--rpk-accent-text);
          border-color: var(--rpk-berry);
          background-color: var(--rpk-berry-soft);
        }

        .rpk-search-pill {
          height: 38px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid var(--hw-border);
          background-color: var(--hw-bg-light);
          color: var(--hw-steel);
          font-family: inherit;
          font-size: 13px;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
        }

        .rpk-search-pill:hover {
          border-color: var(--rpk-plum);
          color: var(--rpk-accent-text);
          background-color: var(--rpk-plum-soft);
        }

        .rpk-btn-plain {
          background: transparent;
          border: none;
          padding: 0;
          font-family: inherit;
          cursor: pointer;
          color: inherit;
        }

        /* ================= Notifications Popover ================= */
        .notification-bell-container {
          position: relative;
        }

        .bell-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          background-color: var(--rpk-berry);
          color: #ffffff;
          border-radius: 999px;
          padding: 2px 5px;
          font-size: 10px;
          font-weight: 700;
          border: 2px solid var(--hw-panel-bg);
          min-width: 18px;
          text-align: center;
          line-height: 1.1;
        }

        .notifications-popover {
          position: absolute;
          top: 46px;
          right: 0;
          width: 360px;
          max-width: calc(100vw - 24px);
          background-color: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          box-shadow: 0 18px 40px -10px rgba(21, 7, 26, 0.22);
          z-index: 1000;
          overflow: hidden;
          animation: fadeIn 0.18s ease-out;
        }

        .popover-header {
          padding: 12px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--hw-border);
          background-color: var(--hw-bg-light);
        }

        .popover-header h3 {
          margin: 0;
          font-size: 12.5px;
          font-weight: 700;
          color: var(--hw-charcoal);
          letter-spacing: 0.02em;
        }

        .btn-mark-all {
          color: var(--rpk-berry);
          font-size: 11.5px;
          font-weight: 600;
        }

        .btn-mark-all:hover {
          text-decoration: underline;
        }

        .popover-body {
          max-height: 360px;
          overflow-y: auto;
        }

        .no-notifications {
          padding: 28px 16px;
          text-align: center;
          color: var(--hw-steel);
          font-size: 13px;
          margin: 0;
        }

        .notifications-list {
          display: flex;
          flex-direction: column;
        }

        .notification-item {
          display: flex;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--hw-border);
          cursor: pointer;
          align-items: flex-start;
          transition: background-color 0.15s ease;
        }

        .notification-item:last-child {
          border-bottom: none;
        }

        .notification-item:hover {
          background-color: var(--hw-bg-light);
        }

        .notification-item:focus-visible {
          outline: 2px solid var(--rpk-plum);
          outline-offset: -2px;
          background-color: var(--hw-bg-light);
        }

        .notification-item.unread {
          background-color: var(--rpk-berry-soft);
        }

        .notification-icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .notification-icon.is-alert {
          background: #fee2e2;
          color: #dc2626;
        }

        .notification-icon.is-sale {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        .notification-icon.is-in {
          background: #ecfdf5;
          color: #059669;
        }

        .notification-icon.is-tx {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .hardware-hims-app.dark-theme .notification-icon.is-alert {
          background: rgba(220, 38, 38, 0.2);
          color: #fca5a5;
        }

        .hardware-hims-app.dark-theme .notification-icon.is-sale {
          background: rgba(176, 32, 80, 0.22);
          color: #f48cb0;
        }

        .hardware-hims-app.dark-theme .notification-icon.is-in {
          background: rgba(5, 150, 105, 0.2);
          color: #34d399;
        }

        .notification-details {
          display: flex;
          flex-direction: column;
          gap: 3px;
          flex: 1;
          min-width: 0;
        }

        .notification-title-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }

        .notification-title {
          font-size: 12px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .unread-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background-color: var(--rpk-berry);
          flex-shrink: 0;
        }

        .notification-msg {
          margin: 0;
          font-size: 11.5px;
          color: var(--hw-steel);
          line-height: 1.4;
        }

        .notification-time {
          font-size: 10.5px;
          color: #94a3b8;
        }

        .notification-resolve-btn {
          align-self: center;
          background-color: var(--rpk-berry);
          color: #ffffff;
          border-radius: 6px;
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 600;
          flex-shrink: 0;
          white-space: nowrap;
        }

        .notification-resolve-btn:hover {
          background-color: var(--rpk-berry-hover);
        }

        .notification-link-btn {
          align-self: center;
          background-color: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          border: 1px solid var(--hw-border);
          border-radius: 6px;
          padding: 5px 9px;
          font-size: 11px;
          font-weight: 600;
          flex-shrink: 0;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .notification-item:hover .notification-link-btn,
        .notification-link-btn:hover {
          border-color: var(--rpk-plum);
          background-color: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        .hardware-hims-app.dark-theme .notification-item:hover .notification-link-btn,
        .hardware-hims-app.dark-theme .notification-link-btn:hover {
          color: #f48cb0;
          border-color: #d94c7a;
        }

        /* ================= Banners ================= */
        .rpk-banners {
          display: flex;
          flex-direction: column;
        }

        .global-alert-banner {
          padding: 10px 28px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          font-size: 13px;
          border-bottom: 1px solid transparent;
        }

        .low-stock-banner {
          background-color: #fdf2f6;
          border-bottom-color: #f4cad8;
          color: #881337;
        }

        .hardware-hims-app.dark-theme .low-stock-banner {
          background-color: rgba(176, 32, 80, 0.16);
          border-bottom-color: rgba(217, 76, 122, 0.35);
          color: #fecdd3;
        }

        .offline-banner {
          background-color: #fffbeb;
          border-bottom-color: #fde68a;
          color: #92400e;
        }

        .hardware-hims-app.dark-theme .offline-banner {
          background-color: rgba(217, 119, 6, 0.16);
          border-bottom-color: rgba(245, 158, 11, 0.35);
          color: #fde68a;
        }

        .sync-banner {
          background-color: #ecfdf5;
          border-bottom-color: #a7f3d0;
          color: #065f46;
        }

        .hardware-hims-app.dark-theme .sync-banner {
          background-color: rgba(5, 150, 105, 0.18);
          border-bottom-color: rgba(16, 185, 129, 0.35);
          color: #a7f3d0;
        }

        .alert-content {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 500;
        }

        .alert-sync-spinner {
          display: inline-flex;
          animation: spin-sync 1.2s linear infinite;
        }

        @keyframes spin-sync {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .alert-action-btn {
          background-color: var(--rpk-berry);
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 7px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          transition: background-color 0.15s ease;
        }

        .alert-action-btn:hover {
          background-color: var(--rpk-berry-hover);
        }

        /* ================= Workspace Content ================= */
        .hardware-workspace {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          padding: 28px;
          box-sizing: border-box;
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .rpk-dashboard-stack {
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-width: 0;
        }

        .rpk-dashboard-intro {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }

        .rpk-dashboard-intro h2 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.025em;
          color: var(--hw-charcoal);
          line-height: 1.2;
        }

        .rpk-dashboard-intro p {
          margin: 4px 0 0;
          font-size: 13.5px;
          color: var(--hw-steel);
        }

        .rpk-quick-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .rpk-cta-primary,
        .rpk-cta-secondary {
          height: 40px;
          padding: 0 16px;
          border-radius: 9px;
          font-size: 13.5px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
          transition: transform 0.14s ease, box-shadow 0.16s ease, background-color 0.15s ease, border-color 0.15s ease;
        }

        .rpk-cta-primary {
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 60%, var(--rpk-berry) 100%);
          color: #ffffff;
          box-shadow: 0 6px 16px -6px rgba(88, 24, 96, 0.55);
        }

        .rpk-cta-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 10px 20px -6px rgba(88, 24, 96, 0.62);
        }

        .rpk-cta-secondary {
          background-color: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          border: 1px solid var(--hw-border);
        }

        .rpk-cta-secondary:hover {
          border-color: var(--rpk-plum);
          color: var(--rpk-accent-text);
          background-color: var(--rpk-plum-soft);
        }

        /* ================= Panels & Cards ================= */
        .hardware-panel {
          background: var(--hw-panel-bg);
          border-radius: var(--hw-radius);
          border: 1px solid var(--hw-border);
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }

        .rpk-section-card {
          border-radius: 14px;
        }

        .primary-accent { border-top: 3px solid var(--rpk-plum); }
        .category-accent { border-top: 3px solid var(--rpk-berry); }

        .panel-heading {
          padding: 18px 22px;
          background-color: var(--hw-panel-bg);
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          align-items: center;
          gap: 13px;
          text-align: left;
        }

        .rpk-panel-icon-badge {
          width: 36px;
          height: 36px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .rpk-panel-icon-badge.is-plum {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .rpk-panel-icon-badge.is-berry {
          background: var(--rpk-berry-soft);
          color: var(--rpk-berry);
        }

        .hardware-hims-app.dark-theme .rpk-panel-icon-badge.is-berry {
          color: #f48cb0;
        }

        .panel-indicator {
          width: 8px;
          height: 8px;
          background-color: var(--rpk-berry);
          border-radius: 2px;
          flex-shrink: 0;
        }

        .panel-heading h2 {
          margin: 0;
          font-size: 15.5px;
          font-weight: 700;
          color: var(--hw-charcoal);
          letter-spacing: -0.015em;
        }

        .panel-heading p {
          margin: 2px 0 0;
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .panel-body {
          padding: 22px;
        }

        .panel-body.rpk-tight-top {
          padding: 16px 22px 22px;
        }

        .rpk-restricted-state {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 40px 20px;
          color: var(--hw-steel);
          font-size: 13.5px;
          background: var(--hw-bg-light);
          border-radius: 10px;
          border: 1px dashed var(--hw-border);
        }

        /* ================= Sub-Views (Sales / Warehouse) ================= */
        .dedicated-view-container.widescreen {
          max-width: 1480px;
          margin: 0 auto;
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .movement-header-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
          flex-wrap: wrap;
        }

        .movement-header-left h2 {
          margin: 0;
          font-size: 22px;
          font-weight: 700;
          color: var(--hw-charcoal);
          letter-spacing: -0.02em;
        }

        .movement-header-left p {
          margin: 4px 0 0;
          font-size: 13px;
          color: var(--hw-steel);
        }

        .movement-widescreen-grid {
          display: grid;
          grid-template-columns: 1.35fr 1fr;
          gap: 24px;
          align-items: start;
        }

        .movement-col-left,
        .movement-col-right {
          min-width: 0;
        }

        @media (max-width: 1200px) {
          .movement-widescreen-grid {
            grid-template-columns: 1fr;
          }
        }

        .full-height-panel {
          height: 100%;
          display: flex;
          flex-direction: column;
        }

        .full-height-panel .panel-body {
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          padding: 18px;
        }

        .operation-tabs-panel {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-width: 0;
        }

        .rpk-op-tabs-strip {
          border-radius: 12px;
        }

        .rpk-op-tabs-strip .operation-tabs-header {
          border-bottom: none;
        }

        .operation-tabs-header {
          display: flex;
          flex-wrap: wrap;
          background-color: var(--hw-bg-light);
          border-bottom: 1px solid var(--hw-border);
          padding: 6px 10px 0;
          gap: 2px;
        }

        .operation-tab-btn {
          background: transparent !important;
          border: none !important;
          border-radius: 7px 7px 0 0 !important;
          color: var(--hw-steel) !important;
          padding: 10px 12px !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.15s ease !important;
          border-bottom: 2px solid transparent !important;
        }

        .operation-tab-btn:hover {
          background-color: var(--rpk-plum-soft) !important;
          color: var(--rpk-accent-text) !important;
        }

        .operation-tab-btn.active {
          background-color: var(--hw-panel-bg) !important;
          color: var(--rpk-accent-text) !important;
          border-bottom: 2px solid var(--rpk-berry) !important;
        }

        .tab-content-wrapper {
          animation: fadeIn 0.18s ease-out;
        }

        .tab-intro {
          border-bottom: 1px dashed var(--hw-border);
          padding-bottom: 14px;
          margin-bottom: 18px;
        }

        .tab-intro h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: var(--hw-charcoal);
        }

        .tab-intro p {
          margin: 4px 0 0;
          font-size: 12.5px;
          color: var(--hw-steel);
        }

        .large-padding {
          padding: 24px;
        }

        .view-footer-info {
          font-size: 12.5px;
          color: var(--hw-steel);
          text-align: center;
        }

        /* ================= Search Modal ================= */
        .search-modal-overlay {
          position: fixed;
          inset: 0;
          background-color: rgba(21, 7, 26, 0.55);
          backdrop-filter: blur(6px);
          z-index: 2000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: modalFadeIn 0.18s ease-out;
        }

        .search-modal-content {
          background-color: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 14px;
          width: 100%;
          max-width: 820px;
          box-shadow: 0 25px 50px -12px rgba(21, 7, 26, 0.35);
          animation: modalSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          overflow: hidden;
        }

        .search-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid var(--hw-border);
          background-color: var(--hw-bg-light);
        }

        .search-modal-header h2 {
          margin: 0;
          font-size: 15px;
          color: var(--hw-charcoal);
          font-weight: 700;
        }

        .close-modal-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--hw-steel);
        }

        .close-modal-btn:hover {
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .search-modal-body {
          padding: 20px;
          max-height: 78vh;
          overflow-y: auto;
        }

        /* ================= Legacy Sub-Component Global Compatibility ================= */
        .hardware-hims-app.dark-theme select,
        .hardware-hims-app.dark-theme input,
        .hardware-hims-app.dark-theme textarea {
          background-color: #120f19 !important;
          color: #f8f7fa !important;
          border-color: #362c45 !important;
        }

        .hardware-hims-app.dark-theme label,
        .hardware-hims-app.dark-theme .input-group label,
        .hardware-hims-app.dark-theme .form-group label {
          color: #b4a9c4 !important;
        }

        .hardware-hims-app.dark-theme strong,
        .hardware-hims-app.dark-theme .strong {
          color: #f8f7fa !important;
        }

        .hardware-hims-app.dark-theme h3,
        .hardware-hims-app.dark-theme h4,
        .hardware-hims-app.dark-theme .tab-intro h3,
        .hardware-hims-app.dark-theme .allocation-box h4 {
          color: #f8f7fa !important;
        }

        .hardware-hims-app.dark-theme p,
        .hardware-hims-app.dark-theme .tab-intro p,
        .hardware-hims-app.dark-theme .view-footer-info p {
          color: #a79db8 !important;
        }

        .hardware-hims-app.dark-theme .sku-code {
          background-color: #241d2e !important;
          color: #f48cb0 !important;
        }

        .hardware-hims-app.dark-theme .table-wrapper {
          border-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .card-inside-row,
        .hardware-hims-app.dark-theme .allocation-box,
        .hardware-hims-app.dark-theme .stock-info-banner,
        .hardware-hims-app.dark-theme .invoice-summary-box,
        .hardware-hims-app.dark-theme .price-preview-input,
        .hardware-hims-app.dark-theme .modal-quick-movement,
        .hardware-hims-app.dark-theme .modal-footer-close {
          background-color: var(--hw-bg-light) !important;
          border-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .modal-container,
        .hardware-hims-app.dark-theme .modal-body-split,
        .hardware-hims-app.dark-theme .location-item {
          background-color: var(--hw-panel-bg) !important;
          border-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .radio-label {
          background-color: var(--hw-panel-bg) !important;
          color: var(--hw-steel) !important;
          border-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .radio-label.active {
          background-color: rgba(176, 32, 80, 0.18) !important;
          color: #f48cb0 !important;
          border-color: #d94c7a !important;
        }

        .hardware-hims-app.dark-theme .toggle-btn,
        .hardware-hims-app.dark-theme .btn-secondary {
          background-color: var(--hw-bg-light) !important;
          color: var(--hw-steel) !important;
          border-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .toggle-btn.active {
          background-color: var(--rpk-plum) !important;
          color: #ffffff !important;
          border-color: var(--rpk-plum) !important;
        }

        .hardware-hims-app.dark-theme .preview-table th,
        .hardware-hims-app.dark-theme .breakdown-table th {
          background-color: var(--hw-bg-light) !important;
          color: var(--hw-steel) !important;
          border-bottom-color: var(--hw-border) !important;
        }

        .hardware-hims-app.dark-theme .preview-table td,
        .hardware-hims-app.dark-theme .breakdown-table td {
          border-bottom-color: var(--hw-border) !important;
          color: var(--hw-slate-dark) !important;
        }

        input, select {
          border-radius: 8px;
          border: 1px solid #d5d0de;
          padding: 9px 12px;
          font-size: 13.5px;
          background-color: #ffffff;
        }

        input:focus, select:focus {
          border-color: var(--rpk-plum);
          box-shadow: 0 0 0 3px rgba(88, 24, 96, 0.1);
          outline: none;
        }

        /* Unified Table Styling */
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }

        th {
          background-color: var(--hw-bg-light);
          color: var(--hw-steel);
          font-weight: 600;
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 0.05em;
          padding: 11px 14px;
          border-bottom: 1px solid var(--hw-border);
          text-align: left;
        }

        td {
          padding: 12px 14px;
          border-bottom: 1px solid var(--hw-border);
          vertical-align: middle;
          color: var(--hw-slate-dark);
        }

        tbody tr:last-child td {
          border-bottom: none;
        }

        tbody tr:hover {
          background-color: var(--hw-bg-light);
        }

        .ref-table-wrapper, .table-wrapper, .product-results {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        /* Legacy primary button defaults scoped away from new shell buttons */
        .rpk-workspace-legacy,
        .dedicated-view-container button:not(.rpk-btn-plain):not(.operation-tab-btn),
        .search-modal-body button:not(.rpk-btn-plain),
        .btn-submit,
        .btn-create-submit {
          border-radius: 8px;
          background-color: var(--hw-orange);
          border: none;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
          padding: 10px 16px;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .dedicated-view-container button:not(.rpk-btn-plain):not(.operation-tab-btn):hover,
        .search-modal-body button:not(.rpk-btn-plain):hover,
        .btn-submit:hover,
        .btn-create-submit:hover {
          background-color: var(--hw-orange-hover);
        }

        .row-low-stock { background-color: #fdf2f6 !important; }
        .hardware-hims-app.dark-theme .row-low-stock { background-color: rgba(176, 32, 80, 0.12) !important; }
        .low-stock-badge { background-color: var(--rpk-berry) !important; }
        .card { box-shadow: none !important; padding: 0 !important; background: transparent !important; }
        .card h2, .product-search-container h2, .audit-log-container h2, .category-manager-container h2 { display: none !important; }

        /* Footer */
        .hardware-footer {
          margin-top: auto;
          padding: 18px 28px;
          text-align: center;
          font-size: 12px;
          color: var(--hw-steel);
          border-top: 1px solid rgba(88, 24, 96, 0.09);
          background-color: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
        }

        .hardware-hims-app.dark-theme .hardware-footer {
          border-top-color: rgba(255, 255, 255, 0.08);
          background-color: rgba(20, 15, 28, 0.72);
        }

        .hardware-footer p {
          margin: 0;
        }

        /* Toast Notification */
        .global-toast-notification {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 10000;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border-radius: 10px;
          box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.22);
          font-size: 13px;
          font-weight: 500;
          animation: slideInRight 0.26s cubic-bezier(0.16, 1, 0.3, 1), fadeOut 0.45s ease-out 4s forwards;
          max-width: 420px;
        }

        .global-toast-notification.success {
          background-color: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
          border-left: 4px solid #059669;
        }

        .global-toast-notification.error {
          background-color: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
          border-left: 4px solid #dc2626;
        }

        .global-toast-notification.info {
          background-color: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
          border: 1px solid #dec8e4;
          border-left: 4px solid var(--rpk-plum);
        }

        .hardware-hims-app.dark-theme .global-toast-notification.info {
          border-color: rgba(217, 76, 122, 0.35);
          border-left-color: #d94c7a;
        }

        .toast-icon { display: inline-flex; flex-shrink: 0; }
        .toast-message { flex-grow: 1; line-height: 1.4; }
        .toast-close { display: inline-flex; opacity: 0.7; }
        .toast-close:hover { opacity: 1; }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { transform: translateX(120%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; visibility: hidden; }
        }

        /* Custom Scrollbar */
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background-color: rgba(88, 24, 96, 0.25); border-radius: 999px; }
        ::-webkit-scrollbar-thumb:hover { background-color: rgba(176, 32, 80, 0.55); }

        /* ================= Mobile & Tablet ================= */
        @media (max-width: 1024px) {
          .rpk-topbar {
            padding: 0 16px;
          }

          .rpk-topbar-title p {
            display: none;
          }

          .rpk-search-pill span {
            display: none;
          }

          .rpk-search-pill {
            width: 38px;
            padding: 0;
            justify-content: center;
          }

          .global-alert-banner {
            padding: 10px 16px;
            flex-wrap: wrap;
          }

          .hardware-workspace {
            padding: 18px 16px 24px;
          }

          .panel-heading {
            padding: 15px 16px;
          }

          .panel-body,
          .panel-body.rpk-tight-top,
          .large-padding {
            padding: 16px;
          }
        }

        @media (max-width: 640px) {
          .rpk-topbar-brand-badge {
            display: none;
          }

          .rpk-nav-dropdown {
            width: min(296px, calc(100vw - 24px));
          }

          .rpk-dashboard-intro h2 {
            font-size: 20px;
          }

          .rpk-quick-actions {
            width: 100%;
          }

          .rpk-cta-primary,
          .rpk-cta-secondary {
            flex: 1;
            justify-content: center;
          }

          .global-toast-notification {
            top: 12px;
            right: 12px;
            left: 12px;
            max-width: none;
          }

          .hardware-footer {
            padding: 14px 16px;
          }
        }

        /* Ensure clean print output when exporting executive PDF report */
        @media print {
          html, body,
          .rpk-app-shell {
            background: #ffffff !important;
          }

          .rpk-ambient-bg,
          .rpk-nav-dropdown,
          .rpk-topbar,
          .rpk-banners,
          .rpk-seasonal-slot,
          .hardware-footer,
          .rpk-dashboard-intro,
          .global-toast-notification {
            display: none !important;
          }

          .rpk-main-area,
          .hardware-workspace,
          .rpk-section-card {
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }

          .panel-heading {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default App;

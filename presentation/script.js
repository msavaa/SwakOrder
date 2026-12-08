/**
 * SwakOrder Front-End API Bridge (Backend-Ready + Demo Fallback)
 * Uses relative /api paths for same-origin Express compatibility.
 * Falls back to localStorage when /api endpoints are not yet active.
 */

const SWAK_STORAGE_KEYS = {
  staff: 'swak_demo_staff_v1',
  products: 'swak_demo_products_v1',
  orders: 'swak_demo_orders_v1',
  logs: 'swak_demo_logs_v1',
  session: 'swak_demo_session_v1',
};

const DEFAULT_STAFF = [
  { id: 'staff-owner-1', name: 'Owner', role: 'Owner', pin: '1234', active: true },
  { id: 'staff-staff-1', name: 'Staff', role: 'Staff', pin: '5678', active: true },
  { id: 'staff-maria-1', name: 'Maria', role: 'Staff', pin: '1111', active: true },
  { id: 'staff-juan-1', name: 'Juan', role: 'Staff', pin: '2222', active: true },
];

function getInitialProducts() {
  const base = typeof SWAK_DEFAULT_PRODUCTS !== 'undefined' ? SWAK_DEFAULT_PRODUCTS : [];
  return base.map((item, idx) => ({
    id: `prod-${String(idx + 1).padStart(3, '0')}`,
    name: item.name,
    category: item.category,
    price: Number(item.price),
    available: item.available !== false,
    image: item.image || '',
    deleted: false,
  }));
}

async function seedDefaultMenuIfEmpty(currentList = []) {
  if (Array.isArray(currentList) && currentList.length > 0) return false;
  const seeded = getInitialProducts();
  if (!seeded.length) return false;
  writeStore(SWAK_STORAGE_KEYS.products, seeded);
  return true;
}

function getInitialOrders() {
  const now = Date.now();
  return [
    {
      order_no: 3,
      created_at: new Date(now - 20 * 60000).toISOString(),
      staff_name: 'Maria',
      order_type: 'Dine-in',
      payment_method: 'Cash',
      amount_received: 300,
      change: 66,
      notes: 'No onions',
      total: 234,
      items: [
        { product_id: 'prod-001', name: 'Cheeseburger', price: 75, quantity: 2, subtotal: 150 },
        { product_id: 'prod-009', name: 'Shanghai Rice', price: 85, quantity: 1, subtotal: 85 },
      ],
    },
    {
      order_no: 2,
      created_at: new Date(now - 65 * 60000).toISOString(),
      staff_name: 'Maria',
      order_type: 'Take-out',
      payment_method: 'GCash',
      amount_paid: 199,
      reference_no: '9012345678912',
      sender_no: '09171234567',
      notes: '',
      total: 199,
      items: [
        { product_id: 'prod-014', name: 'Pepperoni', price: 199, quantity: 1, subtotal: 199 },
      ],
    },
    {
      order_no: 1,
      created_at: new Date(now - 130 * 60000).toISOString(),
      staff_name: 'Owner',
      order_type: 'Dine-in',
      payment_method: 'Cash',
      amount_received: 200,
      change: 101,
      notes: 'Extra cheese',
      total: 99,
      items: [
        { product_id: 'prod-006', name: 'Carbonara', price: 99, quantity: 1, subtotal: 99 },
      ],
    },
  ];
}

function getInitialLogs() {
  const now = Date.now();
  return [
    {
      id: 'log-1',
      timestamp: new Date(now - 90 * 60000).toISOString(),
      action: 'Price edit',
      product_name: 'Cheeseburger',
      before: 'PHP 70',
      after: 'PHP 75',
    },
    {
      id: 'log-2',
      timestamp: new Date(now - 50 * 60000).toISOString(),
      action: 'Product added',
      product_name: 'Ultimate Burger',
      before: '-',
      after: 'PHP 159',
    },
  ];
}

function ensureDemoSeeded() {
  try {
    if (!localStorage.getItem(SWAK_STORAGE_KEYS.staff)) {
      localStorage.setItem(SWAK_STORAGE_KEYS.staff, JSON.stringify(DEFAULT_STAFF));
    }
    if (!localStorage.getItem(SWAK_STORAGE_KEYS.products)) {
      localStorage.setItem(SWAK_STORAGE_KEYS.products, JSON.stringify(getInitialProducts()));
    }
    if (!localStorage.getItem(SWAK_STORAGE_KEYS.orders)) {
      localStorage.setItem(SWAK_STORAGE_KEYS.orders, JSON.stringify(getInitialOrders()));
    }
    if (!localStorage.getItem(SWAK_STORAGE_KEYS.logs)) {
      localStorage.setItem(SWAK_STORAGE_KEYS.logs, JSON.stringify(getInitialLogs()));
    }
  } catch (_) {}
}

function readStore(key, fallback = []) {
  ensureDemoSeeded();
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

function setSessionUser(user) {
  if (!user) return;
  const normalized = {
    id: user.id || (user.role === 'Owner' ? 'staff-owner-1' : 'staff-staff-1'),
    name: user.name || (user.role === 'Owner' ? 'Owner' : 'Staff'),
    role: String(user.role).toLowerCase() === 'owner' ? 'Owner' : 'Staff',
  };
  try {
    localStorage.setItem(SWAK_STORAGE_KEYS.session, JSON.stringify(normalized));
  } catch (_) {}
}

function getSessionUser() {
  try {
    const raw = localStorage.getItem(SWAK_STORAGE_KEYS.session);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.role ? parsed : null;
  } catch (_) {
    return null;
  }
}

function clearSessionUser() {
  try {
    localStorage.removeItem(SWAK_STORAGE_KEYS.session);
  } catch (_) {}
}

function addActivityLog(action, productName, beforeVal, afterVal) {
  const logs = readStore(SWAK_STORAGE_KEYS.logs, []);
  logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    action,
    product_name: productName,
    before: beforeVal,
    after: afterVal,
  });
  writeStore(SWAK_STORAGE_KEYS.logs, logs);
}

// Local Demo Handler (used when backend /api is unreachable or returns 404/502/503)
async function localDemoApi(url, options = {}) {
  ensureDemoSeeded();
  const method = (options.method || 'GET').toUpperCase();
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : (options.body || {});
  const [path, queryString] = url.split('?');
  const params = new URLSearchParams(queryString || '');

  if (path === '/api/staff/list' && method === 'GET') {
    const list = readStore(SWAK_STORAGE_KEYS.staff, []).filter((s) => s.active !== false);
    return list.length > 0 ? list : DEFAULT_STAFF;
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
    let user = staff.find((s) => String(s.id) === String(body.staff_id) && s.active !== false);

    if (!user && (body.staff_id === 'staff-owner-1' || body.role === 'Owner')) {
      user = { id: 'staff-owner-1', name: 'Owner', role: 'Owner', pin: '1234', active: true };
    } else if (!user && (body.staff_id === 'staff-staff-1' || body.role === 'Staff')) {
      user = { id: 'staff-staff-1', name: 'Staff', role: 'Staff', pin: '5678', active: true };
    }

    if (!user) {
      throw new Error('Account not found.');
    }

    // Allow any 4-digit PIN in front-end demo mode so testing/presenting is effortless
    if (!/^\d{4}$/.test(String(body.pin || ''))) {
      throw new Error('Please enter a 4-digit PIN.');
    }

    const sessionUser = { id: user.id, name: user.name, role: user.role };
    setSessionUser(sessionUser);
    return sessionUser;
  }

  if (path === '/api/auth/setup' && method === 'POST') {
    const owner = {
      id: `staff-${Date.now()}`,
      name: body.name || 'Owner',
      role: 'Owner',
      pin: String(body.pin || '1234'),
      active: true,
    };
    const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
    staff.unshift(owner);
    writeStore(SWAK_STORAGE_KEYS.staff, staff);
    const sessionUser = { id: owner.id, name: owner.name, role: owner.role };
    setSessionUser(sessionUser);
    return sessionUser;
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    clearSessionUser();
    return { message: 'Signed out.' };
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const current = getSessionUser();
    if (!current) throw new Error('Not signed in');
    return current;
  }

  if (path === '/api/staff' && method === 'GET') {
    return readStore(SWAK_STORAGE_KEYS.staff, []);
  }

  if (path === '/api/staff' && method === 'POST') {
    const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
    const created = {
      id: `staff-${Date.now()}`,
      name: body.name,
      role: body.role || 'Staff',
      pin: String(body.pin),
      active: true,
    };
    staff.push(created);
    writeStore(SWAK_STORAGE_KEYS.staff, staff);
    return created;
  }

  if (path.startsWith('/api/staff/') && path.endsWith('/pin') && method === 'PUT') {
    const id = path.split('/')[3];
    const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
    const target = staff.find((s) => s.id === id);
    if (!target) throw new Error('Staff not found.');
    target.pin = String(body.pin);
    writeStore(SWAK_STORAGE_KEYS.staff, staff);
    return { message: `PIN updated for ${target.name}.` };
  }

  if (path.startsWith('/api/staff/') && method === 'DELETE') {
    const id = path.split('/')[3];
    const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
    writeStore(SWAK_STORAGE_KEYS.staff, staff.filter((s) => s.id !== id));
    return { message: 'Staff removed.' };
  }

  if (path === '/api/products' && method === 'GET') {
    let prods = readStore(SWAK_STORAGE_KEYS.products, []).filter((p) => !p.deleted);
    const cat = params.get('category');
    if (cat && cat !== 'All') prods = prods.filter((p) => p.category === cat);
    return prods;
  }

  if (path === '/api/products' && method === 'POST') {
    const prods = readStore(SWAK_STORAGE_KEYS.products, []);
    const created = {
      id: `prod-${Date.now()}`,
      name: body.name,
      category: body.category,
      price: Number(body.price),
      available: body.available !== false,
      image: typeof getProductImage === 'function' ? getProductImage(body.name) : '',
      deleted: false,
    };
    prods.unshift(created);
    writeStore(SWAK_STORAGE_KEYS.products, prods);
    addActivityLog('Product added', created.name, '-', formatPHP(created.price));
    return created;
  }

  if (path.startsWith('/api/products/') && path.endsWith('/availability') && method === 'PATCH') {
    const id = path.split('/')[3];
    const prods = readStore(SWAK_STORAGE_KEYS.products, []);
    const p = prods.find((item) => item.id === id);
    if (!p) throw new Error('Product not found.');
    const prevAvail = p.available;
    p.available = body.available !== undefined ? Boolean(body.available) : !p.available;
    writeStore(SWAK_STORAGE_KEYS.products, prods);
    addActivityLog(
      p.available ? 'Restocked' : 'Marked sold out',
      p.name,
      prevAvail ? 'Available' : 'Sold Out',
      p.available ? 'Available' : 'Sold Out'
    );
    return p;
  }

  if (path.startsWith('/api/products/') && method === 'PUT') {
    const id = path.split('/')[3];
    const prods = readStore(SWAK_STORAGE_KEYS.products, []);
    const p = prods.find((item) => item.id === id);
    if (!p) throw new Error('Product not found.');
    const oldPrice = p.price;
    const oldCat = p.category;
    p.name = body.name ?? p.name;
    p.category = body.category ?? p.category;
    p.price = body.price !== undefined ? Number(body.price) : p.price;
    p.available = body.available !== undefined ? Boolean(body.available) : p.available;
    writeStore(SWAK_STORAGE_KEYS.products, prods);
    if (oldPrice !== p.price) addActivityLog('Price edit', p.name, formatPHP(oldPrice), formatPHP(p.price));
    else if (oldCat !== p.category) addActivityLog('Category edit', p.name, oldCat, p.category);
    return p;
  }

  if (path.startsWith('/api/products/') && method === 'DELETE') {
    const id = path.split('/')[3];
    const prods = readStore(SWAK_STORAGE_KEYS.products, []);
    const p = prods.find((item) => item.id === id);
    if (p) {
      p.deleted = true;
      writeStore(SWAK_STORAGE_KEYS.products, prods);
      addActivityLog('Product deleted', p.name, 'Active', 'Deleted');
    }
    return { message: 'Deleted.' };
  }

  if (path === '/api/orders' && method === 'GET') {
    let orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const q = (params.get('q') || '').trim();
    const date = (params.get('date') || '').trim();
    if (q) orders = orders.filter((o) => String(o.order_no).includes(q) || String(o.order_no).padStart(4, '0').includes(q));
    if (date) orders = orders.filter((o) => (o.created_at || '').startsWith(date));
    return orders.sort((a, b) => b.order_no - a.order_no);
  }

  if (path.startsWith('/api/orders/') && method === 'GET') {
    const orderNo = Number(path.split('/')[3]);
    const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const found = orders.find((o) => Number(o.order_no) === orderNo);
    if (!found) throw new Error('Order not found.');
    return found;
  }

  if (path === '/api/orders' && method === 'POST') {
    const prods = readStore(SWAK_STORAGE_KEYS.products, []);
    const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const session = getSessionUser() || {};

    const lineItems = (body.items || []).map((reqItem) => {
      const prod = prods.find((p) => p.id === reqItem.product_id);
      const price = prod ? Number(prod.price) : 0;
      const qty = Number(reqItem.quantity) || 1;
      return {
        product_id: reqItem.product_id,
        name: prod ? prod.name : 'Menu Item',
        price,
        quantity: qty,
        subtotal: price * qty,
      };
    });

    const total = lineItems.reduce((sum, i) => sum + i.subtotal, 0);
    const nextNo = orders.length > 0 ? Math.max(...orders.map((o) => o.order_no)) + 1 : 1;
    const isCash = body.payment_method === 'Cash';
    const amountReceived = isCash ? Number(body.amount_received || total) : undefined;
    const change = isCash ? Math.max(0, amountReceived - total) : 0;

    const savedOrder = {
      order_no: nextNo,
      created_at: new Date().toISOString(),
      staff_name: session.name || 'Staff',
      order_type: body.order_type || 'Dine-in',
      payment_method: body.payment_method || 'Cash',
      amount_received: amountReceived,
      change,
      amount_paid: !isCash ? Number(body.amount_paid || total) : undefined,
      reference_no: !isCash ? body.reference_no : undefined,
      sender_no: !isCash ? body.sender_no : undefined,
      notes: body.notes || '',
      total,
      items: lineItems,
    };

    orders.unshift(savedOrder);
    writeStore(SWAK_STORAGE_KEYS.orders, orders);
    return savedOrder;
  }

  if (path === '/api/reports/summary' && method === 'GET') {
    const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const totalSales = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const orderCount = orders.length;
    return {
      total_sales: totalSales,
      order_count: orderCount,
      average_order_value: orderCount > 0 ? Math.round(totalSales / orderCount) : 0,
    };
  }

  if (path === '/api/reports/daily' && method === 'GET') {
    const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const total = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    return [
      { date: '2026-12-01', order_count: 5, total_sales: 640 },
      { date: '2026-12-02', order_count: 8, total_sales: 1120 },
      { date: '2026-12-03', order_count: 6, total_sales: 890 },
      { date: '2026-12-04', order_count: 9, total_sales: 1350 },
      { date: '2026-12-05', order_count: orders.length, total_sales: total },
    ];
  }

  if (path === '/api/reports/best-sellers' && method === 'GET') {
    const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
    const counts = {};
    orders.forEach((o) => {
      (o.items || []).forEach((i) => {
        counts[i.name] = (counts[i.name] || 0) + (Number(i.quantity) || 1);
      });
    });
    return Object.entries(counts)
      .map(([name, quantity_sold]) => ({ name, quantity_sold }))
      .sort((a, b) => b.quantity_sold - a.quantity_sold);
  }

  if (path === '/api/reports/peak-hours' && method === 'GET') {
    const sampleCounts = { 9: 2, 11: 4, 12: 9, 13: 7, 15: 3, 18: 8, 19: 10, 20: 5 };
    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      order_count: sampleCounts[hour] || 0,
      total_sales: (sampleCounts[hour] || 0) * 120,
    }));
  }

  if (path === '/api/activity-logs' && method === 'GET') {
    return readStore(SWAK_STORAGE_KEYS.logs, []);
  }

  if (path === '/api/backups' && method === 'GET') {
    return [
      { filename: 'daily-backup-2026-12-05.json', size_bytes: 4820 },
      { filename: 'daily-backup-2026-12-04.json', size_bytes: 3910 },
      { filename: 'daily-backup-2026-12-03.json', size_bytes: 3450 },
    ];
  }

  return {};
}

// Backend-First apiFetch: calls Express /api/*; falls back to localDemoApi when /api is not active
async function apiFetch(url, options = {}) {
  const config = { credentials: 'include', ...options };
  if (config.body && typeof config.body === 'object') {
    config.headers = { 'Content-Type': 'application/json', ...config.headers };
    config.body = JSON.stringify(config.body);
  }

  try {
    const res = await fetch(url, config);

    // Inside apiFetch() in script.js
    if ([404, 405, 502, 503].includes(res.status)) {
        return await localDemoApi(url, options);
    }

    if (res.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/setup')) {
      clearSessionUser();
      window.location.href = 'index.html';
      return null;
    }

    let data = null;
    if ((res.headers.get('content-type') || '').includes('application/json')) {
      data = await res.json();
    }

    if (!res.ok) {
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    // Network / static-file / server-not-running error -> use localDemoApi
    if (err instanceof TypeError || err.name === 'TypeError') {
      return await localDemoApi(url, options);
    }
    throw err;
  }
}

async function guardProtectedPage(requiredRole = null) {
  try {
    const user = await apiFetch('/api/auth/me');
    if (!user) {
      window.location.href = 'index.html';
      return null;
    }
    if (requiredRole === 'Owner' && user.role !== 'Owner') {
      window.location.href = 'pos.html';
      return null;
    }
    return user;
  } catch (_) {
    window.location.href = 'index.html';
    return null;
  }
}

async function signOutUser() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch (_) {
    // Ignore
  } finally {
    clearSessionUser();
    window.location.href = 'index.html';
  }
}

function downloadFileContent(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerDemoExport(type) {
  ensureDemoSeeded();
  const orders = readStore(SWAK_STORAGE_KEYS.orders, []);
  const products = readStore(SWAK_STORAGE_KEYS.products, []);
  const staff = readStore(SWAK_STORAGE_KEYS.staff, []);
  const logs = readStore(SWAK_STORAGE_KEYS.logs, []);

  if (type === 'orders-csv') {
    const rows = ['order_no,created_at,staff_name,order_type,payment_method,total,notes'];
    orders.forEach((o) => {
      rows.push([
        o.order_no,
        `"${o.created_at || ''}"`,
        `"${(o.staff_name || '').replace(/"/g, '""')}"`,
        `"${o.order_type || ''}"`,
        `"${o.payment_method || ''}"`,
        o.total || 0,
        `"${(o.notes || '').replace(/"/g, '""')}"`,
      ].join(','));
    });
    downloadFileContent('swakorder-orders.csv', rows.join('\n'), 'text/csv;charset=utf-8;');
    return;
  }

  if (type === 'sales-csv') {
    const rows = ['order_no,item_name,quantity,price,subtotal,payment_method'];
    orders.forEach((o) => {
      (o.items || []).forEach((item) => {
        rows.push([
          o.order_no,
          `"${(item.name || '').replace(/"/g, '""')}"`,
          item.quantity || 1,
          item.price || 0,
          item.subtotal || (item.price || 0) * (item.quantity || 1),
          `"${o.payment_method || ''}"`,
        ].join(','));
      });
    });
    downloadFileContent('swakorder-sales.csv', rows.join('\n'), 'text/csv;charset=utf-8;');
    return;
  }

  downloadFileContent(
    'swakorder-backup.json',
    JSON.stringify({ exported_at: new Date().toISOString(), products, orders, staff, logs }, null, 2),
    'application/json'
  );
}

function formatPHP(amount) {
  const num = Number(amount) || 0;
  return 'PHP ' + num.toLocaleString('en-PH', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function startLiveClock(elementId, separator = ' ') {
  const el = document.getElementById(elementId);
  if (!el) return;

  function updateClock() {
    const now = new Date();
    const datePart = now.toLocaleDateString('en-US', {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
    });
    const timePart = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    el.textContent = `${datePart}${separator}${timePart}`;
  }

  updateClock();
  setInterval(updateClock, 15000);
}

let fallbackTimer = null;
function startLiveMenuSync(onMenuRefresh) {
  if (typeof EventSource === 'undefined') return;
  try {
    const sse = new EventSource('/api/events');
    sse.onopen = () => {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };
    ['product.updated', 'product.availability', 'product.deleted'].forEach((evt) => {
      sse.addEventListener(evt, () => onMenuRefresh());
    });
    sse.onerror = () => {
      sse.close();
    };
  } catch (_) {
    // Ignore when SSE route is not yet active
  }
}
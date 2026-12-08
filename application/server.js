const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'swakorder-local-secret-change-me';

const ROOT_DIR = process.env.SWAK_ROOT_DIR
  ? path.resolve(process.env.SWAK_ROOT_DIR)
  : path.resolve(__dirname, '..');

const PRESENTATION_DIR = path.join(ROOT_DIR, 'presentation');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

const FILES = {
  staff: path.join(DATA_DIR, 'staff.json'),
  products: path.join(DATA_DIR, 'products.json'),
  orders: path.join(DATA_DIR, 'orders.json'),
  logs: path.join(DATA_DIR, 'activity-logs.json'),
};

app.use(express.json());
app.use(express.static(PRESENTATION_DIR));

function ensureDirectoriesAndSeed() {
  fs.mkdirSync(PRESENTATION_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  if (!fs.existsSync(FILES.staff)) {
    const seedStaff = [
      { id: 1, name: 'Owner', pin_hash: hashPin('1234'), role: 'Owner', active: true, deleted: false },
      { id: 2, name: 'Staff', pin_hash: hashPin('5678'), role: 'Staff', active: true, deleted: false },
      { id: 3, name: 'Maria', pin_hash: hashPin('1111'), role: 'Staff', active: true, deleted: false },
    ];
    writeJson(FILES.staff, seedStaff);
  }

  if (!fs.existsSync(FILES.products)) {
    const seedProducts = [
      { id: 1, name: 'Cheeseburger', category: 'Burgers', price: 75, available: true, deleted: false },
      { id: 2, name: 'Cheesy Bacon Burger', category: 'Burgers', price: 105, available: true, deleted: false },
      { id: 3, name: 'Chicken Burger', category: 'Burgers', price: 89, available: true, deleted: false },
      { id: 4, name: 'Ultimate Burger', category: 'Burgers', price: 159, available: true, deleted: false },
      { id: 5, name: 'Spaghetti', category: 'Pasta', price: 79, available: true, deleted: false },
      { id: 6, name: 'Carbonara', category: 'Pasta', price: 99, available: true, deleted: false },
      { id: 7, name: 'Mac & Cheese', category: 'Pasta', price: 95, available: true, deleted: false },
      { id: 8, name: 'Chicken Pesto', category: 'Pasta', price: 119, available: true, deleted: false },
      { id: 9, name: 'Shanghai Rice', category: 'Rice Meals', price: 85, available: true, deleted: false },
      { id: 10, name: 'Lechon Kawali', category: 'Rice Meals', price: 129, available: true, deleted: false },
      { id: 11, name: 'Buttered Shrimp', category: 'Rice Meals', price: 145, available: true, deleted: false },
      { id: 12, name: 'Chicken Cordon Bleu', category: 'Rice Meals', price: 135, available: true, deleted: false },
      { id: 13, name: 'Hawaiian', category: 'Pizza', price: 189, available: true, deleted: false },
      { id: 14, name: 'Pepperoni', category: 'Pizza', price: 199, available: true, deleted: false },
      { id: 15, name: 'Cheese', category: 'Pizza', price: 169, available: true, deleted: false },
      { id: 16, name: 'Mushroom', category: 'Pizza', price: 179, available: true, deleted: false },
    ];
    writeJson(FILES.products, seedProducts);
  }

  if (!fs.existsSync(FILES.orders)) {
    writeJson(FILES.orders, []);
  }

  if (!fs.existsSync(FILES.logs)) {
    writeJson(FILES.logs, []);
  }
}

function readJson(filePath, fallback = []) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_) {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function hashPin(pin) {
  const salt = crypto.randomBytes(8).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derivedBuf = crypto.scryptSync(String(pin), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derivedBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, keyBuf);
}

function signSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySession(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch (_) {
    return null;
  }
}

function getCookies(req) {
  const header = req.headers.cookie || '';
  return header.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      acc[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
    return acc;
  }, {});
}

function getCurrentUser(req) {
  const cookies = getCookies(req);
  return verifySession(cookies.swak_session);
}

function requireAuth(req, res, next) {
  const user = getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  req.user = user;
  next();
}

function requireOwner(req, res, next) {
  const user = getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  if (user.role !== 'Owner') return res.status(403).json({ error: 'Owner access required' });
  req.user = user;
  next();
}

function logActivity(action, productId, beforeVal, afterVal) {
  const logs = readJson(FILES.logs, []);
  logs.unshift({
    id: logs.length > 0 ? Math.max(...logs.map((l) => Number(l.id) || 0)) + 1 : 1,
    timestamp: new Date().toISOString(),
    action,
    product_id: productId,
    before: String(beforeVal ?? '-'),
    after: String(afterVal ?? '-'),
  });
  writeJson(FILES.logs, logs);
}

const sseClients = new Set();
function broadcastEvent(eventName, data) {
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

// ==================== AUTH ROUTES ====================
app.get('/api/staff/list', (req, res) => {
  const staff = readJson(FILES.staff, []).filter((s) => !s.deleted && s.active !== false);
  res.json(staff.map(({ id, name, role, active }) => ({ id, name, role, active })));
});

app.post('/api/auth/login', (req, res) => {
  const { staff_id, pin } = req.body || {};
  const staff = readJson(FILES.staff, []).filter((s) => !s.deleted && s.active !== false);
  const member = staff.find((s) => String(s.id) === String(staff_id));
  if (!member || !verifyPin(pin, member.pin_hash)) {
    return res.status(401).json({ error: 'Invalid selection or PIN.' });
  }
  const sessionPayload = { id: member.id, name: member.name, role: member.role };
  res.setHeader(
    'Set-Cookie',
    `swak_session=${encodeURIComponent(signSession(sessionPayload))}; HttpOnly; SameSite=Lax; Path=/`
  );
  res.json(sessionPayload);
});

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'swak_session=; HttpOnly; Max-Age=0; SameSite=Lax; Path=/');
  res.json({ message: 'Signed out.' });
});

app.get('/api/auth/me', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  res.json(user);
});

// ==================== PRODUCTS ROUTES ====================
app.get('/api/products', (req, res) => {
  let products = readJson(FILES.products, []).filter((p) => !p.deleted);
  if (req.query.category && req.query.category !== 'All') {
    products = products.filter((p) => p.category === req.query.category);
  }
  res.json(products);
});

app.post('/api/products', requireOwner, (req, res) => {
  const { name, category, price, available } = req.body || {};
  if (!name || !category || Number(price) <= 0) {
    return res.status(400).json({ error: 'Valid name, category, and price are required.' });
  }
  const products = readJson(FILES.products, []);
  const nextId = products.length > 0 ? Math.max(...products.map((p) => Number(p.id) || 0)) + 1 : 1;
  const created = {
    id: nextId,
    name: String(name).trim(),
    category: String(category).trim(),
    price: Number(price),
    available: available !== false,
    deleted: false,
  };
  products.push(created);
  writeJson(FILES.products, products);
  logActivity('Product added', created.id, '-', `PHP ${created.price}`);
  broadcastEvent('product.updated', created);
  res.status(201).json(created);
});

app.put('/api/products/:id', requireOwner, (req, res) => {
  const id = Number(req.params.id);
  const products = readJson(FILES.products, []);
  const prod = products.find((p) => Number(p.id) === id && !p.deleted);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });

  const oldPrice = prod.price;
  const oldName = prod.name;
  const oldCat = prod.category;

  if (req.body.name !== undefined) prod.name = String(req.body.name).trim();
  if (req.body.category !== undefined) prod.category = String(req.body.category).trim();
  if (req.body.price !== undefined) prod.price = Number(req.body.price);
  if (req.body.available !== undefined) prod.available = Boolean(req.body.available);

  writeJson(FILES.products, products);

  if (oldPrice !== prod.price) {
    logActivity('Price edit', prod.id, `PHP ${oldPrice}`, `PHP ${prod.price}`);
  }
  if (oldName !== prod.name) {
    logActivity('Name edit', prod.id, oldName, prod.name);
  }
  if (oldCat !== prod.category) {
    logActivity('Category edit', prod.id, oldCat, prod.category);
  }

  broadcastEvent('product.updated', prod);
  res.json(prod);
});

app.patch('/api/products/:id/availability', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const products = readJson(FILES.products, []);
  const prod = products.find((p) => Number(p.id) === id && !p.deleted);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });

  const prev = prod.available;
  prod.available = req.body.available !== undefined ? Boolean(req.body.available) : !prod.available;
  writeJson(FILES.products, products);
  logActivity(
    prod.available ? 'Restocked' : 'Marked sold out',
    prod.id,
    prev ? 'Available' : 'Sold Out',
    prod.available ? 'Available' : 'Sold Out'
  );
  broadcastEvent('product.availability', prod);
  res.json(prod);
});

app.delete('/api/products/:id', requireOwner, (req, res) => {
  const id = Number(req.params.id);
  const products = readJson(FILES.products, []);
  const prod = products.find((p) => Number(p.id) === id);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });
  prod.deleted = true;
  writeJson(FILES.products, products);
  logActivity('Product deleted', prod.id, 'Active', 'Deleted');
  broadcastEvent('product.deleted', { id });
  res.json({ message: 'Product archived.' });
});

// ==================== ORDERS ROUTES ====================
app.get('/api/orders', requireAuth, (req, res) => {
  let orders = readJson(FILES.orders, []).filter((o) => !o.deleted);
  const q = String(req.query.q || '').trim();
  const date = String(req.query.date || '').trim();
  if (q) {
    orders = orders.filter(
      (o) => String(o.order_no).includes(q) || String(o.order_no).padStart(4, '0').includes(q)
    );
  }
  if (date) {
    orders = orders.filter((o) => String(o.created_at || '').startsWith(date));
  }
  res.json(orders.sort((a, b) => Number(b.order_no) - Number(a.order_no)));
});

app.get('/api/orders/:orderNo', requireAuth, (req, res) => {
  const orderNo = Number(req.params.orderNo);
  const order = readJson(FILES.orders, []).find((o) => Number(o.order_no) === orderNo && !o.deleted);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
});

app.post('/api/orders', requireAuth, (req, res) => {
  const { items = [], notes = '', order_type = 'Dine-in', payment_method = 'Cash' } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  const products = readJson(FILES.products, []).filter((p) => !p.deleted);
  const resolvedItems = [];
  let authoritativeTotal = 0;

  for (const reqItem of items) {
    const prod = products.find(
      (p) => Number(p.id) === Number(reqItem.product_id) || String(p.id) === String(reqItem.product_id)
    );
    if (!prod || !prod.available) {
      return res.status(400).json({ error: `Item unavailable: ${prod ? prod.name : reqItem.product_id}` });
    }
    const qty = Math.max(1, parseInt(reqItem.quantity, 10) || 1);
    const unitPrice = Number(prod.price);
    const lineTotal = unitPrice * qty;
    authoritativeTotal += lineTotal;
    resolvedItems.push({
      name: prod.name,
      quantity: qty,
      unit_price: unitPrice,
      subtotal: lineTotal,
    });
  }

  const orders = readJson(FILES.orders, []);
  const nextOrderNo = orders.length > 0 ? Math.max(...orders.map((o) => Number(o.order_no) || 0)) + 1 : 1;

  const isCash = payment_method === 'Cash';
  const amountReceived = isCash ? Number(req.body.amount_received || 0) : null;
  if (isCash && amountReceived < authoritativeTotal) {
    return res.status(400).json({ error: 'Amount received is less than order total.' });
  }

  const referenceNo = !isCash ? String(req.body.reference_no || '').trim() : null;
  if (!isCash && !/^\d+$/.test(referenceNo)) {
    return res.status(400).json({ error: 'GCash reference number must contain digits only.' });
  }

  const newOrder = {
    order_no: nextOrderNo,
    created_at: new Date().toISOString(),
    items: resolvedItems,
    notes: String(notes).trim(),
    total: authoritativeTotal,
    order_type,
    payment_method,
    amount_paid: !isCash ? Number(req.body.amount_paid || authoritativeTotal) : null,
    amount_received: isCash ? amountReceived : null,
    change: isCash ? Math.max(0, amountReceived - authoritativeTotal) : 0,
    reference_no: referenceNo,
    sender_no: !isCash ? String(req.body.sender_no || '').trim() : null,
    staff_name: req.user.name,
    deleted: false,
  };

  orders.push(newOrder);
  writeJson(FILES.orders, orders);
  res.status(201).json(newOrder);
});

// ==================== ANALYTICS, LOGS, STAFF & BACKUPS ====================
app.get('/api/reports/summary', requireOwner, (req, res) => {
  const orders = readJson(FILES.orders, []).filter((o) => !o.deleted);
  const totalSales = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const orderCount = orders.length;
  res.json({
    total_sales: totalSales,
    order_count: orderCount,
    average_order_value: orderCount > 0 ? Math.round(totalSales / orderCount) : 0,
  });
});

app.get('/api/reports/daily', requireOwner, (req, res) => {
  const orders = readJson(FILES.orders, []).filter((o) => !o.deleted);
  const byDate = {};
  for (const o of orders) {
    const day = String(o.created_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    if (!byDate[day]) byDate[day] = { date: day, order_count: 0, total_sales: 0 };
    byDate[day].order_count += 1;
    byDate[day].total_sales += Number(o.total || 0);
  }
  res.json(Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date)));
});

app.get('/api/reports/best-sellers', requireOwner, (req, res) => {
  const orders = readJson(FILES.orders, []).filter((o) => !o.deleted);
  const counts = {};
  for (const o of orders) {
    for (const item of o.items || []) {
      counts[item.name] = (counts[item.name] || 0) + Number(item.quantity || 1);
    }
  }
  res.json(
    Object.entries(counts)
      .map(([name, quantity_sold]) => ({ name, quantity_sold }))
      .sort((a, b) => b.quantity_sold - a.quantity_sold)
  );
});

app.get('/api/reports/peak-hours', requireOwner, (req, res) => {
  const orders = readJson(FILES.orders, []).filter((o) => !o.deleted);
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, order_count: 0, total_sales: 0 }));
  for (const o of orders) {
    const hr = new Date(o.created_at).getHours();
    if (!Number.isNaN(hr) && hours[hr]) {
      hours[hr].order_count += 1;
      hours[hr].total_sales += Number(o.total || 0);
    }
  }
  res.json(hours);
});

app.get('/api/activity-logs', requireOwner, (req, res) => {
  const logs = readJson(FILES.logs, []);
  const products = readJson(FILES.products, []);
  res.json(
    logs.map((l) => {
      const prod = products.find((p) => Number(p.id) === Number(l.product_id));
      return { ...l, product_name: prod ? prod.name : `#${l.product_id}` };
    })
  );
});

app.get('/api/staff', requireOwner, (req, res) => {
  const staff = readJson(FILES.staff, []).filter((s) => !s.deleted);
  res.json(staff.map(({ id, name, role, active }) => ({ id, name, role, active })));
});

app.post('/api/staff', requireOwner, (req, res) => {
  const { name, pin, pin_confirm, role } = req.body || {};
  if (!name || !/^\d{4}$/.test(String(pin || '')) || pin !== pin_confirm) {
    return res.status(400).json({ error: 'Name and matching 4-digit PINs are required.' });
  }
  const staff = readJson(FILES.staff, []);
  const nextId = staff.length > 0 ? Math.max(...staff.map((s) => Number(s.id) || 0)) + 1 : 1;
  const created = {
    id: nextId,
    name: String(name).trim(),
    pin_hash: hashPin(pin),
    role: role === 'Owner' ? 'Owner' : 'Staff',
    active: true,
    deleted: false,
  };
  staff.push(created);
  writeJson(FILES.staff, staff);
  res.status(201).json({ id: created.id, name: created.name, role: created.role, active: created.active });
});

app.put('/api/staff/:id/pin', requireOwner, (req, res) => {
  const { pin, pin_confirm } = req.body || {};
  if (!/^\d{4}$/.test(String(pin || '')) || pin !== pin_confirm) {
    return res.status(400).json({ error: 'Matching 4-digit PINs are required.' });
  }
  const staff = readJson(FILES.staff, []);
  const member = staff.find((s) => String(s.id) === String(req.params.id) && !s.deleted);
  if (!member) return res.status(404).json({ error: 'Staff member not found.' });
  member.pin_hash = hashPin(pin);
  writeJson(FILES.staff, staff);
  res.json({ message: `PIN updated for ${member.name}.` });
});

app.delete('/api/staff/:id', requireOwner, (req, res) => {
  const staff = readJson(FILES.staff, []);
  const member = staff.find((s) => String(s.id) === String(req.params.id));
  if (!member) return res.status(404).json({ error: 'Staff member not found.' });
  member.active = false;
  member.deleted = true;
  writeJson(FILES.staff, staff);
  res.json({ message: 'Staff soft-deleted.' });
});

// ==================== DAILY BACKUP (30-DAY RETENTION) ====================
function runDailyBackup() {
  ensureDirectoriesAndSeed();
  const today = new Date().toISOString().slice(0, 10);
  const filename = `backup-${today}.json`;
  const targetPath = path.join(BACKUP_DIR, filename);

  const snapshot = {
    backed_up_at: new Date().toISOString(),
    staff: readJson(FILES.staff, []),
    products: readJson(FILES.products, []),
    orders: readJson(FILES.orders, []),
    activity_logs: readJson(FILES.logs, []),
  };
  writeJson(targetPath, snapshot);

  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  for (const file of fs.readdirSync(BACKUP_DIR)) {
    const full = path.join(BACKUP_DIR, file);
    const stat = fs.statSync(full);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(full);
    }
  }
}

app.get('/api/backups', requireOwner, (req, res) => {
  runDailyBackup();
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse()
    .map((filename) => {
      const stat = fs.statSync(path.join(BACKUP_DIR, filename));
      return { filename, size_bytes: stat.size };
    });
  res.json(files);
});

ensureDirectoriesAndSeed();
runDailyBackup();
setInterval(runDailyBackup, 12 * 60 * 60 * 1000);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SwakOrder server running on http://localhost:${PORT}`);
});
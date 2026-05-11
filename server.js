const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static('public'));

const DB_FILE = path.join(__dirname, 'db.json');

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    return { products: [], orders: [] };
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// ===== Products API =====

app.get('/api/products', (req, res) => {
  const db = loadDB();
  res.json(db.products || []);
});

app.get('/api/products/:id', (req, res) => {
  const db = loadDB();
  const product = (db.products || []).find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
  res.json(product);
});

app.post('/api/products', (req, res) => {
  const db = loadDB();
  const { name, description, price, unit, category, image, inStock } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'الاسم والسعر مطلوبان' });
  }
  const product = {
    id: generateId(),
    name,
    description: description || '',
    price: Number(price),
    unit: unit || 'قطعة',
    category: category || 'عام',
    image: image || '',
    inStock: inStock !== false,
    createdAt: new Date().toISOString()
  };
  if (!db.products) db.products = [];
  db.products.push(product);
  saveDB(db);
  res.status(201).json(product);
});

app.put('/api/products/:id', (req, res) => {
  const db = loadDB();
  const index = (db.products || []).findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'المنتج غير موجود' });
  const updated = { ...db.products[index], ...req.body, id: db.products[index].id };
  if (req.body.price) updated.price = Number(req.body.price);
  db.products[index] = updated;
  saveDB(db);
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const db = loadDB();
  const index = (db.products || []).findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'المنتج غير موجود' });
  db.products.splice(index, 1);
  saveDB(db);
  res.json({ success: true });
});

// ===== Orders API =====

app.get('/api/orders', (req, res) => {
  const db = loadDB();
  res.json(db.orders || []);
});

app.get('/api/orders/:id', (req, res) => {
  const db = loadDB();
  const order = (db.orders || []).find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
  res.json(order);
});

app.post('/api/orders', (req, res) => {
  const db = loadDB();
  const { customerName, phone, address, items, notes } = req.body;
  if (!customerName || !phone || !address || !items || !items.length) {
    return res.status(400).json({ error: 'جميع بيانات العميل والمنتجات مطلوبة' });
  }
  const orderItems = items.map(item => {
    const product = (db.products || []).find(p => p.id === item.productId);
    return {
      productId: item.productId,
      productName: product ? product.name : 'منتج غير معروف',
      quantity: Number(item.quantity),
      price: product ? product.price : 0,
      subtotal: product ? product.price * Number(item.quantity) : 0
    };
  });
  const total = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
  const order = {
    id: generateId(),
    customerName,
    phone,
    address,
    items: orderItems,
    notes: notes || '',
    total,
    status: 'جديد',
    createdAt: new Date().toISOString()
  };
  if (!db.orders) db.orders = [];
  db.orders.push(order);
  saveDB(db);
  res.status(201).json(order);
});

app.put('/api/orders/:id/status', (req, res) => {
  const db = loadDB();
  const index = (db.orders || []).findIndex(o => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'الطلب غير موجود' });
  db.orders[index].status = req.body.status;
  saveDB(db);
  res.json(db.orders[index]);
});

app.delete('/api/orders/:id', (req, res) => {
  const db = loadDB();
  const index = (db.orders || []).findIndex(o => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'الطلب غير موجود' });
  db.orders.splice(index, 1);
  saveDB(db);
  res.json({ success: true });
});

// ===== Serve pages =====

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

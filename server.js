
const express = require('express');
const fs = require('fs');
const app = express();

app.use(express.json());
app.use(express.static('public'));

const DB_FILE = 'db.json';

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    return { products: [], purchases: [], sales: [], returns: [] };
  }
  return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

app.get('/api/db', (req, res) => {
  res.json(loadDB());
});

app.post('/api/db', (req, res) => {
  saveDB(req.body);
  res.json({ success: true });
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});

import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://ttajycasjpjupdpgeadi.supabase.co';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ET1L0lgwgp72a2Vng2gcfw_yfM9aZhi';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const db = new Database('naturastore.db');

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact TEXT,
    email TEXT
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    cost REAL DEFAULT 0,
    unit_type TEXT CHECK(unit_type IN ('unit', 'weight')) NOT NULL,
    stock REAL DEFAULT 0,
    min_stock REAL DEFAULT 0,
    category_id INTEGER,
    supplier_id INTEGER,
    FOREIGN KEY(category_id) REFERENCES categories(id),
    FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    batch_number TEXT,
    expiry_date TEXT,
    quantity REAL NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    points INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    total REAL NOT NULL,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    price REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY(sale_id) REFERENCES sales(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER NOT NULL,
    total REAL NOT NULL,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    cost REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY(purchase_id) REFERENCES purchases(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS cash_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opening_date TEXT DEFAULT CURRENT_TIMESTAMP,
    closing_date TEXT,
    opening_balance REAL NOT NULL,
    closing_balance REAL,
    expected_balance REAL,
    status TEXT CHECK(status IN ('open', 'closed')) DEFAULT 'open'
  );

  CREATE TABLE IF NOT EXISTS cash_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    type TEXT CHECK(type IN ('income', 'expense', 'initial')) NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES cash_sessions(id)
  );

  -- Initial Data
  INSERT OR IGNORE INTO categories (id, name) VALUES (1, 'Frutos Secos'), (2, 'Suplementos'), (3, 'Tés e Infusiones');
  INSERT OR IGNORE INTO suppliers (id, name, contact) VALUES (1, 'Distribuidora Natural S.A.', 'Juan Pérez');
  
  INSERT OR IGNORE INTO products (id, code, name, price, cost, unit_type, stock, min_stock, category_id, supplier_id) 
  VALUES 
    (1, 'ALM001', 'Almendras Peladas', 25.50, 15.00, 'weight', 10.5, 2.0, 1, 1),
    (2, 'NUEZ01', 'Nuez Mariposa', 32.00, 20.00, 'weight', 5.0, 1.0, 1, 1),
    (3, 'MAGN01', 'Magnesio 500mg (60 caps)', 45.00, 30.00, 'unit', 20, 5, 2, 1),
    (4, 'TEV001', 'Té Verde Orgánico', 12.50, 8.00, 'unit', 15, 3, 3, 1);

  INSERT OR IGNORE INTO batches (product_id, batch_number, expiry_date, quantity)
  VALUES 
    (3, 'L-2024-001', '2025-12-31', 20),
    (4, 'L-2024-002', '2024-06-30', 15);

  INSERT OR IGNORE INTO customers (id, name, email, phone) VALUES (1, 'Cliente General', 'general@example.com', '000000000');
`);

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  
  // Products
  app.get('/api/products', async (req, res) => {
    try {
      const { data, error } = await supabase.from('products').select('*');
      if (!error && data && data.length > 0) return res.json(data);
    } catch (e) { console.error('Supabase error:', e); }
    
    const products = db.prepare('SELECT * FROM products').all();
    res.json(products);
  });

  app.post('/api/products', async (req, res) => {
    const product = req.body;
    
    // SQLite
    const info = db.prepare(`
      INSERT INTO products (code, name, price, cost, unit_type, stock, min_stock, category_id, supplier_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      product.code, product.name, product.price, product.cost, 
      product.unit_type, product.stock, product.min_stock, 
      product.category_id, product.supplier_id
    );
    const id = info.lastInsertRowid;
    
    // Supabase
    supabase.from('products').insert([product]).then(({ error }) => {
      if (error) console.error('Error saving product to Supabase:', error);
    });
    
    res.json({ id });
  });

  app.put('/api/products/:id', (req, res) => {
    const { code, name, price, cost, unit_type, stock, min_stock, category_id, supplier_id } = req.body;
    db.prepare(`
      UPDATE products SET code = ?, name = ?, price = ?, cost = ?, unit_type = ?, stock = ?, min_stock = ?, category_id = ?, supplier_id = ?
      WHERE id = ?
    `).run(code, name, price, cost, unit_type, stock, min_stock, category_id, supplier_id, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/products/:id', (req, res) => {
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Sales
  app.post('/api/sales', (req, res) => {
    const { customer_id, total, items } = req.body;
    
    const transaction = db.transaction(() => {
      const saleInfo = db.prepare('INSERT INTO sales (customer_id, total) VALUES (?, ?)').run(customer_id, total);
      const saleId = saleInfo.lastInsertRowid;

      for (const item of items) {
        db.prepare(`
          INSERT INTO sale_items (sale_id, product_id, quantity, price, subtotal)
          VALUES (?, ?, ?, ?, ?)
        `).run(saleId, item.product_id, item.quantity, item.price, item.subtotal);

        // Update Stock
        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product_id);
      }

      // Record in cash session if open
      const openSession = db.prepare("SELECT id FROM cash_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get();
      if (openSession) {
        db.prepare("INSERT INTO cash_transactions (session_id, type, amount, description) VALUES (?, 'income', ?, ?)")
          .run(openSession.id, total, `Venta #${saleId}`);
      }

      return saleId;
    });

    try {
      const id = transaction();
      res.json({ id });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Batches
  app.get('/api/batches', (req, res) => {
    const batches = db.prepare(`
      SELECT b.*, p.name as product_name 
      FROM batches b 
      JOIN products p ON b.product_id = p.id
      ORDER BY b.expiry_date ASC
    `).all();
    res.json(batches);
  });

  // Reports
  app.get('/api/reports/daily', (req, res) => {
    const sales = db.prepare(`
      SELECT date(date) as day, SUM(total) as total_sales, COUNT(id) as transaction_count
      FROM sales
      GROUP BY day
      ORDER BY day DESC
      LIMIT 30
    `).all();
    res.json(sales);
  });

  app.get('/api/reports/top-products', (req, res) => {
    const products = db.prepare(`
      SELECT p.name, SUM(si.quantity) as total_sold
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      GROUP BY p.id
      ORDER BY total_sold DESC
      LIMIT 10
    `).all();
    res.json(products);
  });

  // Supabase Health Check
  app.get('/api/supabase/health', async (req, res) => {
    try {
      // Test connection by selecting from products
      const { data, error } = await supabase.from('products').select('count', { count: 'exact', head: true });
      
      if (error) {
        return res.status(500).json({ 
          status: 'error', 
          message: error.message,
          hint: error.hint,
          details: error.details,
          code: error.code
        });
      }
      
      res.json({ status: 'connected', data });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  });

  app.post('/api/supabase/seed', async (req, res) => {
    try {
      // 1. Categories
      const { data: catData, error: catError } = await supabase.from('categories').insert([
        { name: 'Frutos Secos' },
        { name: 'Suplementos' },
        { name: 'Tés e Infusiones' },
        { name: 'Cereales' }
      ]).select();
      if (catError) throw catError;

      // 2. Suppliers
      const { data: supData, error: supError } = await supabase.from('suppliers').insert([
        { name: 'Distribuidora Natural S.A.', contact: 'Juan Pérez', email: 'juan@natural.com' },
        { name: 'BioVida Mayorista', contact: 'Ana García', email: 'ana@biovida.com' }
      ]).select();
      if (supError) throw supError;

      // 3. Products
      const { data: prodData, error: prodError } = await supabase.from('products').insert([
        { 
          code: '7790001', 
          name: 'Nueces Mariposa Extra', 
          price: 1200, 
          cost: 800, 
          unit_type: 'weight', 
          stock: 15.5, 
          category_id: catData[0].id,
          supplier_id: supData[0].id
        },
        { 
          code: '7790002', 
          name: 'Almendras Non Pareil', 
          price: 1500, 
          cost: 1000, 
          unit_type: 'weight', 
          stock: 10, 
          category_id: catData[0].id,
          supplier_id: supData[0].id
        },
        { 
          code: '8890001', 
          name: 'Proteína Whey 1kg', 
          price: 4500, 
          cost: 3200, 
          unit_type: 'unit', 
          stock: 5, 
          category_id: catData[1].id,
          supplier_id: supData[1].id
        }
      ]).select();
      if (prodError) throw prodError;

      // 4. Customers
      const { data: custData, error: custError } = await supabase.from('customers').insert([
        { name: 'Consumidor Final', points: 0 },
        { name: 'María López', phone: '1122334455', points: 150 }
      ]).select();
      if (custError) throw custError;

      // 5. Cash Sessions
      const { data: sessionData, error: sessionError } = await supabase.from('cash_sessions').insert([
        { opening_balance: 5000, status: 'open' }
      ]).select();
      if (sessionError) throw sessionError;

      // 6. Sales
      const { data: saleData, error: saleError } = await supabase.from('sales').insert([
        { customer_id: custData[1].id, total: 2700 }
      ]).select();
      if (saleError) throw saleError;

      // 7. Sale Items
      const { error: saleItemsError } = await supabase.from('sale_items').insert([
        { sale_id: saleData[0].id, product_id: prodData[0].id, quantity: 1, price: 1200, subtotal: 1200 },
        { sale_id: saleData[0].id, product_id: prodData[1].id, quantity: 1, price: 1500, subtotal: 1500 }
      ]);
      if (saleItemsError) throw saleItemsError;

      // 8. Cash Transactions
      const { error: transError } = await supabase.from('cash_transactions').insert([
        { session_id: sessionData[0].id, type: 'initial', amount: 5000, description: 'Apertura de caja' },
        { session_id: sessionData[0].id, type: 'income', amount: 2700, description: `Venta #${saleData[0].id}` }
      ]);
      if (transError) throw transError;

      // 9. Purchases
      const { data: purchaseData, error: purchaseError } = await supabase.from('purchases').insert([
        { supplier_id: supData[0].id, total: 8000 }
      ]).select();
      if (purchaseError) throw purchaseError;

      // 10. Purchase Items
      const { error: purchaseItemsError } = await supabase.from('purchase_items').insert([
        { purchase_id: purchaseData[0].id, product_id: prodData[0].id, quantity: 10, cost: 800, subtotal: 8000 }
      ]);
      if (purchaseItemsError) throw purchaseItemsError;

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // Categories
  app.get('/api/categories', async (req, res) => {
    try {
      // Try Supabase first
      const { data, error } = await supabase.from('categories').select('*');
      if (!error && data && data.length > 0) {
        return res.json(data);
      }
    } catch (e) {
      console.error('Supabase error, falling back to SQLite:', e);
    }
    
    const categories = db.prepare('SELECT * FROM categories').all();
    res.json(categories);
  });

  app.post('/api/categories', async (req, res) => {
    const { name } = req.body;
    
    // Save to SQLite
    const info = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
    const id = info.lastInsertRowid;
    
    // Save to Supabase (async)
    supabase.from('categories').insert([{ name }]).then(({ error }) => {
      if (error) console.error('Error saving category to Supabase:', error);
    });
    
    res.json({ id });
  });

  app.put('/api/categories/:id', (req, res) => {
    const { name } = req.body;
    db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/categories/:id', (req, res) => {
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Customers
  app.get('/api/customers', async (req, res) => {
    try {
      const { data, error } = await supabase.from('customers').select('*');
      if (!error && data && data.length > 0) return res.json(data);
    } catch (e) { console.error('Supabase error:', e); }
    
    const customers = db.prepare('SELECT * FROM customers').all();
    res.json(customers);
  });

  app.post('/api/customers', async (req, res) => {
    const { name, email, phone } = req.body;
    const info = db.prepare('INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)').run(name, email, phone);
    const id = info.lastInsertRowid;
    
    supabase.from('customers').insert([{ name, email, phone }]).then(({ error }) => {
      if (error) console.error('Error saving customer to Supabase:', error);
    });
    
    res.json({ id });
  });

  app.put('/api/customers/:id', (req, res) => {
    const { name, email, phone } = req.body;
    db.prepare('UPDATE customers SET name = ?, email = ?, phone = ? WHERE id = ?').run(name, email, phone, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/customers/:id', (req, res) => {
    db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Suppliers
  app.get('/api/suppliers', async (req, res) => {
    try {
      const { data, error } = await supabase.from('suppliers').select('*');
      if (!error && data && data.length > 0) return res.json(data);
    } catch (e) { console.error('Supabase error:', e); }
    
    const suppliers = db.prepare('SELECT * FROM suppliers').all();
    res.json(suppliers);
  });

  app.post('/api/suppliers', async (req, res) => {
    const { name, contact, email } = req.body;
    const info = db.prepare('INSERT INTO suppliers (name, contact, email) VALUES (?, ?, ?)').run(name, contact, email);
    const id = info.lastInsertRowid;
    
    supabase.from('suppliers').insert([{ name, contact, email }]).then(({ error }) => {
      if (error) console.error('Error saving supplier to Supabase:', error);
    });
    
    res.json({ id });
  });

  app.put('/api/suppliers/:id', (req, res) => {
    const { name, contact, email } = req.body;
    db.prepare('UPDATE suppliers SET name = ?, contact = ?, email = ? WHERE id = ?').run(name, contact, email, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/suppliers/:id', (req, res) => {
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Cash Control
  app.get('/api/cash/current', async (req, res) => {
    try {
      // Try Supabase first
      const { data: session, error } = await supabase
        .from('cash_sessions')
        .select('*')
        .eq('status', 'open')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && session) {
        const { data: transactions } = await supabase
          .from('cash_transactions')
          .select('*')
          .eq('session_id', session.id)
          .order('date', { ascending: false });
        
        return res.json({ ...session, transactions: transactions || [] });
      }
    } catch (e) { console.error('Supabase error in current cash session:', e); }

    const session = db.prepare("SELECT * FROM cash_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get();
    if (!session) return res.json(null);
    
    const transactions = db.prepare('SELECT * FROM cash_transactions WHERE session_id = ? ORDER BY date DESC').all(session.id);
    res.json({ ...session, transactions });
  });

  app.post('/api/cash/open', async (req, res) => {
    try {
      const { opening_balance } = req.body;
      const balance = parseFloat(opening_balance) || 0;
      
      // Close any orphaned open sessions first to be safe and avoid conflicts
      db.prepare("UPDATE cash_sessions SET status = 'closed', closing_date = CURRENT_TIMESTAMP WHERE status = 'open'").run();
      
      // SQLite
      const info = db.prepare("INSERT INTO cash_sessions (opening_balance, status) VALUES (?, 'open')").run(balance);
      const sessionId = info.lastInsertRowid;
      
      db.prepare("INSERT INTO cash_transactions (session_id, type, amount, description) VALUES (?, 'initial', ?, 'Apertura de caja')")
        .run(sessionId, balance);
      
      // Supabase (async)
      if (supabase) {
        (async () => {
          try {
            const { data: sbSession, error: sbError } = await supabase.from('cash_sessions').insert([{ opening_balance: balance, status: 'open' }]).select().single();
            if (!sbError && sbSession) {
              await supabase.from('cash_transactions').insert([{
                session_id: sbSession.id,
                type: 'initial',
                amount: balance,
                description: 'Apertura de caja'
              }]);
            } else if (sbError) {
              console.error('Error saving open session to Supabase:', sbError);
            }
          } catch (e) {
            console.error('Supabase async error:', e);
          }
        })();
      }
        
      res.json({ id: sessionId });
    } catch (error) {
      console.error('Error opening cash session:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/cash/transaction', async (req, res) => {
    try {
      const { session_id, type, amount, description } = req.body;
      
      // SQLite
      db.prepare('INSERT INTO cash_transactions (session_id, type, amount, description) VALUES (?, ?, ?, ?)')
        .run(session_id, type, amount, description);
      
      // Supabase (async)
      // Note: This might fail if session_id doesn't match Supabase ID, 
      // but we try to find the open session in Supabase first
      supabase.from('cash_sessions').select('id').eq('status', 'open').order('id', { ascending: false }).limit(1).maybeSingle().then(({ data: session }) => {
        if (session) {
          supabase.from('cash_transactions').insert([{
            session_id: session.id,
            type,
            amount,
            description
          }]).then(({ error }) => {
            if (error) console.error('Error saving transaction to Supabase:', error);
          });
        }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/cash/close', async (req, res) => {
    try {
      const { session_id, closing_balance, expected_balance } = req.body;
      
      // SQLite
      db.prepare(`
        UPDATE cash_sessions 
        SET closing_balance = ?, expected_balance = ?, status = 'closed', closing_date = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).run(closing_balance, expected_balance, session_id);
      
      // Supabase (async)
      supabase.from('cash_sessions').select('id').eq('status', 'open').order('id', { ascending: false }).limit(1).maybeSingle().then(({ data: session }) => {
        if (session) {
          supabase.from('cash_sessions').update({
            closing_balance,
            expected_balance,
            status: 'closed',
            closing_date: new Date().toISOString()
          }).eq('id', session.id).then(({ error }) => {
            if (error) console.error('Error closing session in Supabase:', error);
          });
        }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/cash/history', async (req, res) => {
    try {
      const { data, error } = await supabase.from('cash_sessions').select('*').order('opening_date', { ascending: false }).limit(50);
      if (!error && data && data.length > 0) return res.json(data);
    } catch (e) { console.error('Supabase error in cash history:', e); }

    const history = db.prepare('SELECT * FROM cash_sessions ORDER BY opening_date DESC LIMIT 50').all();
    res.json(history);
  });

  // Purchases (Purchase Orders)
  app.get('/api/purchases', (req, res) => {
    const purchases = db.prepare(`
      SELECT p.*, s.name as supplier_name 
      FROM purchases p 
      JOIN suppliers s ON p.supplier_id = s.id
      ORDER BY p.date DESC
    `).all();
    res.json(purchases);
  });

  app.post('/api/purchases', (req, res) => {
    const { supplier_id, total, items } = req.body;
    
    const transaction = db.transaction(() => {
      const purchaseInfo = db.prepare('INSERT INTO purchases (supplier_id, total) VALUES (?, ?)').run(supplier_id, total);
      const purchaseId = purchaseInfo.lastInsertRowid;

      for (const item of items) {
        db.prepare(`
          INSERT INTO purchase_items (purchase_id, product_id, quantity, cost, subtotal)
          VALUES (?, ?, ?, ?, ?)
        `).run(purchaseId, item.product_id, item.quantity, item.cost, item.subtotal);

        // Update Stock and Cost
        db.prepare('UPDATE products SET stock = stock + ?, cost = ? WHERE id = ?').run(item.quantity, item.cost, item.product_id);
      }
      return purchaseId;
    });

    try {
      const id = transaction();
      res.json({ id });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Global error handler caught:', err);
    res.status(500).json({ 
      error: 'Error interno del servidor', 
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  });

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

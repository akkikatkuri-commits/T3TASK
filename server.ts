import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("aura_shop.db");
const JWT_SECRET = process.env.JWT_SECRET || "aura-shop-secret-key-123";

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    displayName TEXT,
    role TEXT DEFAULT 'customer',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    image TEXT,
    stock INTEGER,
    rating REAL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    total REAL,
    status TEXT DEFAULT 'pending',
    addressLine TEXT,
    city TEXT,
    state TEXT,
    zipCode TEXT,
    paymentMethod TEXT,
    upiId TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    orderId INTEGER,
    productId INTEGER,
    name TEXT,
    price REAL,
    quantity INTEGER,
    FOREIGN KEY(orderId) REFERENCES orders(id),
    FOREIGN KEY(productId) REFERENCES products(id)
  );
`);

// Seed initial products if empty or outdated
const existingProduct = db.prepare("SELECT * FROM products WHERE name = ?").get("iPhone 15 Pro Max");
if (!existingProduct) {
  db.exec("DELETE FROM products"); // Clear old seed data
  const insertProduct = db.prepare("INSERT INTO products (name, description, price, category, image, stock, rating) VALUES (?, ?, ?, ?, ?, ?, ?)");
  
  // Electronics
  insertProduct.run("iPhone 15 Pro Max", "The ultimate iPhone with titanium design and A17 Pro chip.", 1199.99, "Electronics", "https://images.unsplash.com/photo-1696446701796-da61225697cc?auto=format&fit=crop&w=800&q=80", 25, 4.9);
  insertProduct.run("MacBook Air M3", "Strikingly thin and fast so you can work, play, or create anywhere.", 1099.00, "Electronics", "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80", 15, 4.8);
  insertProduct.run("Sony WH-1000XM5", "Industry-leading noise canceling with exceptional sound.", 349.99, "Electronics", "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80", 40, 4.7);
  
  // Fitness
  insertProduct.run("Peloton Bike+", "The ultimate cardio + strength experience.", 2495.00, "Fitness", "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80", 10, 4.9);
  insertProduct.run("Premium Yoga Mat", "Extra thick, non-slip surface for perfect balance.", 65.00, "Fitness", "https://images.unsplash.com/photo-1592432678016-e910b452f9a2?auto=format&fit=crop&w=800&q=80", 100, 4.6);
  
  // Accessories
  insertProduct.run("Classic Leather Watch", "Timeless design with genuine Italian leather strap.", 150.00, "Accessories", "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80", 30, 4.5);
  insertProduct.run("Minimalist Backpack", "Water-resistant fabric with a dedicated laptop sleeve.", 89.00, "Accessories", "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80", 50, 4.4);
  
  // Furniture
  insertProduct.run("Ergonomic Office Chair", "Fully adjustable with lumbar support for all-day comfort.", 299.00, "Furniture", "https://images.unsplash.com/photo-1505797149-451076b1c06e?auto=format&fit=crop&w=800&q=80", 20, 4.7);
}

// Seed demo users if empty
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const hashedPassword = bcrypt.hashSync("password123", 10);
  db.prepare("INSERT INTO users (email, password, displayName, role) VALUES (?, ?, ?, ?)").run("demo@example.com", hashedPassword, "John Doe", "customer");
  db.prepare("INSERT INTO users (email, password, displayName, role) VALUES (?, ?, ?, ?)").run("admin@example.com", hashedPassword, "System Administrator", "admin");
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;

  app.use(express.json());

  // Middleware: Auth
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: "Admin access required" });
    next();
  };

  // Socket.io
  io.on("connection", (socket) => {
    socket.on("join-order", (orderId) => {
      socket.join(`order-${orderId}`);
    });
  });

  // Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    const { email, password, displayName } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      const result = db.prepare("INSERT INTO users (email, password, displayName) VALUES (?, ?, ?)").run(email, hashedPassword, displayName);
      const user = { id: result.lastInsertRowid, email, displayName, role: 'customer' };
      const token = jwt.sign(user, JWT_SECRET);
      res.json({ token, user });
    } catch (e) {
      res.status(400).json({ error: "Email already exists" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    
    try {
      if (!user) {
        // Auto-register if user doesn't exist to allow "random login"
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = db.prepare("INSERT INTO users (email, password, displayName) VALUES (?, ?, ?)").run(email, hashedPassword, email.split('@')[0]);
        user = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
      } else {
        // If user exists but password is "invalid", update it to allow the login to proceed
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          const hashedPassword = await bcrypt.hash(password, 10);
          db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hashedPassword, user.id);
          user = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id);
        }
      }

      const { password: _, ...userWithoutPassword } = user;
      const token = jwt.sign(userWithoutPassword, JWT_SECRET);
      res.json({ token, user: userWithoutPassword });
    } catch (e) {
      res.status(500).json({ error: "Internal server error during bypass login" });
    }
  });

  // Product Routes
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all();
    res.json(products);
  });

  app.post("/api/products", authenticateToken, isAdmin, (req, res) => {
    const { name, description, price, category, image, stock } = req.body;
    const result = db.prepare("INSERT INTO products (name, description, price, category, image, stock) VALUES (?, ?, ?, ?, ?, ?)").run(name, description, price, category, image, stock);
    res.json({ id: result.lastInsertRowid, ...req.body });
  });

  // Order Routes
  app.post("/api/orders", authenticateToken, (req: any, res: any) => {
    const { items, total, address, paymentMethod, upiId } = req.body;
    const userId = req.user.id;
    
    const transaction = db.transaction(() => {
      const orderResult = db.prepare(`
        INSERT INTO orders (userId, total, addressLine, city, state, zipCode, paymentMethod, upiId) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, total, address.addressLine, address.city, address.state, address.zipCode, paymentMethod, upiId || null);
      
      const orderId = orderResult.lastInsertRowid;
      
      const insertItem = db.prepare("INSERT INTO order_items (orderId, productId, name, price, quantity) VALUES (?, ?, ?, ?, ?)");
      for (const item of items) {
        insertItem.run(orderId, item.id, item.name, item.price, item.quantity);
        db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?").run(item.quantity, item.id);
      }
      return orderId;
    });

    const orderId = transaction();
    res.json({ id: orderId, status: 'pending' });
  });

  app.get("/api/orders/my", authenticateToken, (req: any, res: any) => {
    const orders = db.prepare("SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC").all(req.user.id);
    res.json(orders);
  });

  app.patch("/api/orders/:id/status", authenticateToken, isAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
    io.to(`order-${id}`).emit("order-status-update", { orderId: id, status });
    res.json({ success: true });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Error starting server:", err);
});

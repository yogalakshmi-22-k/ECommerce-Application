import mysql from 'mysql2/promise';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export interface QueryResult {
  insertId: number;
  affectedRows: number;
}

export interface DbTransaction {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<QueryResult>;
}

const useMySQL = Boolean(process.env.DB_HOST && process.env.DB_HOST.trim() !== '');

let mysqlPool: mysql.Pool | null = null;
let sqliteDb: DatabaseSync | null = null;

function getMySqlPool(): mysql.Pool {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'ecommerce_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return mysqlPool;
}

function getSqliteDb(): DatabaseSync {
  if (!sqliteDb) {
    const dbDir = path.resolve(process.cwd(), 'database');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const dbFile = path.join(dbDir, 'ecommerce.sqlite');
    sqliteDb = new DatabaseSync(dbFile);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
    initSqliteSchemaAndSeed(sqliteDb);
  }
  return sqliteDb;
}

function initSqliteSchemaAndSeed(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      category_id INTEGER NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE,
      UNIQUE (user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      shipping_address TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
      order_status TEXT NOT NULL DEFAULT 'Pending' CHECK (order_status IN ('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled')),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT ON UPDATE CASCADE
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number };
  if (countRow.cnt === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (category_name, description) VALUES (?, ?)'
    );
    const categories = [
      ['Audio', 'Reference studio headphones, desktop DACs, and precision acoustic instruments.'],
      ['Workspace', 'CNC-machined mechanical keyboards, wool desk mats, and modular desk organizers.'],
      ['Lighting', 'Articulated architectural task lamps and calibrated monitor light bars.'],
      ['Carry', 'Weatherproof ballistic nylon commuter packs and protective device sleeves.'],
      ['Home Objects', 'Precision pour-over brewing vessels, ceramic drinkware, and tactile home hardware.'],
    ];
    const catIds: Record<string, number> = {};
    for (const [name, desc] of categories) {
      const res = insertCat.run(name, desc);
      catIds[name] = Number(res.lastInsertRowid);
    }

    const insertProd = db.prepare(
      'INSERT INTO products (product_name, description, price, image, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const products: Array<[string, string, number, string, number, string]> = [
      [
        'Monolith Studio ANC Headphones',
        'Closed-back reference wireless headphones milled from anodized aluminum with brushed steel hinges, 40mm dynamic drivers, hybrid active noise cancellation, and 45-hour battery life.',
        329.0,
        '/src/assets/images/product_studio_headphones_1796985539272.jpg',
        24,
        'Audio',
      ],
      [
        'Kinetic 75 CNC Mechanical Keyboard',
        'Compact 75% gasket-mounted mechanical keyboard machined from 6063 aerospace aluminum. Features hot-swappable tactile switches, PBT double-shot keycaps, and tri-mode USB-C / Bluetooth connectivity.',
        219.0,
        '/src/assets/images/product_mechanical_keyboard_1796985539670.jpg',
        18,
        'Workspace',
      ],
      [
        'Arc-02 Articulated Task Lamp',
        'Counterbalanced architectural LED desk lamp with precision CNC-machined friction joints, 97 CRI flicker-free illumination, and stepless rotary dimming from 2700K to 5000K.',
        185.0,
        '/src/assets/images/product_architect_lamp_1796985538493.jpg',
        15,
        'Lighting',
      ],
      [
        'Transit 24L Ballistic Commuter Pack',
        'Structured 24-liter everyday carry backpack crafted from 1680D ballistic Cordura nylon and full-grain vegetable-tanned leather trim. Includes suspended 16-inch laptop vault and YKK AquaGuard zippers.',
        245.0,
        '/src/assets/images/product_leather_backpack_1796985539895.jpg',
        20,
        'Carry',
      ],
      [
        'Precision Gooseneck Pour-Over Kettle',
        'PID temperature-controlled electric gooseneck kettle in matte obsidian steel with an American black walnut handle. Holds exact degree stability from 40C to 100C for balanced extraction.',
        165.0,
        '/src/assets/images/product_espresso_kettle_1796985540139.jpg',
        28,
        'Home Objects',
      ],
      [
        'Reference Desktop DAC & Headphone Amp',
        'Balanced Class-A desktop digital-to-analog converter and amplifier featuring dual ESS Sabre chips, stepped relay volume attenuator, and 4.4mm Pentaconn plus 6.35mm outputs.',
        289.0,
        'svg://dac-amp',
        12,
        'Audio',
      ],
      [
        'Thunderbolt 4 Studio Dock',
        'Single-cable 11-port anodized aluminum workstation hub delivering 96W host charging, dual 4K 60Hz display output, 2.5GbE Ethernet, and UHS-II SD card reader.',
        259.0,
        'svg://usb-hub',
        16,
        'Workspace',
      ],
      [
        'Merino Wool Architectural Desk Mat',
        '4mm dense German merino wool felt desk pad with natural cork anti-slip backing. Dampens acoustic resonance while framing your keyboard and mouse zone.',
        68.0,
        'svg://desk-mat',
        45,
        'Workspace',
      ],
      [
        'Halo Asymmetric Monitor Light Bar',
        'Glare-free asymmetric optical LED bar that illuminates your desk surface without reflecting on glossy displays. Includes wireless puck dimmer controller.',
        129.0,
        'svg://monitor-bar',
        22,
        'Lighting',
      ],
      [
        'MagDock Dual Qi2 Charging Stand',
        'Weighted CNC zinc-alloy magnetic wireless charging stand delivering 15W Qi2 fast charging for smartphone and earbuds simultaneously in a minimal footprint.',
        98.0,
        'svg://wireless-charger',
        34,
        'Workspace',
      ],
      [
        'Padded Neoprene 16-Inch Tech Sleeve',
        'Water-resistant ripstop and micro-fleece lined laptop sleeve with magnetic hidden pocket for cables, SSDs, and field notebooks.',
        74.0,
        'svg://laptop-sleeve',
        30,
        'Carry',
      ],
      [
        'Double-Wall Matte Ceramic Tasting Set',
        'Set of two hand-glazed stoneware espresso and pour-over vessels engineered to retain thermal mass while remaining cool to the touch.',
        54.0,
        'svg://ceramic-mug',
        40,
        'Home Objects',
      ],
      [
        'Machined Aluminum Pen & Tool Tray',
        'Solid billet aluminum desk organizer milled with a subtle micro-chamfered recess for fountain pens, calipers, SD cards, and everyday pocket tools.',
        64.0,
        'svg://pen-holder',
        38,
        'Workspace',
      ],
      [
        'Acoustic Isolation Studio Monitors (Pair)',
        'Compact bi-amplified nearfield reference speakers with Kevlar woofers and silk-dome tweeters housed in low-resonance matte composite enclosures.',
        399.0,
        'svg://studio-monitors',
        9,
        'Audio',
      ],
    ];
    for (const [name, desc, price, img, stock, catName] of products) {
      insertProd.run(name, desc, price, img, stock, catIds[catName]);
    }
  }
}

function normalizeSqliteParams(params: unknown[]): Array<string | number | null | Uint8Array> {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (typeof p === 'number' || typeof p === 'string') return p;
    if (p instanceof Uint8Array) return p;
    return String(p);
  });
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  if (useMySQL) {
    const pool = getMySqlPool();
    const [rows] = await pool.execute(sql, normalizeSqliteParams(params) as never[]);
    return rows as T[];
  }
  const db = getSqliteDb();
  const stmt = db.prepare(sql);
  return stmt.all(...normalizeSqliteParams(params)) as T[];
}

export async function execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
  if (useMySQL) {
    const pool = getMySqlPool();
    const [result] = await pool.execute(sql, normalizeSqliteParams(params) as never[]);
    const header = result as mysql.ResultSetHeader;
    return {
      insertId: Number(header.insertId || 0),
      affectedRows: Number(header.affectedRows || 0),
    };
  }
  const db = getSqliteDb();
  const stmt = db.prepare(sql);
  const res = stmt.run(...normalizeSqliteParams(params));
  return {
    insertId: Number(res.lastInsertRowid || 0),
    affectedRows: Number(res.changes || 0),
  };
}

export async function withTransaction<T>(fn: (tx: DbTransaction) => Promise<T>): Promise<T> {
  if (useMySQL) {
    const pool = getMySqlPool();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const tx: DbTransaction = {
        async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<R[]> {
          const [rows] = await conn.execute(sql, normalizeSqliteParams(params) as never[]);
          return rows as R[];
        },
        async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
          const [result] = await conn.execute(sql, normalizeSqliteParams(params) as never[]);
          const header = result as mysql.ResultSetHeader;
          return {
            insertId: Number(header.insertId || 0),
            affectedRows: Number(header.affectedRows || 0),
          };
        },
      };
      const out = await fn(tx);
      await conn.commit();
      return out;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  const db = getSqliteDb();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const tx: DbTransaction = {
      async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<R[]> {
        const stmt = db.prepare(sql);
        return stmt.all(...normalizeSqliteParams(params)) as R[];
      },
      async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
        const stmt = db.prepare(sql);
        const res = stmt.run(...normalizeSqliteParams(params));
        return {
          insertId: Number(res.lastInsertRowid || 0),
          affectedRows: Number(res.changes || 0),
        };
      },
    };
    const out = await fn(tx);
    db.exec('COMMIT;');
    return out;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function getDatabaseEngine(): 'mysql' | 'sqlite' {
  return useMySQL ? 'mysql' : 'sqlite';
}

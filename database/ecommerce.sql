-- ============================================================
-- MONOLITH E-Commerce Database Schema & Sample Data (MySQL 8+)
-- Database: ecommerce_db
-- ============================================================

CREATE DATABASE IF NOT EXISTS ecommerce_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ecommerce_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(500) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image VARCHAR(500) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  category_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4. Cart Items Table
CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  CONSTRAINT fk_cart_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cart_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_cart_user_product UNIQUE (user_id, product_id)
) ENGINE=InnoDB;

-- 5. Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  shipping_address TEXT NOT NULL,
  payment_method VARCHAR(80) NOT NULL DEFAULT 'Cash on Delivery',
  order_status ENUM('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- Sample Categories (5 Categories)
-- ============================================================
INSERT INTO categories (category_name, description) VALUES
  ('Audio', 'Reference studio headphones, desktop DACs, and precision acoustic instruments.'),
  ('Workspace', 'CNC-machined mechanical keyboards, wool desk mats, and modular desk organizers.'),
  ('Lighting', 'Articulated architectural task lamps and calibrated monitor light bars.'),
  ('Carry', 'Weatherproof ballistic nylon commuter packs and protective device sleeves.'),
  ('Home Objects', 'Precision pour-over brewing vessels, ceramic drinkware, and tactile home hardware.')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- ============================================================
-- Sample Products (14 Curated Products)
-- ============================================================
INSERT INTO products (product_name, description, price, image, stock, category_id) VALUES
  (
    'Monolith Studio ANC Headphones',
    'Closed-back reference wireless headphones milled from anodized aluminum with brushed steel hinges, 40mm planar-inspired dynamic drivers, hybrid active noise cancellation, and 45-hour battery life.',
    329.00,
    '/src/assets/images/product_studio_headphones_1796985539272.jpg',
    24,
    (SELECT id FROM categories WHERE category_name = 'Audio')
  ),
  (
    'Kinetic 75 CNC Mechanical Keyboard',
    'Compact 75% gasket-mounted mechanical keyboard machined from 6063 aerospace aluminum. Features hot-swappable tactile switches, PBT double-shot keycaps, and tri-mode USB-C / Bluetooth connectivity.',
    219.00,
    '/src/assets/images/product_mechanical_keyboard_1796985539670.jpg',
    18,
    (SELECT id FROM categories WHERE category_name = 'Workspace')
  ),
  (
    'Arc-02 Articulated Task Lamp',
    'Counterbalanced architectural LED desk lamp with precision CNC-machined friction joints, 97 CRI flicker-free illumination, and stepless rotary dimming from 2700K to 5000K.',
    185.00,
    '/src/assets/images/product_architect_lamp_1796985538493.jpg',
    15,
    (SELECT id FROM categories WHERE category_name = 'Lighting')
  ),
  (
    'Transit 24L Ballistic Commuter Pack',
    'Structured 24-liter everyday carry backpack crafted from 1680D ballistic Cordura nylon and full-grain vegetable-tanned leather trim. Includes suspended 16-inch laptop vault and YKK AquaGuard zippers.',
    245.00,
    '/src/assets/images/product_leather_backpack_1796985539895.jpg',
    20,
    (SELECT id FROM categories WHERE category_name = 'Carry')
  ),
  (
    'Precision Gooseneck Pour-Over Kettle',
    'PID temperature-controlled electric gooseneck kettle in matte obsidian steel with an American black walnut handle. Holds exact degree stability from 40C to 100C for balanced extraction.',
    165.00,
    '/src/assets/images/product_espresso_kettle_1796985540139.jpg',
    28,
    (SELECT id FROM categories WHERE category_name = 'Home Objects')
  ),
  (
    'Reference Desktop DAC & Headphone Amp',
    'Balanced Class-A desktop digital-to-analog converter and amplifier featuring dual ESS Sabre chips, stepped relay volume attenuator, and 4.4mm Pentaconn plus 6.35mm outputs.',
    289.00,
    'svg://dac-amp',
    12,
    (SELECT id FROM categories WHERE category_name = 'Audio')
  ),
  (
    'Thunderbolt 4 Studio Dock',
    'Single-cable 11-port anodized aluminum workstation hub delivering 96W host charging, dual 4K 60Hz display output, 2.5GbE Ethernet, and UHS-II SD card reader.',
    259.00,
    'svg://usb-hub',
    16,
    (SELECT id FROM categories WHERE category_name = 'Workspace')
  ),
  (
    'Merino Wool Architectural Desk Mat',
    '4mm dense German merino wool felt desk pad with natural cork anti-slip backing. Dampens acoustic resonance while framing your keyboard and mouse zone.',
    68.00,
    'svg://desk-mat',
    45,
    (SELECT id FROM categories WHERE category_name = 'Workspace')
  ),
  (
    'Halo Asymmetric Monitor Light Bar',
    'Glare-free asymmetric optical LED bar that illuminates your desk surface without reflecting on glossy displays. Includes wireless puck dimmer controller.',
    129.00,
    'svg://monitor-bar',
    22,
    (SELECT id FROM categories WHERE category_name = 'Lighting')
  ),
  (
    'MagDock Dual Qi2 Charging Stand',
    'Weighted CNC zinc-alloy magnetic wireless charging stand delivering 15W Qi2 fast charging for smartphone and earbuds simultaneously in a minimal footprint.',
    98.00,
    'svg://wireless-charger',
    34,
    (SELECT id FROM categories WHERE category_name = 'Workspace')
  ),
  (
    'Padded Neoprene 16-Inch Tech Sleeve',
    'Water-resistant ripstop and micro-fleece lined laptop sleeve with magnetic hidden pocket for cables, SSDs, and field notebooks.',
    74.00,
    'svg://laptop-sleeve',
    30,
    (SELECT id FROM categories WHERE category_name = 'Carry')
  ),
  (
    'Double-Wall Matte Ceramic Tasting Set',
    'Set of two hand-glazed stoneware espresso and pour-over vessels engineered to retain thermal mass while remaining cool to the touch.',
    54.00,
    'svg://ceramic-mug',
    40,
    (SELECT id FROM categories WHERE category_name = 'Home Objects')
  ),
  (
    'Machined Aluminum Pen & Tool Tray',
    'Solid billet aluminum desk organizer milled with a subtle micro-chamfered recess for fountain pens, calipers, SD cards, and everyday pocket tools.',
    64.00,
    'svg://pen-holder',
    38,
    (SELECT id FROM categories WHERE category_name = 'Workspace')
  ),
  (
    'Acoustic Isolation Studio Monitors (Pair)',
    'Compact bi-amplified nearfield reference speakers with Kevlar woofers and silk-dome tweeters housed in low-resonance matte composite enclosures.',
    399.00,
    'svg://studio-monitors',
    9,
    (SELECT id FROM categories WHERE category_name = 'Audio')
  );

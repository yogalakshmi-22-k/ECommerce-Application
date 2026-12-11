import type { Request, Response } from 'express';
import { execute, query } from '../config/db.ts';
import {
  isNonEmptyString,
  parseNonNegativeInt,
  parsePositiveInt,
  parsePositivePrice,
  sanitizeImageUrl,
} from '../utils/validation.ts';

interface ProductRow {
  id: number;
  product_name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  category_id: number;
  category_name: string;
  created_at: string;
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    const whereClauses: string[] = [];
    const params: unknown[] = [];

    if (search) {
      whereClauses.push('(p.product_name LIKE ? OR p.description LIKE ? OR c.category_name LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (category && category !== 'all') {
      const numericCat = Number(category);
      if (Number.isInteger(numericCat) && numericCat > 0) {
        whereClauses.push('p.category_id = ?');
        params.push(numericCat);
      } else {
        whereClauses.push('LOWER(c.category_name) = LOWER(?)');
        params.push(category);
      }
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    let orderSql = 'ORDER BY p.created_at DESC, p.id DESC';
    if (sort === 'price_asc') orderSql = 'ORDER BY p.price ASC, p.id DESC';
    else if (sort === 'price_desc') orderSql = 'ORDER BY p.price DESC, p.id DESC';
    else if (sort === 'name') orderSql = 'ORDER BY p.product_name ASC';

    const rows = await query<ProductRow>(
      `SELECT p.id, p.product_name, p.description, p.price, p.image, p.stock,
              p.category_id, c.category_name, p.created_at
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       ${whereSql}
       ${orderSql}`,
      params
    );

    res.json({
      products: rows.map((r) => ({
        ...r,
        id: Number(r.id),
        price: Number(r.price),
        stock: Number(r.stock),
        category_id: Number(r.category_id),
      })),
    });
  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const rows = await query<ProductRow>(
      `SELECT p.id, p.product_name, p.description, p.price, p.image, p.stock,
              p.category_id, c.category_name, p.created_at
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const p = rows[0];
    res.json({
      product: {
        ...p,
        id: Number(p.id),
        price: Number(p.price),
        stock: Number(p.stock),
        category_id: Number(p.category_id),
      },
    });
  } catch (err) {
    console.error('Get product error:', err);
    res.status(500).json({ error: 'Failed to load product details.' });
  }
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    const { product_name, description, price, image, stock, category_id } = req.body as Record<
      string,
      unknown
    >;

    if (!isNonEmptyString(product_name, 180)) {
      res.status(400).json({ error: 'Product name is required (max 180 characters).' });
      return;
    }
    if (!isNonEmptyString(description, 4000)) {
      res.status(400).json({ error: 'Product description is required.' });
      return;
    }
    const parsedPrice = parsePositivePrice(price);
    if (parsedPrice === null) {
      res.status(400).json({ error: 'Price must be a valid positive number.' });
      return;
    }
    const parsedStock = parseNonNegativeInt(stock);
    if (parsedStock === null) {
      res.status(400).json({ error: 'Stock must be a non-negative integer.' });
      return;
    }
    const parsedCategoryId = parsePositiveInt(category_id);
    if (!parsedCategoryId) {
      res.status(400).json({ error: 'Valid category is required.' });
      return;
    }
    const safeImage = sanitizeImageUrl(image || 'svg://usb-hub');
    if (!safeImage) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }

    const catExists = await query<{ id: number }>(
      'SELECT id FROM categories WHERE id = ?',
      [parsedCategoryId]
    );
    if (catExists.length === 0) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const insertRes = await execute(
      `INSERT INTO products (product_name, description, price, image, stock, category_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [product_name.trim(), description.trim(), parsedPrice, safeImage, parsedStock, parsedCategoryId]
    );

    const created = await query<ProductRow>(
      `SELECT p.id, p.product_name, p.description, p.price, p.image, p.stock,
              p.category_id, c.category_name, p.created_at
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [insertRes.insertId]
    );

    res.status(201).json({ product: created[0] });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const existing = await query<{ id: number }>(
      'SELECT id FROM products WHERE id = ?',
      [productId]
    );
    if (existing.length === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const { product_name, description, price, image, stock, category_id } = req.body as Record<
      string,
      unknown
    >;

    if (!isNonEmptyString(product_name, 180)) {
      res.status(400).json({ error: 'Product name is required (max 180 characters).' });
      return;
    }
    if (!isNonEmptyString(description, 4000)) {
      res.status(400).json({ error: 'Product description is required.' });
      return;
    }
    const parsedPrice = parsePositivePrice(price);
    if (parsedPrice === null) {
      res.status(400).json({ error: 'Price must be a valid positive number.' });
      return;
    }
    const parsedStock = parseNonNegativeInt(stock);
    if (parsedStock === null) {
      res.status(400).json({ error: 'Stock must be a non-negative integer.' });
      return;
    }
    const parsedCategoryId = parsePositiveInt(category_id);
    if (!parsedCategoryId) {
      res.status(400).json({ error: 'Valid category is required.' });
      return;
    }
    const safeImage = sanitizeImageUrl(image);
    if (!safeImage) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }

    await execute(
      `UPDATE products
       SET product_name = ?, description = ?, price = ?, image = ?, stock = ?, category_id = ?
       WHERE id = ?`,
      [
        product_name.trim(),
        description.trim(),
        parsedPrice,
        safeImage,
        parsedStock,
        parsedCategoryId,
        productId,
      ]
    );

    const updated = await query<ProductRow>(
      `SELECT p.id, p.product_name, p.description, p.price, p.image, p.stock,
              p.category_id, c.category_name, p.created_at
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [productId]
    );

    res.json({ product: updated[0] });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const orderRefs = await query<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?',
      [productId]
    );
    if (Number(orderRefs[0]?.cnt || 0) > 0) {
      res.status(409).json({
        error: 'This product is linked to existing customer orders and cannot be deleted. Set stock to 0 to mark it out of stock.',
      });
      return;
    }

    const result = await execute('DELETE FROM products WHERE id = ?', [productId]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
}

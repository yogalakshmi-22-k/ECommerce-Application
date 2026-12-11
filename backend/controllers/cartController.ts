import type { Response } from 'express';
import { execute, query } from '../config/db.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { parseNonNegativeInt, parsePositiveInt } from '../utils/validation.ts';

interface CartJoinedRow {
  id: number;
  product_id: number;
  quantity: number;
  product_name: string;
  price: number;
  image: string;
  stock: number;
  category_name: string;
}

async function buildCartPayload(userId: number) {
  const rows = await query<CartJoinedRow>(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.product_name, p.price, p.image, p.stock,
            c.category_name
     FROM cart_items ci
     INNER JOIN products p ON ci.product_id = p.id
     INNER JOIN categories c ON p.category_id = c.id
     WHERE ci.user_id = ?
     ORDER BY ci.id DESC`,
    [userId]
  );

  const items = rows.map((row) => {
    const price = Number(row.price);
    const quantity = Number(row.quantity);
    return {
      id: Number(row.id),
      product_id: Number(row.product_id),
      quantity,
      product_name: row.product_name,
      price,
      image: row.image,
      stock: Number(row.stock),
      category_name: row.category_name,
      line_total: Math.round(price * quantity * 100) / 100,
    };
  });

  const subtotal = Math.round(items.reduce((acc, item) => acc + item.line_total, 0) * 100) / 100;
  const shipping = subtotal === 0 || subtotal >= 150 ? 0 : 12;
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  return { items, subtotal, shipping, total, itemCount };
}

export async function getCart(req: AuthRequest, res: Response): Promise<void> {
  try {
    const cart = await buildCartPayload(req.user!.id);
    res.json(cart);
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ error: 'Failed to load shopping cart.' });
  }
}

export async function addToCart(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.id;
    const { product_id, quantity = 1 } = req.body as Record<string, unknown>;

    const parsedProductId = parsePositiveInt(product_id);
    const parsedQty = parsePositiveInt(quantity);

    if (!parsedProductId || !parsedQty) {
      res.status(400).json({ error: 'Valid product_id and positive integer quantity are required.' });
      return;
    }

    const products = await query<{ id: number; stock: number; product_name: string }>(
      'SELECT id, stock, product_name FROM products WHERE id = ?',
      [parsedProductId]
    );
    if (products.length === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const product = products[0];
    if (Number(product.stock) <= 0) {
      res.status(409).json({ error: `${product.product_name} is currently out of stock.` });
      return;
    }

    const existing = await query<{ id: number; quantity: number }>(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [userId, parsedProductId]
    );

    if (existing.length > 0) {
      const nextQty = Number(existing[0].quantity) + parsedQty;
      if (nextQty > Number(product.stock)) {
        res.status(409).json({
          error: `Only ${product.stock} unit(s) of ${product.product_name} are available in stock.`,
        });
        return;
      }
      await execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing[0].id]);
    } else {
      if (parsedQty > Number(product.stock)) {
        res.status(409).json({
          error: `Only ${product.stock} unit(s) of ${product.product_name} are available in stock.`,
        });
        return;
      }
      await execute('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)', [
        userId,
        parsedProductId,
        parsedQty,
      ]);
    }

    const cart = await buildCartPayload(userId);
    res.status(201).json(cart);
  } catch (err) {
    console.error('Add to cart error:', err);
    res.status(500).json({ error: 'Failed to add item to cart.' });
  }
}

export async function updateCartItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.id;
    const cartItemId = parsePositiveInt(req.params.id);
    const parsedQty = parseNonNegativeInt((req.body as Record<string, unknown>).quantity);

    if (!cartItemId || parsedQty === null) {
      res.status(400).json({ error: 'Valid cart item ID and quantity are required.' });
      return;
    }

    const rows = await query<{ id: number; product_id: number; stock: number; product_name: string }>(
      `SELECT ci.id, ci.product_id, p.stock, p.product_name
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.id = ? AND ci.user_id = ?`,
      [cartItemId, userId]
    );

    if (rows.length === 0) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    if (parsedQty === 0) {
      await execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [cartItemId, userId]);
    } else {
      if (parsedQty > Number(rows[0].stock)) {
        res.status(409).json({
          error: `Only ${rows[0].stock} unit(s) of ${rows[0].product_name} are available.`,
        });
        return;
      }
      await execute('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [
        parsedQty,
        cartItemId,
        userId,
      ]);
    }

    const cart = await buildCartPayload(userId);
    res.json(cart);
  } catch (err) {
    console.error('Update cart error:', err);
    res.status(500).json({ error: 'Failed to update cart quantity.' });
  }
}

export async function removeCartItem(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.id;
    const cartItemId = parsePositiveInt(req.params.id);
    if (!cartItemId) {
      res.status(400).json({ error: 'Invalid cart item ID.' });
      return;
    }

    const result = await execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [
      cartItemId,
      userId,
    ]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    const cart = await buildCartPayload(userId);
    res.json(cart);
  } catch (err) {
    console.error('Remove cart item error:', err);
    res.status(500).json({ error: 'Failed to remove item from cart.' });
  }
}

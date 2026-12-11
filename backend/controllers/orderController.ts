import type { Request, Response } from 'express';
import { query, withTransaction } from '../config/db.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  isNonEmptyString,
  parsePositiveInt,
  VALID_ORDER_STATUSES,
  type OrderStatus,
} from '../utils/validation.ts';

interface OrderRow {
  id: number;
  user_id: number;
  total_amount: number;
  shipping_address: string;
  payment_method: string;
  order_status: OrderStatus;
  created_at: string;
  customer_name?: string;
  customer_email?: string;
}

interface OrderItemRow {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  product_name: string;
  image: string;
}

async function attachOrderItems(orders: OrderRow[]) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => Number(o.id));
  const placeholders = orderIds.map(() => '?').join(',');

  const items = await query<OrderItemRow>(
    `SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.price,
            p.product_name, p.image
     FROM order_items oi
     INNER JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id IN (${placeholders})
     ORDER BY oi.id ASC`,
    orderIds
  );

  const byOrder = new Map<number, OrderItemRow[]>();
  for (const item of items) {
    const oid = Number(item.order_id);
    if (!byOrder.has(oid)) byOrder.set(oid, []);
    byOrder.get(oid)!.push({
      ...item,
      id: Number(item.id),
      order_id: oid,
      product_id: Number(item.product_id),
      quantity: Number(item.quantity),
      price: Number(item.price),
    });
  }

  return orders.map((o) => ({
    ...o,
    id: Number(o.id),
    user_id: Number(o.user_id),
    total_amount: Number(o.total_amount),
    items: byOrder.get(Number(o.id)) || [],
  }));
}

export async function createOrder(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.id;
    const { shipping_address, payment_method = 'Cash on Delivery' } = req.body as Record<
      string,
      unknown
    >;

    if (!isNonEmptyString(shipping_address, 1000)) {
      res.status(400).json({ error: 'Complete shipping address is required.' });
      return;
    }

    const safePayment =
      typeof payment_method === 'string' && payment_method.trim() === 'Cash on Delivery'
        ? 'Cash on Delivery'
        : 'Cash on Delivery';

    const createdOrderId = await withTransaction(async (tx) => {
      const cartRows = await tx.query<{
        cart_id: number;
        product_id: number;
        quantity: number;
        product_name: string;
        price: number;
        stock: number;
      }>(
        `SELECT ci.id AS cart_id, ci.product_id, ci.quantity,
                p.product_name, p.price, p.stock
         FROM cart_items ci
         INNER JOIN products p ON ci.product_id = p.id
         WHERE ci.user_id = ?`,
        [userId]
      );

      if (cartRows.length === 0) {
        throw new Error('EMPTY_CART');
      }

      let subtotal = 0;
      for (const item of cartRows) {
        const qty = Number(item.quantity);
        const stock = Number(item.stock);
        if (qty <= 0 || stock < qty) {
          throw new Error(`INSUFFICIENT_STOCK:${item.product_name}:${stock}`);
        }
        subtotal += Number(item.price) * qty;
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const shipping = subtotal >= 150 ? 0 : 12;
      const totalAmount = Math.round((subtotal + shipping) * 100) / 100;

      const orderRes = await tx.execute(
        `INSERT INTO orders (user_id, total_amount, shipping_address, payment_method, order_status)
         VALUES (?, ?, ?, ?, 'Pending')`,
        [userId, totalAmount, shipping_address.trim(), safePayment]
      );
      const orderId = orderRes.insertId;

      for (const item of cartRows) {
        await tx.execute(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderId, item.product_id, item.quantity, item.price]
        );
        const upd = await tx.execute(
          'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
          [item.quantity, item.product_id, item.quantity]
        );
        if (upd.affectedRows === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.product_name}:0`);
        }
      }

      await tx.execute('DELETE FROM cart_items WHERE user_id = ?', [userId]);

      return orderId;
    });

    const orders = await query<OrderRow>(
      `SELECT id, user_id, total_amount, shipping_address, payment_method, order_status, created_at
       FROM orders WHERE id = ?`,
      [createdOrderId]
    );
    const [fullOrder] = await attachOrderItems(orders);

    res.status(201).json({ order: fullOrder });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'EMPTY_CART') {
        res.status(400).json({ error: 'Your cart is empty.' });
        return;
      }
      if (err.message.startsWith('INSUFFICIENT_STOCK:')) {
        const [, productName, available] = err.message.split(':');
        res.status(409).json({
          error: `Insufficient stock for ${productName} (${available} remaining). Please adjust your cart.`,
        });
        return;
      }
    }
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to place order. Please try again.' });
  }
}

export async function getMyOrders(req: AuthRequest, res: Response): Promise<void> {
  try {
    const orders = await query<OrderRow>(
      `SELECT id, user_id, total_amount, shipping_address, payment_method, order_status, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
      [req.user!.id]
    );
    const enriched = await attachOrderItems(orders);
    res.json({ orders: enriched });
  } catch (err) {
    console.error('Get my orders error:', err);
    res.status(500).json({ error: 'Failed to load your order history.' });
  }
}

export async function getOrderById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }

    const orders = await query<OrderRow>(
      `SELECT o.id, o.user_id, o.total_amount, o.shipping_address, o.payment_method,
              o.order_status, o.created_at, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [orderId]
    );

    if (orders.length === 0) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const order = orders[0];
    if (Number(order.user_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: You do not have permission to view this order.' });
      return;
    }

    const [enriched] = await attachOrderItems([order]);
    res.json({ order: enriched });
  } catch (err) {
    console.error('Get order by ID error:', err);
    res.status(500).json({ error: 'Failed to load order details.' });
  }
}

export async function getAllOrdersAdmin(_req: Request, res: Response): Promise<void> {
  try {
    const orders = await query<OrderRow>(
      `SELECT o.id, o.user_id, o.total_amount, o.shipping_address, o.payment_method,
              o.order_status, o.created_at, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC, o.id DESC`
    );
    const enriched = await attachOrderItems(orders);
    res.json({ orders: enriched });
  } catch (err) {
    console.error('Admin get all orders error:', err);
    res.status(500).json({ error: 'Failed to load customer orders.' });
  }
}

export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  try {
    const orderId = parsePositiveInt(req.params.id);
    const { order_status } = req.body as Record<string, unknown>;

    if (!orderId) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    if (
      typeof order_status !== 'string' ||
      !VALID_ORDER_STATUSES.includes(order_status as OrderStatus)
    ) {
      res.status(400).json({
        error: `Invalid order status. Must be one of: ${VALID_ORDER_STATUSES.join(', ')}.`,
      });
      return;
    }

    const nextStatus = order_status as OrderStatus;

    await withTransaction(async (tx) => {
      const existing = await tx.query<{ id: number; order_status: OrderStatus }>(
        'SELECT id, order_status FROM orders WHERE id = ?',
        [orderId]
      );
      if (existing.length === 0) {
        throw new Error('ORDER_NOT_FOUND');
      }

      const prevStatus = existing[0].order_status;
      if (prevStatus !== nextStatus) {
        const items = await tx.query<{ product_id: number; quantity: number }>(
          'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
          [orderId]
        );

        // Restore stock if cancelling a previously active order
        if (prevStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
          for (const item of items) {
            await tx.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [
              item.quantity,
              item.product_id,
            ]);
          }
        }
        // Re-deduct stock if reactivating a previously cancelled order
        if (prevStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
          for (const item of items) {
            const upd = await tx.execute(
              'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
              [item.quantity, item.product_id, item.quantity]
            );
            if (upd.affectedRows === 0) {
              throw new Error('INSUFFICIENT_STOCK_REACTIVATE');
            }
          }
        }

        await tx.execute('UPDATE orders SET order_status = ? WHERE id = ?', [nextStatus, orderId]);
      }
    });

    const updated = await query<OrderRow>(
      `SELECT o.id, o.user_id, o.total_amount, o.shipping_address, o.payment_method,
              o.order_status, o.created_at, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [orderId]
    );
    const [enriched] = await attachOrderItems(updated);

    res.json({ order: enriched });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'ORDER_NOT_FOUND') {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (err.message === 'INSUFFICIENT_STOCK_REACTIVATE') {
        res.status(409).json({
          error: 'Cannot reactivate this cancelled order because one or more items lack sufficient stock.',
        });
        return;
      }
    }
    console.error('Update order status error:', err);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
}

import type { Request, Response } from 'express';
import { query } from '../config/db.ts';

export async function getDashboardStats(_req: Request, res: Response): Promise<void> {
  try {
    const [prodCountRows, userCountRows, orderCountRows, revenueRows, lowStockRows, recentOrders] =
      await Promise.all([
        query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM products'),
        query<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM users WHERE role = 'user'"),
        query<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM orders'),
        query<{ revenue: number }>(
          "SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM orders WHERE order_status != 'Cancelled'"
        ),
        query<{ id: number; product_name: string; stock: number; price: number }>(
          'SELECT id, product_name, stock, price FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 6'
        ),
        query<{
          id: number;
          total_amount: number;
          order_status: string;
          created_at: string;
          customer_name: string;
          customer_email: string;
        }>(
          `SELECT o.id, o.total_amount, o.order_status, o.created_at,
                  u.name AS customer_name, u.email AS customer_email
           FROM orders o
           INNER JOIN users u ON o.user_id = u.id
           ORDER BY o.created_at DESC, o.id DESC
           LIMIT 6`
        ),
      ]);

    res.json({
      stats: {
        totalProducts: Number(prodCountRows[0]?.cnt || 0),
        totalUsers: Number(userCountRows[0]?.cnt || 0),
        totalOrders: Number(orderCountRows[0]?.cnt || 0),
        totalRevenue: Math.round(Number(revenueRows[0]?.revenue || 0) * 100) / 100,
      },
      lowStockProducts: lowStockRows.map((p) => ({
        ...p,
        id: Number(p.id),
        stock: Number(p.stock),
        price: Number(p.price),
      })),
      recentOrders: recentOrders.map((o) => ({
        ...o,
        id: Number(o.id),
        total_amount: Number(o.total_amount),
      })),
    });
  } catch (err) {
    console.error('Admin dashboard stats error:', err);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
}

export async function listUsersAdmin(_req: Request, res: Response): Promise<void> {
  try {
    const rows = await query<{
      id: number;
      name: string;
      email: string;
      role: string;
      created_at: string;
      order_count: number;
      total_spent: number;
    }>(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(CASE WHEN o.order_status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id, u.name, u.email, u.role, u.created_at
       ORDER BY u.created_at DESC, u.id DESC`
    );

    res.json({
      users: rows.map((u) => ({
        ...u,
        id: Number(u.id),
        order_count: Number(u.order_count),
        total_spent: Math.round(Number(u.total_spent) * 100) / 100,
      })),
    });
  } catch (err) {
    console.error('Admin list users error:', err);
    res.status(500).json({ error: 'Failed to load customer records.' });
  }
}

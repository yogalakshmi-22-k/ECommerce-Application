import type { Request, Response } from 'express';
import { execute, query } from '../config/db.ts';
import { isNonEmptyString, parsePositiveInt } from '../utils/validation.ts';

interface CategoryRow {
  id: number;
  category_name: string;
  description: string;
  product_count: number;
}

export async function listCategories(_req: Request, res: Response): Promise<void> {
  try {
    const rows = await query<CategoryRow>(
      `SELECT c.id, c.category_name, c.description, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id, c.category_name, c.description
       ORDER BY c.id ASC`
    );

    res.json({
      categories: rows.map((r) => ({
        ...r,
        id: Number(r.id),
        product_count: Number(r.product_count),
      })),
    });
  } catch (err) {
    console.error('List categories error:', err);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  try {
    const { category_name, description } = req.body as Record<string, unknown>;
    if (!isNonEmptyString(category_name, 120)) {
      res.status(400).json({ error: 'Category name is required (max 120 characters).' });
      return;
    }

    const trimmedName = category_name.trim();
    const desc = typeof description === 'string' ? description.trim().slice(0, 500) : '';

    const dup = await query<{ id: number }>(
      'SELECT id FROM categories WHERE LOWER(category_name) = LOWER(?)',
      [trimmedName]
    );
    if (dup.length > 0) {
      res.status(409).json({ error: 'A category with this name already exists.' });
      return;
    }

    const result = await execute(
      'INSERT INTO categories (category_name, description) VALUES (?, ?)',
      [trimmedName, desc]
    );

    res.status(201).json({
      category: {
        id: result.insertId,
        category_name: trimmedName,
        description: desc,
        product_count: 0,
      },
    });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category.' });
  }
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  try {
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }

    const { category_name, description } = req.body as Record<string, unknown>;
    if (!isNonEmptyString(category_name, 120)) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }

    const trimmedName = category_name.trim();
    const desc = typeof description === 'string' ? description.trim().slice(0, 500) : '';

    const result = await execute(
      'UPDATE categories SET category_name = ?, description = ? WHERE id = ?',
      [trimmedName, desc, categoryId]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    res.json({
      category: {
        id: categoryId,
        category_name: trimmedName,
        description: desc,
      },
    });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Failed to update category.' });
  }
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  try {
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }

    const prodRefs = await query<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?',
      [categoryId]
    );
    if (Number(prodRefs[0]?.cnt || 0) > 0) {
      res.status(409).json({
        error: 'Cannot delete a category that still contains products. Reassign or remove its products first.',
      });
      return;
    }

    const result = await execute('DELETE FROM categories WHERE id = ?', [categoryId]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
}

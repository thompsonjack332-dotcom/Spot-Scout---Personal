/**
 * middleware/requireAdmin.js
 *
 * Lets a request through only if the logged-in user is an admin.
 * Must run AFTER authMiddleware (which sets req.user).
 *
 * The role is read from the database on every request, not from the JWT,
 * so removing someone's admin role takes effect immediately instead of
 * when their token expires.
 */
import pool from '../config/database.js';

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const requireAdmin = async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT role FROM users WHERE id = ?', [req.user.id]);
    if (rows[0]?.role !== 'admin') {
      return res.status(403).json({ error: 'Admins only' });
    }
    next();
  } catch (error) {
    console.error('Error checking admin role:', error);
    res.status(500).json({ error: 'Failed to check permissions' });
  }
};

export default requireAdmin;

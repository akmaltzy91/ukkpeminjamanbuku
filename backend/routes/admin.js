const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db'); // Import database connection from separate file
const router = express.Router();

// Middleware to verify admin role
const authenticateAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses admin diperlukan' });
  }
  next();
};

// Get all admins - admin only
router.get('/', authenticateAdmin, (req, res) => {
  const query = 'SELECT id, username, name, email, created_at FROM admins ORDER BY created_at DESC';

  db.query(query, (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.json(results);
  });
});

// Get admin by ID - admin only
router.get('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const query = 'SELECT id, username, name, email, created_at, updated_at FROM admins WHERE id = ?';

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Admin tidak ditemukan' });
    }

    res.json(results[0]);
  });
});

// Create new admin - admin only
router.post('/', authenticateAdmin, async (req, res) => {
  const { username, password, name, email } = req.body;

  // Validate input
  if (!username || !password || !name || !email) {
    return res.status(400).json({ message: 'Semua bidang diperlukan' });
  }

  try {
    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const query = 'INSERT INTO admins (username, password, name, email) VALUES (?, ?, ?, ?)';

    db.query(query, [username, hashedPassword, name, email], (err, result) => {
      if (err) {
        console.error('Database insert error:', err);
        return res.status(500).json({ message: 'Kesalahan basis data' });
      }

      res.status(201).json({
        id: result.insertId,
        username,
        name,
        email,
        message: 'Admin berhasil dibuat'
      });
    });
  } catch (error) {
    console.error('Password hashing error:', error);
    res.status(500).json({ message: 'Kesalahan server' });
  }
});

// Update admin - admin only
router.put('/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { username, password, name, email } = req.body;

  let query, params;

  if (password) {
    // If password is being updated, hash it
    try {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      query = 'UPDATE admins SET username = ?, password = ?, name = ?, email = ? WHERE id = ?';
      params = [username, hashedPassword, name, email, id];
    } catch (error) {
      console.error('Password hashing error:', error);
      return res.status(500).json({ message: 'Kesalahan server' });
    }
  } else {
    // If password is not being updated
    query = 'UPDATE admins SET username = ?, name = ?, email = ? WHERE id = ?';
    params = [username, name, email, id];
  }

  db.query(query, params, (err, result) => {
    if (err) {
      console.error('Database update error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin tidak ditemukan' });
    }

    res.json({ message: 'Admin berhasil diperbarui' });
  });
});

// Delete admin - admin only
router.delete('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;

  // Prevent deleting the last admin (basic protection)
  const countQuery = 'SELECT COUNT(*) as count FROM admins';

  db.query(countQuery, (err, countResult) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (countResult[0].count <= 1) {
      return res.status(400).json({ message: 'Tidak dapat menghapus admin terakhir' });
    }

    const deleteQuery = 'DELETE FROM admins WHERE id = ?';
    db.query(deleteQuery, [id], (err, result) => {
      if (err) {
        console.error('Database delete error:', err);
        return res.status(500).json({ message: 'Kesalahan basis data' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Admin tidak ditemukan' });
      }

      res.json({ message: 'Admin berhasil dihapus' });
    });
  });
});

module.exports = router;
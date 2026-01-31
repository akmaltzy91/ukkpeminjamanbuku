const express = require('express');
const db = require('../db'); // Import database connection from separate file
const router = express.Router();

// Middleware to verify admin role
const authenticateAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses admin diperlukan' });
  }
  next();
};

// Get all categories - accessible to both admin and student
router.get('/', (req, res) => {
  const query = 'SELECT * FROM categories ORDER BY name ASC';

  db.query(query, (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.json(results);
  });
});

// Get category by ID - accessible to both admin and student
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const query = 'SELECT * FROM categories WHERE id = ?';

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    res.json(results[0]);
  });
});

// Create new category - admin only
router.post('/', authenticateAdmin, (req, res) => {
  const { name, description } = req.body;

  // Validate input
  if (!name) {
    return res.status(400).json({ message: 'Nama diperlukan' });
  }

  const query = 'INSERT INTO categories (name, description) VALUES (?, ?)';

  db.query(query, [name, description], (err, result) => {
    if (err) {
      console.error('Database insert error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.status(201).json({
      id: result.insertId,
      name,
      description,
      message: 'Kategori berhasil dibuat'
    });
  });
});

// Update category - admin only
router.put('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  const query = 'UPDATE categories SET name = ?, description = ? WHERE id = ?';
  const params = [name, description, id];

  db.query(query, params, (err, result) => {
    if (err) {
      console.error('Database update error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    res.json({ message: 'Kategori berhasil diperbarui' });
  });
});

// Delete category - admin only
router.delete('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;

  // Check if category is associated with any books
  const checkBooksQuery = 'SELECT COUNT(*) as count FROM books WHERE category_id = ?';

  db.query(checkBooksQuery, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results[0].count > 0) {
      return res.status(400).json({ message: 'Tidak dapat menghapus kategori yang terkait dengan buku' });
    }

    const query = 'DELETE FROM categories WHERE id = ?';
    db.query(query, [id], (err, result) => {
      if (err) {
        console.error('Database delete error:', err);
        return res.status(500).json({ message: 'Kesalahan basis data' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Kategori tidak ditemukan' });
      }

      res.json({ message: 'Kategori berhasil dihapus' });
    });
  });
});

module.exports = router;
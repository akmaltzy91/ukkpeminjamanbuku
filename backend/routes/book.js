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

// Get all books with category information - accessible to both admin and student
router.get('/', (req, res) => {
  const query = `
    SELECT b.*, c.name as category_name
    FROM books b
    LEFT JOIN categories c ON b.category_id = c.id
    ORDER BY b.created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.json(results);
  });
});

// Get book by ID - accessible to both admin and student
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT b.*, c.name as category_name
    FROM books b
    LEFT JOIN categories c ON b.category_id = c.id
    WHERE b.id = ?
  `;

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Buku tidak ditemukan' });
    }

    res.json(results[0]);
  });
});

// Create new book - admin only
router.post('/', authenticateAdmin, (req, res) => {
  const { title, author, isbn, publication_year, category_id, quantity, description } = req.body;

  // Validate input
  if (!title || !author || !quantity) {
    return res.status(400).json({ message: 'Judul, penulis, dan jumlah diperlukan' });
  }

  // Set available quantity equal to total quantity initially
  const available_quantity = quantity;

  const query = 'INSERT INTO books (title, author, publication_year, isbn, category_id, quantity, available_quantity, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

  db.query(query, [title, author, publication_year, isbn, category_id, quantity, available_quantity, description], (err, result) => {
    if (err) {
      console.error('Database insert error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.status(201).json({
      id: result.insertId,
      title,
      author,
      publication_year,
      isbn,
      category_id,
      quantity,
      available_quantity,
      description,
      message: 'Buku berhasil dibuat'
    });
  });
});

// Update book - admin only
router.put('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { title, author, publication_year, isbn, category_id, quantity, description } = req.body;

  // Calculate difference in quantity to adjust available quantity
  const getBookQuery = 'SELECT quantity, available_quantity FROM books WHERE id = ?';

  db.query(getBookQuery, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Buku tidak ditemukan' });
    }

    const existingBook = results[0];
    const quantityDiff = quantity - existingBook.quantity;
    const newAvailableQuantity = Math.max(0, existingBook.available_quantity + quantityDiff);

    const query = 'UPDATE books SET title = ?, author = ?, publication_year = ?, isbn = ?, category_id = ?, quantity = ?, available_quantity = ?, description = ? WHERE id = ?';
    const params = [title, author, publication_year, isbn, category_id, quantity, newAvailableQuantity, description, id];

    db.query(query, params, (err, result) => {
      if (err) {
        console.error('Database update error:', err);
        return res.status(500).json({ message: 'Kesalahan basis data' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Buku tidak ditemukan' });
      }

      res.json({ message: 'Buku berhasil diperbarui' });
    });
  });
});

// Delete book - admin only
router.delete('/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;

  const query = 'DELETE FROM books WHERE id = ?';

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error('Database delete error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Buku tidak ditemukan' });
    }

    res.json({ message: 'Buku berhasil dihapus' });
  });
});

module.exports = router;
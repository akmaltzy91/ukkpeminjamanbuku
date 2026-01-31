const express = require('express');
const db = require('../db'); // Import database connection from separate file
const router = express.Router();


// Get all transactions
router.get('/', (req, res) => {
  let query = `
    SELECT t.*, s.name as student_name, b.title as book_title, b.author as book_author, a.name as admin_name
    FROM transactions t
    LEFT JOIN students s ON t.student_id = s.id
    LEFT JOIN books b ON t.book_id = b.id
    LEFT JOIN admins a ON t.admin_id = a.id
  `;

  const queryParams = [];

  // If user is a student, only show their transactions
  if (req.user.role === 'student') {
    query += ' WHERE t.student_id = ?';
    queryParams.push(req.user.id);
  }

  query += ' ORDER BY t.created_at DESC';

  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    res.json(results);
  });
});

// Get transaction by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT t.*, s.name as student_name, b.title as book_title, a.name as admin_name
    FROM transactions t
    LEFT JOIN students s ON t.student_id = s.id
    LEFT JOIN books b ON t.book_id = b.id
    LEFT JOIN admins a ON t.admin_id = a.id
    WHERE t.id = ?
  `;

  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }

    res.json(results[0]);
  });
});

// Create new transaction (borrow)
router.post('/', (req, res) => {
  // Allow both admin and student to create borrowing transactions
  // If student is creating, use their ID as student_id and default admin
  let { student_id, book_id, admin_id, borrow_date, due_date, notes } = req.body;

  // If the user is a student, override student_id to their own ID
  if (req.user.role === 'student') {
    student_id = req.user.id;
    // Use a default admin ID (assuming admin ID 1 exists) or you could assign based on system logic
    admin_id = 1;
  }

  // Validate input
  if (!student_id || !book_id || !admin_id || !borrow_date || !due_date) {
    return res.status(400).json({ message: 'Semua bidang diperlukan' });
  }

  // Check if book is available
  const checkAvailabilityQuery = 'SELECT available_quantity FROM books WHERE id = ?';

  db.query(checkAvailabilityQuery, [book_id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Buku tidak ditemukan' });
    }

    if (results[0].available_quantity <= 0) {
      return res.status(400).json({ message: 'Buku tidak tersedia untuk dipinjam' });
    }

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('Database begin transaction error:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      // Insert transaction record
      const insertTransactionQuery = `
        INSERT INTO transactions
        (student_id, book_id, admin_id, transaction_type, borrow_date, due_date, status, notes)
        VALUES (?, ?, ?, 'borrow', ?, ?, 'borrowed', ?)
      `;

      db.query(insertTransactionQuery, [student_id, book_id, admin_id, borrow_date, due_date, notes], (err, result) => {
        if (err) {
          console.error('Database insert transaction error:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Kesalahan basis data' });
          });
        }

        // Update book available quantity
        const updateBookQuery = 'UPDATE books SET available_quantity = available_quantity - 1 WHERE id = ?';

        db.query(updateBookQuery, [book_id], (err, result) => {
          if (err) {
            console.error('Database update book error:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Kesalahan basis data' });
            });
          }

          db.commit((err) => {
            if (err) {
              console.error('Database commit error:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Kesalahan basis data' });
              });
            }

            res.status(201).json({
              id: result.insertId,
              student_id,
              book_id,
              admin_id,
              transaction_type: 'borrow',
              borrow_date,
              due_date,
              status: 'borrowed',
              notes,
              message: 'Buku berhasil dipinjam'
            });
          });
        });
      });
    });
  });
});

// Update transaction (return)
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { return_date, fine_amount, notes } = req.body;

  // Get transaction details to check if it's a borrow transaction
  const getTransactionQuery = 'SELECT * FROM transactions WHERE id = ?';

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }

    const transaction = results[0];

    // Check if user is authorized to return this book
    if (req.user.role === 'student' && transaction.student_id != req.user.id) {
      return res.status(403).json({ message: 'Anda hanya dapat mengembalikan buku yang Anda pinjam' });
    }

    if (transaction.transaction_type !== 'borrow' || transaction.status !== 'borrowed') {
      return res.status(400).json({ message: 'Hanya buku yang dipinjam yang bisa dikembalikan' });
    }

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('Database begin transaction error:', err);
        return res.status(500).json({ message: 'Database error' });
    }

      // Update transaction record
      const updateTransactionQuery = `
        UPDATE transactions
        SET return_date = ?, fine_amount = ?, status = 'returned', notes = ?
        WHERE id = ?
      `;

      db.query(updateTransactionQuery, [return_date, fine_amount, notes, id], (err, result) => {
        if (err) {
          console.error('Database update transaction error:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Kesalahan basis data' });
          });
        }

        // Update book available quantity
        const updateBookQuery = 'UPDATE books SET available_quantity = available_quantity + 1 WHERE id = ?';

        db.query(updateBookQuery, [transaction.book_id], (err, result) => {
          if (err) {
            console.error('Database update book error:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Kesalahan basis data' });
            });
          }

          db.commit((err) => {
            if (err) {
              console.error('Database commit error:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Kesalahan basis data' });
              });
            }

            res.json({
              message: 'Buku berhasil dikembalikan'
            });
          });
        });
      });
    });
  });
});

// Delete transaction (only for admin role)
router.delete('/:id', (req, res) => {
  // Only allow admin to delete transactions
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses admin diperlukan' });
  }

  const { id } = req.params;

  // Get transaction details
  const getTransactionQuery = 'SELECT * FROM transactions WHERE id = ?';

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ message: 'Kesalahan basis data' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }

    const transaction = results[0];

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('Database begin transaction error:', err);
        return res.status(500).json({ message: 'Kesalahan basis data' });
      }

      // Delete transaction record
      const deleteTransactionQuery = 'DELETE FROM transactions WHERE id = ?';

      db.query(deleteTransactionQuery, [id], (err, result) => {
        if (err) {
          console.error('Database delete transaction error:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Kesalahan basis data' });
          });
        }

        // If transaction was a borrow and not returned, update book available quantity
        if (transaction.transaction_type === 'borrow' && transaction.status === 'borrowed') {
          const updateBookQuery = 'UPDATE books SET available_quantity = available_quantity + 1 WHERE id = ?';

          db.query(updateBookQuery, [transaction.book_id], (err, result) => {
            if (err) {
              console.error('Database update book error:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Kesalahan basis data' });
              });
            }

            db.commit((err) => {
              if (err) {
                console.error('Database commit error:', err);
                return db.rollback(() => {
                  res.status(500).json({ message: 'Kesalahan basis data' });
                });
              }

              res.json({ message: 'Transaksi berhasil dihapus' });
            });
          });
        } else {
          // If transaction was already returned, just commit
          db.commit((err) => {
            if (err) {
              console.error('Database commit error:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Kesalahan basis data' });
              });
            }

            res.json({ message: 'Transaksi berhasil dihapus' });
          });
        }
      });
    });
  });
});

module.exports = router;
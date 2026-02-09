const express = require("express");
const db = require("../db"); // Import database connection from separate file
const router = express.Router();

// Get all transactions
router.get("/", (req, res) => {
  let query = `
    SELECT t.*, s.name as student_name, b.title as book_title, b.author as book_author, a.name as admin_name
    FROM transactions t
    LEFT JOIN students s ON t.student_id = s.id
    LEFT JOIN books b ON t.book_id = b.id
    LEFT JOIN admins a ON t.admin_id = a.id
  `;

  const queryParams = [];

  // If user is a student, only show their transactions
  if (req.user.role === "student") {
    query += " WHERE t.student_id = ?";
    queryParams.push(req.user.id);
  }

  query += " ORDER BY t.created_at DESC";

  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    res.json(results);
  });
});

// Get transaction by ID
router.get("/:id", (req, res) => {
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
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    res.json(results[0]);
  });
});

// Create new transaction (borrow) - initially in pending status for students
router.post("/", (req, res) => {
  // Allow both admin and student to create borrowing transactions
  // If student is creating, use their ID as student_id and default admin
  let { student_id, book_id, admin_id, borrow_date, due_date, notes } =
    req.body;

  // If the user is a student, override student_id to their own ID
  if (req.user.role === "student") {
    student_id = req.user.id;
    // Use a default admin ID (assuming admin ID 1 exists) or you could assign based on system logic
    admin_id = 1;

    // For student requests, always create as pending regardless of book availability
    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error("Database begin transaction error:", err);
        return res.status(500).json({ message: "Database error" });
      }

      // Insert transaction record with pending status
      const insertTransactionQuery = `
        INSERT INTO transactions
        (student_id, book_id, admin_id, transaction_type, borrow_date, due_date, status, notes)
        VALUES (?, ?, ?, 'borrow', ?, ?, 'pending', ?)
      `;

      db.query(
        insertTransactionQuery,
        [student_id, book_id, admin_id, borrow_date, due_date, notes],
        (err, result) => {
          if (err) {
            console.error("Database insert transaction error:", err);
            return db.rollback(() => {
              res.status(500).json({ message: "Kesalahan basis data" });
            });
          }

          db.commit((err) => {
            if (err) {
              console.error("Database commit error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            res.status(201).json({
              id: result.insertId,
              student_id,
              book_id,
              admin_id,
              transaction_type: "borrow",
              borrow_date,
              due_date,
              status: "pending",
              notes,
              message:
                "Permintaan peminjaman berhasil diajukan, menunggu persetujuan admin",
            });
          });
        },
      );
    });
  } else {
    // If admin is creating, they can directly create borrowed transactions
    // Validate input
    if (!student_id || !book_id || !admin_id || !borrow_date || !due_date) {
      return res.status(400).json({ message: "Semua bidang diperlukan" });
    }

    // Check if book is available for admin-created borrowed transactions
    const checkAvailabilityQuery =
      "SELECT available_quantity FROM books WHERE id = ?";

    db.query(checkAvailabilityQuery, [book_id], (err, results) => {
      if (err) {
        console.error("Database query error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Buku tidak ditemukan" });
      }

      if (results[0].available_quantity <= 0) {
        return res
          .status(400)
          .json({ message: "Buku tidak tersedia untuk dipinjam" });
      }

      // Start transaction
      db.beginTransaction((err) => {
        if (err) {
          console.error("Database begin transaction error:", err);
          return res.status(500).json({ message: "Database error" });
        }

        // Insert transaction record with borrowed status
        const insertTransactionQuery = `
          INSERT INTO transactions
          (student_id, book_id, admin_id, transaction_type, borrow_date, due_date, status, notes)
          VALUES (?, ?, ?, 'borrow', ?, ?, 'borrowed', ?)
        `;

        db.query(
          insertTransactionQuery,
          [student_id, book_id, admin_id, borrow_date, due_date, notes],
          (err, result) => {
            if (err) {
              console.error("Database insert transaction error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            // Update book available quantity
            const updateBookQuery =
              "UPDATE books SET available_quantity = available_quantity - 1 WHERE id = ?";

            db.query(updateBookQuery, [book_id], (err, result) => {
              if (err) {
                console.error("Database update book error:", err);
                return db.rollback(() => {
                  res.status(500).json({ message: "Kesalahan basis data" });
                });
              }

              db.commit((err) => {
                if (err) {
                  console.error("Database commit error:", err);
                  return db.rollback(() => {
                    res.status(500).json({ message: "Kesalahan basis data" });
                  });
                }

                res.status(201).json({
                  id: result.insertId,
                  student_id,
                  book_id,
                  admin_id,
                  transaction_type: "borrow",
                  borrow_date,
                  due_date,
                  status: "borrowed",
                  notes,
                  message: "Buku berhasil dipinjam",
                });
              });
            });
          },
        );
      });
    });
  }
});

// Calculate fine based on overdue days
function calculateFine(dueDateStr, returnDateStr) {
  const dueDate = new Date(dueDateStr);
  const returnDate = new Date(returnDateStr);

  // Set time to 00:00:00 for accurate day comparison
  dueDate.setHours(0, 0, 0, 0);
  returnDate.setHours(0, 0, 0, 0);

  // Calculate difference in days
  const timeDiff = returnDate.getTime() - dueDate.getTime();
  const daysOverdue = Math.max(0, Math.ceil(timeDiff / (1000 * 3600 * 24)));

  // Assuming fine rate is 5000 per day overdue
  // You can adjust this rate as needed
  const fineRatePerDay = 5000;
  const calculatedFine = daysOverdue * fineRatePerDay;

  return {
    daysOverdue,
    fineAmount: calculatedFine,
  };
}

// Update transaction (return)
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { return_date, fine_amount, notes } = req.body;

  // Log incoming request body for debugging
  console.log("Incoming return request body:", req.body);
  console.log("Extracted values:", { id, return_date, fine_amount, notes });

  // Get transaction details to check if it's a borrow transaction
  const getTransactionQuery = "SELECT * FROM transactions WHERE id = ?";

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    const transaction = results[0];

    // Check if user is authorized to return this book
    if (req.user.role === "student" && transaction.student_id != req.user.id) {
      return res
        .status(403)
        .json({
          message: "Anda hanya dapat mengembalikan buku yang Anda pinjam",
        });
    }

    if (
      transaction.transaction_type !== "borrow" ||
      transaction.status !== "borrowed"
    ) {
      return res
        .status(400)
        .json({ message: "Hanya buku yang dipinjam yang bisa dikembalikan" });
    }

    // Calculate fine if not provided explicitly
    let finalFineAmount = fine_amount;
    if (fine_amount === undefined || fine_amount === null) {
      const fineCalculation = calculateFine(transaction.due_date, return_date);
      finalFineAmount = fineCalculation.fineAmount;
      console.log(
        `Calculated fine: ${finalFineAmount} for ${fineCalculation.daysOverdue} days overdue`,
      );
    }

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error("Database begin transaction error:", err);
        return res.status(500).json({ message: "Database error" });
      }

      // Log the values being updated for debugging
      console.log("Updating transaction:", {
        id,
        return_date,
        finalFineAmount,
        notes,
      });

      // Update transaction record with calculated fine
      const updateTransactionQuery = `
        UPDATE transactions
        SET return_date = ?, fine_amount = ?, status = 'returned', notes = ?
        WHERE id = ?
      `;

      db.query(
        updateTransactionQuery,
        [return_date, finalFineAmount, notes, id],
        (err, result) => {
          if (err) {
            console.error("Database update transaction error:", err);
            return db.rollback(() => {
              res.status(500).json({ message: "Kesalahan basis data" });
            });
          }

          // Update book available quantity
          const updateBookQuery =
            "UPDATE books SET available_quantity = available_quantity + 1 WHERE id = ?";

          db.query(updateBookQuery, [transaction.book_id], (err, result) => {
            if (err) {
              console.error("Database update book error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            db.commit((err) => {
              if (err) {
                console.error("Database commit error:", err);
                return db.rollback(() => {
                  res.status(500).json({ message: "Kesalahan basis data" });
                });
              }

              res.json({
                message: "Buku berhasil dikembalikan",
                fine_amount: finalFineAmount,
              });
            });
          });
        },
      );
    });
  });
});

// Approve pending transaction
router.put("/:id/approve", (req, res) => {
  // Only allow admin to approve transactions
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses admin diperlukan" });
  }

  const { id } = req.params;

  // Get transaction details to check if it's pending
  const getTransactionQuery = "SELECT * FROM transactions WHERE id = ?";

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    const transaction = results[0];

    if (transaction.status !== "pending") {
      return res
        .status(400)
        .json({
          message:
            "Hanya transaksi yang menunggu persetujuan yang bisa disetujui",
        });
    }

    // Check if book is available
    const checkAvailabilityQuery =
      "SELECT available_quantity FROM books WHERE id = ?";

    db.query(checkAvailabilityQuery, [transaction.book_id], (err, results) => {
      if (err) {
        console.error("Database query error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Buku tidak ditemukan" });
      }

      if (results[0].available_quantity <= 0) {
        return res
          .status(400)
          .json({ message: "Buku tidak tersedia untuk dipinjam" });
      }

      // Start transaction
      db.beginTransaction((err) => {
        if (err) {
          console.error("Database begin transaction error:", err);
          return res.status(500).json({ message: "Database error" });
        }

        // Update transaction status to borrowed
        const updateTransactionQuery = `
          UPDATE transactions
          SET status = 'borrowed'
          WHERE id = ?
        `;

        db.query(updateTransactionQuery, [id], (err, result) => {
          if (err) {
            console.error("Database update transaction error:", err);
            return db.rollback(() => {
              res.status(500).json({ message: "Kesalahan basis data" });
            });
          }

          // Update book available quantity
          const updateBookQuery =
            "UPDATE books SET available_quantity = available_quantity - 1 WHERE id = ?";

          db.query(updateBookQuery, [transaction.book_id], (err, result) => {
            if (err) {
              console.error("Database update book error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            db.commit((err) => {
              if (err) {
                console.error("Database commit error:", err);
                return db.rollback(() => {
                  res.status(500).json({ message: "Kesalahan basis data" });
                });
              }

              res.json({
                message: "Peminjaman buku berhasil disetujui",
              });
            });
          });
        });
      });
    });
  });
});

// Reject pending transaction (admin only)
router.put("/:id/reject", (req, res) => {
  // Only allow admin to reject transactions
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses admin diperlukan" });
  }

  const { id } = req.params;

  // Get transaction details to check if it's pending
  const getTransactionQuery = "SELECT * FROM transactions WHERE id = ?";

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    const transaction = results[0];

    if (transaction.status !== "pending") {
      return res
        .status(400)
        .json({
          message:
            "Hanya transaksi yang menunggu persetujuan yang bisa ditolak",
        });
    }

    // Update transaction status to rejected
    const updateTransactionQuery = `
      UPDATE transactions
      SET status = 'rejected', notes = CONCAT(IFNULL(notes, ''), '\n', ?)
      WHERE id = ?
    `;

    const rejectionNote =
      req.body.notes ||
      `Ditolak oleh admin ${req.user.username || req.user.id}`;

    db.query(updateTransactionQuery, [rejectionNote, id], (err, result) => {
      if (err) {
        console.error("Database update transaction error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      res.json({ message: "Permintaan peminjaman ditolak" });
    });
  });
});

// Delete transaction (only for admin role)
router.delete("/:id", (req, res) => {
  // Only allow admin to delete transactions
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses admin diperlukan" });
  }

  const { id } = req.params;

  // Get transaction details
  const getTransactionQuery = "SELECT * FROM transactions WHERE id = ?";

  db.query(getTransactionQuery, [id], (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    const transaction = results[0];

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error("Database begin transaction error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      // Delete transaction record
      const deleteTransactionQuery = "DELETE FROM transactions WHERE id = ?";

      db.query(deleteTransactionQuery, [id], (err, result) => {
        if (err) {
          console.error("Database delete transaction error:", err);
          return db.rollback(() => {
            res.status(500).json({ message: "Kesalahan basis data" });
          });
        }

        // If transaction was a borrow and not returned, update book available quantity
        if (
          transaction.transaction_type === "borrow" &&
          transaction.status === "borrowed"
        ) {
          const updateBookQuery =
            "UPDATE books SET available_quantity = available_quantity + 1 WHERE id = ?";

          db.query(updateBookQuery, [transaction.book_id], (err, result) => {
            if (err) {
              console.error("Database update book error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            db.commit((err) => {
              if (err) {
                console.error("Database commit error:", err);
                return db.rollback(() => {
                  res.status(500).json({ message: "Kesalahan basis data" });
                });
              }

              res.json({ message: "Transaksi berhasil dihapus" });
            });
          });
        } else {
          // If transaction was already returned, just commit
          db.commit((err) => {
            if (err) {
              console.error("Database commit error:", err);
              return db.rollback(() => {
                res.status(500).json({ message: "Kesalahan basis data" });
              });
            }

            res.json({ message: "Transaksi berhasil dihapus" });
          });
        }
      });
    });
  });
});

// Delete all rejected transactions (admin only)
router.delete("/rejected", (req, res) => {
  // Only allow admin to delete rejected transactions
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses admin diperlukan" });
  }

  // Delete all transactions with status 'rejected'
  const deleteRejectedQuery = "DELETE FROM transactions WHERE status = 'rejected'";

  db.query(deleteRejectedQuery, (err, result) => {
    if (err) {
      console.error("Database delete rejected transactions error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    res.json({ 
      message: "Semua aktivitas yang ditolak berhasil dibersihkan", 
      deletedCount: result.affectedRows 
    });
  });
});

module.exports = router;

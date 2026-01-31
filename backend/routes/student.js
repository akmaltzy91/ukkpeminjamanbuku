const express = require("express");
const { promisify } = require("util");
const db = require("../db"); // Import database connection from separate file
const router = express.Router();

// Convert db.query to a promise-based function
const queryPromise = promisify(db.query).bind(db);

// Middleware to verify admin role
const authenticateAdmin = (req, res, next) => {
  // Check if user is authenticated and is admin
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses admin diperlukan" });
  }
  next();
};

// Create new student - admin only
router.post("/", authenticateAdmin, async (req, res) => {
  const {
    nisn,
    name,
    class: className,
    email,
    phone,
    username,
    password,
  } = req.body;

  // Validate input
  if (!nisn || !name || !className || !username || !password) {
    return res
      .status(400)
      .json({
        message: "NISN, nama, kelas, nama pengguna, dan kata sandi diperlukan",
      });
  }

  try {
    // Hash password
    const bcrypt = require("bcryptjs");
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const query =
      "INSERT INTO students (nisn, name, class, email, phone, username, password) VALUES (?, ?, ?, ?, ?, ?, ?)";
    const result = await queryPromise(query, [
      nisn,
      name,
      className,
      email,
      phone,
      username,
      hashedPassword,
    ]);

    res.status(201).json({
      id: result.insertId,
      nisn,
      name,
      class: className,
      email,
      phone,
      username,
      message: "Siswa berhasil dibuat",
    });
  } catch (error) {
    console.error("Database insert error:", error);
    res.status(500).json({ message: "Kesalahan basis data" });
  }
});

// Get all students - admin only
router.get("/", authenticateAdmin, (req, res) => {
  const query =
    "SELECT id, nisn, name, class, email, phone, username, created_at FROM students ORDER BY created_at DESC";

  db.query(query, (err, results) => {
    if (err) {
      console.error("Database query error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    res.json(results);
  });
});

// Update student - admin only
router.put("/:id", authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const {
    nisn,
    name,
    class: className,
    email,
    phone,
    username,
    password,
  } = req.body;

  // Validate input
  if (!nisn || !name || !className || !username) {
    return res
      .status(400)
      .json({
        message: "NISN, nama, kelas, dan nama pengguna diperlukan",
      });
  }

  try {
    let query;
    let params;

    if (password) {
      // If password is provided, hash it
      const bcrypt = require("bcryptjs");
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      query = "UPDATE students SET nisn=?, name=?, class=?, email=?, phone=?, username=?, password=? WHERE id=?";
      params = [nisn, name, className, email, phone, username, hashedPassword, id];
    } else {
      // If password is not provided, don't update it
      query = "UPDATE students SET nisn=?, name=?, class=?, email=?, phone=?, username=? WHERE id=?";
      params = [nisn, name, className, email, phone, username, id];
    }

    const result = await queryPromise(query, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Siswa tidak ditemukan" });
    }

    res.json({
      id: parseInt(id),
      nisn,
      name,
      class: className,
      email,
      phone,
      username,
      message: "Siswa berhasil diperbarui"
    });
  } catch (error) {
    console.error("Database update error:", error);
    res.status(500).json({ message: "Kesalahan basis data" });
  }
});

// Delete student - admin only
router.delete("/:id", authenticateAdmin, (req, res) => {
  const { id } = req.params;

  const query = "DELETE FROM students WHERE id = ?";

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database delete error:", err);
      return res.status(500).json({ message: "Kesalahan basis data" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Siswa tidak ditemukan" });
    }

    res.json({ message: "Siswa berhasil dihapus" });
  });
});

module.exports = router;

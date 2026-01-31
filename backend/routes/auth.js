const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db"); // Import database connection from separate file
const router = express.Router();

// JWT Secret - should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_here";

// Helper function to try login in a specific table
async function tryLoginInTable(username, password, tableName, role) {
  return new Promise((resolve, reject) => {
    const query = `SELECT *, '${role}' as user_role FROM ${tableName} WHERE username = ? OR email = ?`;

    db.query(query, [username, username], async (err, results) => {
      if (err) {
        console.error(`Database query error in ${tableName}:`, err);
        console.error("Error code:", err.code);
        console.error("Error sql message:", err.sqlMessage);
        reject(err);
        return;
      }

      if (results.length === 0) {
        resolve(null); // User not found in this table
        return;
      }

      const user = results[0];

      // Compare password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        resolve(null); // Password doesn't match
        return;
      }

      resolve({
        user: {
          id: user.id,
          username: user.username,
          name: user.name || user.username,
          class: user.class || user.kelas || null,
          role: role,
        },
        token: jwt.sign(
          { id: user.id, username: user.username, role: role },
          JWT_SECRET,
          { expiresIn: "24h" },
        ),
      });
    });
  });
}

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Nama pengguna dan kata sandi diperlukan" });
    }

    // Try to login as admin first
    let result = await tryLoginInTable(username, password, "admins", "admin");

    if (result) {
      return res.json({
        success: true,
        token: result.token,
        user: result.user,
      });
    }

    // If not found as admin, try as student
    result = await tryLoginInTable(username, password, "students", "student");

    if (result) {
      return res.json({
        success: true,
        token: result.token,
        user: result.user,
      });
    }

    // If user not found in both tables
    return res.status(401).json({ message: "Kredensial tidak valid" });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Kesalahan server" });
  }
});

// Verify token middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: "Token akses diperlukan" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res
        .status(403)
        .json({ message: "Token tidak valid atau kedaluwarsa" });
    }
    req.user = user;
    next();
  });
};

// Logout endpoint (client-side token removal)
router.post("/logout", (req, res) => {
  res.json({ message: "Berhasil keluar" });
});

module.exports = {
  router,
  authenticateToken,
};

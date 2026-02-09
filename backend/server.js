const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("./db"); // Import database connection from separate file

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    // Generate unique filename using timestamp and original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "profile-" + uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"));
    }
  },
});

// Configure multer for book cover uploads
const coverStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    // Generate unique filename using timestamp and original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "cover-" + uniqueSuffix + path.extname(file.originalname));
  },
});
const coverUpload = multer({
  storage: coverStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"));
    }
  },
});

// Configure multer for e-book uploads
const ebookStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    // Generate unique filename using timestamp and original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "ebook-" + uniqueSuffix + path.extname(file.originalname));
  },
});
const ebookUpload = multer({
  storage: ebookStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for e-books
  },
  fileFilter: (req, file, cb) => {
    // Accept common e-book formats: PDF, EPUB, MOBI, AZW, AZW3, TXT
    const allowedTypes = [
      'application/pdf',
      'application/epub+zip',
      'application/x-mobipocket-ebook',
      'application/vnd.amazon.ebook',
      'text/plain'
    ];
    
    if (allowedTypes.includes(file.mimetype) || 
        ['.pdf', '.epub', '.mobi', '.azw', '.azw3', '.txt'].some(ext => 
          file.originalname.toLowerCase().endsWith(ext))) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, EPUB, MOBI, AZW, AZW3, and TXT files are allowed!"));
    }
  },
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use("/uploads", express.static("uploads")); // Serve uploaded files

// Routes
app.get("/", (req, res) => {
  res.json({ message: "API Manajemen Perpustakaan sedang berjalan!" });
});

// Import route modules
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const studentRoutes = require("./routes/student");
const bookRoutes = require("./routes/book")(coverUpload); // Pass coverUpload to book routes
const categoryRoutes = require("./routes/category");
const transactionRoutes = require("./routes/transaction");

// Import authentication middleware
const authenticateToken = authRoutes.authenticateToken;

// Use routes
app.use("/api/auth", authRoutes.router || authRoutes); // Handle both export formats
app.use("/api/admin", authenticateToken, adminRoutes);

// Public registration endpoint (for student self-registration) - must be defined BEFORE authenticated routes
const { promisify } = require("util");

// Public registration endpoint (for student self-registration) - must be defined BEFORE authenticated routes
// NOTE: frontend posts to POST /api/student, so expose that path as public registration
app.post("/api/student", async (req, res) => {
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
    const queryPromise = promisify(db.query).bind(db);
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

// Use student routes (handles GET, PUT, DELETE for students - requires authentication)
// NOTE: POST /api/student is handled by admin routes in studentRoutes, but registration is separate
app.use("/api/student", authenticateToken, studentRoutes);

app.use("/api/book", authenticateToken, bookRoutes);
app.use("/api/category", authenticateToken, categoryRoutes);
app.use("/api/transaction", authenticateToken, transactionRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Terjadi kesalahan!" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Rute tidak ditemukan" });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});

module.exports = { app, db };
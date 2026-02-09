const express = require("express");

module.exports = (coverUpload) => {
  const router = express.Router();
  const db = require("../db"); // Import database connection from separate file
  const multer = require("multer");
  const path = require("path");
  // Configure upload storage and filter for both cover images and e-book files
  const bookStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const prefix = file.fieldname === "ebook_file" ? "ebook-" : "cover-";
      cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
    },
  });

  const uploadMiddleware = multer({
    storage: bookStorage,
    limits: {
      fileSize: 10 * 1024 * 1024, // allow up to 10MB for ebook and smaller for cover is fine
    },
    fileFilter: (req, file, cb) => {
      if (file.fieldname === "cover_image") {
        if (file.mimetype && file.mimetype.startsWith("image/"))
          return cb(null, true);
        return cb(new Error("Only image files are allowed for cover images"));
      }

      if (file.fieldname === "ebook_file") {
        const allowedTypes = [
          "application/pdf",
          "application/epub+zip",
          "application/x-mobipocket-ebook",
          "application/vnd.amazon.ebook",
          "text/plain",
        ];

        if (
          allowedTypes.includes(file.mimetype) ||
          [".pdf", ".epub", ".mobi", ".azw", ".azw3", ".txt"].some((ext) =>
            file.originalname.toLowerCase().endsWith(ext),
          )
        ) {
          return cb(null, true);
        }
        return cb(
          new Error(
            "Only PDF, EPUB, MOBI, AZW, AZW3, and TXT files are allowed for e-books",
          ),
        );
      }

      // reject any other fields
      cb(new Error("Unexpected file field"));
    },
  });

  // Middleware to verify admin role
  const authenticateAdmin = (req, res, next) => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Akses admin diperlukan" });
    }
    next();
  };

  // Get all books with category information - accessible to both admin and student
  router.get("/", (req, res) => {
    const query = `
      SELECT b.*, c.name as category_name
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      ORDER BY b.created_at DESC
    `;

    db.query(query, (err, results) => {
      if (err) {
        console.error("Database query error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      res.json(results);
    });
  });

  // Get book by ID - accessible to both admin and student
  router.get("/:id", (req, res) => {
    const { id } = req.params;
    const query = `
      SELECT b.*, c.name as category_name
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.id = ?
    `;

    db.query(query, [id], (err, results) => {
      if (err) {
        console.error("Database query error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Buku tidak ditemukan" });
      }

      res.json(results[0]);
    });
  });

  // Create new book - admin only
  router.post("/", authenticateAdmin, (req, res) => {
    // Handle both cover image and ebook file uploads using configured storage
    const upload = uploadMiddleware.fields([
      { name: "cover_image", maxCount: 1 },
      { name: "ebook_file", maxCount: 1 },
    ]);

    upload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File terlalu besar" });
        }
        return res.status(400).json({ message: err.message });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }

      const {
        title,
        author,
        isbn,
        publication_year,
        category_id,
        quantity,
        description,
        ebook_url,
      } = req.body;
      const cover_image =
        req.files && req.files["cover_image"]
          ? req.files["cover_image"][0].filename
          : null;
      const ebook_file =
        req.files && req.files["ebook_file"]
          ? req.files["ebook_file"][0].filename
          : null;

      // Validate input
      if (!title || !author || !quantity) {
        return res
          .status(400)
          .json({ message: "Judul, penulis, dan jumlah diperlukan" });
      }

      // Both ebook_url and ebook_file can be provided independently
      // No validation needed as both can be null, one can be provided, or both can be provided

      // Set available quantity equal to total quantity initially
      const available_quantity = quantity;

      const query =
        "INSERT INTO books (title, author, publication_year, isbn, category_id, quantity, available_quantity, description, cover_image, ebook_url, ebook_file) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

      db.query(
        query,
        [
          title,
          author,
          publication_year,
          isbn,
          category_id,
          quantity,
          available_quantity,
          description,
          cover_image,
          ebook_url,
          ebook_file,
        ],
        (err, result) => {
          if (err) {
            console.error("Database insert error:", err);
            return res.status(500).json({ message: "Kesalahan basis data" });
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
            cover_image,
            ebook_url,
            ebook_file,
            message: "Buku berhasil dibuat",
          });
        },
      );
    });
  });

  // Update book - admin only
  router.put("/:id", authenticateAdmin, (req, res) => {
    // Handle both cover image and ebook file uploads using configured storage
    const upload = uploadMiddleware.fields([
      { name: "cover_image", maxCount: 1 },
      { name: "ebook_file", maxCount: 1 },
    ]);

    upload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File terlalu besar" });
        }
        return res.status(400).json({ message: err.message });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }

      const { id } = req.params;
      const {
        title,
        author,
        publication_year,
        isbn,
        category_id,
        quantity,
        description,
        ebook_url,
      } = req.body;

      // Get existing book to check for existing files
      const getBookQuery =
        "SELECT cover_image, ebook_file FROM books WHERE id = ?";

      db.query(getBookQuery, [id], (err, results) => {
        if (err) {
          console.error("Database query error:", err);
          return res.status(500).json({ message: "Kesalahan basis data" });
        }

        if (results.length === 0) {
          return res.status(404).json({ message: "Buku tidak ditemukan" });
        }

        const existingBook = results[0];

        // Determine new filenames or keep existing ones
        const cover_image =
          req.files && req.files["cover_image"]
            ? req.files["cover_image"][0].filename
            : req.body.cover_image || existingBook.cover_image;
        const ebook_file =
          req.files && req.files["ebook_file"]
            ? req.files["ebook_file"][0].filename
            : req.body.ebook_file || existingBook.ebook_file;

        // Both ebook_url and ebook_file can be provided independently
        // No validation needed as both can be null, one can be provided, or both can be provided

        // Calculate difference in quantity to adjust available quantity
        const getBookQuery =
          "SELECT quantity, available_quantity FROM books WHERE id = ?";

        db.query(getBookQuery, [id], (err, results) => {
          if (err) {
            console.error("Database query error:", err);
            return res.status(500).json({ message: "Kesalahan basis data" });
          }

          if (results.length === 0) {
            return res.status(404).json({ message: "Buku tidak ditemukan" });
          }

          const existingBook = results[0];
          const quantityDiff = quantity - existingBook.quantity;
          const newAvailableQuantity = Math.max(
            0,
            existingBook.available_quantity + quantityDiff,
          );

          const query =
            "UPDATE books SET title = ?, author = ?, publication_year = ?, isbn = ?, category_id = ?, quantity = ?, available_quantity = ?, description = ?, cover_image = ?, ebook_url = ?, ebook_file = ? WHERE id = ?";
          const params = [
            title,
            author,
            publication_year,
            isbn,
            category_id,
            quantity,
            newAvailableQuantity,
            description,
            cover_image,
            ebook_url,
            ebook_file,
            id,
          ];

          db.query(query, params, (err, result) => {
            if (err) {
              console.error("Database update error:", err);
              return res.status(500).json({ message: "Kesalahan basis data" });
            }

            if (result.affectedRows === 0) {
              return res.status(404).json({ message: "Buku tidak ditemukan" });
            }

            res.json({ message: "Buku berhasil diperbarui" });
          });
        });
      });
    });
  });

  // Delete book - admin only
  router.delete("/:id", authenticateAdmin, (req, res) => {
    const { id } = req.params;

    const query = "DELETE FROM books WHERE id = ?";

    db.query(query, [id], (err, result) => {
      if (err) {
        console.error("Database delete error:", err);
        return res.status(500).json({ message: "Kesalahan basis data" });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Buku tidak ditemukan" });
      }

      res.json({ message: "Buku berhasil dihapus" });
    });
  });

  // Endpoint to serve e-book files
  router.get("/ebook/:filename", (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(__dirname, "../uploads", filename);

    // Security check to prevent directory traversal
    const normalizedPath = path.normalize(filePath);
    const uploadsDir = path.join(__dirname, "../uploads");

    if (!normalizedPath.startsWith(uploadsDir)) {
      return res.status(400).json({ message: "Invalid file path" });
    }

    res.sendFile(normalizedPath, (err) => {
      if (err) {
        console.error("Error sending e-book file:", err);
        res.status(404).json({ message: "File not found" });
      }
    });
  });

  return router;
};

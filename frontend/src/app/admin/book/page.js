"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Layout from "@/components/layout";
import Card, { CardHeader, CardBody } from "@/components/card";
import Table from "@/components/table";
import Button from "@/components/button";
import Modal from "@/components/modal";
import Input, { Select } from "@/components/input";
import { PlusIcon, PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { EyeIcon } from "@heroicons/react/24/solid";
import { API_ENDPOINTS } from "@/config/api";

export default function BookPage() {
  const currentYear = new Date().getFullYear();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [viewingBook, setViewingBook] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    publication_year: "",
    isbn: "",
    category_id: "",
    quantity: 1,
    description: "",
    cover_image: null,
    ebook_url: "",
    ebook_file: null,
  });
  
  const [existingEbookFileName, setExistingEbookFileName] = useState(null);
  const [existingCoverImageName, setExistingCoverImageName] = useState(null);
  const [coverImagePreview, setCoverImagePreview] = useState(null);
  const [user, setUser] = useState(null);
  const router = useRouter();

  // Helper function to format date to DD/MM/YYYY
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      router.push("/login");
    }

    fetchBooks();
    fetchCategories();
  }, []);

  const fetchBooks = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.BOOK.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setBooks(data);
      } else {
        setError("Failed to fetch books");
      }
    } catch (err) {
      setError("Error fetching books");
      console.error("Fetch books error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.CATEGORY.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (err) {
      console.error("Fetch categories error:", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];

    if (file) {
      if (name === "cover_image") {
        setFormData({
          ...formData,
          cover_image: file,
        });

        // Create preview for the selected image
        const reader = new FileReader();
        reader.onloadend = () => {
          setCoverImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else if (name === "ebook_file") {
        setFormData({
          ...formData,
          ebook_file: file,
        });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Confirmation dialog for both add and edit
    const actionText = editingBook ? "memperbarui" : "menambahkan";
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin ${actionText} buku ini?`,
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const formDataToSend = new FormData();

      // Append all non-file form fields to FormData
      Object.keys(formData).forEach((key) => {
        // skip file fields here; they'll be appended separately
        if (key === "cover_image" || key === "ebook_file") return;

        // append values that are not undefined or null
        if (formData[key] !== undefined && formData[key] !== null) {
          formDataToSend.append(key, formData[key]);
        }
      });

      // Append files separately
      if (formData.cover_image) {
        formDataToSend.append("cover_image", formData.cover_image);
      }
      
      // For ebook file, if editing and no new file is selected, don't send the file field
      if (formData.ebook_file) {
        formDataToSend.append("ebook_file", formData.ebook_file);
      }

      let response;

      if (editingBook) {
        // Update existing book
        response = await fetch(API_ENDPOINTS.BOOK.BY_ID(editingBook.id), {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formDataToSend,
        });
      } else {
        // Create new book
        response = await fetch(API_ENDPOINTS.BOOK.BASE, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formDataToSend,
        });
      }

      if (response.ok) {
        fetchBooks(); // Refresh the list
        setShowModal(false);
        resetForm();
        alert(`Buku berhasil ${editingBook ? "diperbarui" : "ditambahkan"}!`);
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Operation failed");
      }
    } catch (err) {
      setError("Error saving book");
      console.error("Save book error:", err);
    }
  };

  const handleView = (book) => {
    setViewingBook(book);
    setShowViewModal(true);
  };

  const handleEdit = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      publication_year: book.publication_year || "",
      isbn: book.isbn || "",
      category_id: book.category_id || "",
      quantity: book.quantity,
      description: book.description || "",
      cover_image: book.cover_image || null,
      ebook_url: book.ebook_url || "",
      ebook_file: null, // Don't set the actual file object, just track the name
    });
    setCoverImagePreview(
      book.cover_image
        ? `${API_ENDPOINTS.BASE}/uploads/${book.cover_image}`
        : null,
    );
    setExistingCoverImageName(book.cover_image); // Store the existing cover image name
    setExistingEbookFileName(book.ebook_file); // Store the existing file name
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Apakah Anda yakin ingin menghapus buku ini? Tindakan ini tidak dapat dibatalkan.",
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.BOOK.BY_ID(id), {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchBooks(); // Refresh the list
        alert("Buku berhasil dihapus!");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Delete failed");
      }
    } catch (err) {
      setError("Error deleting book");
      console.error("Delete book error:", err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      author: "",
      publication_year: "",
      isbn: "",
      category_id: "",
      quantity: 1,
      description: "",
      cover_image: null,
      ebook_url: "",
      ebook_file: null,
    });
    setCoverImagePreview(null);
    setEditingBook(null);
    setExistingCoverImageName(null);
    setExistingEbookFileName(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  if (user.role !== "admin") {
    return <div>Access denied. Admins only.</div>;
  }

  const headers = [
    "Cover",
    "Judul",
    "Penulis",
    "Tahun",
    "ISBN",
    "Kategori",
    "Jumlah",
    "Tersedia",
  ];

  const renderRow = (book) => (
    <>
      <td className="px-3 py-3 whitespace-nowrap text-sm">
        {book.cover_image ? (
          <img
            src={`${API_ENDPOINTS.BASE}/uploads/${book.cover_image}`}
            alt={book.title}
            className="w-10 h-14 object-cover rounded border border-gray-600"
          />
        ) : (
          <div className="w-10 h-14 bg-gray-700 rounded border border-gray-600 flex items-center justify-center">
            {/* <span className="text-xs text-gray-400">No Cover</span> */}
          </div>
        )}
      </td>
      <td
        className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[120px] truncate"
        title={book.title}
      >
        {book.title}
      </td>
      <td
        className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[100px] truncate"
        title={book.author}
      >
        {book.author}
      </td>
      <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[60px]">
        {book.publication_year || "-"}
      </td>
      <td
        className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[100px] truncate"
        title={book.isbn}
      >
        {book.isbn || "-"}
      </td>
      <td
        className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[80px] truncate"
        title={book.category_name}
      >
        {book.category_name || "Tanpa Ktg"}
      </td>
      <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[50px]">
        {book.quantity}
      </td>
      <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-300 max-w-[50px]">
        {book.available_quantity}
      </td>
    </>
  );

  // Add actions to each row
  const booksForTable = books.map((book) => ({
    ...book,
    actions: (
      <div className="flex space-x-2">
        <button
          onClick={() => handleView(book)}
          className="text-green-400 hover:text-green-300"
          title="Lihat"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleEdit(book)}
          className="text-blue-400 hover:text-blue-300"
          title="Edit"
        >
          <PencilIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(book.id)}
          className="text-red-400 hover:text-red-300"
          title="Hapus"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    ),
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Manajemen Buku</h1>
        <p className="text-gray-400">Kelola buku perpustakaan</p>
      </div>

      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Buku</h2>
          <Button
            variant="primary"
            onClick={openAddModal}
            className="flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Tambah Buku
          </Button>
        </CardHeader>
        <CardBody>
          {error && (
            <div className="mb-4 p-3 bg-red-900 text-red-200 rounded-md">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-4 text-gray-400">Memuat...</div>
          ) : (
            <Table
              headers={headers}
              data={booksForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada buku ditemukan"
            />
          )}
        </CardBody>
      </Card>

      {/* Modal for adding/editing book */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingBook ? "Edit Buku" : "Tambah Buku"}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Judul"
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleInputChange}
            required
            placeholder="Masukkan judul buku"
          />

          <Input
            label="Penulis"
            id="author"
            name="author"
            type="text"
            value={formData.author}
            onChange={handleInputChange}
            required
            placeholder="Masukkan nama penulis"
          />

          <Input
            label="Tahun Terbit"
            id="publication_year"
            name="publication_year"
            type="number"
            value={formData.publication_year}
            onChange={handleInputChange}
            placeholder="Masukkan tahun terbit buku"
            min="1000"
            max={currentYear}
          />

          <Input
            label="ISBN"
            id="isbn"
            name="isbn"
            type="text"
            value={formData.isbn}
            onChange={handleInputChange}
            placeholder="Masukkan ISBN (opsional)"
          />

          <Select
            label="Kategori"
            id="category_id"
            name="category_id"
            value={formData.category_id}
            onChange={handleInputChange}
            options={categories.map((cat) => ({
              value: cat.id,
              label: cat.name,
            }))}
            placeholder="Pilih kategori"
          />

          <Input
            label="Jumlah"
            id="quantity"
            name="quantity"
            type="number"
            value={formData.quantity}
            onChange={handleInputChange}
            required
            min="1"
            placeholder="Masukkan jumlah"
          />

          <Input
            label="Deskripsi"
            id="description"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Masukkan deskripsi buku (opsional)"
          />

          <div className="mb-4">
            <label
              htmlFor="cover_image"
              className="block text-sm font-medium text-gray-400 mb-1"
            >
              Cover Buku
            </label>
            <input
              type="file"
              id="cover_image"
              name="cover_image"
              accept="image/*"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {coverImagePreview ? (
              <div className="mt-2">
                <p className="text-sm text-gray-400">Pratinjau:</p>
                <img
                  src={coverImagePreview}
                  alt="Pratinjau cover buku"
                  className="mt-1 w-24 h-32 object-cover rounded border border-gray-600"
                />
              </div>
            ) : existingCoverImageName && editingBook ? (
              <div className="mt-2">
                <p className="text-sm text-gray-400">Cover saat ini: {existingCoverImageName}</p>
              </div>
            ) : null}
          </div>

          <Input
            label="URL E-book"
            id="ebook_url"
            name="ebook_url"
            type="url"
            value={formData.ebook_url}
            onChange={handleInputChange}
            placeholder="https://example.com/ebook.pdf"
          />

          <div className="mb-4">
            <label
              htmlFor="ebook_file"
              className="block text-sm font-medium text-gray-400 mb-1"
            >
              File E-book
            </label>
            <input
              type="file"
              id="ebook_file"
              name="ebook_file"
              accept=".pdf,.epub,.mobi,.azw,.azw3,.txt"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {formData.ebook_file ? (
              <div className="mt-2 text-sm text-gray-400">
                File dipilih: {formData.ebook_file.name}
              </div>
            ) : existingEbookFileName && editingBook ? (
              <div className="mt-2 text-sm text-gray-400">
                File saat ini: {existingEbookFileName}
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary">
              {editingBook ? "Perbarui" : "Buat"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal for viewing book details */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setViewingBook(null);
        }}
        title="Detail Buku"
      >
        {viewingBook && (
          <div className="space-y-4">
            <div className="flex justify-center mb-4">
              {viewingBook.cover_image ? (
                <img
                  src={`${API_ENDPOINTS.BASE}/uploads/${viewingBook.cover_image}`}
                  alt={viewingBook.title}
                  className="w-32 h-44 object-cover rounded border border-gray-600"
                />
              ) : (
                <div className="w-32 h-44 bg-gray-700 rounded border border-gray-600 flex items-center justify-center">
                  {/* <span className="text-gray-400">No Cover</span> */}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Judul
              </label>
              <p className="text-white">{viewingBook.title}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Penulis
              </label>
              <p className="text-white">{viewingBook.author}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Tahun Terbit
              </label>
              <p className="text-white">
                {viewingBook.publication_year || "-"}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                ISBN
              </label>
              <p className="text-white">{viewingBook.isbn || "-"}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Kategori
              </label>
              <p className="text-white">
                {viewingBook.category_name || "Tanpa Kategori"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Jumlah Total
                </label>
                <p className="text-white">{viewingBook.quantity}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Tersedia
                </label>
                <p className="text-white">{viewingBook.available_quantity}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Deskripsi
              </label>
              <p className="text-white">{viewingBook.description || "-"}</p>
            </div>

            {(viewingBook.ebook_url || viewingBook.ebook_file) && (
              <div className="border-t border-gray-700 pt-4 mt-4">
                <h3 className="text-lg font-semibold text-white mb-3">
                  Informasi E-book
                </h3>

                {viewingBook.ebook_url && (
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-400 mb-1">
                      URL E-book
                    </label>
                    <a
                      href={viewingBook.ebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 underline break-all"
                    >
                      {viewingBook.ebook_url}
                    </a>
                  </div>
                )}

                {viewingBook.ebook_file && (
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-400 mb-1">
                      File E-book
                    </label>
                    <a
                      href={`${API_ENDPOINTS.BASE}/uploads/${viewingBook.ebook_file}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 underline break-all"
                    >
                      {viewingBook.ebook_file}
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setShowViewModal(false);
              setViewingBook(null);
            }}
          >
            Tutup
          </Button>
        </div>
      </Modal>
    </Layout>
  );
}

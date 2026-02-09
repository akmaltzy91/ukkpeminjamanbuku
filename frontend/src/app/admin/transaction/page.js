"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Layout from "@/components/layout";
import Card, { CardHeader, CardBody } from "@/components/card";
import Table from "@/components/table";
import Button from "@/components/button";
import Modal from "@/components/modal";
import Input, { Select } from "@/components/input";
import {
  PlusIcon,
  TrashIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { ArrowPathIcon } from "@heroicons/react/24/solid";
import { API_ENDPOINTS } from "@/config/api";

export default function TransactionPage() {
  const [transactions, setTransactions] = useState([]);
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [returningTransaction, setReturningTransaction] = useState(null);
  const [formData, setFormData] = useState({
    student_id: "",
    book_id: "",
    admin_id: "",
    borrow_date: new Date().toISOString().split("T")[0],
    due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // 7 days from now
    notes: "",
  });
  const [returnData, setReturnData] = useState({
    return_date: new Date().toISOString().split("T")[0],
    notes: "",
  });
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
      setFormData((prev) => ({ ...prev, admin_id: JSON.parse(userData).id }));
    } else {
      router.push("/login");
    }

    fetchTransactions();
    fetchStudents();
    fetchBooks();
  }, []);

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data);
      } else {
        setError("Failed to fetch transactions");
      }
    } catch (err) {
      setError("Error fetching transactions");
      console.error("Fetch transactions error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.STUDENT.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data);
      }
    } catch (err) {
      console.error("Fetch students error:", err);
    }
  };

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
        // Only show books that are available
        setBooks(data.filter((book) => book.available_quantity > 0));
      }
    } catch (err) {
      console.error("Fetch books error:", err);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const calculateFine = (dueDateStr, returnDateStr) => {
    const dueDate = new Date(dueDateStr);
    const returnDate = new Date(returnDateStr);

    // Set time to 00:00:00 for accurate day comparison
    dueDate.setHours(0, 0, 0, 0);
    returnDate.setHours(0, 0, 0, 0);

    // Calculate difference in days
    const timeDiff = returnDate.getTime() - dueDate.getTime();
    const daysOverdue = Math.max(0, Math.ceil(timeDiff / (1000 * 3600 * 24)));

    // Assuming fine rate is 5000 per day overdue
    const fineRatePerDay = 5000;
    const calculatedFine = daysOverdue * fineRatePerDay;

    return {
      daysOverdue,
      fineAmount: calculatedFine,
    };
  };

  const handleReturnChange = (e) => {
    // Only update fields that exist in the state
    if (e.target.name === "return_date" || e.target.name === "notes") {
      const newData = {
        ...returnData,
        [e.target.name]: e.target.value,
      };

      setReturnData(newData);

      // If return date changed, update fine calculation preview
      if (e.target.name === "return_date" && returningTransaction) {
        const fineCalculation = calculateFine(
          returningTransaction.due_date,
          newData.return_date,
        );

        const previewReturnDateElement = document.getElementById(
          "preview-return-date",
        );
        if (previewReturnDateElement) {
          previewReturnDateElement.textContent = newData.return_date;
        }

        const fineStatusElement = document.getElementById("fine-status");
        if (fineStatusElement) {
          fineStatusElement.textContent =
            fineCalculation.daysOverdue > 0
              ? `${fineCalculation.daysOverdue} hari terlambat`
              : "Tepat waktu";
        }

        const calculatedFineElement =
          document.getElementById("calculated-fine");
        if (calculatedFineElement) {
          calculatedFineElement.textContent = `Rp ${fineCalculation.fineAmount.toLocaleString("id-ID")}`;
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Confirm before submitting
    const confirmed = window.confirm(
      "Apakah Anda yakin ingin membuat transaksi peminjaman baru?",
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        setShowModal(false);
        resetForm();
        alert("Transaksi peminjaman berhasil dibuat!");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Operation failed");
      }
    } catch (err) {
      setError("Error saving transaction");
      console.error("Save transaction error:", err);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();

    // Confirm before returning
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin mengembalikan buku "${returningTransaction?.book_title}"?`,
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");

      // Prepare the return data excluding fine_amount
      const returnPayload = {
        return_date: returnData.return_date,
        notes: returnData.notes,
      };

      const response = await fetch(
        API_ENDPOINTS.TRANSACTION.BY_ID(returningTransaction.id),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(returnPayload),
        },
      );

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        setShowReturnModal(false);
        setReturningTransaction(null);
        alert("Buku berhasil dikembalikan!");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Return failed");
      }
    } catch (err) {
      setError("Error returning book");
      console.error("Return book error:", err);
    }
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    // For editing, we only allow viewing details, not modifying
    alert(
      "Transaction details cannot be edited after creation. You can only process returns.",
    );
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan.",
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BY_ID(id), {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        alert("Transaksi berhasil dihapus!");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Delete failed");
      }
    } catch (err) {
      setError("Error deleting transaction");
      console.error("Delete transaction error:", err);
    }
  };

  const handleApprove = async (transaction) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menyetujui permintaan peminjaman buku "${transaction.book_title}" oleh ${transaction.student_name}?`,
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        API_ENDPOINTS.TRANSACTION.APPROVE(transaction.id),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        alert("Peminjaman buku berhasil disetujui");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Gagal menyetujui peminjaman");
      }
    } catch (err) {
      setError("Error menyetujui peminjaman");
      console.error("Approve transaction error:", err);
    }
  };

  const handleReject = async (transaction) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menolak permintaan peminjaman buku "${transaction.book_title}" oleh ${transaction.student_name}?`,
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        API_ENDPOINTS.TRANSACTION.REJECT(transaction.id),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        alert("Permintaan peminjaman ditolak");
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Gagal menolak peminjaman");
      }
    } catch (err) {
      setError("Error menolak peminjaman");
      console.error("Reject transaction error:", err);
    }
  };

  const handleReturn = (transaction) => {
    setReturningTransaction(transaction);
    const initialReturnDate = new Date().toISOString().split("T")[0];
    setReturnData({
      return_date: initialReturnDate,
      notes: "",
    });

    // Initialize fine calculation preview
    setTimeout(() => {
      if (transaction) {
        const fineCalculation = calculateFine(
          transaction.due_date,
          initialReturnDate,
        );

        const previewReturnDateElement = document.getElementById(
          "preview-return-date",
        );
        if (previewReturnDateElement) {
          previewReturnDateElement.textContent = initialReturnDate;
        }

        const fineStatusElement = document.getElementById("fine-status");
        if (fineStatusElement) {
          fineStatusElement.textContent =
            fineCalculation.daysOverdue > 0
              ? `${fineCalculation.daysOverdue} hari terlambat`
              : "Tepat waktu";
        }

        const calculatedFineElement =
          document.getElementById("calculated-fine");
        if (calculatedFineElement) {
          calculatedFineElement.textContent = `Rp ${fineCalculation.fineAmount.toLocaleString("id-ID")}`;
        }
      }
    }, 100); // Small delay to ensure DOM elements are rendered

    setShowReturnModal(true);
  };

  const resetForm = () => {
    setFormData({
      student_id: "",
      book_id: "",
      admin_id: user?.id || "",
      borrow_date: new Date().toISOString().split("T")[0],
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      notes: "",
    });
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
    "Siswa",
    "Buku",
    "Tanggal Pinjam",
    "Tanggal Jatuh Tempo",
    "Status",
    "Denda",
  ];

  const renderRow = (transaction) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {transaction.student_name}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {transaction.book_title}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {formatDate(transaction.borrow_date)}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {formatDate(transaction.due_date)}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        <span
          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
            transaction.status === "borrowed"
              ? "bg-yellow-800 text-yellow-200"
              : transaction.status === "returned"
                ? "bg-green-800 text-green-200"
                : transaction.status === "pending"
                  ? "bg-blue-800 text-blue-200"
                  : transaction.status === "rejected"
                    ? "bg-red-800 text-red-200"
                    : "bg-red-800 text-red-200"
          }`}
        >
          {transaction.status === "borrowed"
            ? "Dipinjam"
            : transaction.status === "returned"
              ? "Dikembalikan"
              : transaction.status === "pending"
                ? "Menunggu Persetujuan"
                : transaction.status === "rejected"
                  ? "Ditolak"
                  : "Terlambat"}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {transaction.fine_amount !== null &&
        transaction.fine_amount !== undefined
          ? `Rp ${Number(transaction.fine_amount).toLocaleString("id-ID")}`
          : "-"}
      </td>
    </>
  );

  // Add actions to each row
  const transactionsForTable = transactions.map((transaction) => ({
    ...transaction,
    actions: (
      <div className="flex space-x-2">
        {transaction.status === "pending" && (
          <>
            <button
              onClick={() => handleApprove(transaction)}
              className="text-green-400 hover:text-green-300 p-1"
              title="Setuju"
            >
              <CheckIcon className="h-5 w-5" />
            </button>
            <button
              onClick={() => handleReject(transaction)}
              className="text-red-400 hover:text-red-300 p-1"
              title="Tolak"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </>
        )}
        {transaction.status === "borrowed" && (
          <button
            onClick={() => handleReturn(transaction)}
            className="text-green-400 hover:text-green-300"
            title="Return Book"
          >
            <ArrowPathIcon className="h-4 w-4" />
          </button>
        )}
        {(transaction.status === "returned" || transaction.status === "rejected" || transaction.status === "late") && (
          <button
            onClick={() => handleDelete(transaction.id)}
            className="text-red-400 hover:text-red-300"
            title="Delete Transaction"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    ),
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Manajemen Transaksi</h1>
        <p className="text-gray-400">Kelola peminjaman dan pengembalian buku</p>
      </div>

      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Transaksi</h2>
          <div className="flex space-x-3">
            <Button
              variant="primary"
              onClick={openAddModal}
              className="flex items-center"
            >
              <PlusIcon className="h-4 w-4 mr-1" /> Transaksi Baru
            </Button>
          </div>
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
              data={transactionsForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada transaksi ditemukan"
            />
          )}
        </CardBody>
      </Card>

      {/* Modal for adding new transaction */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Transaksi Buku Baru"
      >
        <form onSubmit={handleSubmit} noValidate>
          <Select
            label="Siswa"
            id="student_id"
            name="student_id"
            value={formData.student_id}
            onChange={handleInputChange}
            options={students.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.nisn})`,
            }))}
            required
            placeholder="Pilih seorang siswa"
          />

          <Select
            label="Buku"
            id="book_id"
            name="book_id"
            value={formData.book_id}
            onChange={handleInputChange}
            options={books.map((b) => ({
              value: b.id,
              label: `${b.title} oleh ${b.author}`,
            }))}
            required
            placeholder="Pilih sebuah buku"
          />

          <Input
            label="Tanggal Pinjam"
            id="borrow_date"
            name="borrow_date"
            type="date"
            value={formData.borrow_date}
            onChange={handleInputChange}
            required
          />

          <Input
            label="Tanggal Jatuh Tempo"
            id="due_date"
            name="due_date"
            type="date"
            value={formData.due_date}
            onChange={handleInputChange}
            required
          />

          {/* <Input
            label="Catatan"
            id="notes"
            name="notes"
            type="textarea"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Masukkan catatan apapun (opsional)"
          /> */}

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
              Buat Transaksi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal for returning book */}
      <Modal
        isOpen={showReturnModal}
        onClose={() => {
          setShowReturnModal(false);
          setReturningTransaction(null);
        }}
        title={`Kembalikan Buku: ${returningTransaction?.book_title}`}
      >
        <form onSubmit={handleReturnSubmit} noValidate>
          <div className="mb-4">
            <p className="text-gray-300">
              Siswa:{" "}
              <span className="font-medium">
                {returningTransaction?.student_name}
              </span>
            </p>
            <p className="text-gray-300">
              Buku:{" "}
              <span className="font-medium">
                {returningTransaction?.book_title}
              </span>
            </p>
            <p className="text-gray-300">
              Tanggal Pinjam:{" "}
              <span className="font-medium">
                {formatDate(returningTransaction?.borrow_date)}
              </span>
            </p>
            <p className="text-gray-300">
              Tanggal Jatuh Tempo:{" "}
              <span className="font-medium">
                {formatDate(returningTransaction?.due_date)}
              </span>
            </p>

            {/* Fine calculation preview */}
            <div className="mt-3 p-3 bg-gray-800 rounded-lg">
              <p className="text-gray-300 font-medium">Perhitungan Denda:</p>
              <p className="text-sm text-gray-400">
                Tanggal Kembali:{" "}
                <span id="preview-return-date" className="text-white">
                  {returnData.return_date}
                </span>
              </p>
              <p className="text-sm text-gray-400">
                Status:{" "}
                <span
                  id="fine-status"
                  className="text-white"
                  data-overdue-days="0"
                >
                  -
                </span>
              </p>
              <p className="text-sm text-gray-400">
                Denda:{" "}
                <span id="calculated-fine" className="text-white">
                  Rp 0
                </span>
              </p>
            </div>
          </div>

          <Input
            label="Tanggal Kembali"
            id="return_date"
            name="return_date"
            type="date"
            value={returnData.return_date}
            onChange={handleReturnChange}
            required
          />

          {/* <Input
            label="Catatan"
            id="notes"
            name="notes"
            type="textarea"
            value={returnData.notes}
            onChange={handleReturnChange}
            placeholder="Masukkan catatan apapun (opsional)"
          /> */}

          <div className="mt-6 flex justify-end space-x-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowReturnModal(false);
                setReturningTransaction(null);
              }}
            >
              Batal
            </Button>
            <Button type="submit" variant="success">
              Proses Pengembalian
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

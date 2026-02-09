"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Layout from "@/components/layout";
import Card, { CardHeader, CardBody } from "@/components/card";
import Table from "@/components/table";
import Button from "@/components/button";
import Input from "@/components/input";
import {
  BookOpenIcon,
  CalendarIcon,
  ClockIcon,
  ClipboardDocumentCheckIcon,
} from "@heroicons/react/24/outline";
import { ArrowPathIcon } from "@heroicons/react/24/solid";
import { API_ENDPOINTS } from "@/config/api";

export default function MyBooksPage() {
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returningBook, setReturningBook] = useState(null);
  const [isModalClosing, setIsModalClosing] = useState(false);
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

  // Helper function to calculate fine amount
  const calculateFine = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);

    // Set time to 00:00:00 for accurate comparison
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    // Calculate difference in days
    const diffTime = today - due;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // If due date is in the future or today, no fine
    if (diffDays <= 0) {
      return { amount: 0, days: 0 };
    }

    // Calculate fine: 1000 per day
    const fineAmount = diffDays * 1000;
    return { amount: fineAmount, days: diffDays };
  };

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem("user");
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      // If user is admin, redirect to dashboard
      if (parsedUser.role === "admin") {
        router.push("/dashboard");
      } else {
        // Only fetch borrowed books after user data is set
        fetchBorrowedBooks(parsedUser);
      }
    } else {
      router.push("/login");
    }
  }, [router]);

  const fetchBorrowedBooks = async (currentUser = null) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Use the passed user or fallback to state user
        const activeUser = currentUser || user;

        // Filter to show only books borrowed by the current user that are not returned, including pending requests
        const userBorrowedBooks = data
          .filter(
            (transaction) =>
              transaction.student_id == activeUser?.id &&
              transaction.status !== "returned", // Show all non-returned transactions (including pending)
          )
          .map((book) => {
            // Calculate if the book is currently overdue based on due date (only for borrowed books)
            const fineInfo = calculateFine(book.due_date);
            const isCurrentlyOverdue =
              book.status !== "pending" && fineInfo.amount > 0;

            // Update status to reflect current overdue status if needed (but keep pending as pending)
            const currentStatus =
              book.status === "returned"
                ? book.status
                : book.status === "pending"
                  ? "pending"
                  : book.status === "rejected"
                    ? "rejected"
                    : isCurrentlyOverdue
                      ? "overdue"
                      : "borrowed";

            return {
              ...book,
              // Ensure fine_amount is a number, defaulting to 0 if null or undefined
              fine_amount:
                book.fine_amount !== null && book.fine_amount !== undefined
                  ? parseFloat(book.fine_amount)
                  : 0,
              status: currentStatus,
            };
          });
        setBorrowedBooks(userBorrowedBooks);
      }
    } catch (error) {
      console.error("Error fetching borrowed books:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = (book) => {
    setReturningBook(book);
    setReturnData({
      return_date: new Date().toISOString().split("T")[0],
      notes: "",
    });
    setShowReturnModal(true);
  };

  const handleReturnChange = (e) => {
    // Only update fields that exist in the state
    if (e.target.name === "return_date" || e.target.name === "notes") {
      setReturnData({
        ...returnData,
        [e.target.name]: e.target.value,
      });
    }
  };

  const confirmReturn = async () => {
    // Confirm before returning
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin mengembalikan buku "${returningBook.book_title}"?`,
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");

      // Calculate fine if the book is overdue
      const fineInfo = calculateFine(returningBook.due_date);
      const fineAmount = fineInfo.amount;

      // Prepare the return data including fine_amount
      // Use the previously calculated fineAmount
      const returnPayload = {
        return_date: returnData.return_date,
        notes: returnData.notes,
        fine_amount: parseFloat(fineAmount) || 0,
      };

      // Log the payload for debugging
      console.log("Sending return payload:", returnPayload);

      const response = await fetch(
        API_ENDPOINTS.TRANSACTION.BY_ID(returningBook.id),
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
        if (fineAmount > 0) {
          alert(
            `Buku berhasil dikembalikan!\nDenda keterlambatan: Rp ${fineAmount.toLocaleString()} (${fineInfo.days} hari terlambat)`,
          );
        } else {
          alert("Buku berhasil dikembalikan!");
        }

        setIsModalClosing(true);
        await new Promise((resolve) => setTimeout(resolve, 300)); // Wait for animation
        setShowReturnModal(false);
        setReturningBook(null);
        setIsModalClosing(false);
        // Refresh the borrowed books list
        fetchBorrowedBooks(user);
      } else {
        const errorData = await response.json();
        console.error("Error response:", errorData);
        alert(errorData.message || "Gagal mengembalikan buku");
      }
    } catch (err) {
      console.error("Error returning book:", err);
      alert("Terjadi kesalahan saat mengembalikan buku");
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  if (user.role !== "student") {
    return <div>Access denied. Students only.</div>;
  }

  const headers = [
    "Cover",
    "Judul Buku",
    "Penulis",
    "Tanggal Pinjam",
    "Tanggal Jatuh Tempo",
    "Status",
    "Denda",
  ];

  const renderRow = (book) => {
    // For returned books, use the fine amount from the database
    // For borrowed books, calculate the potential fine based on current date
    const displayedFine =
      book.status === "returned"
        ? book.fine_amount !== null && book.fine_amount !== undefined
          ? book.fine_amount
          : 0
        : calculateFine(book.due_date).amount;

    return (
      <>
        <td className="px-6 py-4 whitespace-nowrap text-sm">
          {book.cover_image ? (
            <img 
              src={`${API_ENDPOINTS.BASE}/uploads/${book.cover_image}`} 
              alt={book.book_title} 
              className="w-10 h-14 object-cover rounded border border-gray-600"
            />
          ) : (
            <div className="w-10 h-14 bg-gray-700 rounded border border-gray-600 flex items-center justify-center">
              {/* <span className="text-xs text-gray-400">No Cover</span> */}
            </div>
          )}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          {book.book_title}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          {book.author || book.book_author}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          {formatDate(book.borrow_date)}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          {formatDate(book.due_date)}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          <span
            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
              book.status === "borrowed"
                ? "bg-yellow-800 text-yellow-200"
                : book.status === "returned"
                  ? "bg-green-800 text-green-200"
                  : book.status === "pending"
                    ? "bg-blue-800 text-blue-200"
                    : book.status === "rejected"
                      ? "bg-red-800 text-red-200"
                      : "bg-red-800 text-red-200"
            }`}
          >
            {book.status === "borrowed"
              ? "Dipinjam"
              : book.status === "returned"
                ? "Dikembalikan"
                : book.status === "pending"
                  ? "Menunggu Persetujuan"
                  : book.status === "rejected"
                    ? "Ditolak"
                    : "Terlambat"}
          </span>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
          {displayedFine > 0 ? `Rp ${displayedFine.toLocaleString()}` : "-"}
        </td>
      </>
    );
  };

  const booksForTable = borrowedBooks.map((book) => ({
    ...book,
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Permintaan Peminjaman</h1>
        <p className="text-gray-400">
          Lihat permintaan peminjaman buku Anda dan statusnya
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="bg-gray-800">
          <CardBody className="flex items-center">
            <div className="p-3 rounded-full bg-blue-500 mr-4">
              <BookOpenIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Permintaan</p>
              <p className="text-2xl font-bold text-white">
                {borrowedBooks.length}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card className="bg-gray-800">
          <CardBody className="flex items-center">
            <div className="p-3 rounded-full bg-green-500 mr-4">
              <ClipboardDocumentCheckIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Buku Dipinjam</p>
              <p className="text-2xl font-bold text-white">
                {
                  borrowedBooks.filter((book) => {
                    // Count books that are currently borrowed (not returned, not pending, not overdue)
                    return book.status === "borrowed";
                  }).length
                }
              </p>
            </div>
          </CardBody>
        </Card>

        <Card className="bg-gray-800">
          <CardBody className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-500 mr-4">
              <ClockIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Buku Terlambat</p>
              <p className="text-2xl font-bold text-white">
                {
                  borrowedBooks.filter((book) => {
                    // Count books that are currently overdue (not returned and past due date, excluding pending)
                    return (
                      book.status !== "returned" &&
                      book.status !== "pending" &&
                      calculateFine(book.due_date).amount > 0
                    );
                  }).length
                }
              </p>
            </div>
          </CardBody>
        </Card>

        <Card className="bg-gray-800">
          <CardBody className="flex items-center">
            <div className="p-3 rounded-full bg-red-500 mr-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Denda</p>
              <p className="text-2xl font-bold text-white">
                Rp{" "}
                {borrowedBooks
                  .reduce((total, book) => {
                    // For returned books, use the fine amount from the database
                    // For borrowed books, calculate the potential fine based on current date
                    // Skip pending requests as they don't have fines yet
                    if (book.status === "pending") {
                      return total;
                    }

                    const fineAmount =
                      book.status === "returned"
                        ? book.fine_amount !== null &&
                          book.fine_amount !== undefined
                          ? book.fine_amount
                          : 0
                        : calculateFine(book.due_date).amount;
                    return total + fineAmount;
                  }, 0)
                  .toLocaleString()}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Borrowed Books Table */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">Buku saya</h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="text-center py-4 text-gray-400">Memuat...</div>
          ) : (
            <Table
              headers={headers}
              data={booksForTable}
              renderRow={renderRow}
              emptyMessage="Anda belum memiliki permintaan peminjaman buku"
              showActions={false}
            />
          )}
        </CardBody>
      </Card>

      {/* Return Confirmation Modal */}
      {showReturnModal && returningBook && (
        <div
          className={`fixed inset-0 bg-transparent backdrop-blur-sm bg-opacity-50 transition-opacity duration-300 ease-out flex items-center justify-center z-50 ${isModalClosing ? "opacity-0" : "opacity-100"}`}
        >
          <div
            className={`bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 transform transition-all duration-300 ease-out ${isModalClosing ? "opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" : "opacity-100 translate-y-0 scale-100"}`}
          >
            <h3 className="text-lg font-semibold text-white mb-4">
              Konfirmasi Pengembalian
            </h3>
            <p className="text-gray-300 mb-2">
              Apakah Anda yakin ingin mengembalikan buku:
            </p>
            <p className="text-white font-medium mb-4">
              {returningBook.book_title}"?
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Tanggal Kembali
              </label>
              <input
                type="date"
                name="return_date"
                value={returnData.return_date}
                onChange={handleReturnChange}
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-1">Catatan</label>
              <textarea
                name="notes"
                value={returnData.notes}
                onChange={handleReturnChange}
                rows="3"
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Catatan tambahan (opsional)"
              />
            </div> */}

            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={async () => {
                  setIsModalClosing(true);
                  await new Promise((resolve) => setTimeout(resolve, 300)); // Wait for animation
                  setShowReturnModal(false);
                  setReturningBook(null);
                  setIsModalClosing(false);
                }}
              >
                Batal
              </Button>
              <Button variant="success" onClick={confirmReturn}>
                Kembalikan Buku
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

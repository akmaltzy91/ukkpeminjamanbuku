"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Layout from "@/components/layout";
import Card, { CardHeader, CardBody } from "@/components/card";
import {
  ChartBarIcon,
  UserGroupIcon,
  BookOpenIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { CreditCardIcon } from "@heroicons/react/24/solid";
import { API_ENDPOINTS } from "@/config/api";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalStudents: 0,
    totalBorrowed: 0,
    totalAvailable: 0,
    userBorrowed: 0,
    userReturned: 0,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      router.push("/login");
    }
  }, []);

  useEffect(() => {
    // Fetch dashboard statistics only after user is set
    if (user) {
      fetchDashboardStats();
    }
  }, [user]);

  const clearActivities = async () => {
    if (!window.confirm("Apakah Anda yakin ingin membersihkan aktivitas?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const transactions = await response.json();
        let transactionsToDelete = [];

        // Only delete transactions that have been returned (completed)
        // For admin, get all transactions that are marked as returned
        if (user.role === "admin") {
          transactionsToDelete = transactions.filter(
            (t) => t.status === "returned",
          );
        }
        // For student, get only their transactions that are marked as returned
        else if (user.role === "student") {
          transactionsToDelete = transactions.filter(
            (t) => t.student_id == user.id && t.status === "returned",
          );
        }

        // Delete each transaction that qualifies for deletion
        for (const transaction of transactionsToDelete) {
          const deleteResponse = await fetch(
            API_ENDPOINTS.TRANSACTION.BY_ID(transaction.id),
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!deleteResponse.ok) {
            console.error(
              `Failed to delete transaction ${transaction.id}:`,
              await deleteResponse.text(),
            );
          }
        }

        // Refresh the dashboard stats after deletion
        fetchDashboardStats();
      } else {
        alert("Gagal mengambil data transaksi untuk dibersihkan");
      }
    } catch (error) {
      console.error("Error clearing activities:", error);
      alert("Terjadi kesalahan saat membersihkan aktivitas");
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem("token");

      if (user.role === "admin") {
        // Fetch stats for admin
        const [booksResponse, studentsResponse, transactionsResponse] =
          await Promise.all([
            fetch(API_ENDPOINTS.BOOK.BASE, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),
            fetch(API_ENDPOINTS.STUDENT.BASE, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),
            fetch(API_ENDPOINTS.TRANSACTION.BASE, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),
          ]);

        let booksData = await booksResponse.json();
        let studentsData = await studentsResponse.json();
        let transactionsData = await transactionsResponse.json();

        // Handle API response format - check if it's wrapped in a data property
        if (booksData.data && Array.isArray(booksData.data)) {
          booksData = booksData.data;
        } else if (!Array.isArray(booksData)) {
          // If it's neither an array nor an object with a data property, set to empty array
          booksData = [];
        }

        if (studentsData.data && Array.isArray(studentsData.data)) {
          studentsData = studentsData.data;
        } else if (!Array.isArray(studentsData)) {
          // If it's neither an array nor an object with a data property, set to empty array
          studentsData = [];
        }

        if (transactionsData.data && Array.isArray(transactionsData.data)) {
          transactionsData = transactionsData.data;
        } else if (!Array.isArray(transactionsData)) {
          // If it's neither an array nor an object with a data property, set to empty array
          transactionsData = [];
        }

        // Calculate stats
        const totalBooks = booksData.length;
        const totalStudents = studentsData.length;
        const totalBorrowed = transactionsData.filter(
          (t) => t.status === "borrowed",
        ).length;
        const totalAvailable = booksData.reduce(
          (sum, book) => sum + (book.available_quantity || 0),
          0,
        );

        // Filter out rejected transactions and sort the remaining by date for recent activity (using borrow_date as fallback)
        const nonRejectedTransactions = transactionsData.filter(
          (t) => t.status !== "rejected",
        );
        const sortedTransactions = [...nonRejectedTransactions].sort((a, b) => {
          const dateA = new Date(b.borrow_date || b.created_at || Date.now());
          const dateB = new Date(a.borrow_date || a.created_at || Date.now());
          return dateA - dateB; // Descending order (most recent first)
        });
        const recentTransactions = sortedTransactions.slice(0, 5); // Get 5 most recent

        setStats({
          totalBooks,
          totalStudents,
          totalBorrowed,
          totalAvailable,
          userBorrowed: 0, // Not used for admin
          userReturned: 0, // Not used for admin
        });

        // Format recent activity for admin
        const activities = recentTransactions.map((t) => {
          // Add fine information if the transaction is a return and has a fine
          let fineInfo = "";
          if (
            t.transaction_type === "return" &&
            t.fine_amount &&
            t.fine_amount > 0
          ) {
            fineInfo = ` - Denda: Rp ${t.fine_amount.toLocaleString()}`;
          }

          // For borrow transactions, show different descriptions depending on status
          let description = "";
          if (t.transaction_type === "borrow") {
            if (t.status === "pending") {
              description = `${t.student_name} mengajukan permintaan peminjaman buku "${t.book_title}"`;
            } else if (t.status === "borrowed") {
              description = `${t.student_name} meminjam buku "${t.book_title}" (dipinjam)`;
            } else if (t.status === "returned") {
              description = `${t.student_name} meminjam buku "${t.book_title}" (dikembalikan)`;
            } else {
              description = `${t.student_name} meminjam buku "${t.book_title}"`;
            }
          } else {
            description = `${t.student_name} mengembalikan buku "${t.book_title}"${fineInfo}`;
          }

          return {
            type:
              t.transaction_type === "borrow" ? "Peminjaman" : "Pengembalian",
            description,
            timestamp: new Date(
              t.borrow_date || t.created_at || Date.now(),
            ).toLocaleString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            }),
            icon:
              t.transaction_type === "borrow" ? "book-borrow" : "book-return",
          };
        });

        setRecentActivity(activities);
      } else if (user.role === "student") {
        // Fetch stats for student
        const [booksResponse, transactionsResponse] = await Promise.all([
          fetch(API_ENDPOINTS.BOOK.BASE, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(API_ENDPOINTS.TRANSACTION.BASE, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        let booksData = await booksResponse.json();
        let transactionsData = await transactionsResponse.json();

        // Handle API response format - check if it's wrapped in a data property
        if (booksData.data && Array.isArray(booksData.data)) {
          booksData = booksData.data;
        } else if (!Array.isArray(booksData)) {
          // If it's neither an array nor an object with a data property, set to empty array
          booksData = [];
        }

        if (transactionsData.data && Array.isArray(transactionsData.data)) {
          transactionsData = transactionsData.data;
        } else if (!Array.isArray(transactionsData)) {
          // If it's neither an array nor an object with a data property, set to empty array
          transactionsData = [];
        }

        // Filter transactions for current user and exclude rejected ones
        const userTransactions = transactionsData.filter(
          (t) => t.student_id == user.id && t.status !== "rejected",
        );

        // Calculate stats
        const totalBooks = booksData.length;
        const userBorrowed = userTransactions.filter(
          (t) => t.status === "borrowed",
        ).length;
        const userReturned = userTransactions.filter(
          (t) => t.status === "returned",
        ).length;

        // Sort user transactions by date for recent activity
        const sortedUserTransactions = [...userTransactions].sort((a, b) => {
          const dateA = new Date(b.borrow_date || b.created_at || Date.now());
          const dateB = new Date(a.borrow_date || a.created_at || Date.now());
          return dateA - dateB; // Descending order (most recent first)
        });
        const recentUserTransactions = sortedUserTransactions.slice(0, 5); // Get 5 most recent

        setStats({
          totalBooks,
          totalStudents: 0, // Not used for student
          totalBorrowed: 0, // Not used for student
          totalAvailable: 0, // Not used for student
          userBorrowed,
          userReturned,
        });

        // Format recent activity for student
        const activities = recentUserTransactions.map((t) => {
          // Add fine information if the transaction is a return and has a fine
          let fineInfo = "";
          if (
            t.transaction_type === "return" &&
            t.fine_amount &&
            t.fine_amount > 0
          ) {
            fineInfo = ` - Denda: Rp ${t.fine_amount.toLocaleString()}`;
          }

          // For borrow transactions, show different descriptions depending on status
          let description = "";
          if (t.transaction_type === "borrow") {
            if (t.status === "pending") {
              description = `Anda mengajukan permintaan peminjaman buku: "${t.book_title}"`;
            } else if (t.status === "borrowed") {
              description = `Meminjam buku: "${t.book_title}" (masih dipinjam)`;
            } else if (t.status === "returned") {
              description = `Meminjam buku: "${t.book_title}" (dikembalikan)`;
            } else {
              description = `Meminjam buku: "${t.book_title}"`;
            }
          } else {
            description = `Mengembalikan buku: "${t.book_title}"${fineInfo}`;
          }

          return {
            type:
              t.transaction_type === "borrow" ? "Peminjaman" : "Pengembalian",
            description,
            timestamp: new Date(
              t.borrow_date || t.created_at || Date.now(),
            ).toLocaleString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            }),
            icon:
              t.transaction_type === "borrow" ? "book-borrow" : "book-return",
          };
        });

        setRecentActivity(activities);
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  const StatCard = ({ title, value, icon: Icon, color, link }) => {
    const handleClick = (e) => {
      e.stopPropagation(); // Prevent event bubbling
      if (link) {
        router.push(link);
      }
    };

    return (
      <Card
        className={`bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-lg ${link ? "cursor-pointer hover:shadow-xl transition-shadow duration-300" : ""}`}
        onClick={handleClick}
      >
        <CardBody className="flex items-center p-6">
          <div
            className={`p-4 rounded-xl ${color} mr-5 bg-opacity-20 backdrop-blur-sm`}
          >
            <Icon className="h-7 w-7 text-white" />
          </div>
          <div>
            <p className="text-gray-400 text-sm font-medium">{title}</p>
            <p className="text-3xl font-bold text-white mt-1">{value}</p>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <Layout user={user}>
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-blue-300">
          Dasbor Perpustakaan
        </h1>
        <p className="text-gray-400 mt-2 text-lg">
          Selamat datang kembali,{" "}
          <span className="text-white font-semibold">{user.name}</span>!
        </p>
      </div>

      {/* Stats Grid - Different for admin vs student */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Jumlah Buku"
          value={stats.totalBooks}
          icon={BookOpenIcon}
          color="bg-gradient-to-r from-blue-500 to-blue-600"
          link={user.role === "admin" ? "/admin/book" : "/student/borrow-books"}
        />
        {user.role === "admin" && (
          <>
            <StatCard
              title="Jumlah Siswa"
              value={stats.totalStudents}
              icon={UserGroupIcon}
              color="bg-gradient-to-r from-cyan-500 to-sky-600"
              link="/admin/student"
            />
            <StatCard
              title="Sedang Dipinjam"
              value={stats.totalBorrowed}
              icon={CreditCardIcon}
              color="bg-gradient-to-r from-blue-400 to-blue-500"
              link="/admin/transaction"
            />
            <StatCard
              title="Buku Tersedia"
              value={stats.totalAvailable}
              icon={ChartBarIcon}
              color="bg-gradient-to-r from-blue-600 to-indigo-700"
              link="/admin/book"
            />
          </>
        )}
        {user.role === "student" && (
          <>
            <StatCard
              title="Buku Dipinjam"
              value={stats.userBorrowed}
              icon={CreditCardIcon}
              color="bg-gradient-to-r from-blue-400 to-blue-500"
              link="/student/my-books"
            />
            <StatCard
              title="Buku Dikembalikan"
              value={stats.userReturned}
              icon={BookOpenIcon}
              color="bg-gradient-to-r from-cyan-500 to-sky-600"
              link="/student/my-books"
            />
            <StatCard
              title="Total Aktivitas"
              value={stats.userBorrowed + stats.userReturned}
              icon={ChartBarIcon}
              color="bg-gradient-to-r from-blue-600 to-indigo-700"
              link="/student/my-books"
            />
          </>
        )}
      </div>

      {/* Recent Activity */}
      <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-xl">
        <CardHeader className="border-b border-gray-700 pb-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-white flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2 text-blue-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Aktivitas Terbaru
          </h2>
          <button
            onClick={clearActivities}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors duration-200 flex items-center"
          >
            <TrashIcon className="h-4 w-4 mr-2" />
            Bersihkan Aktivitas
          </button>
        </CardHeader>
        <CardBody className="p-6">
          <div className="space-y-5">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-start p-4 bg-gray-800/50 rounded-lg border border-gray-700/50 hover:bg-gray-800/70 transition-colors duration-200"
                >
                  <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/20 p-3 rounded-xl mr-4 backdrop-blur-sm">
                    <BookOpenIcon className="h-6 w-6 text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">
                      {activity.description}
                    </p>
                    <p className="text-gray-400 text-sm mt-1">
                      {activity.timestamp}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center p-8 bg-gray-800/30 rounded-lg border border-dashed border-gray-700">
                <div className="text-center">
                  <div className="mx-auto bg-gray-700 p-3 rounded-full w-12 h-12 flex items-center justify-center mb-3">
                    <BookOpenIcon className="h-6 w-6 text-blue-400" />
                  </div>
                  <p className="text-gray-400 text-lg">
                    Tidak ada aktivitas terbaru
                  </p>
                  <p className="text-gray-500 text-sm mt-1">
                    Aktivitas akan muncul di sini saat terjadi transaksi
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>
    </Layout>
  );
}

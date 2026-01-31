'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout';
import Card, { CardHeader, CardBody } from '@/components/card';
import Table from '@/components/table';
import Button from '@/components/button';
import Input from '@/components/input';
import { BookOpenIcon, CalendarIcon, ClockIcon } from '@heroicons/react/24/outline';
import { ArrowPathIcon } from '@heroicons/react/24/solid';

export default function MyBooksPage() {
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returningBook, setReturningBook] = useState(null);
  const [isModalClosing, setIsModalClosing] = useState(false);
  const [returnData, setReturnData] = useState({
    return_date: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [user, setUser] = useState(null);
  const router = useRouter();

  // Helper function to format date to DD/MM/YYYY
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      // If user is admin, redirect to dashboard
      if (parsedUser.role === 'admin') {
        router.push('/dashboard');
      } else {
        // Only fetch borrowed books after user data is set
        fetchBorrowedBooks(parsedUser);
      }
    } else {
      router.push('/login');
    }
  }, [router]);

  const fetchBorrowedBooks = async (currentUser = null) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/transaction', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Use the passed user or fallback to state user
        const activeUser = currentUser || user;

        // Filter to show only books borrowed by the current user that are still borrowed (not returned)
        const userBorrowedBooks = data.filter(
          transaction =>
            transaction.student_id == activeUser?.id &&
            (transaction.status === 'borrowed' || transaction.status === 'overdue')
        );
        setBorrowedBooks(userBorrowedBooks);
      }
    } catch (error) {
      console.error('Error fetching borrowed books:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = (book) => {
    setReturningBook(book);
    setReturnData({
      return_date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setShowReturnModal(true);
  };

  const handleReturnChange = (e) => {
    // Only update fields that exist in the state
    if (e.target.name === 'return_date' || e.target.name === 'notes') {
      setReturnData({
        ...returnData,
        [e.target.name]: e.target.value
      });
    }
  };

  const confirmReturn = async () => {
    try {
      const token = localStorage.getItem('token');

      // Prepare the return data excluding fine_amount
      const returnPayload = {
        return_date: returnData.return_date,
        notes: returnData.notes
      };

      const response = await fetch(`http://localhost:5000/api/transaction/${returningBook.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(returnPayload)
      });

      if (response.ok) {
        alert('Buku berhasil dikembalikan!');
        setIsModalClosing(true);
        await new Promise(resolve => setTimeout(resolve, 300)); // Wait for animation
        setShowReturnModal(false);
        setReturningBook(null);
        setIsModalClosing(false);
        // Refresh the borrowed books list
        fetchBorrowedBooks(user);
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Gagal mengembalikan buku');
      }
    } catch (err) {
      console.error('Error returning book:', err);
      alert('Terjadi kesalahan saat mengembalikan buku');
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  if (user.role !== 'student') {
    return <div>Access denied. Students only.</div>;
  }

  const headers = ['Judul Buku', 'Penulis', 'Tanggal Pinjam', 'Tanggal Jatuh Tempo', 'Status'];

  const renderRow = (book) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.book_title}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.author || book.book_author}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(book.borrow_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(book.due_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          book.status === 'borrowed' ? 'bg-yellow-800 text-yellow-200' :
          book.status === 'returned' ? 'bg-green-800 text-green-200' :
          'bg-red-800 text-red-200'
        }`}>
          {book.status === 'borrowed' ? 'Dipinjam' :
           book.status === 'returned' ? 'Dikembalikan' :
           'Terlambat'}
        </span>
      </td>
    </>
  );

  const booksForTable = borrowedBooks.map(book => ({
    ...book,
    actions: (
      <div className="flex justify-end">
        {(book.status === 'borrowed' || book.status === 'overdue') && (
          <Button
            variant="success"
            onClick={() => handleReturn(book)}
            className="flex items-center"
          >
            <ArrowPathIcon className="h-4 w-4 mr-1" /> Kembalikan
          </Button>
        )}
        {book.status === 'returned' && (
          <span className="text-green-400">Selesai</span>
        )}
      </div>
    )
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Buku Saya</h1>
        <p className="text-gray-400">Lihat buku yang Anda pinjam dan tanggal jatuh tempo</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card className="bg-gray-800">
          <CardBody className="flex items-center">
            <div className="p-3 rounded-full bg-blue-500 mr-4">
              <BookOpenIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Buku Dipinjam</p>
              <p className="text-2xl font-bold text-white">{borrowedBooks.length}</p>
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
                {borrowedBooks.filter(book => book.status === 'overdue').length}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Borrowed Books Table */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">Buku yang Dipinjam</h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="text-center py-4 text-gray-400">Memuat...</div>
          ) : (
            <Table
              headers={headers}
              data={booksForTable}
              renderRow={renderRow}
              emptyMessage="Anda belum meminjam buku apapun"
            />
          )}
        </CardBody>
      </Card>

      {/* Return Confirmation Modal */}
      {showReturnModal && returningBook && (
        <div className={`fixed inset-0 bg-transparent backdrop-blur-sm bg-opacity-50 transition-opacity duration-300 ease-out flex items-center justify-center z-50 ${isModalClosing ? 'opacity-0' : 'opacity-100'}`}>
          <div className={`bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 transform transition-all duration-300 ease-out ${isModalClosing ? 'opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95' : 'opacity-100 translate-y-0 scale-100'}`}>
            <h3 className="text-lg font-semibold text-white mb-4">Konfirmasi Pengembalian</h3>
            <p className="text-gray-300 mb-2">Apakah Anda yakin ingin mengembalikan buku:</p>
            <p className="text-white font-medium mb-4">{returningBook.book_title}"?</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">Tanggal Kembali</label>
              <input
                type="date"
                name="return_date"
                value={returnData.return_date}
                onChange={handleReturnChange}
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-1">Catatan</label>
              <textarea
                name="notes"
                value={returnData.notes}
                onChange={handleReturnChange}
                rows="3"
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Catatan tambahan (opsional)"
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={async () => {
                  setIsModalClosing(true);
                  await new Promise(resolve => setTimeout(resolve, 300)); // Wait for animation
                  setShowReturnModal(false);
                  setReturningBook(null);
                  setIsModalClosing(false);
                }}
              >
                Batal
              </Button>
              <Button
                variant="success"
                onClick={confirmReturn}
              >
                Kembalikan Buku
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
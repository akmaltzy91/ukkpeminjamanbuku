'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout';
import Card, { CardHeader, CardBody } from '@/components/card';
import Table from '@/components/table';
import Button from '@/components/button';
import Input from '@/components/input';
import { ArrowPathIcon } from '@heroicons/react/24/solid';
import { API_ENDPOINTS } from '@/config/api';

export default function ReturnBookPage() {
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returningBook, setReturningBook] = useState(null);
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
      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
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
            transaction.status === 'borrowed'
        );
        setBorrowedBooks(userBorrowedBooks);
      }
    } catch (err) {
      console.error('Error fetching borrowed books:', err);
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
    // Confirm before returning
    const confirmed = window.confirm(`Apakah Anda yakin ingin mengembalikan buku "${returningBook.book_title}"?`);
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');

      // Prepare the return data excluding fine_amount
      const returnPayload = {
        return_date: returnData.return_date,
        notes: returnData.notes
      };

      const response = await fetch(API_ENDPOINTS.TRANSACTION.BY_ID(returningBook.id), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(returnPayload)
      });

      if (response.ok) {
        alert('Buku berhasil dikembalikan!');
        setShowReturnModal(false);
        setReturningBook(null);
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

  const headers = ['Cover', 'Judul Buku', 'Penulis', 'Tanggal Pinjam', 'Tanggal Jatuh Tempo', 'Status'];

  const renderRow = (book) => (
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
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.book_title}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.author || book.book_author}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(book.borrow_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(book.due_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm">
        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-800 text-yellow-200">
          Dipinjam
        </span>
      </td>
    </>
  );

  const booksForTable = borrowedBooks.map(book => ({
    ...book,
    actions: (
      <Button
        variant="success"
        onClick={() => handleReturn(book)}
        className="flex items-center"
      >
        <ArrowPathIcon className="h-4 w-4 mr-1" /> Kembalikan
      </Button>
    )
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Kembalikan Buku</h1>
        <p className="text-gray-400">Kembalikan buku yang telah Anda pinjam</p>
      </div>

      {/* Borrowed Books Table */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">Buku yang Sedang Dipinjam</h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="text-center py-4 text-gray-400">Memuat...</div>
          ) : borrowedBooks.length === 0 ? (
            <div className="text-center py-4 text-gray-400">
              Anda tidak memiliki buku yang sedang dipinjam
            </div>
          ) : (
            <Table
              headers={headers}
              data={booksForTable}
              renderRow={renderRow}
              emptyMessage="Anda tidak memiliki buku yang sedang dipinjam"
            />
          )}
        </CardBody>
      </Card>

      {/* Return Confirmation Modal */}
      {showReturnModal && returningBook && (
        <div className="fixed inset-0 bg-transparent backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">Konfirmasi Pengembalian</h3>
            <p className="text-gray-300 mb-2">Apakah Anda yakin ingin mengembalikan buku:</p>
            <p className="text-white font-medium mb-4">"{returningBook.book_title}"?</p>
            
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
                onClick={() => {
                  setShowReturnModal(false);
                  setReturningBook(null);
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
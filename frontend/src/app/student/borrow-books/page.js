'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout';
import Card, { CardHeader, CardBody } from '@/components/card';
import Table from '@/components/table';
import Button from '@/components/button';
import Input, { Select } from '@/components/input';
import { BookOpenIcon, EyeIcon } from '@heroicons/react/24/outline';
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/solid';
import Modal from '@/components/modal';
import { API_ENDPOINTS } from '@/config/api';

export default function BorrowBooksPage() {
  const [books, setBooks] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [sortOrder, setSortOrder] = useState('asc');
  const [user, setUser] = useState(null);
  const [viewingBook, setViewingBook] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));

      // If user is admin, redirect to dashboard
      if (JSON.parse(userData).role === 'admin') {
        router.push('/dashboard');
      }
    } else {
      router.push('/login');
    }

    fetchBooks();
    fetchCategories();
  }, [router]);

  const fetchBooks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.BOOK.BASE, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setBooks(data);
        setFilteredBooks(data);
      }
    } catch (err) {
      console.error('Error fetching books:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.CATEGORY.BASE, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  // Apply filters and sorting
  useEffect(() => {
    let result = [...books];

    // Apply search filter
    if (searchTerm.trim() !== '') {
      result = result.filter(book =>
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply category filter
    if (selectedCategory !== '') {
      result = result.filter(book => 
        book.category_id == selectedCategory || 
        book.category_name?.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      // Handle nested properties
      if (sortBy === 'category_name') {
        aValue = a.category_name || '';
        bValue = b.category_name || '';
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    setFilteredBooks(result);
  }, [searchTerm, selectedCategory, sortBy, sortOrder, books]);

  const handleView = (book) => {
    setViewingBook(book);
    setShowViewModal(true);
  };

  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [borrowingBook, setBorrowingBook] = useState(null);
  const [borrowData, setBorrowData] = useState({
    due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Default to 7 days from now
    notes: ''
  });

  const handleBorrow = (book) => {
    setBorrowingBook(book);
    setBorrowData({
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Default to 7 days from now
      notes: ''
    });
    setShowBorrowModal(true);
  };

  const handleBorrowChange = (e) => {
    setBorrowData({
      ...borrowData,
      [e.target.name]: e.target.value
    });
  };

  const confirmBorrow = async () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Silakan login terlebih dahulu');
      router.push('/login');
      return;
    }

    // Confirm borrowing request
    const confirmed = window.confirm(`Apakah Anda yakin ingin mengajukan peminjaman buku "${borrowingBook.title}" dengan tanggal jatuh tempo ${borrowData.due_date}?`);
    if (!confirmed) return;

    try {
      // Prepare transaction data
      const borrowDate = new Date().toISOString().split('T')[0]; // Today's date

      const transactionData = {
        book_id: borrowingBook.id,
        borrow_date: borrowDate,
        due_date: borrowData.due_date,
        notes: borrowData.notes || `Permintaan peminjaman oleh ${user.name}`
      };

      const response = await fetch(API_ENDPOINTS.TRANSACTION.BASE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(transactionData)
      });

      if (response.ok) {
        alert('Permintaan peminjaman berhasil diajukan! Tunggu persetujuan dari admin.');
        setShowBorrowModal(false);
        setBorrowingBook(null);
        // Refresh the book list to update available quantities
        fetchBooks();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Gagal mengajukan permintaan peminjaman');
      }
    } catch (err) {
      console.error('Error submitting borrow request:', err);
      alert('Terjadi kesalahan saat mengajukan permintaan peminjaman');
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  if (user.role !== 'student') {
    return <div>Access denied. Students only.</div>;
  }

  const headers = ['Cover', 'Judul', 'Penulis', 'Kategori', 'Jumlah', 'Tersedia'];

  const renderRow = (book) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm">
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
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.title}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.author}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.category_name || 'Tanpa Kategori'}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.quantity}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{book.available_quantity}</td>
    </>
  );

  const booksForTable = filteredBooks.map(book => ({
    ...book,
    actions: (
      <div className="flex space-x-2">
        <Button
          variant="success"
          onClick={() => handleView(book)}
        >
          Lihat
        </Button>
        <Button
          variant="primary"
          onClick={() => handleBorrow(book)}
          disabled={book.available_quantity <= 0}
        >
          {book.available_quantity > 0 ? 'Ajukan Pinjam' : 'Tidak Tersedia'}
        </Button>
      </div>
    )
  }));

  return (
    <Layout user={user}>
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-clip-text text-white">Pinjam Buku</h1>
        <p className="text-gray-400 mt-2 text-lg">Telusuri koleksi buku perpustakaan untuk dipinjam</p>
      </div>

      {/* Filters and Search Section */}
      <Card className="mb-6 bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-xl">
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="searchInput" className="block text-sm font-medium text-gray-300 mb-1">Cari Buku atau Penulis</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="searchInput"
                  type="text"
                  className="block w-full pl-10 pr-3 py-3 border border-gray-600 rounded-lg leading-5 bg-gray-800/50 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Cari buku atau penulis..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Select
                label="Kategori"
                id="category"
                name="category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                options={[
                  { value: '', label: 'Semua Kategori' },
                  ...categories.map(cat => ({ value: cat.id, label: cat.name }))
                ]}
                className="bg-gray-800/50 border-gray-600 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div>
              <Select
                label="Urutkan Berdasarkan"
                id="sortBy"
                name="sortBy"
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field);
                  setSortOrder(order);
                }}
                options={[
                  { value: 'title-asc', label: 'Judul (A-Z)' },
                  { value: 'title-desc', label: 'Judul (Z-A)' },
                  { value: 'author-asc', label: 'Penulis (A-Z)' },
                  { value: 'author-desc', label: 'Penulis (Z-A)' },
                  { value: 'available_quantity-desc', label: 'Tersedia (Tertinggi)' },
                  { value: 'available_quantity-asc', label: 'Tersedia (Terendah)' }
                ]}
                className="bg-gray-800/50 border-gray-600 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Books Table */}
      <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-xl">
        <CardHeader className="flex flex-wrap justify-between items-center gap-4 border-b border-gray-700 pb-4">
          <h2 className="text-xl font-semibold text-white flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            Koleksi Buku
          </h2>
          <div className="text-base text-gray-400 bg-gray-800/50 px-4 py-2 rounded-lg">
            Menampilkan {filteredBooks.length} dari {books.length} buku
          </div>
        </CardHeader>
        <CardBody className="p-6">
          {loading ? (
            <div className="text-center py-8 text-gray-400">
              <div className="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-lg">Memuat koleksi buku...</p>
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <div className="mx-auto bg-gray-800/50 p-4 rounded-full w-16 h-16 flex items-center justify-center mb-4">
                <BookOpenIcon className="h-8 w-8 text-blue-400" />
              </div>
              <p className="text-lg">
                {searchTerm || selectedCategory ? 'Tidak ada buku yang cocok dengan filter Anda' : 'Tidak ada buku dalam koleksi'}
              </p>
              <p className="text-gray-500 mt-1">Silakan coba pencarian lain atau kembali nanti</p>
            </div>
          ) : (
            <Table
              headers={headers}
              data={booksForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada buku ditemukan"
              showActions={true}
            />
          )}
        </CardBody>
      </Card>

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
              <label className="block text-sm font-medium text-gray-400 mb-1">Judul</label>
              <p className="text-white">{viewingBook.title}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Penulis</label>
              <p className="text-white">{viewingBook.author}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Tahun Terbit</label>
              <p className="text-white">{viewingBook.publication_year || '-'}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">ISBN</label>
              <p className="text-white">{viewingBook.isbn || '-'}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Kategori</label>
              <p className="text-white">{viewingBook.category_name || 'Tanpa Kategori'}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Jumlah Total</label>
                <p className="text-white">{viewingBook.quantity}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Tersedia</label>
                <p className="text-white">{viewingBook.available_quantity}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Deskripsi</label>
              <p className="text-white">{viewingBook.description || '-'}</p>
            </div>

            {(viewingBook.ebook_url || viewingBook.ebook_file) && (
              <div className="border-t border-gray-700 pt-4 mt-4">
                <h3 className="text-lg font-semibold text-white mb-3">E-book Tersedia</h3>
                
                {viewingBook.ebook_url && (
                  <div className="mt-2">
                    <a 
                      href={viewingBook.ebook_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition duration-200"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Buka E-book Online
                    </a>
                  </div>
                )}

                {viewingBook.ebook_file && (
                  <div className="mt-2">
                    <a
                      href={`${API_ENDPOINTS.BASE}/uploads/${viewingBook.ebook_file}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition duration-200"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Unduh E-book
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

      {/* Modal for borrowing confirmation */}
      {showBorrowModal && borrowingBook && (
        <div className="fixed inset-0 bg-transparent backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">Konfirmasi Peminjaman</h3>
            <p className="text-gray-300 mb-2">Apakah Anda yakin ingin meminjam buku:</p>
            <p className="text-white font-medium mb-4">"{borrowingBook.title}" oleh {borrowingBook.author}?</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">Tanggal Jatuh Tempo</label>
              <input
                type="date"
                name="due_date"
                value={borrowData.due_date}
                onChange={handleBorrowChange}
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-1">Catatan</label>
              <textarea
                name="notes"
                value={borrowData.notes}
                onChange={handleBorrowChange}
                rows="3"
                className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Catatan tambahan (opsional)"
              />
            </div> */}

            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowBorrowModal(false);
                  setBorrowingBook(null);
                }}
              >
                Batal
              </Button>
              <Button
                variant="success"
                onClick={confirmBorrow}
              >
                Ajukan Peminjaman
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
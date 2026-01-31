'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout';
import Card, { CardHeader, CardBody } from '@/components/card';
import Table from '@/components/table';
import Button from '@/components/button';
import Modal from '@/components/modal';
import Input, { Select } from '@/components/input';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { ArrowPathIcon } from '@heroicons/react/24/solid';

export default function TransactionPage() {
  const [transactions, setTransactions] = useState([]);
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [returningTransaction, setReturningTransaction] = useState(null);
  const [formData, setFormData] = useState({
    student_id: '',
    book_id: '',
    admin_id: '',
    borrow_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
    notes: ''
  });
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
      setUser(JSON.parse(userData));
      setFormData(prev => ({ ...prev, admin_id: JSON.parse(userData).id }));
    } else {
      router.push('/login');
    }

    fetchTransactions();
    fetchStudents();
    fetchBooks();
  }, []);

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/transaction', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data);
      } else {
        setError('Failed to fetch transactions');
      }
    } catch (err) {
      setError('Error fetching transactions');
      console.error('Fetch transactions error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/student', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data);
      }
    } catch (err) {
      console.error('Fetch students error:', err);
    }
  };

  const fetchBooks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/book', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Only show books that are available
        setBooks(data.filter(book => book.available_quantity > 0));
      }
    } catch (err) {
      console.error('Fetch books error:', err);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/transaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        fetchTransactions(); // Refresh the list
        setShowModal(false);
        resetForm();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Operation failed');
      }
    } catch (err) {
      setError('Error saving transaction');
      console.error('Save transaction error:', err);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem('token');

      // Prepare the return data excluding fine_amount
      const returnPayload = {
        return_date: returnData.return_date,
        notes: returnData.notes
      };

      const response = await fetch(`http://localhost:5000/api/transaction/${returningTransaction.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(returnPayload)
      });

      if (response.ok) {
        fetchTransactions(); // Refresh the list
        setShowReturnModal(false);
        setReturningTransaction(null);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Return failed');
      }
    } catch (err) {
      setError('Error returning book');
      console.error('Return book error:', err);
    }
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    // For editing, we only allow viewing details, not modifying
    alert('Transaction details cannot be edited after creation. You can only process returns.');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:5000/api/transaction/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          fetchTransactions(); // Refresh the list
        } else {
          const errorData = await response.json();
          setError(errorData.message || 'Delete failed');
        }
      } catch (err) {
        setError('Error deleting transaction');
        console.error('Delete transaction error:', err);
      }
    }
  };

  const handleReturn = (transaction) => {
    setReturningTransaction(transaction);
    setReturnData({
      return_date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setShowReturnModal(true);
  };

  const resetForm = () => {
    setFormData({
      student_id: '',
      book_id: '',
      admin_id: user?.id || '',
      borrow_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: ''
    });
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  if (user.role !== 'admin') {
    return <div>Access denied. Admins only.</div>;
  }

  const headers = ['Siswa', 'Buku', 'Tanggal Pinjam', 'Tanggal Jatuh Tempo', 'Status'];

  const renderRow = (transaction) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{transaction.student_name}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{transaction.book_title}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(transaction.borrow_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatDate(transaction.due_date)}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          transaction.status === 'borrowed' ? 'bg-yellow-800 text-yellow-200' :
          transaction.status === 'returned' ? 'bg-green-800 text-green-200' :
          'bg-red-800 text-red-200'
        }`}>
          {transaction.status === 'borrowed' ? 'Dipinjam' :
           transaction.status === 'returned' ? 'Dikembalikan' :
           'Terlambat'}
        </span>
      </td>
    </>
  );

  // Add actions to each row
  const transactionsForTable = transactions.map(transaction => ({
    ...transaction,
    actions: (
      <div className="flex space-x-2">
        {transaction.status === 'borrowed' && (
          <button
            onClick={() => handleReturn(transaction)}
            className="text-green-400 hover:text-green-300"
            title="Return Book"
          >
            <ArrowPathIcon className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => handleDelete(transaction.id)}
          className="text-red-400 hover:text-red-300"
          title="Delete Transaction"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    )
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
          <Button
            variant="primary"
            onClick={openAddModal}
            className="flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Transaksi Baru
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
            options={students.map(s => ({ value: s.id, label: `${s.name} (${s.nisn})` }))}
            required
            placeholder="Pilih seorang siswa"
          />
          
          <Select
            label="Buku"
            id="book_id"
            name="book_id"
            value={formData.book_id}
            onChange={handleInputChange}
            options={books.map(b => ({ value: b.id, label: `${b.title} oleh ${b.author}` }))}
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
          
          <Input
            label="Catatan"
            id="notes"
            name="notes"
            type="textarea"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Masukkan catatan apapun (opsional)"
          />
          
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
            <Button
              type="submit"
              variant="primary"
            >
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
            <p className="text-gray-300">Siswa: <span className="font-medium">{returningTransaction?.student_name}</span></p>
            <p className="text-gray-300">Buku: <span className="font-medium">{returningTransaction?.book_title}</span></p>
            <p className="text-gray-300">Tanggal Pinjam: <span className="font-medium">{formatDate(returningTransaction?.borrow_date)}</span></p>
            <p className="text-gray-300">Tanggal Jatuh Tempo: <span className="font-medium">{formatDate(returningTransaction?.due_date)}</span></p>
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

          <Input
            label="Catatan"
            id="notes_return"
            name="notes"
            type="textarea"
            value={returnData.notes}
            onChange={handleReturnChange}
            placeholder="Masukkan catatan apapun (opsional)"
          />
          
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
            <Button
              type="submit"
              variant="success"
            >
              Proses Pengembalian
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
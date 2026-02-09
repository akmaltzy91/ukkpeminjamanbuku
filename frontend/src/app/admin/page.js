'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout';
import Card, { CardHeader, CardBody } from '@/components/card';
import Table from '@/components/table';
import Button from '@/components/button';
import Modal from '@/components/modal';
import Input from '@/components/input';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { API_ENDPOINTS } from '@/config/api';

export default function AdminPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    email: ''
  });
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      router.push('/login');
    }

    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.ADMIN.BASE, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAdmins(data);
      } else {
        setError('Failed to fetch admins');
      }
    } catch (err) {
      setError('Error fetching admins');
      console.error('Fetch admins error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Confirm before submitting
    const actionText = editingAdmin ? 'memperbarui' : 'menambahkan';
    const confirmed = window.confirm(`Apakah Anda yakin ingin ${actionText} admin "${formData.name}"?`);
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      let response;

      if (editingAdmin) {
        // Update existing admin
        response = await fetch(API_ENDPOINTS.ADMIN.BY_ID(editingAdmin.id), {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
      } else {
        // Create new admin
        response = await fetch(API_ENDPOINTS.ADMIN.BASE, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
      }

      if (response.ok) {
        fetchAdmins(); // Refresh the list
        setShowModal(false);
        resetForm();
        alert(`Admin berhasil ${editingAdmin ? 'diperbarui' : 'ditambahkan'}!`);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Operation failed');
      }
    } catch (err) {
      setError('Error saving admin');
      console.error('Save admin error:', err);
    }
  };

  const handleEdit = (admin) => {
    setEditingAdmin(admin);
    setFormData({
      username: admin.username,
      password: '', // Don't populate password for security
      name: admin.name,
      email: admin.email
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus admin ini? Tindakan ini tidak dapat dibatalkan.');
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.ADMIN.BY_ID(id), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchAdmins(); // Refresh the list
        alert('Admin berhasil dihapus!');
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Delete failed');
      }
    } catch (err) {
      setError('Error deleting admin');
      console.error('Delete admin error:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      name: '',
      email: ''
    });
    setEditingAdmin(null);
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

  const headers = ['ID', 'Nama Pengguna', 'Nama Lengkap', 'Email', 'Tanggal Dibuat'];

  const renderRow = (admin) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{admin.id}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{admin.username}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{admin.name}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{admin.email}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {new Date(admin.created_at).toLocaleDateString()}
      </td>
    </>
  );

  // Add actions to each row
  const adminsForTable = admins.map(admin => ({
    ...admin,
    actions: (
      <div className="flex space-x-2">
        <button
          onClick={() => handleEdit(admin)}
          className="text-blue-400 hover:text-blue-300"
        >
          <PencilIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(admin.id)}
          className="text-red-400 hover:text-red-300"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    )
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Manajemen Admin</h1>
        <p className="text-gray-400">Kelola administrator sistem</p>
      </div>

      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Admin</h2>
          <Button
            variant="primary"
            onClick={openAddModal}
            className="flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Tambah Admin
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
              data={adminsForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada admin ditemukan"
            />
          )}
        </CardBody>
      </Card>

      {/* Modal for adding/editing admin */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingAdmin ? 'Edit Admin' : 'Tambah Admin'}
      >
        <form onSubmit={handleSubmit}>
          <Input
            label="Nama Pengguna"
            id="username"
            name="username"
            type="text"
            value={formData.username}
            onChange={handleInputChange}
            required
            placeholder="Masukkan nama pengguna"
          />
          
          <Input
            label="Nama Lengkap"
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleInputChange}
            required
            placeholder="Masukkan nama lengkap"
          />
          
          <Input
            label="Email"
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
            placeholder="Masukkan alamat email"
          />
          
          <Input
            label={editingAdmin ? "Kata Sandi Baru (kosongkan untuk tetap menggunakan yang sekarang)" : "Kata Sandi"}
            id="password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleInputChange}
            placeholder={editingAdmin ? "Kosongkan untuk tetap menggunakan kata sandi saat ini" : "Masukkan kata sandi"}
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
              {editingAdmin ? 'Perbarui' : 'Buat'}
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
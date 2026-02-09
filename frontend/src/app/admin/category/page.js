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

export default function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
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

    fetchCategories();
  }, []);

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
      } else {
        setError('Failed to fetch categories');
      }
    } catch (err) {
      setError('Error fetching categories');
      console.error('Fetch categories error:', err);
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
    const actionText = editingCategory ? 'memperbarui' : 'menambahkan';
    const confirmed = window.confirm(`Apakah Anda yakin ingin ${actionText} kategori "${formData.name}"?`);
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      let response;

      if (editingCategory) {
        // Update existing category
        response = await fetch(API_ENDPOINTS.CATEGORY.BY_ID(editingCategory.id), {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
      } else {
        // Create new category
        response = await fetch(API_ENDPOINTS.CATEGORY.BASE, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
      }

      if (response.ok) {
        fetchCategories(); // Refresh the list
        setShowModal(false);
        resetForm();
        alert(`Kategori berhasil ${editingCategory ? 'diperbarui' : 'ditambahkan'}!`);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Operation failed');
      }
    } catch (err) {
      setError('Error saving category');
      console.error('Save category error:', err);
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus kategori ini? Perhatian: Tidak dapat dihapus jika buku terkait dengan kategori ini. Tindakan ini tidak dapat dibatalkan.');
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.CATEGORY.BY_ID(id), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchCategories(); // Refresh the list
        alert('Kategori berhasil dihapus!');
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Delete failed');
      }
    } catch (err) {
      setError('Error deleting category');
      console.error('Delete category error:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: ''
    });
    setEditingCategory(null);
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

  const headers = ['Nama', 'Deskripsi', 'Tanggal Dibuat'];

  const renderRow = (category) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{category.name}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{category.description || '-'}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {new Date(category.created_at).toLocaleDateString()}
      </td>
    </>
  );

  // Add actions to each row
  const categoriesForTable = categories.map(category => ({
    ...category,
    actions: (
      <div className="flex space-x-2">
        <button
          onClick={() => handleEdit(category)}
          className="text-blue-400 hover:text-blue-300"
        >
          <PencilIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(category.id)}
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
        <h1 className="text-2xl font-bold text-white">Manajemen Kategori</h1>
        <p className="text-gray-400">Kelola kategori buku</p>
      </div>

      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Kategori</h2>
          <Button
            variant="primary"
            onClick={openAddModal}
            className="flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Tambah Kategori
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
              data={categoriesForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada kategori ditemukan"
            />
          )}
        </CardBody>
      </Card>

      {/* Modal for adding/editing category */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Nama"
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleInputChange}
            required
            placeholder="Masukkan nama kategori"
          />
          
          <Input
            label="Deskripsi"
            id="description"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Masukkan deskripsi kategori (opsional)"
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
              {editingCategory ? 'Perbarui' : 'Buat'}
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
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

export default function StudentPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    nisn: '',
    name: '',
    class: '',
    email: '',
    phone: '',
    username: '',
    password: ''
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

    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.STUDENT.BASE, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data);
        setError(''); // Clear any previous error
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch students');
      }
    } catch (err) {
      setError(`Error fetching students: ${err.message}`);
      console.error('Fetch students error:', err);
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
    const actionText = editingStudent ? 'memperbarui' : 'menambahkan';
    const confirmed = window.confirm(`Apakah Anda yakin ingin ${actionText} data siswa "${formData.name}"?`);
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      let response;

      if (editingStudent) {
        // Update existing student
        // Don't send password if it's empty (for security)
        const dataToSend = formData.password ? {...formData} : {...formData, password: undefined};
        response = await fetch(API_ENDPOINTS.STUDENT.BY_ID(editingStudent.id), {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(dataToSend)
        });
      } else {
        // Create new student
        response = await fetch(API_ENDPOINTS.STUDENT.BASE, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });
      }

      if (response.ok) {
        fetchStudents(); // Refresh the list
        setShowModal(false);
        resetForm();
        alert(`Data siswa berhasil ${editingStudent ? 'diperbarui' : 'ditambahkan'}!`);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Operation failed');
      }
    } catch (err) {
      setError('Error saving student');
      console.error('Save student error:', err);
    }
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setFormData({
      nisn: student.nisn,
      name: student.name,
      class: student.class,
      email: student.email || '',
      phone: student.phone || '',
      username: student.username || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus data siswa ini? Tindakan ini tidak dapat dibatalkan.');
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_ENDPOINTS.STUDENT.BY_ID(id), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchStudents(); // Refresh the list
        alert('Data siswa berhasil dihapus!');
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Delete failed');
      }
    } catch (err) {
      setError('Error deleting student');
      console.error('Delete student error:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      nisn: '',
      name: '',
      class: '',
      email: '',
      phone: '',
      username: '',
      password: ''
    });
    setEditingStudent(null);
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

  const headers = ['NISN', 'Nama Lengkap', 'Kelas', 'Email', 'Telepon', 'Nama Pengguna', 'Tanggal Dibuat'];

  const renderRow = (student) => (
    <>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.nisn}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.name}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.class}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.email || '-'}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.phone || '-'}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{student.username || '-'}</td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
        {new Date(student.created_at).toLocaleDateString()}
      </td>
    </>
  );

  // Add actions to each row
  const studentsForTable = students.map(student => ({
    ...student,
    actions: (
      <div className="flex space-x-2">
        <button
          onClick={() => handleEdit(student)}
          className="text-blue-400 hover:text-blue-300"
          title="Edit"
        >
          <PencilIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(student.id)}
          className="text-red-400 hover:text-red-300"
          title="Hapus"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    )
  }));

  return (
    <Layout user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Manajemen Siswa</h1>
        <p className="text-gray-400">Kelola siswa perpustakaan</p>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap justify-between items-center gap-4">
          <h2 className="text-lg font-semibold text-white">Siswa</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={openAddModal}
              className="flex items-center"
            >
              <PlusIcon className="h-4 w-4 mr-1" /> Tambah Siswa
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
              data={studentsForTable}
              renderRow={renderRow}
              emptyMessage="Tidak ada siswa ditemukan"
            />
          )}
        </CardBody>
      </Card>

      {/* Modal for adding/editing student */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingStudent ? 'Edit Siswa' : 'Tambah Siswa'}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="NISN (Nomor Induk Siswa Nasional)"
            id="nisn"
            name="nisn"
            type="text"
            value={formData.nisn}
            onChange={handleInputChange}
            required
            placeholder="Masukkan nomor induk siswa nasional"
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
            label="Nama Pengguna (Username)"
            id="username"
            name="username"
            type="text"
            value={formData.username}
            onChange={handleInputChange}
            required={!editingStudent} // Username is required for new students but not for editing if already exists
            placeholder="Masukkan nama pengguna"
          />

          <Input
            label="Kelas"
            id="class"
            name="class"
            type="text"
            value={formData.class}
            onChange={handleInputChange}
            required
            placeholder="Masukkan kelas"
          />

          <Input
            label="Email"
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            placeholder="Masukkan alamat email"
          />

          <Input
            label="Telepon"
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleInputChange}
            placeholder="Masukkan nomor telepon"
          />

          <Input
            label="Kata Sandi"
            id="password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleInputChange}
            required={!editingStudent} // Password is required for new students but not necessarily for editing
            placeholder="Masukkan kata sandi"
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
              {editingStudent ? 'Perbarui' : 'Buat'}
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
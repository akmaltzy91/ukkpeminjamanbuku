'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import Input from '@/components/input';
import Button from '@/components/button';
import Card, { CardBody } from '@/components/card';
import { API_ENDPOINTS } from '@/config/api';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    nisn: '',
    name: '',
    class: '',
    email: '',
    phone: '',
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validatePassword = (password) => {
    // Check if password contains at least one uppercase letter
    const hasUpperCase = /[A-Z]/.test(password);
    
    if (!hasUpperCase) {
      return 'Kata sandi harus mengandung setidaknya satu huruf besar (A-Z)';
    }
    
    return null; // Valid password
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validasi form
    if (!formData.nisn || !formData.name || !formData.class || !formData.username || !formData.password) {
      setError('Harap lengkapi semua field yang wajib');
      setLoading(false);
      return;
    }

    // Validate password requirements
    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }

    try {
      // Confirm before registering
      const confirmed = window.confirm(`Apakah Anda yakin ingin mendaftar sebagai "${formData.name}"?`);
      if (!confirmed) {
        setLoading(false);
        return;
      }

      // Kirim data ke endpoint student dengan username dan password
      // Kita asumsikan bahwa endpoint student bisa menerima username dan password
      const response = await fetch(API_ENDPOINTS.STUDENT.BASE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nisn: formData.nisn,
          name: formData.name,
          class: formData.class,
          email: formData.email,
          phone: formData.phone,
          username: formData.username,
          password: formData.password
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || 'Gagal mendaftar. Silakan coba lagi.');
        setLoading(false);
        return;
      }

      // Registrasi berhasil, arahkan ke halaman login
      alert('Registrasi berhasil! Silakan login menggunakan akun Anda.');
      router.push('/login');
    } catch (err) {
      console.error('Registration error:', err);
      setError('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-900 via-emerald-800 to-gray-900 p-4 relative">
      <div className="w-full max-w-md">
        <div className="absolute top-4 left-4">
          <button
            onClick={() => router.push('/login')}
            className="flex items-center px-4 py-2 bg-gray-800/50 backdrop-blur-sm text-gray-300 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200 border border-gray-700/50"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Kembali
          </button>
        </div>
        <Card className="shadow-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700">
          <CardBody>
            <div className="text-center mb-8">
              <div className="mx-auto bg-gradient-to-r from-green-500 to-emerald-600 p-4 rounded-full w-20 h-20 flex items-center justify-center mb-6 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-400">Daftar Akun Siswa</h2>
              <p className="text-gray-400 mt-3 text-lg">Silakan isi data diri Anda</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-900/50 backdrop-blur-sm text-red-200 rounded-xl border border-red-700/50">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Input
                  label="NISN (Nomor Induk Siswa Nasional)"
                  id="nisn"
                  name="nisn"
                  type="text"
                  value={formData.nisn}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan NISN Anda"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Nama Lengkap"
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan nama lengkap Anda"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Kelas"
                  id="class"
                  name="class"
                  type="text"
                  value={formData.class}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan kelas Anda"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Nama Pengguna"
                  id="username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan nama pengguna"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Email"
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Masukkan alamat email (opsional)"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Telepon"
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Masukkan nomor telepon (opsional)"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Kata Sandi"
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan kata sandi"
                  className="bg-gray-800/50 border-gray-600 focus:border-green-500 focus:ring-green-500"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="w-full py-3.5 font-semibold text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300 transform hover:scale-[1.02]"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sedang mendaftar...
                    </div>
                  ) : 'Daftar Akun Baru'}
                </Button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-700/50 text-center">
              <p className="text-gray-400 text-base">
                Sudah punya akun?{' '}
                <button
                  onClick={() => router.push('/login')}
                  className="text-green-400 hover:text-green-300 font-semibold underline decoration-green-400/50 transition-all duration-200"
                >
                  Masuk di sini
                </button>
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

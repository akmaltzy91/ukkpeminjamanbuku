'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import Input, { Select } from '@/components/input';
import Button from '@/components/button';
import Card, { CardBody } from '@/components/card';
import { API_ENDPOINTS } from '@/config/api';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Only update fields that exist in formData
    if (name !== 'role') {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(API_ENDPOINTS.AUTH.LOGIN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password
        }),
      });

      if (!response.ok) {
        // Handle different types of server errors
        if (response.status === 401) {
          try {
            const errorData = await response.json();
            setError(errorData.message || 'Invalid credentials');
          } catch (parseError) {
            setError('Invalid credentials');
          }
        } else if (response.status === 400) {
          try {
            const errorData = await response.json();
            setError(errorData.message || 'Bad request');
          } catch (parseError) {
            setError('Bad request');
          }
        } else if (response.status >= 500) {
          setError('Server error. Please try again later.');
        } else {
          try {
            const errorData = await response.json();
            setError(errorData.message || `Login failed (${response.status})`);
          } catch (parseError) {
            setError(`Login failed (${response.status})`);
          }
        }
        return;
      }

      const data = await response.json();

      if (data.token) {
        // Store token and user data in localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        // Redirect based on role
        router.push(`/dashboard`);
      } else {
        setError(data.message || 'Login failed: Invalid response from server');
      }
    } catch (err) {
      console.error('Login error:', err);
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('Network error. Please check your connection.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-black p-4 relative">
      <div className="w-full max-w-md">
        <div className="absolute top-4 left-4">
          <button
            onClick={() => router.push('/')}
            className="flex items-center px-4 py-2 bg-gray-800/50 backdrop-blur-sm text-gray-300 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200 border border-gray-700/50"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Kembali
          </button>
        </div>
        <Card className="shadow-2xl bg-gradient-to-br from-gray-800/90 to-gray-900/90 border border-gray-700/50 backdrop-blur-sm">
          <CardBody>
            <div className="text-center mb-8">
              <div className="mx-auto bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-full w-20 h-20 flex items-center justify-center mb-6 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-blue-300">Peminjaman Buku</h2>
              <p className="text-gray-400 mt-3 text-lg">Masuk ke akun Anda untuk melanjutkan</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-900/50 backdrop-blur-sm text-red-200 rounded-xl border border-red-700/50">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Input
                  label="Nama Pengguna atau Email"
                  id="username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  required={false}
                  placeholder="Masukkan nama pengguna atau email Anda"
                  autoComplete="username"
                  className="bg-gray-700/50 border-gray-600 focus:border-blue-500 focus:ring-blue-500"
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
                  placeholder="Masukkan kata sandi Anda"
                  autoComplete="current-password"
                  className="bg-gray-700/50 border-gray-600 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="w-full py-3.5 font-semibold text-lg bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-300 transform hover:scale-[1.02]"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sedang masuk...
                    </div>
                  ) : 'Masuk ke Akun'}
                </Button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-700/50 text-center">
              <p className="text-gray-400 text-base">
                Belum punya akun?{' '}
                <button
                  onClick={() => router.push('/register')}
                  className="text-blue-400 hover:text-blue-300 font-semibold underline decoration-blue-400/50 transition-all duration-200"
                >
                  Daftar sebagai siswa
                </button>
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
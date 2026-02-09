'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { UserCircleIcon, BookOpenIcon, AcademicCapIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if user is already logged in
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogin = () => {
    router.push('/login');
  };

  const handleDashboard = () => {
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900">
      {/* Navigation */}
      <nav className="px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <BookOpenIcon className="h-8 w-8 text-blue-400 mr-2" />
            <span className="text-white text-xl font-bold">Perpustakaan Digital</span>
          </div>
         
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight">
            Selamat Datang di <span className="text-blue-400">Perpustakaan Digital</span>
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-300">
            Temukan, pinjam, dan kembalikan buku dengan mudah melalui platform digital kami yang dirancang untuk memudahkan pengelolaan perpustakaan.
          </p>
          <div className="mt-10 flex justify-center gap-4">
            <button
              onClick={handleLogin}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 text-lg"
            >
              Mulai Sekarang
            </button>
            {user && (
              <button
                onClick={handleDashboard}
                className="px-8 py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors duration-200 text-lg"
              >
                Ke Dashboard
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-white">Fitur Kami</h2>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-300">
            Platform kami menyediakan berbagai fitur untuk memudahkan pengelolaan perpustakaan
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-gray-800/30 backdrop-blur-sm p-8 rounded-xl border border-gray-700/50 hover:border-blue-500/50 transition-colors duration-300">
            <div className="bg-blue-500/10 p-3 rounded-full w-14 h-14 flex items-center justify-center mb-6">
              <BookOpenIcon className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Manajemen Buku</h3>
            <p className="text-gray-300">
              Kelola koleksi buku perpustakaan dengan mudah, termasuk informasi detail, ketersediaan, dan kategori.
            </p>
          </div>

          <div className="bg-gray-800/30 backdrop-blur-sm p-8 rounded-xl border border-gray-700/50 hover:border-blue-500/50 transition-colors duration-300">
            <div className="bg-blue-500/10 p-3 rounded-full w-14 h-14 flex items-center justify-center mb-6">
              <AcademicCapIcon className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Peminjaman Digital</h3>
            <p className="text-gray-300">
              Proses peminjaman dan pengembalian buku secara digital dengan sistem denda otomatis.
            </p>
          </div>

          <div className="bg-gray-800/30 backdrop-blur-sm p-8 rounded-xl border border-gray-700/50 hover:border-blue-500/50 transition-colors duration-300">
            <div className="bg-blue-500/10 p-3 rounded-full w-14 h-14 flex items-center justify-center mb-6">
              <UserCircleIcon className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Akun Pengguna</h3>
            <p className="text-gray-300">
              Sistem otentikasi untuk admin dan siswa dengan hak akses berbeda sesuai peran masing-masing.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-12 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center">
              <BookOpenIcon className="h-6 w-6 text-blue-400 mr-2" />
              <span className="text-white font-medium">Perpustakaan Digital</span>
            </div>
            <p className="mt-4 text-gray-400">
              © {new Date().getFullYear()} Sistem Manajemen Perpustakaan Digital. Hak Cipta Dilindungi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
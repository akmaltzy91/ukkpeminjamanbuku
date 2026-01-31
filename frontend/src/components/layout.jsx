'use client';

import { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import PageTransition from './PageTransition';
import { useRouter } from 'next/navigation';

export default function Layout({ children, user }) {
  const [userData, setUserData] = useState(user);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user data exists in localStorage on initial load
    const storedUser = localStorage.getItem('user');
    if (storedUser && !userData) {
      setUserData(JSON.parse(storedUser));
    }

    // Set loading to false after initial check
    setIsLoading(false);
  }, []);

  const handleLogout = () => {
    // Clear user data from localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUserData(null);

    // Redirect to login page
    router.push('/login');
  };

  // Show loading state while checking user data
  if (isLoading || !userData) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-gray-300">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-900">
      <Sidebar user={userData} onLogout={handleLogout} />
      <main className="ml-64 w-full min-h-screen overflow-y-auto p-4 md:p-6 bg-gray-900 transition-all duration-300" style={{ marginLeft: 'var(--sidebar-width, 16rem)' }}>
        <PageTransition pageKey={typeof window !== 'undefined' ? window.location.pathname : ''}>
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </PageTransition>
      </main>
    </div>
  );
}
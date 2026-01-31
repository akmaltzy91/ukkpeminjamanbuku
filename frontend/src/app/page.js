'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/dashboard');
    } else {
      // Redirect to login page if not logged in
      router.push('/login');
    }
  }, [router]);

  return null; // Return null since we're redirecting immediately
}
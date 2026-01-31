import './globals.css';
import { Poppins } from 'next/font/google';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700']
});

export const metadata = {
  title: 'Sistem Perpustakaan',
  description: 'Aplikasi Manajemen Perpustakaan Digital',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <body className={`${poppins.className}`}>
        {children}
      </body>
    </html>
  );
}
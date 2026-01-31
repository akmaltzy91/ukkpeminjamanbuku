"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  HomeIcon,
  UserGroupIcon,
  BookOpenIcon,
  TagIcon,
  UserIcon,
  CreditCardIcon,
  ShoppingBagIcon,
  ArrowUpTrayIcon,
  MagnifyingGlassIcon,
  Bars3Icon,
  XMarkIcon,
  AcademicCapIcon,
} from "@heroicons/react/24/outline";
import Button from "./button";

// Menu configuration based on user role
const MENU_CONFIG = {
  admin: [
    { name: "Dashboard", href: "/dashboard", icon: HomeIcon },
    { name: "Admin", href: "/admin", icon: UserIcon },
    { name: "Siswa", href: "/admin/student", icon: UserGroupIcon },
    { name: "Buku", href: "/admin/book", icon: BookOpenIcon },
    { name: "Kategori", href: "/admin/category", icon: TagIcon },
    { name: "Transaksi", href: "/admin/transaction", icon: CreditCardIcon },
  ],
  student: [
    { name: "Dashboard", href: "/dashboard", icon: HomeIcon },
    { name: "Buku Saya", href: "/student/my-books", icon: BookOpenIcon },
    { name: "Pinjam Buku", href: "/student/explore-books", icon: MagnifyingGlassIcon},
    { name: "Kembalikan Buku",href: "/student/return-book",icon: ArrowUpTrayIcon },
  ],
};

export default function Sidebar({ user, onLogout }) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // New state for sidebar toggle

  // Determine user role and get corresponding menu
  const userRole = user?.role?.toLowerCase() || "student";
  const menuItems = MENU_CONFIG[userRole] || MENU_CONFIG.student;

  // Initialize CSS variable and close mobile sidebar when navigating
  useEffect(() => {
    // Set initial CSS variable value
    document.documentElement.style.setProperty(
      "--sidebar-width",
      isSidebarOpen ? "16rem" : "4rem",
    );
    setIsMobileOpen(false);
  }, [pathname, isSidebarOpen]);

  // Toggle sidebar on larger screens
  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  // Update CSS variable when sidebar state changes
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-width",
      isSidebarOpen ? "16rem" : "4rem",
    );
  }, [isSidebarOpen]);

  // Get icon component based on active state
  const getIconComponent = (icon, isActive) => {
    const IconComponent = icon;
    const iconProps = isActive
      ? { className: "w-5 h-5 text-blue-400" }
      : { className: "w-5 h-5 text-gray-400 group-hover:text-gray-300" };

    return <IconComponent {...iconProps} />;
  };

  return (
    <>
      {/* Mobile sidebar overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Desktop sidebar */}
      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        className={`fixed inset-y-0 left-0 z-50 ${
          isSidebarOpen ? "w-64" : "w-16"
        } bg-gray-800 text-white flex flex-col h-screen shadow-xl transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo/Header */}
        <div className="p-5 border-b border-gray-700 bg-gray-900">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold flex items-center">
              <span className="bg-blue-600 w-8 h-8 rounded-lg flex items-center justify-center mr-2">
                <AcademicCapIcon className="w-5 h-5 text-white" />
              </span>
              {isSidebarOpen && (
                <span className="transition-all duration-300 opacity-100 scale-100">
                  Peminjaman Buku
                </span>
              )}
            </h1>
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden text-gray-400 hover:text-white"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1 px-2">
            {user && (
              <li className="px-2 py-2">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-white">
                    {(user.name || user.username || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  {isSidebarOpen && (
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-100">
                        {user.name || user.username}
                      </div>
                      <div className="text-xs text-gray-400">
                        {user.role === "student"
                          ? user.class || user.kelas || "Siswa"
                          : user.role || "user"}
                      </div>
                      {user.role === "student" && user.nisn && (
                        <div className="text-xs text-gray-500">
                          {user.nisn}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            )}
            {menuItems.map((item) => {
              // More precise active state logic
              let isActive = false;

              if (item.name === "Dashboard" || item.href === "/admin") {
                // For dashboard items and the main admin menu, only match exact path
                isActive = pathname === item.href;
              } else {
                // For all other items, match exact path or paths that start with the item's href
                isActive =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
              }

              return (
                <li key={`${item.href}-${item.name}`}>
                  <Link
                    href={item.href}
                    className={`flex items-center px-4 py-3 text-sm rounded-lg transition-all duration-200 group ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md"
                        : "text-gray-300 hover:bg-gray-700 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center">
                      {getIconComponent(item.icon, isActive)}
                      {isSidebarOpen && (
                        <span className="ml-3 block">{item.name}</span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-gray-700 bg-gray-850">
          <Button
            variant="outline"
            onClick={onLogout}
            className="w-full py-2 text-sm border-red-500 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
          >
            {isSidebarOpen ? (
              <span className="transition-all duration-300 opacity-100 scale-100">
                Keluar
              </span>
            ) : (
              <span className="flex justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </span>
            )}
          </Button>
        </div>
      </motion.aside>

      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-gray-800 text-white lg:hidden shadow-lg"
      >
        <Bars3Icon className="w-6 h-6" />
      </button>

      {/* Collapsed sidebar indicator for desktop */}
      <button
        onClick={toggleSidebar}
        className={`hidden lg:block fixed top-1/2 transform -translate-y-1/2 z-40 p-2 rounded-r-lg bg-gray-800 text-white shadow-lg hover:bg-gray-700 transition-all duration-300 ${
          isSidebarOpen ? "left-64" : "left-16"
        }`}
      >
        {isSidebarOpen ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        )}
      </button>
    </>
  );
}

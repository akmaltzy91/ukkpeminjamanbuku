-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 31 Jan 2026 pada 13.47
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.1.25

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `aqmal_perpus`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `admins`
--

CREATE TABLE `admins` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `admins`
--

INSERT INTO `admins` (`id`, `username`, `password`, `name`, `email`, `created_at`, `updated_at`) VALUES
(1, 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin', 'admin@library.com', '2026-01-23 15:16:33', '2026-01-31 09:14:18'),
(2, 'admin1', '$2a$10$gbQOEGbfqqgkTVTh1m5T7OZUymiTGNs1A3udqU.P7cOt/cVIMdD8q', 'Admin User', 'akmal@example.com', '2026-01-31 12:11:54', '2026-01-31 12:11:54');

-- --------------------------------------------------------

--
-- Struktur dari tabel `books`
--

CREATE TABLE `books` (
  `id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `author` varchar(100) NOT NULL,
  `publication_year` year(4) DEFAULT NULL,
  `isbn` varchar(20) DEFAULT NULL,
  `category_id` int(11) DEFAULT NULL,
  `quantity` int(11) DEFAULT 0,
  `available_quantity` int(11) DEFAULT 0,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `books`
--

INSERT INTO `books` (`id`, `title`, `author`, `publication_year`, `isbn`, `category_id`, `quantity`, `available_quantity`, `description`, `created_at`, `updated_at`) VALUES
(1, 'The Great Gatsby', 'F. Scott Fitzgerald', '2022', '9780743273565', 1, 4, 2, 'A classic American novel set in the Jazz Age', '2026-01-23 15:16:33', '2026-01-31 08:55:26'),
(2, 'Introduction to Algorithms', 'Thomas H. Cormen', NULL, '9780262033848', 4, 3, 2, 'Comprehensive introduction to algorithms and data structures', '2026-01-23 15:16:33', '2026-01-31 12:20:57'),
(3, 'World History', 'Carlton J.H. Hayes', NULL, '9781299271641', 3, 1, 1, 'Comprehensive history of world civilizations', '2026-01-23 15:16:33', '2026-01-25 12:22:27'),
(4, 'jeruk', 'aku', '2025', '11112', 4, 1, 1, 'A classic American novel set in the Jazz Age', '2026-01-31 12:13:44', '2026-01-31 12:20:03');

-- --------------------------------------------------------

--
-- Struktur dari tabel `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `categories`
--

INSERT INTO `categories` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'Fiction', 'Fictional literature and novels', '2026-01-23 15:16:33', '2026-01-23 15:16:33'),
(2, 'Science', 'Scientific books and research', '2026-01-23 15:16:33', '2026-01-23 15:16:33'),
(3, 'History', 'Historical accounts and documents', '2026-01-23 15:16:33', '2026-01-23 15:16:33'),
(4, 'Technology', 'Technology and computer science', '2026-01-23 15:16:33', '2026-01-23 15:16:33'),
(5, 'Biography', 'Biographical works', '2026-01-23 15:16:33', '2026-01-23 15:16:33'),
(6, 'horor', 'wkwkw', '2026-01-31 12:14:14', '2026-01-31 12:14:14');

-- --------------------------------------------------------

--
-- Struktur dari tabel `students`
--

CREATE TABLE `students` (
  `id` int(11) NOT NULL,
  `nisn` varchar(255) NOT NULL,
  `name` varchar(100) NOT NULL,
  `class` varchar(50) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `username` varchar(50) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `students`
--

INSERT INTO `students` (`id`, `nisn`, `name`, `class`, `email`, `phone`, `created_at`, `updated_at`, `username`, `password`) VALUES
(5, '12345678', 'ali hamim', '12 OPO', 'ali@example', '5353535', '2026-01-25 00:56:06', '2026-01-30 18:43:44', 'ali', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
(6, '1010100', 'akmal', '12 OPO', 'akmal@example', '28282828', '2026-01-29 10:40:40', '2026-01-30 18:43:29', 'akmal', '$2a$10$s4ZwYzDcmzlgpqW8w/MkEu6qJVBb3gjWWT3RQgbqo1uXOIxZ7TjWi'),
(7, 'isan', 'isan nur', '12', 'kyystecu@perpus', '999999999', '2026-01-31 12:04:37', '2026-01-31 12:04:37', 'isanz', '$2a$10$uRtAzDP2GIMc2cFk5GdaqOcKh2weUlA2qyptUZzY9v4XOmQAQp3ri'),
(9, 'iksan', 'iksan nur', '12 rpl', 'kyystecuuu@perpus', '081515770702', '2026-01-31 12:07:26', '2026-01-31 12:07:26', 'isannn', '$2a$10$l1qfx2dMrQXVWUvLAJq3oOerpvgzgrIua8l67M5FrW9ZhQCMdFC6S'),
(10, 'fandii', 'fandii ea', '12 rpl', 'pandii12@perpus', '999999999', '2026-01-31 12:08:52', '2026-01-31 12:08:52', 'pandi', '$2a$10$lWRUGrmQ8OIXWVru9mLTHu.XwL1ogZV6irtcNZ/hwja5Zf9jTNbN2'),
(11, 'akmal', 'akmal nur', '12RPL', 'akmal123@example.com', '081515770703', '2026-01-31 12:12:36', '2026-01-31 12:12:36', 'akmall', '$2a$10$Q1eFDO2KWwNmln6Tn4gH/Obm98VZCKzDPcz9nC8IaJASwKQgEIetO');

-- --------------------------------------------------------

--
-- Struktur dari tabel `transactions`
--

CREATE TABLE `transactions` (
  `id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `book_id` int(11) NOT NULL,
  `admin_id` int(11) NOT NULL,
  `transaction_type` enum('borrow','return') NOT NULL,
  `borrow_date` date NOT NULL,
  `due_date` date NOT NULL,
  `return_date` date DEFAULT NULL,
  `status` enum('borrowed','returned','overdue') DEFAULT 'borrowed',
  `fine_amount` decimal(10,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `transactions`
--

INSERT INTO `transactions` (`id`, `student_id`, `book_id`, `admin_id`, `transaction_type`, `borrow_date`, `due_date`, `return_date`, `status`, `fine_amount`, `notes`, `created_at`, `updated_at`) VALUES
(1, 5, 1, 1, 'borrow', '2026-01-25', '2026-02-01', NULL, 'borrowed', 0.00, 'Borrowed by student ali hamim', '2026-01-25 12:20:26', '2026-01-25 12:20:26'),
(2, 5, 2, 1, 'borrow', '2026-01-26', '2026-02-02', '2026-01-28', 'returned', NULL, '', '2026-01-26 13:29:36', '2026-01-28 00:04:27'),
(3, 11, 4, 1, 'borrow', '2026-01-26', '2026-02-07', '2026-01-31', 'returned', NULL, '', '2026-01-31 12:14:47', '2026-01-31 12:15:36'),
(4, 11, 4, 1, 'borrow', '2026-01-31', '2026-02-07', '2026-01-31', 'returned', NULL, '', '2026-01-31 12:19:12', '2026-01-31 12:20:03'),
(5, 11, 2, 1, 'borrow', '2026-01-31', '2026-02-07', '2026-01-31', 'returned', NULL, '', '2026-01-31 12:19:29', '2026-01-31 12:19:54'),
(6, 11, 2, 1, 'borrow', '2026-01-31', '2026-02-07', NULL, 'borrowed', 0.00, 'Borrowed by student akmal nur', '2026-01-31 12:20:57', '2026-01-31 12:20:57');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indeks untuk tabel `books`
--
ALTER TABLE `books`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `isbn` (`isbn`),
  ADD KEY `category_id` (`category_id`);

--
-- Indeks untuk tabel `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nis` (`nisn`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `username_2` (`username`);

--
-- Indeks untuk tabel `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_id` (`student_id`),
  ADD KEY `book_id` (`book_id`),
  ADD KEY `admin_id` (`admin_id`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT untuk tabel `books`
--
ALTER TABLE `books`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT untuk tabel `students`
--
ALTER TABLE `students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT untuk tabel `transactions`
--
ALTER TABLE `transactions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `books`
--
ALTER TABLE `books`
  ADD CONSTRAINT `books_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transactions_ibfk_2` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transactions_ibfk_3` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

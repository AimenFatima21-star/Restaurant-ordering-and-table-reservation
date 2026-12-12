USE restaurant_system;
SET NAMES utf8mb4;
SET time_zone = '+00:00';
INSERT INTO users (name, email, password_hash, role, phone) VALUES
  ('Ali Raza', 'customer@restaurant.test', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '+92-300-1110001'),
  ('Sana Tariq', 'waiter@restaurant.test', '$2b$10$eImiTXuWVxfM37uY4JANjQ==.r9v9Y0m4f8N3x2K1l7P5q8Z2w6C4e1G', 'waiter', '+92-300-1110002'),
  ('Bilal Ahmed', 'kitchen@restaurant.test', '$2b$10$7EqJtq98hPqEX7fNZaFWoO.h8s4V2m9N6x3L1p7Q5r8T2w4Y6z0A3C', 'kitchen', '+92-300-1110003'),
  ('Zainab Malik', 'admin@restaurant.test', '$2b$10$u1vW2xY3zA4B5C6D7E8F9G.h0I1J2K3L4M5N6O7P8Q9R0S1T2U3V4W', 'admin', '+92-300-1110004')
ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO categories (name, description) VALUES
  ('Starters & Appetizers', 'Small plates, soups, and crispy bites'),
  ('Main Courses', 'Signature grills, curries, rice dishes, and chef specials'),
  ('Beverages & Desserts', 'Fresh drinks, mocktails, teas, and sweet finishes')
ON DUPLICATE KEY UPDATE description = VALUES(description);
INSERT INTO restaurant_tables (table_number, capacity, qr_code_url, status) VALUES
  ('T-01', 2, '/qr/table-1.png', 'available'),
  ('T-02', 2, '/qr/table-2.png', 'available'),
  ('T-03', 4, '/qr/table-3.png', 'reserved'),
  ('T-04', 4, '/qr/table-4.png', 'occupied'),
  ('T-05', 4, '/qr/table-5.png', 'available'),
  ('T-06', 6, '/qr/table-6.png', 'available'),
  ('T-07', 6, '/qr/table-7.png', 'available'),
  ('T-08', 8, '/qr/table-8.png', 'out_of_service')
ON DUPLICATE KEY UPDATE capacity = VALUES(capacity), status = VALUES(status);

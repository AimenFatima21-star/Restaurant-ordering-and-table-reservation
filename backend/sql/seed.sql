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
INSERT INTO menu_items (category_id, name, description, price, image_url, is_available)
SELECT c.id, m.name, m.description, m.price, m.image_url, m.is_available
FROM (
  SELECT 'Starters & Appetizers' AS cat_name, 'Crispy Chicken Wings' AS name, 'Spicy garlic glaze with herb dip' AS description, 650.00 AS price, '/images/wings.jpg' AS image_url, 1 AS is_available
  UNION ALL SELECT 'Starters & Appetizers', 'Loaded Nachos', 'Tortilla chips with cheese sauce, jalapenos, and salsa', 580.00, '/images/nachos.jpg', 1
  UNION ALL SELECT 'Starters & Appetizers', 'Hot & Sour Soup', 'Shredded chicken, mushrooms, and vegetables', 420.00, '/images/soup.jpg', 1
  UNION ALL SELECT 'Starters & Appetizers', 'Garlic Bread Basket', 'Toasted baguette slices with garlic herb butter', 350.00, '/images/garlic-bread.jpg', 1
  UNION ALL SELECT 'Main Courses', 'Grilled Chicken Steak', 'Chargrilled breast with peppercorn sauce and sides', 1650.00, '/images/steak.jpg', 1
  UNION ALL SELECT 'Main Courses', 'Chicken Karahi', 'Wok-cooked chicken with tomatoes, green chilies, and ginger', 1850.00, '/images/karahi.jpg', 1
  UNION ALL SELECT 'Main Courses', 'Beef Smash Burger', 'Double patty, cheddar, caramelized onions, and house sauce', 1290.00, '/images/burger.jpg', 1
  UNION ALL SELECT 'Main Courses', 'Alfredo Fettuccine', 'Creamy parmesan pasta with pan-seared chicken', 1390.00, '/images/alfredo.jpg', 1
  UNION ALL SELECT 'Main Courses', 'Special Chicken Biryani', 'Spiced chicken layered with basmati rice and raita', 950.00, '/images/biryani.jpg', 1
  UNION ALL SELECT 'Beverages & Desserts', 'Mint Lemonade', 'Chilled fresh lime, mint leaves, and sparkling water', 320.00, '/images/mint-lemonade.jpg', 1
  UNION ALL SELECT 'Beverages & Desserts', 'Classic Cold Coffee', 'Blended iced coffee with milk and chocolate drizzle', 450.00, '/images/cold-coffee.jpg', 1
  UNION ALL SELECT 'Beverages & Desserts', 'Warm Chocolate Brownie', 'Warm chocolate brownie with vanilla ice cream', 550.00, '/images/brownie.jpg', 1
) AS m
JOIN categories c ON c.name = m.cat_name
WHERE NOT EXISTS (SELECT 1 FROM menu_items existing WHERE existing.name = m.name);
INSERT INTO reservations (user_id, table_id, reservation_date, start_time, end_time, party_size, status)
SELECT u.id, t.id, r.res_date, r.start_t, r.end_t, r.party_sz, r.res_status
FROM (
  SELECT 'customer@restaurant.test' AS email, 'T-03' AS tbl_num, '2026-12-15' AS res_date, '19:00:00' AS start_t, '20:30:00' AS end_t, 4 AS party_sz, 'booked' AS res_status
  UNION ALL SELECT 'customer@restaurant.test', 'T-06', '2026-12-15', '20:00:00', '21:30:00', 5, 'booked'
  UNION ALL SELECT 'customer@restaurant.test', 'T-03', '2026-12-15', '20:30:00', '22:00:00', 3, 'cancelled'
  UNION ALL SELECT 'customer@restaurant.test', 'T-02', '2026-12-14', '18:00:00', '19:30:00', 2, 'completed'
) AS r
JOIN users u ON u.email = r.email
JOIN restaurant_tables t ON t.table_number = r.tbl_num
WHERE NOT EXISTS (
  SELECT 1 FROM reservations existing
  WHERE existing.table_id = t.id AND existing.reservation_date = r.res_date AND existing.start_time = r.start_t
);
INSERT INTO orders (user_id, table_id, order_type, pickup_time, status, notes)
SELECT u.id, t.id, 'dine_in', NULL, 'preparing', 'Less spicy on karahi'
FROM users u CROSS JOIN restaurant_tables t
WHERE u.email = 'customer@restaurant.test' AND t.table_number = 'T-04'
  AND NOT EXISTS (SELECT 1 FROM orders WHERE notes = 'Less spicy on karahi') LIMIT 1;
INSERT INTO orders (user_id, table_id, order_type, pickup_time, status, notes)
SELECT u.id, NULL, 'takeaway', '2026-12-15 19:30:00', 'new', 'Include extra napkins and cutlery'
FROM users u
WHERE u.email = 'customer@restaurant.test'
  AND NOT EXISTS (SELECT 1 FROM orders WHERE notes = 'Include extra napkins and cutlery') LIMIT 1;
INSERT INTO orders (user_id, table_id, order_type, pickup_time, status, notes)
SELECT NULL, NULL, 'takeaway', '2026-12-15 20:00:00', 'ready', 'Guest pickup order #G-101'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE notes = 'Guest pickup order #G-101');
INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, item_note)
SELECT o.id, m.id, 1, m.price, 'Medium well'
FROM orders o JOIN menu_items m ON m.name = 'Grilled Chicken Steak'
WHERE o.notes = 'Less spicy on karahi'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.menu_item_id = m.id) LIMIT 1;
INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, item_note)
SELECT o.id, m.id, 2, m.price, NULL
FROM orders o JOIN menu_items m ON m.name = 'Mint Lemonade'
WHERE o.notes = 'Less spicy on karahi'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.menu_item_id = m.id) LIMIT 1;
INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, item_note)
SELECT o.id, m.id, 2, m.price, 'No onions'
FROM orders o JOIN menu_items m ON m.name = 'Beef Smash Burger'
WHERE o.notes = 'Include extra napkins and cutlery'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.menu_item_id = m.id) LIMIT 1;
INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, item_note)
SELECT o.id, m.id, 1, m.price, NULL
FROM orders o JOIN menu_items m ON m.name = 'Warm Chocolate Brownie'
WHERE o.notes = 'Guest pickup order #G-101'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.menu_item_id = m.id) LIMIT 1;
INSERT INTO bills (order_id, subtotal, tax_percent, tax_amount, discount, total, status, generated_by, paid_at)
SELECT o.id, 2290.00, 10.00, 229.00, 0.00, 2519.00, 'unpaid', u.id, NULL
FROM orders o CROSS JOIN users u
WHERE o.notes = 'Less spicy on karahi' AND u.email = 'waiter@restaurant.test'
  AND NOT EXISTS (SELECT 1 FROM bills b WHERE b.order_id = o.id) LIMIT 1;
INSERT INTO bills (order_id, subtotal, tax_percent, tax_amount, discount, total, status, generated_by, paid_at)
SELECT o.id, 2580.00, 10.00, 258.00, 100.00, 2738.00, 'paid', u.id, '2026-12-15 19:25:00'
FROM orders o CROSS JOIN users u
WHERE o.notes = 'Include extra napkins and cutlery' AND u.email = 'admin@restaurant.test'
  AND NOT EXISTS (SELECT 1 FROM bills b WHERE b.order_id = o.id) LIMIT 1;

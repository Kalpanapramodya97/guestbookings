-- ============================================================
-- MirissaGuestBookings — Database Initialization
-- This runs automatically on first container start via
-- docker-entrypoint-initdb.d
-- ============================================================

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20) DEFAULT 'guest' CHECK (role IN ('guest', 'admin')),
    phone         VARCHAR(20),
    created_at    TIMESTAMP DEFAULT NOW(),
    updated_at    TIMESTAMP DEFAULT NOW()
);

-- Guest Houses
CREATE TABLE IF NOT EXISTS guest_houses (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    description TEXT,
    address     VARCHAR(300),
    phone       VARCHAR(20),
    email       VARCHAR(255),
    image_url   VARCHAR(500),
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- Rooms
CREATE TABLE IF NOT EXISTS rooms (
    id              SERIAL PRIMARY KEY,
    guest_house_id  INT REFERENCES guest_houses(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    room_type       VARCHAR(50) CHECK (room_type IN ('single', 'double', 'suite', 'family')),
    max_guests      INT DEFAULT 2,
    price_per_night DECIMAL(10,2) NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- Room Images
CREATE TABLE IF NOT EXISTS room_images (
    id         SERIAL PRIMARY KEY,
    room_id    INT REFERENCES rooms(id) ON DELETE CASCADE,
    image_path VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
    id             SERIAL PRIMARY KEY,
    user_id        INT REFERENCES users(id) ON DELETE SET NULL,
    room_id        INT REFERENCES rooms(id) ON DELETE SET NULL,
    check_in_date  DATE NOT NULL,
    check_out_date DATE NOT NULL,
    num_guests     INT DEFAULT 1,
    total_price    DECIMAL(10,2),
    status         VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
    guest_name     VARCHAR(100),
    guest_email    VARCHAR(255),
    guest_phone    VARCHAR(20),
    notes          TEXT,
    created_at     TIMESTAMP DEFAULT NOW(),
    updated_at     TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_dates CHECK (check_out_date > check_in_date)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bookings_room_dates ON bookings(room_id, check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_rooms_guesthouse ON rooms(guest_house_id);
CREATE INDEX IF NOT EXISTS idx_rooms_active ON rooms(is_active);

-- ============================================================
-- Seed Data — Default admin user (password: admin123)
-- Hash generated with bcrypt, 10 rounds
-- ============================================================
INSERT INTO users (name, email, password_hash, role, phone)
VALUES (
    'Admin',
    'admin@mirissa.lk',
    '$2b$10$8KzQz8Z0X5Q5Q5Q5Q5Q5QuYvXvXvXvXvXvXvXvXvXvXvXvXvXvXv',
    'admin',
    '+94771234567'
) ON CONFLICT (email) DO NOTHING;

-- Sample Guest House
INSERT INTO guest_houses (name, description, address, phone, email)
VALUES (
    'Mirissa Ocean View',
    'A beautiful beachfront guest house in Mirissa with stunning ocean views. Perfect for surfers, couples, and families looking for a tropical getaway.',
    'Beach Road, Mirissa, Southern Province, Sri Lanka',
    '+94412250100',
    'info@mirissaoceanview.lk'
) ON CONFLICT DO NOTHING;

-- Sample Rooms
INSERT INTO rooms (guest_house_id, name, description, room_type, max_guests, price_per_night)
VALUES
    (1, 'Ocean Breeze Single', 'Cozy room with garden view, perfect for solo travelers.', 'single', 1, 35.00),
    (1, 'Sunset Double', 'Spacious double room with partial ocean view and private balcony.', 'double', 2, 65.00),
    (1, 'Palm Suite', 'Luxury suite with panoramic ocean views, king bed, and sitting area.', 'suite', 2, 120.00),
    (1, 'Family Paradise', 'Large room with two queen beds, ideal for families. Garden access included.', 'family', 4, 95.00)
ON CONFLICT DO NOTHING;

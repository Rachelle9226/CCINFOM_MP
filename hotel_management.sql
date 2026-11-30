DROP DATABASE IF EXISTS hotel_management;
CREATE DATABASE hotel_management;
USE hotel_management;

-- ---------------------------------------------------------------------
-- Room Inventory
-- room_num is typed in by the user (not auto-numbered).
-- room_status is free text; the code itself uses 'Available' and
-- 'Occupied' (booking a room sets it to 'Occupied').
-- ---------------------------------------------------------------------
CREATE TABLE room_inventory (
    room_num INT NOT NULL,
    room_type VARCHAR(45) NOT NULL,
    max_capacity  INT NOT NULL,
    base_rate DECIMAL(12,2) NOT NULL,
    room_status VARCHAR(45) NOT NULL DEFAULT 'Available',
    PRIMARY KEY (room_num),
    CONSTRAINT chk_room_num CHECK (room_num > 0),
    CONSTRAINT chk_max_capacity CHECK (max_capacity > 0),
    CONSTRAINT chk_base_rate CHECK (base_rate >= 0)
);

-- ---------------------------------------------------------------------
-- Guest details (used by Member 3's bookings).
-- The app looks guests up by email, so email is unique.
-- ---------------------------------------------------------------------
CREATE TABLE guest_profile (
    guest_id INT NOT NULL AUTO_INCREMENT,
    first_name VARCHAR(45) NOT NULL,
    last_name VARCHAR(45) NOT NULL,
    contact_num VARCHAR(45) NOT NULL,
    email VARCHAR(254) NOT NULL,
    nationality VARCHAR(10) NOT NULL,
    PRIMARY KEY (guest_id),
    UNIQUE KEY uq_guest_email (email),
    CONSTRAINT chk_nationality CHECK (nationality IN ('Local', 'Foreign'))
);

-- ---------------------------------------------------------------------
-- Member 3: Booking Records
-- ---------------------------------------------------------------------
CREATE TABLE booking_record (
    booking_code INT NOT NULL AUTO_INCREMENT,
    date_check_in DATE NOT NULL,
    date_check_out DATE NOT NULL,
    num_occupants INT NOT NULL,
    room_num INT NOT NULL,
    guest_id INT NOT NULL,
    PRIMARY KEY (booking_code),
    CONSTRAINT fk_booking_room FOREIGN KEY (room_num) REFERENCES room_inventory (room_num),
    CONSTRAINT fk_booking_guest FOREIGN KEY (guest_id) REFERENCES guest_profile (guest_id),
    CONSTRAINT chk_booking_dates CHECK (date_check_out > date_check_in),
    CONSTRAINT chk_booking_occupants CHECK (num_occupants > 0)
);

-- ---------------------------------------------------------------------
-- Member 2: Room Service Requests
-- Linked to a booking (the guest is found through the booking).
-- ---------------------------------------------------------------------
CREATE TABLE room_service (
    request_id INT NOT NULL AUTO_INCREMENT,
    booking_code INT NOT NULL,
    request_type VARCHAR(45) NOT NULL,
    request_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    request_status VARCHAR(10) NOT NULL,
    request_date DATETIME NOT NULL,
    PRIMARY KEY (request_id),
    CONSTRAINT fk_service_booking FOREIGN KEY (booking_code) REFERENCES booking_record (booking_code),
    CONSTRAINT chk_request_fee    CHECK (request_fee >= 0),
    CONSTRAINT chk_request_status CHECK (request_status IN ('Complete', 'Ongoing', 'Incomplete'))
);

-- ---------------------------------------------------------------------
-- Member 4: Guest Billing
-- One bill per booking. Amount due = room_charge + incidental_fees
-- (the code computes it in its queries). balance is calculated by
-- MySQL automatically, so the code never writes it.
-- ---------------------------------------------------------------------
CREATE TABLE guest_billing (
    billing_id INT NOT NULL AUTO_INCREMENT,
    booking_code INT NOT NULL,
    room_charge DECIMAL(12,2)  NOT NULL,
    incidental_fees  DECIMAL(12,2)  NOT NULL DEFAULT 0.00,
    amount_paid  DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_method  VARCHAR(45) NULL,
    billing_status  VARCHAR(45) NOT NULL,
    balance  DECIMAL(12,2)  GENERATED ALWAYS AS (room_charge + incidental_fees - amount_paid) STORED,
    date_issued  DATETIME NOT NULL,
    date_paid   DATETIME NULL,
    PRIMARY KEY (billing_id),
    UNIQUE KEY uq_billing_booking (booking_code),
    CONSTRAINT fk_billing_booking FOREIGN KEY (booking_code) REFERENCES booking_record (booking_code),
    CONSTRAINT chk_billing_amounts CHECK (room_charge >= 0 AND incidental_fees >= 0 AND amount_paid >= 0),
    CONSTRAINT chk_billing_status  CHECK (billing_status IN ('Paid', 'Partially Paid', 'Unpaid'))
);

-- =====================================================================
-- Sample data
-- =====================================================================

INSERT INTO room_inventory (room_num, room_type, max_capacity, base_rate, room_status) VALUES
    (101, 'Standard', 2, 2500.00, 'Available'),
    (102, 'Standard', 2, 2500.00, 'Available'),
    (103, 'Standard', 3, 2800.00, 'Available'),
    (201, 'Deluxe', 3, 4200.00, 'Occupied'),           -- booking 8 is staying now
    (202, 'Deluxe', 4, 4500.00, 'Available'),
    (203, 'Deluxe', 4, 4500.00, 'Under Maintenance'),
    (301, 'Suite', 4, 7500.00, 'Available'),
    (302, 'Suite', 6, 9000.00, 'Available');

INSERT INTO guest_profile (guest_id, first_name, last_name, contact_num, email, nationality) VALUES
    (1, 'Maria', 'Santos', '9171234567', 'maria.santos@example.com', 'Local'),
    (2, 'Jose',  'Reyes', '9181234567', 'jose.reyes@example.com', 'Local'),
    (3, 'Emily', 'Carter', '9191234567', 'emily.carter@example.com', 'Foreign'),
    (4, 'Kenji', 'Tanaka', '9201234567', 'kenji.tanaka@example.com', 'Foreign'),
    (5, 'Ana',   'Cruz', '9211234567', 'ana.cruz@example.com', 'Local'),
    (6, 'Lukas', 'Meyer', '9221234567', 'lukas.meyer@example.com', 'Foreign');

INSERT INTO booking_record (booking_code, date_check_in, date_check_out, num_occupants, room_num, guest_id) VALUES
    (1, '2026-01-10', '2026-01-13', 2, 101, 1),  
    (2, '2026-01-20', '2026-01-24', 3, 301, 3),  
    (3, '2026-02-14', '2026-02-16', 4, 202, 4),  
    (4, '2026-03-05', '2026-03-07', 1, 102, 2),   
    (5, '2026-03-18', '2026-03-21', 2, 201, 6),   
    (6, '2026-06-01', '2026-06-05', 5, 302, 3),  
    (7, '2026-08-09', '2026-08-11', 3, 103, 5),   
    (8, '2026-11-28', '2026-12-03', 2, 201, 4);   

INSERT INTO room_service (request_id, booking_code, request_type, request_fee, request_status, request_date) VALUES
    (1, 1, 'Housekeeping',  300.00, 'Complete', '2026-01-11 00:00:00'),
    (2, 2, 'Food', 850.00, 'Complete', '2026-01-21 00:00:00'),
    (3, 2, 'Laundry', 400.00, 'Complete', '2026-01-22 00:00:00'),
    (4, 3, 'Food', 1200.00, 'Complete', '2026-02-15 00:00:00'),
    (5, 5, 'Spa', 2500.00, 'Complete', '2026-03-19 00:00:00'),
    (6, 6, 'Food', 1500.00, 'Complete', '2026-06-02 00:00:00'),
    (7, 6, 'Laundry', 600.00, 'Complete', '2026-06-03 00:00:00'),
    (8, 8, 'Food', 950.00, 'Ongoing',  '2026-11-29 00:00:00');

-- incidental_fees = total of that booking's room service fees
INSERT INTO guest_billing (billing_id, booking_code, room_charge, incidental_fees, amount_paid, payment_method, billing_status, date_issued, date_paid) VALUES
    (1, 1,  7500.00,  300.00,  7800.00, 'Cash', 'Paid', '2026-01-13 00:00:00', '2026-01-13 00:00:00'),
    (2, 2, 30000.00, 1250.00, 31250.00, 'Credit Card',  'Paid', '2026-01-24 00:00:00', '2026-01-24 00:00:00'),
    (3, 3,  9000.00, 1200.00,  5000.00, 'GCash', 'Partially Paid', '2026-02-16 00:00:00', NULL),
    (4, 4,  5000.00, 0.00,  0.00, NULL,  'Unpaid', '2026-03-07 00:00:00', NULL),
    (5, 5, 12600.00, 2500.00, 15100.00, 'Credit Card', 'Paid', '2026-03-21 00:00:00', '2026-03-22 00:00:00'),
    (6, 6, 36000.00, 2100.00, 38100.00, 'Bank Transfer', 'Paid', '2026-06-05 00:00:00', '2026-06-05 00:00:00'),
    (7, 7,  5600.00, 0.00,  5600.00, 'Cash', 'Paid', '2026-08-11 00:00:00', '2026-08-11 00:00:00'),
    (8, 8, 21000.00,  950.00, 10000.00, 'Credit Card', 'Partially Paid', '2026-11-28 00:00:00', NULL);

-- Quick check: should list the 5 tables with 8, 6, 8, 8, 8 rows.
SELECT 'room_inventory' AS table_name, COUNT(*) AS row_count FROM room_inventory
UNION ALL SELECT 'guest_profile',  COUNT(*) FROM guest_profile
UNION ALL SELECT 'booking_record', COUNT(*) FROM booking_record
UNION ALL SELECT 'room_service',   COUNT(*) FROM room_service
UNION ALL SELECT 'guest_billing',  COUNT(*) FROM guest_billing;

const express = require('express');
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/bookings — List bookings (admin: all, guest: own)
router.get('/', authenticate, async (req, res, next) => {
  try {
    let query, params;

    if (req.user.role === 'admin') {
      query = `
        SELECT b.*, r.name as room_name, r.room_type, u.name as user_name, u.email as user_email
        FROM bookings b
        LEFT JOIN rooms r ON b.room_id = r.id
        LEFT JOIN users u ON b.user_id = u.id
        ORDER BY b.created_at DESC
      `;
      params = [];
    } else {
      query = `
        SELECT b.*, r.name as room_name, r.room_type
        FROM bookings b
        LEFT JOIN rooms r ON b.room_id = r.id
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC
      `;
      params = [req.user.id];
    }

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/:id — Get booking details
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT b.*, r.name as room_name, r.room_type, r.price_per_night,
              gh.name as guest_house_name
       FROM bookings b
       LEFT JOIN rooms r ON b.room_id = r.id
       LEFT JOIN guest_houses gh ON r.guest_house_id = gh.id
       WHERE b.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });

    const booking = result.rows[0];
    // Guests can only see their own bookings
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json(booking);
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings — Create a new booking
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { room_id, check_in_date, check_out_date, num_guests, guest_name, guest_email, guest_phone, notes } = req.body;

    if (!room_id || !check_in_date || !check_out_date) {
      return res.status(400).json({ error: 'room_id, check_in_date, and check_out_date are required.' });
    }

    // Validate dates
    const checkIn = new Date(check_in_date);
    const checkOut = new Date(check_out_date);
    if (checkOut <= checkIn) {
      return res.status(400).json({ error: 'Check-out must be after check-in.' });
    }

    // Check room exists
    const room = await db.query('SELECT * FROM rooms WHERE id = $1 AND is_active = true', [room_id]);
    if (room.rows.length === 0) return res.status(404).json({ error: 'Room not found or inactive.' });

    // Check for overlapping bookings
    const overlap = await db.query(
      `SELECT id FROM bookings
       WHERE room_id = $1
         AND status IN ('pending', 'confirmed')
         AND check_in_date < $3
         AND check_out_date > $2`,
      [room_id, check_in_date, check_out_date]
    );

    if (overlap.rows.length > 0) {
      return res.status(409).json({ error: 'Room is not available for the selected dates.' });
    }

    // Calculate total price
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const total_price = (nights * parseFloat(room.rows[0].price_per_night)).toFixed(2);

    const result = await db.query(
      `INSERT INTO bookings (user_id, room_id, check_in_date, check_out_date, num_guests,
       total_price, guest_name, guest_email, guest_phone, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [req.user.id, room_id, check_in_date, check_out_date, num_guests || 1,
       total_price, guest_name, guest_email, guest_phone, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/bookings/:id — Update booking status (admin)
router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const result = await db.query(
      `UPDATE bookings SET status = COALESCE($1, status), notes = COALESCE($2, notes),
       updated_at = NOW() WHERE id = $3 RETURNING *`,
      [status, notes, req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/bookings/:id — Cancel booking
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    // Guests can only cancel their own, admin can cancel any
    let query;
    if (req.user.role === 'admin') {
      query = await db.query(
        `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [req.params.id]
      );
    } else {
      query = await db.query(
        `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 AND user_id = $2 RETURNING *`,
        [req.params.id, req.user.id]
      );
    }

    if (query.rows.length === 0) return res.status(404).json({ error: 'Booking not found or access denied.' });
    res.json({ message: 'Booking cancelled.', booking: query.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

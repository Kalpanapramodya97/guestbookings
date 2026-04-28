const express = require('express');
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// GET /api/rooms — List rooms (optional filter: ?guestHouseId=X&type=double)
router.get('/', async (req, res, next) => {
  try {
    const { guestHouseId, type } = req.query;
    let query = `
      SELECT r.*, gh.name as guest_house_name,
        (SELECT image_path FROM room_images WHERE room_id = r.id AND is_primary = true LIMIT 1) as primary_image
      FROM rooms r
      JOIN guest_houses gh ON r.guest_house_id = gh.id
      WHERE r.is_active = true
    `;
    const params = [];

    if (guestHouseId) {
      params.push(guestHouseId);
      query += ` AND r.guest_house_id = $${params.length}`;
    }
    if (type) {
      params.push(type);
      query += ` AND r.room_type = $${params.length}`;
    }

    query += ' ORDER BY r.price_per_night ASC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/rooms/:id — Get room with images
router.get('/:id', async (req, res, next) => {
  try {
    const room = await db.query(
      `SELECT r.*, gh.name as guest_house_name
       FROM rooms r JOIN guest_houses gh ON r.guest_house_id = gh.id
       WHERE r.id = $1`,
      [req.params.id]
    );
    if (room.rows.length === 0) return res.status(404).json({ error: 'Room not found.' });

    const images = await db.query(
      'SELECT * FROM room_images WHERE room_id = $1 ORDER BY is_primary DESC',
      [req.params.id]
    );

    res.json({ ...room.rows[0], images: images.rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/rooms/:id/availability — Check availability for a room
router.get('/:id/availability', async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const targetYear = year || new Date().getFullYear();
    const targetMonth = month || new Date().getMonth() + 1;

    // Get all bookings for this room in the given month
    const bookings = await db.query(
      `SELECT check_in_date, check_out_date, status
       FROM bookings
       WHERE room_id = $1
         AND status IN ('pending', 'confirmed')
         AND check_in_date < ($2::date + INTERVAL '1 month')
         AND check_out_date > $2::date`,
      [req.params.id, `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`]
    );

    res.json({
      room_id: parseInt(req.params.id),
      month: parseInt(targetMonth),
      year: parseInt(targetYear),
      bookings: bookings.rows,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms — Create room (admin)
router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { guest_house_id, name, description, room_type, max_guests, price_per_night } = req.body;

    if (!guest_house_id || !name || !price_per_night) {
      return res.status(400).json({ error: 'guest_house_id, name, and price_per_night are required.' });
    }

    const result = await db.query(
      `INSERT INTO rooms (guest_house_id, name, description, room_type, max_guests, price_per_night)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [guest_house_id, name, description, room_type || 'double', max_guests || 2, price_per_night]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/rooms/:id — Update room (admin)
router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { name, description, room_type, max_guests, price_per_night, is_active } = req.body;
    const result = await db.query(
      `UPDATE rooms SET name=$1, description=$2, room_type=$3, max_guests=$4,
       price_per_night=$5, is_active=$6, updated_at=NOW() WHERE id=$7 RETURNING *`,
      [name, description, room_type, max_guests, price_per_night, is_active, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rooms/:id — Delete room (admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM rooms WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json({ message: 'Room deleted.', id: result.rows[0].id });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms/:id/images — Upload room images (admin)
router.post('/:id/images', authenticate, requireAdmin, upload.array('images', 5), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded.' });
    }

    const roomCheck = await db.query('SELECT id FROM rooms WHERE id = $1', [req.params.id]);
    if (roomCheck.rows.length === 0) return res.status(404).json({ error: 'Room not found.' });

    const images = [];
    for (let i = 0; i < req.files.length; i++) {
      const isPrimary = i === 0; // First image is primary
      const result = await db.query(
        `INSERT INTO room_images (room_id, image_path, is_primary)
         VALUES ($1, $2, $3) RETURNING *`,
        [req.params.id, `/uploads/${req.files[i].filename}`, isPrimary]
      );
      images.push(result.rows[0]);
    }

    res.status(201).json(images);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

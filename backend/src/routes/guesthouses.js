const express = require('express');
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/guesthouses — List all
router.get('/', async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT * FROM guest_houses ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/guesthouses/:id — Get one with rooms
router.get('/:id', async (req, res, next) => {
  try {
    const gh = await db.query('SELECT * FROM guest_houses WHERE id = $1', [req.params.id]);
    if (gh.rows.length === 0) {
      return res.status(404).json({ error: 'Guest house not found.' });
    }

    const rooms = await db.query(
      'SELECT * FROM rooms WHERE guest_house_id = $1 AND is_active = true ORDER BY price_per_night',
      [req.params.id]
    );

    res.json({ ...gh.rows[0], rooms: rooms.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/guesthouses — Create (admin)
router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { name, description, address, phone, email, image_url } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required.' });

    const result = await db.query(
      `INSERT INTO guest_houses (name, description, address, phone, email, image_url)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, description, address, phone, email, image_url]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/guesthouses/:id — Update (admin)
router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { name, description, address, phone, email, image_url } = req.body;
    const result = await db.query(
      `UPDATE guest_houses SET name=$1, description=$2, address=$3, phone=$4,
       email=$5, image_url=$6, updated_at=NOW() WHERE id=$7 RETURNING *`,
      [name, description, address, phone, email, image_url, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/guesthouses/:id — Delete (admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM guest_houses WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found.' });
    res.json({ message: 'Guest house deleted.', id: result.rows[0].id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT id, name_ar, name_en, slug, status, priority, image_url, image_alt_en, image_alt_ar, badge_en, badge_ar
      FROM categories
      WHERE status = 'ACTIVE'
      ORDER BY priority DESC, name_en ASC, id ASC
    `);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getDoctors, getDoctor, createDoctor, updateDoctor, deleteDoctor, updateSlots
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public routes
router.get('/', getDoctors);
router.get('/:id', getDoctor);

// Doctor routes
router.put('/slots/update', protect, authorize('doctor'), updateSlots);

// Admin only routes
router.post('/', protect, authorize('admin'), [
  body('name').trim().notEmpty().withMessage('Doctor name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('specialization').notEmpty().withMessage('Specialization is required')
], createDoctor);

router.put('/:id', protect, authorize('admin'), updateDoctor);
router.delete('/:id', protect, authorize('admin'), deleteDoctor);

module.exports = router;

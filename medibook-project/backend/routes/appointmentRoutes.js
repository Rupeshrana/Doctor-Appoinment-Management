const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  bookAppointment, getMyAppointments, getDoctorAppointments,
  getAllAppointments, updateStatus, cancelAppointment, getStats
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Patient routes
router.post('/', protect, authorize('patient'), [
  body('doctorId').notEmpty().withMessage('Doctor ID is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('timeSlot').notEmpty().withMessage('Time slot is required')
], bookAppointment);

router.get('/my', protect, authorize('patient'), getMyAppointments);
router.delete('/:id', protect, authorize('patient'), cancelAppointment);

// Doctor routes
router.get('/doctor', protect, authorize('doctor'), getDoctorAppointments);
router.put('/:id/status', protect, authorize('doctor'), updateStatus);

// Admin routes
router.get('/all', protect, authorize('admin'), getAllAppointments);
router.get('/stats', protect, authorize('admin'), getStats);

module.exports = router;

const { validationResult } = require('express-validator');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { sendEmail } = require('../utils/emailSender');

// @desc   Book appointment
// @route  POST /api/appointments
// @access Patient
const bookAppointment = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { doctorId, date, timeSlot, symptoms } = req.body;

  try {
    // Check doctor exists
    const doctor = await Doctor.findById(doctorId).populate('userId', 'name email');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Check for conflicting appointment
    const conflict = await Appointment.findOne({
      doctorId,
      date: new Date(date),
      timeSlot,
      status: { $in: ['pending', 'confirmed'] }
    });
    if (conflict) {
      return res.status(400).json({ success: false, message: 'This time slot is already booked' });
    }

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      date: new Date(date),
      timeSlot,
      symptoms
    });

    const populated = await appointment.populate([
      { path: 'patientId', select: 'name email phone' },
      { path: 'doctorId', populate: { path: 'userId', select: 'name email' } }
    ]);

    // Send confirmation email
    try {
      await sendEmail({
        to: req.user.email,
        subject: 'Appointment Booked Successfully',
        html: `
          <h2>Appointment Confirmation</h2>
          <p>Hi ${req.user.name},</p>
          <p>Your appointment has been booked successfully.</p>
          <ul>
            <li><strong>Doctor:</strong> Dr. ${doctor.userId.name}</li>
            <li><strong>Specialization:</strong> ${doctor.specialization}</li>
            <li><strong>Date:</strong> ${new Date(date).toDateString()}</li>
            <li><strong>Time:</strong> ${timeSlot}</li>
            <li><strong>Status:</strong> Pending confirmation</li>
          </ul>
          <p>You will receive another email once the doctor confirms your appointment.</p>
        `
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError.message);
    }

    res.status(201).json({ success: true, message: 'Appointment booked successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get patient's own appointments
// @route  GET /api/appointments/my
// @access Patient
const getMyAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { patientId: req.user._id };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name email' } })
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Appointment.countDocuments(query);

    res.json({ success: true, data: { appointments, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get doctor's appointments
// @route  GET /api/appointments/doctor
// @access Doctor
const getDoctorAppointments = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const query = { doctorId: doctor._id };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone')
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Appointment.countDocuments(query);

    res.json({ success: true, data: { appointments, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get all appointments (admin)
// @route  GET /api/appointments/all
// @access Admin
const getAllAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email')
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Appointment.countDocuments(query);

    res.json({ success: true, data: { appointments, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update appointment status (doctor confirms/cancels)
// @route  PUT /api/appointments/:id/status
// @access Doctor
const updateStatus = async (req, res) => {
  const { status, notes } = req.body;
  const validStatuses = ['confirmed', 'cancelled', 'completed'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }

  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId', 'name email')
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } });

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.doctorId._id.toString() !== doctor._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not your appointment' });
    }

    appointment.status = status;
    if (notes) appointment.notes = notes;
    await appointment.save();

    // Notify patient
    try {
      await sendEmail({
        to: appointment.patientId.email,
        subject: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        html: `
          <h2>Appointment Update</h2>
          <p>Hi ${appointment.patientId.name},</p>
          <p>Your appointment with Dr. ${appointment.doctorId.userId.name} on 
          <strong>${new Date(appointment.date).toDateString()}</strong> at 
          <strong>${appointment.timeSlot}</strong> has been <strong>${status}</strong>.</p>
          ${notes ? `<p><strong>Doctor's note:</strong> ${notes}</p>` : ''}
        `
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError.message);
    }

    res.json({ success: true, message: `Appointment ${status}`, data: appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Cancel appointment (patient)
// @route  DELETE /api/appointments/:id
// @access Patient
const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (['completed', 'cancelled'].includes(appointment.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel a ${appointment.status} appointment` });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.json({ success: true, message: 'Appointment cancelled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Admin stats
// @route  GET /api/appointments/stats
// @access Admin
const getStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [totalAppointments, todayAppointments, pending, confirmed] = await Promise.all([
      Appointment.countDocuments(),
      Appointment.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
      Appointment.countDocuments({ status: 'pending' }),
      Appointment.countDocuments({ status: 'confirmed' })
    ]);

    res.json({
      success: true,
      data: { totalAppointments, todayAppointments, pending, confirmed }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  bookAppointment, getMyAppointments, getDoctorAppointments,
  getAllAppointments, updateStatus, cancelAppointment, getStats
};

const { validationResult } = require('express-validator');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// @desc   Get all doctors (with optional filters)
// @route  GET /api/doctors
// @access Public
const getDoctors = async (req, res) => {
  try {
    const { specialization, name, page = 1, limit = 10 } = req.query;
    const query = { isActive: true };

    if (specialization) {
      query.specialization = { $regex: specialization, $options: 'i' };
    }

    let doctors = await Doctor.find(query)
      .populate('userId', 'name email phone')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    // Filter by doctor name if provided
    if (name) {
      doctors = doctors.filter(d =>
        d.userId.name.toLowerCase().includes(name.toLowerCase())
      );
    }

    const total = await Doctor.countDocuments(query);

    res.json({
      success: true,
      data: { doctors, total, page: Number(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single doctor
// @route  GET /api/doctors/:id
// @access Public
const getDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('userId', 'name email phone');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    res.json({ success: true, data: doctor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create doctor (admin creates user + doctor profile)
// @route  POST /api/doctors
// @access Admin
const createDoctor = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { name, email, password, phone, specialization, qualifications, experience, bio, consultationFee, availableSlots } = req.body;

  try {
    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already in use' });
    }

    // Create user with doctor role
    const user = await User.create({ name, email, password: password || 'doctor123', phone, role: 'doctor' });

    // Create doctor profile
    const doctor = await Doctor.create({
      userId: user._id,
      specialization,
      qualifications,
      experience,
      bio,
      consultationFee,
      availableSlots: availableSlots || []
    });

    const populated = await doctor.populate('userId', 'name email phone');

    res.status(201).json({ success: true, message: 'Doctor created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update doctor
// @route  PUT /api/doctors/:id
// @access Admin
const updateDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('userId', 'name email phone');

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    res.json({ success: true, message: 'Doctor updated', data: doctor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete doctor
// @route  DELETE /api/doctors/:id
// @access Admin
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Deactivate the user account too
    await User.findByIdAndUpdate(doctor.userId, { role: 'patient' });
    await Doctor.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Doctor removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update doctor's own slots (doctor role)
// @route  PUT /api/doctors/slots/update
// @access Doctor
const updateSlots = async (req, res) => {
  try {
    const doctor = await Doctor.findOneAndUpdate(
      { userId: req.user._id },
      { availableSlots: req.body.availableSlots },
      { new: true }
    ).populate('userId', 'name email');

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    res.json({ success: true, message: 'Slots updated', data: doctor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDoctors, getDoctor, createDoctor, updateDoctor, deleteDoctor, updateSlots };

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const specializations = [
  'Cardiologist', 'Dermatologist', 'Neurologist', 'Orthopedic', 'General Physician'
];

const doctorData = [
  {
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@clinic.com',
    specialization: 'Cardiologist',
    qualifications: 'MBBS, MD Cardiology',
    experience: 12,
    bio: 'Specialist in heart diseases with 12 years of experience.',
    consultationFee: 800,
    availableSlots: [
      { day: 'Monday', startTime: '09:00', endTime: '17:00' },
      { day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
      { day: 'Friday', startTime: '09:00', endTime: '13:00' }
    ]
  },
  {
    name: 'Dr. Arjun Mehta',
    email: 'arjun.mehta@clinic.com',
    specialization: 'Neurologist',
    qualifications: 'MBBS, DM Neurology',
    experience: 8,
    bio: 'Expert in brain and nervous system disorders.',
    consultationFee: 1000,
    availableSlots: [
      { day: 'Tuesday', startTime: '10:00', endTime: '18:00' },
      { day: 'Thursday', startTime: '10:00', endTime: '18:00' },
      { day: 'Saturday', startTime: '09:00', endTime: '14:00' }
    ]
  },
  {
    name: 'Dr. Ananya Iyer',
    email: 'ananya.iyer@clinic.com',
    specialization: 'Dermatologist',
    qualifications: 'MBBS, MD Dermatology',
    experience: 6,
    bio: 'Skin, hair, and nail specialist with a gentle approach.',
    consultationFee: 600,
    availableSlots: [
      { day: 'Monday', startTime: '14:00', endTime: '20:00' },
      { day: 'Wednesday', startTime: '14:00', endTime: '20:00' },
      { day: 'Friday', startTime: '14:00', endTime: '20:00' }
    ]
  }
];

const seed = async () => {
  try {
    await connectDB();

    // Clear existing data
    await User.deleteMany({});
    await Doctor.deleteMany({});
    await Appointment.deleteMany({});
    console.log('Cleared existing data');

    // Create admin
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@clinic.com',
      password: 'admin123',
      role: 'admin'
    });
    console.log(`Admin created: admin@clinic.com / admin123`);

    // Create sample patient
    await User.create({
      name: 'Rahul Patient',
      email: 'patient@clinic.com',
      password: 'patient123',
      role: 'patient',
      phone: '9876543210'
    });
    console.log(`Patient created: patient@clinic.com / patient123`);

    // Create doctors
    for (const data of doctorData) {
      const { name, email, specialization, qualifications, experience, bio, consultationFee, availableSlots } = data;

      const user = await User.create({
        name,
        email,
        password: 'doctor123',
        role: 'doctor'
      });

      await Doctor.create({
        userId: user._id,
        specialization,
        qualifications,
        experience,
        bio,
        consultationFee,
        availableSlots
      });

      console.log(`Doctor created: ${email} / doctor123`);
    }

    console.log('\n✅ Seed complete!');
    console.log('─────────────────────────────');
    console.log('Admin:   admin@clinic.com   / admin123');
    console.log('Patient: patient@clinic.com / patient123');
    console.log('Doctors: [name]@clinic.com  / doctor123');
    console.log('─────────────────────────────');

    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

seed();

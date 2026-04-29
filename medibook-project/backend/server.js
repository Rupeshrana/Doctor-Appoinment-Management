require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const connectDB = require('./config/db');
const { sendEmail } = require('./utils/emailSender');
const Appointment = require('./models/Appointment');

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─── Cron Job: Send appointment reminders 24 hours ahead ───────────────────
cron.schedule('0 8 * * *', async () => {
  console.log('Running appointment reminder cron...');
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);

    const appointments = await Appointment.find({
      date: { $gte: tomorrow, $lt: dayAfter },
      status: 'confirmed',
      reminderSent: false
    })
      .populate('patientId', 'name email')
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } });

    for (const appt of appointments) {
      try {
        await sendEmail({
          to: appt.patientId.email,
          subject: 'Appointment Reminder — Tomorrow',
          html: `
            <h2>Appointment Reminder</h2>
            <p>Hi ${appt.patientId.name},</p>
            <p>This is a reminder that you have an appointment <strong>tomorrow</strong>.</p>
            <ul>
              <li><strong>Doctor:</strong> Dr. ${appt.doctorId.userId.name}</li>
              <li><strong>Date:</strong> ${new Date(appt.date).toDateString()}</li>
              <li><strong>Time:</strong> ${appt.timeSlot}</li>
            </ul>
            <p>Please arrive 10 minutes early. If you need to cancel, please do so through the app.</p>
          `
        });
        appt.reminderSent = true;
        await appt.save();
      } catch (e) {
        console.error(`Reminder failed for ${appt.patientId.email}:`, e.message);
      }
    }

    console.log(`Reminders sent for ${appointments.length} appointments`);
  } catch (error) {
    console.error('Cron job error:', error.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

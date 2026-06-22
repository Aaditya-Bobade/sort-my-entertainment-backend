import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  seatIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Seat'
  }],
  seatNumbers: [{ 
    type: String
  }],
  status: {
    type: String,
    enum: ['active', 'expired', 'converted'],
    default: 'active'
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 10 * 60 * 1000)
  }
}, { timestamps: true });

reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

reservationSchema.index({ userId: 1, status: 1 });

export const Reservation = mongoose.model('Reservation', reservationSchema);
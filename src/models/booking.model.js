import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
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
  reservationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reservation',
    required: true
  },
  seatIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Seat'
  }],
  seatNumbers: [{
    type: String
  }],
  totalSeats: {
    type: Number,
    required: true,
    min: 1
  },
  bookedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

bookingSchema.index({ userId: 1 });
bookingSchema.index({ userId: 1, eventId: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
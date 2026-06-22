import mongoose from "mongoose";
import { Booking } from "../models/booking.model.js";
import { Reservation } from "../models/reservation.model.js";
import { Seat } from "../models/seat.model.js";
import { releaseExpiredReservations } from "../utils/releaseExpired.js";

export const createBookingController = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { reservationId } = req.body;
    const userId = req.userId;

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: "reservationId is required",
      });
    }

    await releaseExpiredReservations();

    const reservation = await Reservation.findById(reservationId);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    if (reservation.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "This reservation belongs to another user",
      });
    }

    if (reservation.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Reservation is no longer active",
      });
    }

    if (reservation.expiresAt <= new Date()) {
      reservation.status = "expired";
      await reservation.save();
      await Seat.updateMany(
        { _id: { $in: reservation.seatIds }, status: "reserved" },
        { status: "available" },
      );
      return res.status(410).json({
        success: false,
        message: "Reservation has expired. Please reserve seats again",
      });
    }

    session.startTransaction();

    const updateResult = await Seat.updateMany(
      {
        _id: { $in: reservation.seatIds },
        status: "reserved",
      },
      { status: "booked" },
      { session },
    );

    if (updateResult.modifiedCount !== reservation.seatIds.length) {
      await session.abortTransaction();
      return res.status(409).json({
        success: false,
        message: "Unable to confirm booking — seats may have become unavailable",
      });
    }

    const [booking] = await Booking.create(
      [
        {
          userId,
          eventId: reservation.eventId,
          reservationId: reservation._id,
          seatIds: reservation.seatIds,
          seatNumbers: reservation.seatNumbers,
          totalSeats: reservation.seatNumbers.length,
        },
      ],
      { session },
    );

    reservation.status = "converted";
    await reservation.save({ session });

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Booking confirmed successfully",
      booking: {
        _id: booking._id,
        eventId: booking.eventId,
        seatNumbers: booking.seatNumbers,
        totalSeats: booking.totalSeats,
        bookedAt: booking.bookedAt,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Failed to create booking", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm booking",
    });
  } finally {
    session.endSession();
  }
};

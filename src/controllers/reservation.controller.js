import mongoose from "mongoose";
import { Event } from "../models/event.model.js";
import { Reservation } from "../models/reservation.model.js";
import { Seat } from "../models/seat.model.js";
import { releaseExpiredReservations } from "../utils/releaseExpired.js";

const RESERVATION_MINUTES = 10;

export const createReservationController = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { eventId, seatNumbers } = req.body;
    const userId = req.userId;

    if (!eventId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "eventId and at least one seatNumber are required",
      });
    }

    const uniqueSeatNumbers = [...new Set(seatNumbers.map(String))];

    const event = await Event.findById(eventId);
    if (!event) {
      session.endSession();
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    await releaseExpiredReservations(eventId);

    const existingActive = await Reservation.findOne({
      userId,
      eventId,
      status: "active",
      expiresAt: { $gt: new Date() },
    });

    if (existingActive) {
      session.endSession();
      return res.status(409).json({
        success: false,
        message: "You already have an active reservation for this event",
        reservation: existingActive,
      });
    }

    session.startTransaction();

    const seats = await Seat.find({
      eventId,
      seatNumber: { $in: uniqueSeatNumbers },
    }).session(session);

    if (seats.length !== uniqueSeatNumbers.length) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "One or more seats do not exist for this event",
      });
    }

    const unavailable = seats.filter((seat) => seat.status !== "available");
    if (unavailable.length > 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(409).json({
        success: false,
        message: "Some seats are no longer available",
        unavailableSeats: unavailable.map((seat) => seat.seatNumber),
      });
    }

    const updateResult = await Seat.updateMany(
      {
        eventId,
        seatNumber: { $in: uniqueSeatNumbers },
        status: "available",
      },
      { status: "reserved" },
      { session },
    );

    if (updateResult.modifiedCount !== uniqueSeatNumbers.length) {
      await session.abortTransaction();
      session.endSession();
      return res.status(409).json({
        success: false,
        message: "Some seats were taken while processing your request",
      });
    }

    const expiresAt = new Date(Date.now() + RESERVATION_MINUTES * 60 * 1000);

    const [reservation] = await Reservation.create(
      [
        {
          userId,
          eventId,
          seatIds: seats.map((seat) => seat._id),
          seatNumbers: uniqueSeatNumbers,
          expiresAt,
        },
      ],
      { session },
    );

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Seats reserved successfully",
      reservation: {
        _id: reservation._id,
        eventId: reservation.eventId,
        seatNumbers: reservation.seatNumbers,
        expiresAt: reservation.expiresAt,
        status: reservation.status,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Failed to create reservation", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reserve seats",
    });
  } finally {
    session.endSession();
  }
};

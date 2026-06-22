import { Reservation } from "../models/reservation.model.js";
import { Seat } from "../models/seat.model.js";

export const releaseExpiredReservations = async (eventId = null) => {
  const filter = {
    status: "active",
    expiresAt: { $lt: new Date() },
  };

  if (eventId) {
    filter.eventId = eventId;
  }

  const expired = await Reservation.find(filter);

  for (const reservation of expired) {
    await Seat.updateMany(
      { _id: { $in: reservation.seatIds }, status: "reserved" },
      { status: "available" },
    );
    reservation.status = "expired";
    await reservation.save();
  }

  return expired.length;
};

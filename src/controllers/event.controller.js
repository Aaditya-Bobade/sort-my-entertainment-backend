import { Event } from "../models/event.model.js";
import { Seat } from "../models/seat.model.js";
import { releaseExpiredReservations } from "../utils/releaseExpired.js";


export const getAllEventsController = async (req, res) => {
  try {
    const events = await Event.find().sort({ dateTime: 1});
    return res
      .status(200)
      .json({ success: true, events });
  } catch (error) {
    console.error("Failed to get all events", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to get all events!" });
  }
}

export const getEventByIdController = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res
        .status(404)
        .json({ success: false, message: "Event not found!" });
    }

    await releaseExpiredReservations(event._id);

    const seats = await Seat.find({ eventId: event._id }).sort({ seatNumber: 1});

    const availability = seats.reduce((acc, seat) => {
      acc[seat.status] = (acc[seat.status] || 0) + 1;
      return acc;
    }, { available: 0, reserved: 0, booked: 0 });

    return res
      .status(200)
      .json({ success: true, data: { event, seats, availability } });
  } catch (error) {
    console.error("Failed to get event by id", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to get event by id!" });
  }
}
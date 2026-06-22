import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import authRouter from "./routes/auth.route.js";
import eventRouter from "./routes/event.route.js";
import reservationRouter from "./routes/reservation.route.js";
import bookingRouter from "./routes/booking.route.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use("/api/auth", authRouter);
app.use("/api/events", eventRouter);
app.use("/api/reserve", reservationRouter);
app.use("/api/bookings", bookingRouter);

export default app;
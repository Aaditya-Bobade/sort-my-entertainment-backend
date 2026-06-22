import { Router } from "express";
import { createReservationController } from "../controllers/reservation.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createReservationController);

export default router;

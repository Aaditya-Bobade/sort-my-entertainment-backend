import { Router } from "express";
import { forgotPasswordController, loginController, logoutController, refreshTokenController, registerUserController, resetPasswordController, verifyEmailController } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", registerUserController);
router.post("/login", loginController);
router.post("/refresh", refreshTokenController);
router.post("/logout", logoutController);
router.get("/verify-email", verifyEmailController);
router.post("/forgot-password", forgotPasswordController);
router.post("/reset-password", resetPasswordController);

export default router;
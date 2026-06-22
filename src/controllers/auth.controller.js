import { User } from "../models/user.model.js";
import { checkHash, hashPassword } from "../utils/hashPassword.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  createAccessToken,
  createRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";
import {
  forgotPasswordSchema,
  loginUserSchema,
  registerUserSchema,
  resetPasswordSchema,
} from "../utils/userData.validate.js";
import jwt from "jsonwebtoken";

const getAppUrl = () => {
  return process.env.APP_URL || "http://localhost:5000";
};

export const registerUserController = async (req, res) => {
  try {
    console.log(req.body);
    const result = registerUserSchema.safeParse(req.body);
    console.log(result);

    if (!result.success) {
      return res
        .status(400)
        .json({ success: false, message: result.error.message });
    }

    const { email, password, userName } = result.data;
    const normalizeEmail = email.toLowerCase().trim();
    const isExists = await User.findOne({ email: normalizeEmail });
    if (isExists) {
      return res
        .status(409)
        .json({ success: false, message: "User Already Exists!" });
    }
    const hashedPass = await hashPassword(password);

    const newUser = await User.create({
      userName,
      email: normalizeEmail,
      hashedPass,
      isEmailVerified: false,
    });

    const verifyToken = createAccessToken(newUser.id);
    const verifyUrl = `${getAppUrl()}/api/auth/verify-email?token=${verifyToken}`;

    await sendEmail(
      normalizeEmail,
      "Verify Your Email",
      `<p>Please click the following link to verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    );

    return res.status(201).json({
      success: true,
      user: {
        userId: newUser.id,
        userName: newUser.userName,
        email: newUser.email,
        isEmailVerified: newUser.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Failed to register user", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to register User!" });
  }
};

export const verifyEmailController = async (req, res) => {
  try {
    const { token } = req.query;
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const userId = decoded.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found!" });
    }
    if (user.isEmailVerified) {
      return res
        .status(400)
        .json({ success: false, message: "Email already verified!" });
    }
    user.isEmailVerified = true;
    await user.save();
    return res.status(200).json({ success: true, message: "Email verified!" });
  } catch (error) {
    console.error("Failed to verify email", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to verify email!" });
  }
};

export const loginController = async (req, res) => {
  try {
    const result = await loginUserSchema.safeParse(req.body);
    if (!result.success) {
      return res
        .status(400)
        .json({ success: false, message: result.error.message });
    }

    const { email, password } = result.data;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found!" });
    }

    const ok = await checkHash(password, user.hashedPass);

    if (!ok) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials!" });
    }

    const accessToken = createAccessToken(user.id);
    const refreshToken = createRefreshToken(user.id);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      accessToken,
      user: {
        userId: user.id,
        userName: user.userName,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Failed to login user", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to login user!" });
  }
};

export const refreshTokenController = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized!" });
    }
    const decoded = verifyRefreshToken(token);

    if (!decoded) {
      return res.status(401).json({ success: false, message: "Unauthorized!" });
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found!" });
    }

    const accessToken = createAccessToken(user.id);
    const refreshToken = createRefreshToken(user.id);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      accessToken,
      user: {
        userId: user.id,
        userName: user.userName,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Failed to refresh token", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to refresh token!" });
  }
};

export const logoutController = async (req, res) => {
  try {
    res.clearCookie("refreshToken");

    return res
      .status(200)
      .json({ success: true, message: "Logout successful!" });
  } catch (error) {
    console.error("Failed to logout user", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to logout user!" });
  }
};

export const forgotPasswordController = async (req, res) => {
  try {
    const result = await forgotPasswordSchema.safeParse(req.body);

    if (!result.success) {
      return res
        .status(400)
        .json({ success: false, message: result.error.message });
    }

    const { email } = result.data;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found!" });
    }

    const rawToken = crypto.randomBytes(20).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    const resetUrl = `${getAppUrl()}/api/auth/reset-password?token=${rawToken}`;
    await sendEmail(
      user.email,
      "Password Reset",
      `<p>Click the link below to reset your password:</p><a href="${resetUrl}">${resetUrl}</a>`,
    );

    return res
      .status(200)
      .json({
        success: true,
        message:
          "If an account with this email exists, we will send you a reset link",
      });
  } catch (error) {
    console.error("Failed to forgot password", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to forgot password!" });
  }
};

export const resetPasswordController = async(req, res) => {
  try {
    const result = await resetPasswordSchema.safeParse(req.body);

    if (!result.success) {
      return res
        .status(400)
        .json({ success: false, message: result.error.message });
    }

    const { token, password } = result.data;
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired token" });
    }

    user.hashedPass = await hashPassword(password);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res
      .status(200)
      .json({ success: true, message: "Password reset successful!" });
    
  } catch (error) {
    console.error("Failed to reset password", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to reset password!" });
  }
}
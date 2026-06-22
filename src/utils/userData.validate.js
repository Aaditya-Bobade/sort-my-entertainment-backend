import {z} from "zod";
export const registerUserSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  userName: z.string().min(3),
});

export const loginUserSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const forgotPasswordSchema = z.object({
  email: z.email(),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(6),
})
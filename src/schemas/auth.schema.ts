import { z } from 'zod';

export const registerSchema = z.object({
    email: z.string({ message: "Email is required" }).email("Invalid email address"),
    password: z.string({ message: "Password is required" }).min(6, "Password must be at least 6 characters long"),
});

export const loginSchema = z.object({
    email: z.string({ message: "Email is required" }).email("Invalid email address"),
    password: z.string({ message: "Password is required" }).min(1, "Password is required"),
});

export const googleCallbackSchema = z.object({
    code: z.string({ message: "Authorization code is required" }).min(1, "Authorization code cannot be empty"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type GoogleCallbackInput = z.infer<typeof googleCallbackSchema>;

import { Router } from "express";
import {
  register,
  login,
  getProfile,
  updateProfile,
  updatePassword,
} from "../controllers/authController";
import { authenticateToken } from "../middleware/auth";

const router = Router();

/**
 * @route   POST /auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { email: string, password: string, name?: string }
 */
router.post("/register", register);

/**
 * @route   POST /auth/login
 * @desc    Log a user in
 * @access  Public
 * @body    { email: string, password: string }
 */
router.post("/login", login);

/**
 * @route   GET /auth/profile
 * @desc    Get the profile of the logged-in user
 * @access  Private (requires a valid JWT)
 * @header  Authorization: Bearer <token>
 */
router.get("/profile", authenticateToken, getProfile);

/**
 * @route   PUT /auth/profile
 * @desc    Update the profile of the logged-in user
 * @access  Private (requires a valid JWT)
 * @header  Authorization: Bearer <token>
 * @body    { name?: string, email?: string }
 */
router.put("/profile", authenticateToken, updateProfile);

/**
 * @route   PUT /auth/password
 * @desc    Update the password of the logged-in user
 * @access  Private (requires a valid JWT)
 * @header  Authorization: Bearer <token>
 * @body    { currentPassword: string, newPassword: string }
 */
router.put("/password", authenticateToken, updatePassword);

export default router;

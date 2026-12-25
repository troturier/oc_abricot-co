import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import {
  RegisterRequest,
  LoginRequest,
  UpdateProfileRequest,
  UpdatePasswordRequest,
  AuthRequest,
} from "../types";
import {
  validateRegisterData,
  validateLoginData,
  validateUpdateProfileData,
  validateUpdatePasswordData,
} from "../utils/validation";
import { generateToken } from "../utils/jwt";
import {
  sendSuccess,
  sendError,
  sendValidationError,
  sendServerError,
} from "../utils/response";

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 description: Password (at least 8 characters, with an uppercase letter, a lowercase letter, a digit and a special character among @$!%*?&)
 *                 example: "Password123!"
 *               name:
 *                 type: string
 *                 description: User name
 *                 example: "John Doe"
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         token:
 *                           type: string
 *                           description: JWT authentication token
 *       400:
 *         description: Invalid data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Email already in use
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name }: RegisterRequest = req.body;

    // Validate the data
    const validationErrors = validateRegisterData({ email, password, name });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données d'inscription invalides",
        validationErrors
      );
      return;
    }

    // Check whether the user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      sendError(
        res,
        "Un utilisateur avec cet email existe déjà",
        "EMAIL_ALREADY_EXISTS",
        409
      );
      return;
    }

    // Hash the password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create the new user
    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        name: name?.trim() || null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });

    // Generate the JWT
    const token = generateToken(newUser.id, newUser.email);

    // Send the response
    sendSuccess(
      res,
      "Utilisateur créé avec succès",
      {
        user: newUser,
        token,
      },
      201
    );
  } catch (error) {
    console.error("Registration failed:", error);
    sendServerError(res, "Erreur lors de l'inscription");
  }
};

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log a user in
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 description: Password
 *                 example: "Password123!"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         token:
 *                           type: string
 *                           description: JWT authentication token
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginRequest = req.body;

    // Validate the data
    const validationErrors = validateLoginData({ email, password });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de connexion invalides",
        validationErrors
      );
      return;
    }

    // Find the user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      sendError(
        res,
        "Email ou mot de passe incorrect",
        "INVALID_CREDENTIALS",
        401
      );
      return;
    }

    // Check the password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      sendError(
        res,
        "Email ou mot de passe incorrect",
        "INVALID_CREDENTIALS",
        401
      );
      return;
    }

    // Generate the JWT
    const token = generateToken(user.id, user.email);

    // Prepare the user data for the response
    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    };

    // Send the response
    sendSuccess(res, "Connexion réussie", {
      user: userData,
      token,
    });
  } catch (error) {
    console.error("Login failed:", error);
    sendServerError(res, "Erreur lors de la connexion");
  }
};

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Get the profile of the logged-in user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // The user was already set by the authentication middleware
    const user = (req as AuthRequest).user;

    if (!user) {
      sendError(res, "Utilisateur non trouvé", "USER_NOT_FOUND", 404);
      return;
    }

    sendSuccess(res, "Profil récupéré avec succès", { user });
  } catch (error) {
    console.error("Failed to get the profile:", error);
    sendServerError(res, "Erreur lors de la récupération du profil");
  }
};

/**
 * Update the profile of the logged-in user
 * PUT /auth/profile
 */
export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, email }: UpdateProfileRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateUpdateProfileData({ name, email });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de mise à jour invalides",
        validationErrors
      );
      return;
    }

    // Check whether another user already has this email
    if (email && email.toLowerCase() !== authReq.user.email.toLowerCase()) {
      const existingUser = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (existingUser) {
        sendError(
          res,
          "Un utilisateur avec cet email existe déjà",
          "EMAIL_ALREADY_EXISTS",
          409
        );
        return;
      }
    }

    // Prepare the update data
    const updateData: Prisma.UserUpdateInput = {};
    if (name !== undefined) {
      updateData.name = name.trim() || null;
    }
    if (email !== undefined) {
      updateData.email = email.toLowerCase();
    }

    // Update the user
    const updatedUser = await prisma.user.update({
      where: { id: authReq.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    sendSuccess(res, "Profil mis à jour avec succès", { user: updatedUser });
  } catch (error) {
    console.error("Failed to update the profile:", error);
    sendServerError(res, "Erreur lors de la mise à jour du profil");
  }
};

/**
 * Update the password of the logged-in user
 * PUT /auth/password
 */
export const updatePassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { currentPassword, newPassword }: UpdatePasswordRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateUpdatePasswordData({
      currentPassword,
      newPassword,
    });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de mise à jour du mot de passe invalides",
        validationErrors
      );
      return;
    }

    // Get the user with their current password
    const user = await prisma.user.findUnique({
      where: { id: authReq.user.id },
    });

    if (!user) {
      sendError(res, "Utilisateur non trouvé", "USER_NOT_FOUND", 404);
      return;
    }

    // Check the current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isCurrentPasswordValid) {
      sendError(
        res,
        "Mot de passe actuel incorrect",
        "INVALID_CURRENT_PASSWORD",
        401
      );
      return;
    }

    // Hash the new password
    const saltRounds = 12;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update the password
    await prisma.user.update({
      where: { id: authReq.user.id },
      data: { password: hashedNewPassword },
    });

    sendSuccess(res, "Mot de passe mis à jour avec succès");
  } catch (error) {
    console.error("Failed to update the password:", error);
    sendServerError(res, "Erreur lors de la mise à jour du mot de passe");
  }
};

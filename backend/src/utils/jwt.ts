import jwt, { SignOptions } from "jsonwebtoken";
import { JwtPayload } from "../types";

/**
 * Generates a JWT for a user
 * @param userId - The user ID
 * @param email - The user email
 * @returns The generated JWT
 */
export const generateToken = (userId: string, email: string): string => {
  const payload: JwtPayload = {
    userId,
    email,
  };

  const secret = process.env.JWT_SECRET;
  const expiresIn = (process.env.JWT_EXPIRES_IN ||
    "7d") as SignOptions["expiresIn"];

  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verifies and decodes a JWT
 * @param token - The JWT to verify
 * @returns The decoded token payload
 */
export const verifyToken = (token: string): JwtPayload => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error("Token expiré");
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error("Token invalide");
    } else {
      throw new Error("Erreur de vérification du token");
    }
  }
};

/**
 * Extracts the token from the Authorization header
 * @param authHeader - The Authorization header
 * @returns The extracted token, or null
 */
export const extractTokenFromHeader = (
  authHeader: string | undefined
): string | null => {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return null;
  }

  return parts[1];
};

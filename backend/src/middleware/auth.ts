import { Response, NextFunction } from "express";
import { AuthRequest, JwtPayload } from "../types";
import { verifyToken, extractTokenFromHeader } from "../utils/jwt";
import { sendAuthError, sendServerError } from "../utils/response";
import prisma from "../lib/prisma";

/**
 * Authentication middleware that verifies the JWT
 * Adds the user information to req.user when the authentication succeeds
 */
export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract the token from the Authorization header
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      sendAuthError(res, "Token d'authentification manquant");
      return;
    }

    // Verify and decode the token
    let decoded: JwtPayload;
    try {
      decoded = verifyToken(token);
    } catch (error) {
      sendAuthError(
        res,
        error instanceof Error ? error.message : "Token invalide"
      );
      return;
    }

    // Get the user from the database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    if (!user) {
      sendAuthError(res, "Utilisateur non trouvé");
      return;
    }

    // Add the user information to the request
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name || undefined,
    };
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    // Not a 401: the token may be valid, and the cause must not leak to the client.
    sendServerError(res);
  }
};

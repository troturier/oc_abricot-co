import { Response } from "express";
import { ApiResponse, ValidationError } from "../types";

/**
 * Sends a success response
 * @param res - The Express Response object
 * @param message - The success message
 * @param data - The data to send
 * @param statusCode - The HTTP status code (default: 200)
 */
export const sendSuccess = <T>(
  res: Response,
  message: string,
  data?: T,
  statusCode: number = 200
): void => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };

  res.status(statusCode).json(response);
};

/**
 * Sends an error response
 * @param res - The Express Response object
 * @param message - The error message
 * @param error - The error detail
 * @param statusCode - The HTTP status code (default: 400)
 */
export const sendError = (
  res: Response,
  message: string,
  error?: string,
  statusCode: number = 400
): void => {
  const response: ApiResponse = {
    success: false,
    message,
    error,
  };

  res.status(statusCode).json(response);
};

/**
 * Sends a validation error response
 * @param res - The Express Response object
 * @param message - The error message
 * @param errors - The validation errors
 */
export const sendValidationError = (
  res: Response,
  message: string,
  errors: ValidationError[]
): void => {
  const response: ApiResponse = {
    success: false,
    message,
    error: "Validation failed",
    data: { errors },
  };

  res.status(400).json(response);
};

/**
 * Sends an internal server error response
 * @param res - The Express Response object
 * @param message - The error message
 * @param error - The error detail
 */
export const sendServerError = (
  res: Response,
  message: string = "Erreur interne du serveur",
  error?: string
): void => {
  sendError(res, message, error, 500);
};

/**
 * Sends an authentication error response
 * @param res - The Express Response object
 * @param message - The error message
 */
export const sendAuthError = (
  res: Response,
  message: string = "Non autorisé"
): void => {
  sendError(res, message, "Authentication failed", 401);
};

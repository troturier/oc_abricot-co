import { Request, Response } from "express";
import prisma from "../lib/prisma";
import {
  CreateCommentRequest,
  UpdateCommentRequest,
  AuthRequest,
} from "../types";
import {
  validateCreateCommentData,
  validateUpdateCommentData,
} from "../utils/validation";
import { hasProjectAccess, canModifyTasks } from "../utils/permissions";
import {
  sendSuccess,
  sendError,
  sendValidationError,
  sendServerError,
} from "../utils/response";

/**
 * Create a new comment on a task
 * POST /projects/:id/tasks/:taskId/comments
 */
export const createComment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId } = req.params;
    const { content }: CreateCommentRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateCreateCommentData({ content });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de création de commentaire invalides",
        validationErrors
      );
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, projectId);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    // Check that the task exists and belongs to the project
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!task) {
      sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
      return;
    }

    // Create the comment
    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        taskId,
        authorId: authReq.user.id,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    sendSuccess(res, "Commentaire créé avec succès", { comment }, 201);
  } catch (error) {
    console.error("Failed to create the comment:", error);
    sendServerError(res, "Erreur lors de la création du commentaire");
  }
};

/**
 * Get every comment of a task
 * GET /projects/:id/tasks/:taskId/comments
 */
export const getComments = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, projectId);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    // Check that the task exists and belongs to the project
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!task) {
      sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
      return;
    }

    // Get the comments
    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    sendSuccess(res, "Commentaires récupérés avec succès", { comments });
  } catch (error) {
    console.error("Failed to get the comments:", error);
    sendServerError(res, "Erreur lors de la récupération des commentaires");
  }
};

/**
 * Get a single comment
 * GET /projects/:id/tasks/:taskId/comments/:commentId
 */
export const getComment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId, commentId } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, projectId);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    // Get the comment
    const comment = await prisma.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!comment) {
      sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
      return;
    }

    sendSuccess(res, "Commentaire récupéré avec succès", { comment });
  } catch (error) {
    console.error("Failed to get the comment:", error);
    sendServerError(res, "Erreur lors de la récupération du commentaire");
  }
};

/**
 * Update a comment
 * PUT /projects/:id/tasks/:taskId/comments/:commentId
 */
export const updateComment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId, commentId } = req.params;
    const { content }: UpdateCommentRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateUpdateCommentData({ content });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de mise à jour invalides",
        validationErrors
      );
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, projectId);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    // Check that the comment exists and belongs to the user
    const existingComment = await prisma.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
    });

    if (!existingComment) {
      sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
      return;
    }

    // Check that the user is the author of the comment
    if (existingComment.authorId !== authReq.user.id) {
      sendError(
        res,
        "Vous ne pouvez modifier que vos propres commentaires",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Update the comment
    const updatedComment = await prisma.comment.update({
      where: { id: commentId },
      data: {
        content: content.trim(),
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    sendSuccess(res, "Commentaire mis à jour avec succès", {
      comment: updatedComment,
    });
  } catch (error) {
    console.error("Failed to update the comment:", error);
    sendServerError(res, "Erreur lors de la mise à jour du commentaire");
  }
};

/**
 * Delete a comment
 * DELETE /projects/:id/tasks/:taskId/comments/:commentId
 */
export const deleteComment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId, commentId } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, projectId);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    // Check that the comment exists
    const existingComment = await prisma.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
    });

    if (!existingComment) {
      sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
      return;
    }

    // Check that the user is the author of the comment or can moderate it
    const canModify = await canModifyTasks(authReq.user.id, projectId);
    if (existingComment.authorId !== authReq.user.id && !canModify) {
      sendError(
        res,
        "Vous ne pouvez supprimer que vos propres commentaires",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Delete the comment
    await prisma.comment.delete({
      where: { id: commentId },
    });

    sendSuccess(res, "Commentaire supprimé avec succès");
  } catch (error) {
    console.error("Failed to delete the comment:", error);
    sendServerError(res, "Erreur lors de la suppression du commentaire");
  }
};

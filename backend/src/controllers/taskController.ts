import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { CreateTaskRequest, UpdateTaskRequest, AuthRequest } from "../types";
import {
  validateCreateTaskData,
  validateUpdateTaskData,
} from "../utils/validation";
import {
  hasProjectAccess,
  canCreateTasks,
  canModifyTasks,
} from "../utils/permissions";
import {
  sendSuccess,
  sendError,
  sendValidationError,
  sendServerError,
} from "../utils/response";
import {
  validateProjectMembers,
  updateTaskAssignments,
  getTaskAssignments,
} from "../utils/taskAssignments";
import { getTaskComments } from "../utils/taskComments";

/**
 * Create a new task
 * POST /projects/:id/tasks
 */
export const createTask = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;

    if (!projectId || typeof projectId !== "string") {
      sendError(res, "ID de projet invalide", "INVALID_PROJECT_ID", 400);
      return;
    }
    const {
      title,
      description,
      priority,
      dueDate,
      assigneeIds,
    }: CreateTaskRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateCreateTaskData({
      title,
      description,
      priority,
      dueDate,
      assigneeIds,
    });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de création de tâche invalides",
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

    // Check that the project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      sendError(res, "Projet non trouvé", "PROJECT_NOT_FOUND", 404);
      return;
    }

    // Check the permission to create tasks
    const canCreate = await canCreateTasks(authReq.user.id, projectId);
    if (!canCreate) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour créer des tâches dans ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Check that every assigned user is a member of the project
    if (assigneeIds && assigneeIds.length > 0) {
      const areValidMembers = await validateProjectMembers(
        projectId,
        assigneeIds
      );
      if (!areValidMembers) {
        sendError(
          res,
          "Certains utilisateurs assignés ne sont pas membres du projet",
          "INVALID_ASSIGNEES",
          400
        );
        return;
      }
    }

    // Create the task
    const taskData = {
      title: title.trim(),
      description: description?.trim() || null,
      priority: priority || "MEDIUM",
      dueDate: dueDate ? new Date(dueDate) : null,
      projectId,
      creatorId: authReq.user.id,
    };

    const task = await prisma.task.create({
      data: taskData,
    });

    // Add the assignments, if provided
    if (assigneeIds && assigneeIds.length > 0) {
      await updateTaskAssignments(task.id, assigneeIds);
    }

    // Get the full task with its relations
    const taskWithRelations = await prisma.task.findUnique({
      where: { id: task.id },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!taskWithRelations) {
      sendError(
        res,
        "Erreur lors de la récupération de la tâche créée",
        "TASK_NOT_FOUND",
        404
      );
      return;
    }

    // Add the assignments and comments
    const assignees = await getTaskAssignments(task.id);
    const comments = await getTaskComments(task.id);

    const taskResponse = {
      ...taskWithRelations,
      assignees,
      comments,
    };

    sendSuccess(res, "Tâche créée avec succès", { task: taskResponse }, 201);
  } catch (error) {
    console.error("Failed to create the task:", error);
    sendServerError(res, "Erreur lors de la création de la tâche");
  }
};

/**
 * @swagger
 * /projects/{id}/tasks:
 *   get:
 *     summary: Get every task of a project
 *     description: Returns every task of a given project, including the creator details, the assignments and the comments
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *         example: "clm123abc456"
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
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
 *                         tasks:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Task'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Access denied - The user does not have access to this project
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const projectId = req.params.id;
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

    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    // Add the assignments and comments to each task
    const tasksWithAssignments = await Promise.all(
      tasks.map(async (task) => {
        const assignees = await getTaskAssignments(task.id);
        const comments = await getTaskComments(task.id);
        return {
          ...task,
          assignees,
          comments,
        };
      })
    );

    sendSuccess(res, "Tâches récupérées avec succès", {
      tasks: tasksWithAssignments,
    });
  } catch (error) {
    console.error("Failed to get the tasks:", error);
    sendServerError(res, "Erreur lors de la récupération des tâches");
  }
};

/**
 * Get a single task
 * GET /projects/:id/tasks/:taskId
 */
export const getTask = async (req: Request, res: Response): Promise<void> => {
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

    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!task) {
      sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
      return;
    }

    // Add the assignments and comments
    const assignees = await getTaskAssignments(task.id);
    const comments = await getTaskComments(task.id);

    const taskWithAssignments = {
      ...task,
      assignees,
      comments,
    };

    sendSuccess(res, "Tâche récupérée avec succès", {
      task: taskWithAssignments,
    });
  } catch (error) {
    console.error("Failed to get the task:", error);
    sendServerError(res, "Erreur lors de la récupération de la tâche");
  }
};

/**
 * Update a task
 * PUT /projects/:id/tasks/:taskId
 */
export const updateTask = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const projectId = req.params.id;
    const { taskId } = req.params;
    const {
      title,
      description,
      status,
      priority,
      dueDate,
      assigneeIds,
    }: UpdateTaskRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateUpdateTaskData({
      title,
      description,
      status,
      priority,
      dueDate,
      assigneeIds,
    });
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

    // Check the permission to edit tasks
    const canModify = await canModifyTasks(authReq.user.id, projectId);
    if (!canModify) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour modifier des tâches dans ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Check that the task exists
    const existingTask = await prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!existingTask) {
      sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
      return;
    }

    // Check that every assigned user is a member of the project
    if (assigneeIds && assigneeIds.length > 0) {
      const areValidMembers = await validateProjectMembers(
        projectId,
        assigneeIds
      );
      if (!areValidMembers) {
        sendError(
          res,
          "Certains utilisateurs assignés ne sont pas membres du projet",
          "INVALID_ASSIGNEES",
          400
        );
        return;
      }
    }

    // Prepare the update data
    const updateData: Prisma.TaskUpdateInput = {};
    if (title !== undefined) {
      updateData.title = title.trim();
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }
    if (status !== undefined) {
      updateData.status = status;
    }
    if (priority !== undefined) {
      updateData.priority = priority;
    }
    if (dueDate !== undefined) {
      updateData.dueDate = dueDate ? new Date(dueDate) : null;
    }

    // Update the task
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Update the assignments, if provided
    if (assigneeIds !== undefined) {
      await updateTaskAssignments(taskId, assigneeIds);
    }

    // Get the task with its assignments and comments
    const assignees = await getTaskAssignments(taskId);
    const comments = await getTaskComments(taskId);
    const taskWithAssignments = {
      ...updatedTask,
      assignees,
      comments,
    };

    sendSuccess(res, "Tâche mise à jour avec succès", {
      task: taskWithAssignments,
    });
  } catch (error) {
    console.error("Failed to update the task:", error);
    sendServerError(res, "Erreur lors de la mise à jour de la tâche");
  }
};

/**
 * Delete a task
 * DELETE /projects/:id/tasks/:taskId
 */
export const deleteTask = async (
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

    // Check the permission to edit tasks
    const canModify = await canModifyTasks(authReq.user.id, projectId);
    if (!canModify) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour supprimer des tâches dans ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Check that the task exists
    const existingTask = await prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!existingTask) {
      sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
      return;
    }

    // Delete the task
    await prisma.task.delete({
      where: { id: taskId },
    });

    sendSuccess(res, "Tâche supprimée avec succès");
  } catch (error) {
    console.error("Failed to delete the task:", error);
    sendServerError(res, "Erreur lors de la suppression de la tâche");
  }
};

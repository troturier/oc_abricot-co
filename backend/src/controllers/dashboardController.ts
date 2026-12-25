import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { AuthRequest } from "../types";
import { accessibleProjectFilter } from "../utils/permissions";
import { sendSuccess, sendError, sendServerError } from "../utils/response";

/**
 * @swagger
 * /dashboard/assigned-tasks:
 *   get:
 *     summary: Get the tasks assigned to the logged-in user
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Assigned tasks retrieved successfully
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
 */
export const getAssignedTasks = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    const tasks = await prisma.task.findMany({
      where: {
        project: accessibleProjectFilter(authReq.user.id),
        assignees: {
          some: {
            userId: authReq.user.id,
          },
        },
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        assignees: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
      orderBy: [
        {
          priority: "asc", // Alphabetical (text column): HIGH, LOW, MEDIUM, URGENT
        },
        {
          dueDate: "asc",
        },
      ],
    });

    sendSuccess(res, "Tâches assignées récupérées", { tasks });
  } catch (error) {
    console.error(
      "Failed to get the assigned tasks:",
      error
    );
    sendServerError(res, "Erreur lors de la récupération des tâches assignées");
  }
};

/**
 * @swagger
 * /dashboard/projects-with-tasks:
 *   get:
 *     summary: Get the projects in which the user has assigned tasks
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Projects with tasks retrieved successfully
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
 *                         projects:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Project'
 *                               - type: object
 *                                 properties:
 *                                   tasks:
 *                                     type: array
 *                                     items:
 *                                       $ref: '#/components/schemas/Task'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProjectsWithTasks = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Get every project in which the user has assigned tasks
    const projects = await prisma.project.findMany({
      where: {
        ...accessibleProjectFilter(authReq.user.id),
        tasks: {
          some: {
            assignees: {
              some: {
                userId: authReq.user.id,
              },
            },
          },
        },
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tasks: {
          where: {
            assignees: {
              some: {
                userId: authReq.user.id,
              },
            },
          },
          include: {
            assignees: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
            comments: {
              include: {
                author: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
              orderBy: {
                createdAt: "desc",
              },
            },
          },
          orderBy: [
            {
              priority: "asc", // Alphabetical (text column): HIGH, LOW, MEDIUM, URGENT
            },
            {
              dueDate: "asc",
            },
          ],
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    sendSuccess(res, "Projets avec tâches récupérés", { projects });
  } catch (error) {
    console.error(
      "Failed to get the projects with tasks:",
      error
    );
    sendServerError(
      res,
      "Erreur lors de la récupération des projets avec tâches"
    );
  }
};

/**
 * Get the dashboard statistics
 * GET /dashboard/stats
 */
export const getDashboardStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Assigned task statistics
    const assignedTasksCount = await prisma.task.count({
      where: {
        project: accessibleProjectFilter(authReq.user.id),
        assignees: {
          some: {
            userId: authReq.user.id,
          },
        },
      },
    });

    const urgentTasksCount = await prisma.task.count({
      where: {
        project: accessibleProjectFilter(authReq.user.id),
        assignees: {
          some: {
            userId: authReq.user.id,
          },
        },
        priority: {
          in: ["URGENT", "HIGH"],
        },
      },
    });

    const overdueTasksCount = await prisma.task.count({
      where: {
        project: accessibleProjectFilter(authReq.user.id),
        assignees: {
          some: {
            userId: authReq.user.id,
          },
        },
        dueDate: {
          lt: new Date(),
        },
        status: {
          not: "DONE",
        },
      },
    });

    const tasksByStatus = await prisma.task.groupBy({
      by: ["status"],
      where: {
        project: accessibleProjectFilter(authReq.user.id),
        assignees: {
          some: {
            userId: authReq.user.id,
          },
        },
      },
      _count: {
        status: true,
      },
    });

    // Project statistics
    const projectsCount = await prisma.project.count({
      where: {
        ...accessibleProjectFilter(authReq.user.id),
        tasks: {
          some: {
            assignees: {
              some: {
                userId: authReq.user.id,
              },
            },
          },
        },
      },
    });

    const stats = {
      tasks: {
        total: assignedTasksCount,
        urgent: urgentTasksCount,
        overdue: overdueTasksCount,
        byStatus: tasksByStatus.reduce((acc, item) => {
          acc[item.status] = item._count.status;
          return acc;
        }, {} as Record<string, number>),
      },
      projects: {
        total: projectsCount,
      },
    };

    sendSuccess(res, "Statistiques du tableau de bord récupérées", { stats });
  } catch (error) {
    console.error("Failed to get the statistics:", error);
    sendServerError(res, "Erreur lors de la récupération des statistiques");
  }
};

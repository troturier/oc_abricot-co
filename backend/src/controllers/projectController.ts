import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import {
  CreateProjectRequest,
  UpdateProjectRequest,
  AddContributorRequest,
  AuthRequest,
} from "../types";
import {
  validateCreateProjectData,
  validateUpdateProjectData,
  validateAddContributorData,
} from "../utils/validation";
import {
  accessibleProjectFilter,
  hasProjectAccess,
  isProjectOwner,
  canModifyProject,
  canDeleteProject,
  getUserProjectRole,
} from "../utils/permissions";
import {
  sendSuccess,
  sendError,
  sendValidationError,
  sendServerError,
} from "../utils/response";

/**
 * @swagger
 * /projects:
 *   post:
 *     summary: Create a new project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Project name
 *                 example: "My project"
 *               description:
 *                 type: string
 *                 description: Project description
 *                 example: "Project description"
 *               contributors:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: email
 *                 description: List of the contributors' emails
 *                 example: ["user1@example.com", "user2@example.com"]
 *     responses:
 *       201:
 *         description: Project created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Project'
 *       400:
 *         description: Invalid data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const createProject = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, description, contributors }: CreateProjectRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateCreateProjectData({
      name,
      description,
      contributors,
    });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de création de projet invalides",
        validationErrors
      );
      return;
    }

    // Create the project
    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        ownerId: authReq.user.id,
      },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    // Add the contributors, if provided
    if (contributors && contributors.length > 0) {
      const contributorUsers = await prisma.user.findMany({
        where: {
          email: {
            in: contributors.map((email) => email.toLowerCase()),
          },
          // The owner already has every right on the project.
          id: { not: authReq.user.id },
        },
        select: {
          id: true,
          email: true,
        },
      });

      if (contributorUsers.length > 0) {
        // Create the members one by one to avoid duplicates
        for (const user of contributorUsers) {
          try {
            await prisma.projectMember.create({
              data: {
                userId: user.id,
                projectId: project.id,
                role: "CONTRIBUTOR",
              },
            });
          } catch (error) {
            // The project exists: one failed contributor must not fail the request.
            console.error("Failed to add a contributor:", error);
          }
        }
      }
    }

    // Get the project with its updated members
    const projectWithMembers = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    sendSuccess(
      res,
      "Projet créé avec succès",
      { project: projectWithMembers },
      201
    );
  } catch (error) {
    console.error("Failed to create the project:", error);
    sendServerError(res, "Erreur lors de la création du projet");
  }
};

/**
 * @swagger
 * /projects:
 *   get:
 *     summary: Get every project of the logged-in user
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Project list retrieved successfully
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
 *                             $ref: '#/components/schemas/Project'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProjects = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    const projects = await prisma.project.findMany({
      where: accessibleProjectFilter(authReq.user.id),
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    // Add the user role to each project
    const projectsWithRoles = await Promise.all(
      projects.map(async (project) => {
        const role = await getUserProjectRole(authReq.user!.id, project.id);
        return {
          ...project,
          userRole: role,
        };
      })
    );

    sendSuccess(res, "Projets récupérés avec succès", {
      projects: projectsWithRoles,
    });
  } catch (error) {
    console.error("Failed to get the projects:", error);
    sendServerError(res, "Erreur lors de la récupération des projets");
  }
};

/**
 * Get a single project
 * GET /projects/:id
 */
export const getProject = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the access to the project
    const hasAccess = await hasProjectAccess(authReq.user.id, id);
    if (!hasAccess) {
      sendError(res, "Accès refusé au projet", "FORBIDDEN", 403);
      return;
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        tasks: {
          include: {
            creator: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    if (!project) {
      sendError(res, "Projet non trouvé", "PROJECT_NOT_FOUND", 404);
      return;
    }

    // Add the user role
    const role = await getUserProjectRole(authReq.user.id, id);

    sendSuccess(res, "Projet récupéré avec succès", {
      project: { ...project, userRole: role },
    });
  } catch (error) {
    console.error("Failed to get the project:", error);
    sendServerError(res, "Erreur lors de la récupération du projet");
  }
};

/**
 * Update a project
 * PUT /projects/:id
 */
export const updateProject = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description }: UpdateProjectRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Validate the data
    const validationErrors = validateUpdateProjectData({ name, description });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données de mise à jour invalides",
        validationErrors
      );
      return;
    }

    // Check the permissions
    const canModify = await canModifyProject(authReq.user.id, id);
    if (!canModify) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour modifier ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Prepare the update data
    const updateData: Prisma.ProjectUpdateInput = {};
    if (name !== undefined) {
      updateData.name = name.trim();
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: updateData,
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    sendSuccess(res, "Projet mis à jour avec succès", {
      project: updatedProject,
    });
  } catch (error) {
    console.error("Failed to update the project:", error);
    sendServerError(res, "Erreur lors de la mise à jour du projet");
  }
};

/**
 * Delete a project
 * DELETE /projects/:id
 */
export const deleteProject = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the permissions
    const canDelete = await canDeleteProject(authReq.user.id, id);
    if (!canDelete) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour supprimer ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Delete the project (its relations are deleted by onDelete: Cascade)
    await prisma.project.delete({
      where: { id },
    });

    sendSuccess(res, "Projet supprimé avec succès");
  } catch (error) {
    console.error("Failed to delete the project:", error);
    sendServerError(res, "Erreur lors de la suppression du projet");
  }
};

/**
 * Add a contributor to a project
 * POST /projects/:id/contributors
 */
export const addContributor = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, role = "CONTRIBUTOR" }: AddContributorRequest = req.body;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the permissions
    const canModify = await canModifyProject(authReq.user.id, id);
    if (!canModify) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour modifier ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Validate the data
    const validationErrors = validateAddContributorData({ email, role });
    if (validationErrors.length > 0) {
      sendValidationError(
        res,
        "Données du contributeur invalides",
        validationErrors
      );
      return;
    }

    // Check that the user exists
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      sendError(res, "Utilisateur non trouvé", "USER_NOT_FOUND", 404);
      return;
    }

    // Check that the user is not already a member
    const isOwner = await isProjectOwner(user.id, id);
    const existingMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: user.id,
          projectId: id,
        },
      },
    });

    if (isOwner || existingMember) {
      sendError(
        res,
        "L'utilisateur est déjà membre de ce projet",
        "USER_ALREADY_MEMBER",
        409
      );
      return;
    }

    // Add the member
    await prisma.projectMember.create({
      data: {
        userId: user.id,
        projectId: id,
        role,
      },
    });

    sendSuccess(res, "Contributeur ajouté avec succès");
  } catch (error) {
    console.error("Failed to add the contributor:", error);
    sendServerError(res, "Erreur lors de l'ajout du contributeur");
  }
};

/**
 * Remove a contributor from a project
 * DELETE /projects/:id/contributors/:userId
 */
export const removeContributor = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id, userId } = req.params;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    // Check the permissions
    const canModify = await canModifyProject(authReq.user.id, id);
    if (!canModify) {
      sendError(
        res,
        "Vous n'avez pas les permissions pour modifier ce projet",
        "FORBIDDEN",
        403
      );
      return;
    }

    // Check that the owner is not removing themselves
    const isOwner = await isProjectOwner(authReq.user.id, id);
    if (isOwner && authReq.user.id === userId) {
      sendError(
        res,
        "Le propriétaire du projet ne peut pas se retirer",
        "CANNOT_REMOVE_OWNER",
        400
      );
      return;
    }

    // Remove the member and their assignments: they can no longer access the tasks
    await prisma.$transaction([
      prisma.taskAssignee.deleteMany({
        where: {
          userId,
          task: { projectId: id },
          // The owner keeps their assignments, whether or not they are also a member.
          NOT: { task: { project: { ownerId: userId } } },
        },
      }),
      prisma.projectMember.deleteMany({
        where: {
          userId,
          projectId: id,
        },
      }),
    ]);

    sendSuccess(res, "Contributeur retiré avec succès");
  } catch (error) {
    console.error("Failed to remove the contributor:", error);
    sendServerError(res, "Erreur lors du retrait du contributeur");
  }
};

/**
 * @swagger
 * /users/search:
 *   get:
 *     summary: Search users for the autocomplete
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *         description: Search term (name or email)
 *         example: "alice"
 *     responses:
 *       200:
 *         description: Users found successfully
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
 *                         users:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid search parameter
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const searchUsers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { query } = req.query;
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      sendError(res, "Utilisateur non authentifié", "UNAUTHORIZED", 401);
      return;
    }

    if (!query || typeof query !== "string") {
      sendError(res, "Paramètre de recherche requis", "MISSING_QUERY", 400);
      return;
    }

    const searchQuery = query.trim();
    if (searchQuery.length < 2) {
      sendError(
        res,
        "La recherche doit contenir au moins 2 caractères",
        "INVALID_QUERY",
        400
      );
      return;
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          {
            email: {
              contains: searchQuery,
            },
          },
          {
            name: {
              contains: searchQuery,
            },
          },
        ],
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
      take: 10, // Limit to 10 results
      orderBy: [{ name: "asc" }, { email: "asc" }],
    });

    sendSuccess(res, "Utilisateurs trouvés", { users });
  } catch (error) {
    console.error("User search failed:", error);
    sendServerError(res, "Erreur lors de la recherche d'utilisateurs");
  }
};

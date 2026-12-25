import { Prisma } from "@prisma/client";
import { Role } from "../types";
import prisma from "../lib/prisma";

/**
 * Prisma filter of the projects a user can access (as owner or member)
 * @param userId - User ID
 * @returns The filter to use on the projects
 */
export const accessibleProjectFilter = (
  userId: string
): Prisma.ProjectWhereInput => ({
  OR: [{ ownerId: userId }, { members: { some: { userId } } }],
});

/**
 * Checks whether a user has access to a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user has access, false otherwise
 */
export const hasProjectAccess = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        ...accessibleProjectFilter(userId),
      },
    });

    return !!project;
  } catch (error) {
    console.error("Failed to check the project access:", error);
    return false;
  }
};

/**
 * Checks whether a user is an administrator of a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user is an administrator, false otherwise
 */
export const isProjectAdmin = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { ownerId: userId },
          {
            members: {
              some: {
                userId: userId,
                role: Role.ADMIN,
              },
            },
          },
        ],
      },
    });

    return !!project;
  } catch (error) {
    console.error("Failed to check the administrator rights:", error);
    return false;
  }
};

/**
 * Checks whether a user is the owner of a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user is the owner, false otherwise
 */
export const isProjectOwner = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        ownerId: userId,
      },
    });

    return !!project;
  } catch (error) {
    console.error("Failed to check the ownership:", error);
    return false;
  }
};

/**
 * Checks whether a user can create tasks in a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user can create tasks, false otherwise
 */
export const canCreateTasks = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  return await hasProjectAccess(userId, projectId);
};

/**
 * Checks whether a user can edit/delete tasks in a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user can edit tasks, false otherwise
 */
export const canModifyTasks = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  return await hasProjectAccess(userId, projectId);
};

/**
 * Checks whether a user can edit a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user can edit the project, false otherwise
 */
export const canModifyProject = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  return await isProjectAdmin(userId, projectId);
};

/**
 * Checks whether a user can delete a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns true if the user can delete the project, false otherwise
 */
export const canDeleteProject = async (
  userId: string,
  projectId: string
): Promise<boolean> => {
  return await isProjectOwner(userId, projectId);
};

/**
 * Gets the role of a user in a project
 * @param userId - User ID
 * @param projectId - Project ID
 * @returns The user role, or null without access
 */
export const getUserProjectRole = async (
  userId: string,
  projectId: string
): Promise<Role | null> => {
  try {
    // Check whether the user is the owner
    const isOwner = await isProjectOwner(userId, projectId);
    if (isOwner) {
      return Role.ADMIN;
    }

    // Check the role in the members
    const membership = await prisma.projectMember.findFirst({
      where: {
        userId: userId,
        projectId: projectId,
      },
    });

    return membership ? (membership.role as Role) : null;
  } catch (error) {
    console.error("Failed to get the role:", error);
    return null;
  }
};

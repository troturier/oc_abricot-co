import prisma from "../lib/prisma";

/**
 * Checks that the users are members of the project (owner included)
 * @param projectId - Project ID
 * @param userIds - IDs of the users to check
 * @returns true if every user is a member or the owner, false otherwise
 */
export const validateProjectMembers = async (
  projectId: string,
  userIds: string[]
): Promise<boolean> => {
  const uniqueIds = [...new Set(userIds)];
  if (uniqueIds.length === 0) return true;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });

  if (!project) return false;

  const remainingIds = uniqueIds.filter((id) => id !== project.ownerId);
  if (remainingIds.length === 0) return true;

  const projectMembers = await prisma.projectMember.findMany({
    where: {
      projectId,
      userId: { in: remainingIds },
    },
  });

  return projectMembers.length === remainingIds.length;
};

/**
 * Updates the assignments of a task
 * @param taskId - Task ID
 * @param assigneeIds - IDs of the users to assign
 */
export const updateTaskAssignments = async (
  taskId: string,
  assigneeIds: string[]
): Promise<void> => {
  // Replaced in one transaction: a failure must not leave the task unassigned.
  await prisma.$transaction([
    prisma.taskAssignee.deleteMany({
      where: { taskId },
    }),
    prisma.taskAssignee.createMany({
      data: [...new Set(assigneeIds)].map((userId) => ({
        taskId,
        userId,
      })),
    }),
  ]);
};

/**
 * Gets the assignments of a task with the user details
 * @param taskId - Task ID
 * @returns The assignments with the user details
 */
export const getTaskAssignments = async (taskId: string) => {
  const assignees = await prisma.taskAssignee.findMany({
    where: { taskId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });

  return assignees.map((assignee) => ({
    id: assignee.id,
    assignedAt: assignee.assignedAt,
    user: assignee.user,
  }));
};

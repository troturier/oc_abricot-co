import prisma from "../lib/prisma";

/**
 * Gets the comments of a task with the author details
 * @param taskId - Task ID
 * @returns The comments with the author details
 */
export const getTaskComments = async (taskId: string) => {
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
    },
    orderBy: { createdAt: "asc" },
  });

  return comments.map((comment) => ({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author: comment.author,
  }));
};

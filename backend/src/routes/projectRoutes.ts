import { Router } from "express";
import {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  addContributor,
  removeContributor,
} from "../controllers/projectController";
import { authenticateToken } from "../middleware/auth";

const router = Router();

/**
 * @route   POST /projects
 * @desc    Create a new project
 * @access  Private (requires a valid JWT)
 * @header  Authorization: Bearer <token>
 * @body    { name: string, description?: string, contributors?: string[] }
 */
router.post("/", authenticateToken, createProject);

/**
 * @route   GET /projects
 * @desc    Get every project of the logged-in user
 * @access  Private (requires a valid JWT)
 * @header  Authorization: Bearer <token>
 */
router.get("/", authenticateToken, getProjects);

/**
 * @route   GET /projects/:id
 * @desc    Get a single project
 * @access  Private (requires a valid JWT and access to the project)
 * @header  Authorization: Bearer <token>
 */
router.get("/:id", authenticateToken, getProject);

/**
 * @route   PUT /projects/:id
 * @desc    Update a project
 * @access  Private (requires a valid JWT and administrator rights)
 * @header  Authorization: Bearer <token>
 * @body    { name?: string, description?: string }
 */
router.put("/:id", authenticateToken, updateProject);

/**
 * @route   DELETE /projects/:id
 * @desc    Delete a project
 * @access  Private (requires a valid JWT and project ownership)
 * @header  Authorization: Bearer <token>
 */
router.delete("/:id", authenticateToken, deleteProject);

/**
 * @route   POST /projects/:id/contributors
 * @desc    Add a contributor to a project
 * @access  Private (requires a valid JWT and administrator rights)
 * @header  Authorization: Bearer <token>
 * @body    { email: string, role?: 'ADMIN' | 'CONTRIBUTOR' }
 */
router.post("/:id/contributors", authenticateToken, addContributor);

/**
 * @route   DELETE /projects/:id/contributors/:userId
 * @desc    Remove a contributor from a project
 * @access  Private (requires a valid JWT and administrator rights)
 * @header  Authorization: Bearer <token>
 */
router.delete(
  "/:id/contributors/:userId",
  authenticateToken,
  removeContributor
);

// Task routes
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
} from "../controllers/taskController";

router.post("/:id/tasks", authenticateToken, createTask);

/**
 * @route   GET /projects/:id/tasks
 * @desc    Get every task of a project
 * @access  Private (requires a valid JWT and access to the project)
 * @header  Authorization: Bearer <token>
 */
router.get("/:id/tasks", authenticateToken, getTasks);
router.get("/:id/tasks/:taskId", authenticateToken, getTask);
router.put("/:id/tasks/:taskId", authenticateToken, updateTask);
router.delete("/:id/tasks/:taskId", authenticateToken, deleteTask);

// Comment routes
import {
  createComment,
  getComments,
  getComment,
  updateComment,
  deleteComment,
} from "../controllers/commentController";

router.post("/:id/tasks/:taskId/comments", authenticateToken, createComment);
router.get("/:id/tasks/:taskId/comments", authenticateToken, getComments);
router.get(
  "/:id/tasks/:taskId/comments/:commentId",
  authenticateToken,
  getComment
);
router.put(
  "/:id/tasks/:taskId/comments/:commentId",
  authenticateToken,
  updateComment
);
router.delete(
  "/:id/tasks/:taskId/comments/:commentId",
  authenticateToken,
  deleteComment
);

export default router;

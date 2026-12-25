import express from "express";
import { authenticateToken } from "../middleware/auth";
import {
  getAssignedTasks,
  getProjectsWithTasks,
  getDashboardStats,
} from "../controllers/dashboardController";

const router = express.Router();

// Every dashboard route requires authentication
router.use(authenticateToken);

// Get the tasks assigned to the logged-in user
router.get("/assigned-tasks", getAssignedTasks);

// Get the projects with assigned tasks
router.get("/projects-with-tasks", getProjectsWithTasks);

// Get the dashboard statistics
router.get("/stats", getDashboardStats);

export default router;

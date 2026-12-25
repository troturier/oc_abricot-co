import { Request } from "express";

// Authentication types
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name?: string;
  };
}

// API response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

// Registration types
export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

// Login types
export interface LoginRequest {
  email: string;
  password: string;
}

// Profile update types
export interface UpdateProfileRequest {
  name?: string;
  email?: string;
}

export interface UpdatePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// Project types
export interface CreateProjectRequest {
  name: string;
  description?: string;
  contributors?: string[]; // Contributor emails
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
}

export interface AddContributorRequest {
  email: string;
  role?: "ADMIN" | "CONTRIBUTOR";
}

export interface RemoveContributorRequest {
  userId: string;
}

// Task types
export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate?: string; // ISO date string
  assigneeIds?: string[]; // IDs of the users assigned to the task
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate?: string; // ISO date string
  assigneeIds?: string[]; // IDs of the users assigned to the task
}

// Comment types
export interface CreateCommentRequest {
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
}

// JWT types
export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

// Error types
export interface ValidationError {
  field: string;
  message: string;
}

// Role and permission types
export enum Role {
  ADMIN = "ADMIN",
  CONTRIBUTOR = "CONTRIBUTOR",
}

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
  CANCELLED = "CANCELLED",
}

export enum Priority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

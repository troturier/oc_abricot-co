import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import dotenv from "dotenv";

// Routes
import authRoutes from "./routes/authRoutes";
import projectRoutes from "./routes/projectRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import { searchUsers } from "./controllers/projectController";

// Middleware
import { authenticateToken } from "./middleware/auth";

// Swagger
import { specs } from "./config/swagger";

// Prisma singleton
import prisma from "./lib/prisma";

// Load the environment variables
dotenv.config();

// Create the Express application
const app = express();
const PORT = process.env.PORT || 8000;

// Security middleware
app.use(helmet());

// CORS middleware
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? ["https://your-domain.example"]
        : ["http://localhost:8000", "http://localhost:8001"],
    credentials: true,
  })
);

// Logging middleware
app.use(morgan("combined"));

// JSON parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "Project Management API - Documentation",
    customfavIcon: "/favicon.ico",
  })
);

// Routes
app.use("/auth", authRoutes);
app.use("/projects", projectRoutes);
app.use("/dashboard", dashboardRoutes);

// User search route
app.get("/users/search", authenticateToken, searchUsers);

// Health route
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "API en ligne",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Root route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "API REST avec authentification et gestion de projets",
    version: "1.0.0",
    endpoints: {
      auth: {
        register: "POST /auth/register",
        login: "POST /auth/login",
        profile: "GET /auth/profile",
        updateProfile: "PUT /auth/profile",
        updatePassword: "PUT /auth/password",
      },
      projects: {
        create: "POST /projects",
        getAll: "GET /projects",
        getOne: "GET /projects/:id",
        update: "PUT /projects/:id",
        delete: "DELETE /projects/:id",
        addContributor: "POST /projects/:id/contributors",
        removeContributor: "DELETE /projects/:id/contributors/:userId",
      },
      tasks: {
        create: "POST /projects/:id/tasks",
        getAll: "GET /projects/:id/tasks",
        getOne: "GET /projects/:id/tasks/:taskId",
        update: "PUT /projects/:id/tasks/:taskId",
        delete: "DELETE /projects/:id/tasks/:taskId",
      },
      comments: {
        create: "POST /projects/:id/tasks/:taskId/comments",
        getAll: "GET /projects/:id/tasks/:taskId/comments",
        getOne: "GET /projects/:id/tasks/:taskId/comments/:commentId",
        update: "PUT /projects/:id/tasks/:taskId/comments/:commentId",
        delete: "DELETE /projects/:id/tasks/:taskId/comments/:commentId",
      },
      health: "GET /health",
    },
  });
});

// 404 handler
app.use("*", (_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route non trouvée",
    error: "NOT_FOUND",
  });
});

// Global error handler
app.use(
  (
    error: Error & { status?: number },
    _req: express.Request,
    res: express.Response,
    // Express recognizes an error handler by its four parameters.
    _next: express.NextFunction
  ) => {
    // Client errors raised by the body parser (malformed JSON, payload too large).
    if (error.status && error.status >= 400 && error.status < 500) {
      res.status(error.status).json({
        success: false,
        message: "Requête invalide",
        error: "BAD_REQUEST",
      });
      return;
    }

    console.error("Server error:", error);

    res.status(500).json({
      success: false,
      message: "Erreur interne du serveur",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
    });
  }
);

// Starts the server
const startServer = async () => {
  try {
    // Test the database connection
    await prisma.$connect();
    console.log("✅ Database connection established");

    // Start the server
    const server = app.listen(PORT, () => {
      console.log(`🚀 Server listening on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`🔗 URL: http://localhost:${PORT}`);
      console.log(`📖 Documentation: http://localhost:${PORT}/api-docs`);
    });
    // Asynchronous errors of listen(), such as a port already in use.
    server.on("error", (error) => {
      console.error("❌ Failed to start the server:", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("❌ Failed to start the server:", error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down the server...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n🛑 Shutting down the server...");
  await prisma.$disconnect();
  process.exit(0);
});

// Start the server
startServer();

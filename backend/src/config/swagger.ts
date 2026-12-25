import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Project Management API",
      version: "1.0.0",
      description:
        "REST API to manage projects, tasks and comments, with JWT authentication",
      contact: {
        name: "API support",
        email: "support@example.com",
      },
      license: {
        name: "MIT",
        url: "https://opensource.org/licenses/MIT",
      },
    },
    servers: [
      {
        url: "http://localhost:8000",
        description: "Development server",
      },
      {
        url: "https://api.example.com",
        description: "Production server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT obtained at login",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique user ID",
            },
            email: {
              type: "string",
              format: "email",
              description: "User email",
            },
            name: {
              type: "string",
              description: "User name",
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "Account creation date",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "Last update date",
            },
          },
          required: ["id", "email"],
        },
        Project: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique project ID",
            },
            name: {
              type: "string",
              description: "Project name",
            },
            description: {
              type: "string",
              description: "Project description",
            },
            ownerId: {
              type: "string",
              description: "Project owner ID",
            },
            owner: {
              $ref: "#/components/schemas/User",
            },
            members: {
              type: "array",
              items: {
                $ref: "#/components/schemas/ProjectMember",
              },
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
          required: ["id", "name", "ownerId"],
        },
        ProjectMember: {
          type: "object",
          properties: {
            id: {
              type: "string",
            },
            role: {
              type: "string",
              enum: ["OWNER", "ADMIN", "CONTRIBUTOR"],
              description: "User role in the project",
            },
            user: {
              $ref: "#/components/schemas/User",
            },
            joinedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Task: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique task ID",
            },
            title: {
              type: "string",
              description: "Task title",
            },
            description: {
              type: "string",
              description: "Task description",
            },
            status: {
              type: "string",
              enum: ["TODO", "IN_PROGRESS", "DONE", "CANCELLED"],
              description: "Task status",
            },
            priority: {
              type: "string",
              enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
              description: "Task priority",
            },
            dueDate: {
              type: "string",
              format: "date-time",
              description: "Task due date",
            },
            projectId: {
              type: "string",
              description: "ID of the project",
            },
            creatorId: {
              type: "string",
              description: "Task creator ID",
            },
            assignees: {
              type: "array",
              items: {
                $ref: "#/components/schemas/TaskAssignee",
              },
            },
            comments: {
              type: "array",
              items: {
                $ref: "#/components/schemas/Comment",
              },
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
          required: [
            "id",
            "title",
            "status",
            "priority",
            "projectId",
            "creatorId",
          ],
        },
        TaskAssignee: {
          type: "object",
          properties: {
            id: {
              type: "string",
            },
            userId: {
              type: "string",
            },
            taskId: {
              type: "string",
            },
            user: {
              $ref: "#/components/schemas/User",
            },
            assignedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Comment: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Unique comment ID",
            },
            content: {
              type: "string",
              description: "Comment content",
            },
            taskId: {
              type: "string",
              description: "ID of the task",
            },
            authorId: {
              type: "string",
              description: "Comment author ID",
            },
            author: {
              $ref: "#/components/schemas/User",
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
          required: ["id", "content", "taskId", "authorId"],
        },
        Error: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            message: {
              type: "string",
              description: "Error message",
            },
            error: {
              type: "string",
              description: "Error code",
            },
            details: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: {
                    type: "string",
                  },
                  message: {
                    type: "string",
                  },
                },
              },
            },
          },
        },
        Success: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            message: {
              type: "string",
              description: "Success message",
            },
            data: {
              type: "object",
              description: "Response data",
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./src/routes/*.ts", "./src/controllers/*.ts", "./src/index.ts"],
};

export const specs = swaggerJsdoc(options);

import { Role, ValidationError } from "../types";

/** Optional fields that can be cleared by sending null */
const NULLABLE_FIELDS = ["description", "dueDate"];

/**
 * Reports the fields sent with a wrong JSON type (number, object, array...)
 * @param data - The data to validate
 * @param fields - The fields expected to be text when present
 * @returns An array of validation errors
 */
const findNonTextFields = (
  data: Record<string, unknown>,
  fields: string[]
): ValidationError[] =>
  fields
    .filter((field) => {
      const value = data[field];
      if (value === undefined || typeof value === "string") return false;
      return !(value === null && NULLABLE_FIELDS.includes(field));
    })
    .map((field) => ({ field, message: "Ce champ doit être un texte" }));

/**
 * Validates an email
 * @param email - The email to validate
 * @returns true if the email is valid, false otherwise
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === "string" && emailRegex.test(email);
};

/**
 * Validates a password
 * At least 8 characters, an uppercase letter, a lowercase letter, a digit and a special character: @$!%*?&
 * @param password - The password to validate
 *
 * @returns true if the password is valid, false otherwise
 */
export const isValidPassword = (password: string): boolean => {
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

/**
 * Validates an ISO date
 * @param dateString - The date to validate
 * @returns true if the date is valid, false otherwise
 */
export const isValidDate = (dateString: string): boolean => {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
};

/**
 * Validates the registration data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateRegisterData = (data: {
  email: string;
  password: string;
  name?: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["email", "password", "name"]);
  if (errors.length > 0) return errors;

  // Validate the email
  if (!data.email) {
    errors.push({ field: "email", message: "L'email est requis" });
  } else if (!isValidEmail(data.email)) {
    errors.push({ field: "email", message: "Format d'email invalide" });
  }

  // Validate the password
  if (!data.password) {
    errors.push({ field: "password", message: "Le mot de passe est requis" });
  } else if (!isValidPassword(data.password)) {
    errors.push({
      field: "password",
      message:
        "Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial (@$!%*?&)",
    });
  }

  // Validate the name (optional)
  if (data.name && data.name.trim().length < 2) {
    errors.push({
      field: "name",
      message: "Le nom doit contenir au moins 2 caractères",
    });
  }

  return errors;
};

/**
 * Validates the login data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateLoginData = (data: {
  email: string;
  password: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["email", "password"]);
  if (errors.length > 0) return errors;

  // Validate the email
  if (!data.email) {
    errors.push({ field: "email", message: "L'email est requis" });
  }

  // Validate the password
  if (!data.password) {
    errors.push({ field: "password", message: "Le mot de passe est requis" });
  }

  return errors;
};

/**
 * Validates the profile update data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateUpdateProfileData = (data: {
  name?: string;
  email?: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["name", "email"]);
  if (errors.length > 0) return errors;

  // Validate the email, if provided
  if (data.email !== undefined) {
    if (!data.email.trim()) {
      errors.push({ field: "email", message: "L'email ne peut pas être vide" });
    } else if (!isValidEmail(data.email)) {
      errors.push({ field: "email", message: "Format d'email invalide" });
    }
  }

  // Validate the name, if provided
  if (data.name !== undefined) {
    if (data.name.trim().length < 2) {
      errors.push({
        field: "name",
        message: "Le nom doit contenir au moins 2 caractères",
      });
    }
  }

  return errors;
};

/**
 * Validates the password update data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateUpdatePasswordData = (data: {
  currentPassword: string;
  newPassword: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["currentPassword", "newPassword"]);
  if (errors.length > 0) return errors;

  // Validate the current password
  if (!data.currentPassword) {
    errors.push({
      field: "currentPassword",
      message: "Le mot de passe actuel est requis",
    });
  }

  // Validate the new password
  if (!data.newPassword) {
    errors.push({
      field: "newPassword",
      message: "Le nouveau mot de passe est requis",
    });
  } else if (!isValidPassword(data.newPassword)) {
    errors.push({
      field: "newPassword",
      message:
        "Le nouveau mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule et un chiffre",
    });
  }

  // Check that the new password differs from the current one
  if (
    data.currentPassword &&
    data.newPassword &&
    data.currentPassword === data.newPassword
  ) {
    errors.push({
      field: "newPassword",
      message: "Le nouveau mot de passe doit être différent de l'actuel",
    });
  }

  return errors;
};

/**
 * Validates the project creation data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateCreateProjectData = (data: {
  name: string;
  description?: string;
  contributors?: string[];
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["name", "description"]);
  if (errors.length > 0) return errors;

  // Validate the name
  if (!data.name) {
    errors.push({ field: "name", message: "Le nom du projet est requis" });
  } else if (data.name.trim().length < 2) {
    errors.push({
      field: "name",
      message: "Le nom du projet doit contenir au moins 2 caractères",
    });
  } else if (data.name.trim().length > 100) {
    errors.push({
      field: "name",
      message: "Le nom du projet ne peut pas dépasser 100 caractères",
    });
  }

  // Validate the description
  if (data.description && data.description.trim().length > 500) {
    errors.push({
      field: "description",
      message: "La description ne peut pas dépasser 500 caractères",
    });
  }

  // Validate the contributors
  if (data.contributors) {
    if (!Array.isArray(data.contributors)) {
      errors.push({
        field: "contributors",
        message: "Les contributeurs doivent être un tableau",
      });
    } else {
      data.contributors.forEach((email, index) => {
        if (!isValidEmail(email)) {
          errors.push({
            field: `contributors[${index}]`,
            message: "Format d'email invalide",
          });
        }
      });
    }
  }

  return errors;
};

/**
 * Validates the project update data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateUpdateProjectData = (data: {
  name?: string;
  description?: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["name", "description"]);
  if (errors.length > 0) return errors;

  // Validate the name, if provided
  if (data.name !== undefined) {
    if (!data.name.trim()) {
      errors.push({
        field: "name",
        message: "Le nom du projet ne peut pas être vide",
      });
    } else if (data.name.trim().length < 2) {
      errors.push({
        field: "name",
        message: "Le nom du projet doit contenir au moins 2 caractères",
      });
    } else if (data.name.trim().length > 100) {
      errors.push({
        field: "name",
        message: "Le nom du projet ne peut pas dépasser 100 caractères",
      });
    }
  }

  // Validate the description, if provided
  if (data.description && data.description.trim().length > 500) {
    errors.push({
      field: "description",
      message: "La description ne peut pas dépasser 500 caractères",
    });
  }

  return errors;
};

/**
 * Validates the data of a new contributor
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateAddContributorData = (data: {
  email: string;
  role: string;
}): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (!isValidEmail(data.email)) {
    errors.push({ field: "email", message: "Format d'email invalide" });
  }

  if (data.role !== Role.ADMIN && data.role !== Role.CONTRIBUTOR) {
    errors.push({
      field: "role",
      message: "Le rôle doit être ADMIN ou CONTRIBUTOR",
    });
  }

  return errors;
};

/**
 * Validates the task creation data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateCreateTaskData = (data: {
  title: string;
  description?: string;
  priority?: string;
  dueDate?: string;
  assigneeIds?: string[];
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["title", "description", "priority", "dueDate"]);
  if (errors.length > 0) return errors;

  // Validate the title
  if (!data.title) {
    errors.push({ field: "title", message: "Le titre de la tâche est requis" });
  } else if (data.title.trim().length < 2) {
    errors.push({
      field: "title",
      message: "Le titre de la tâche doit contenir au moins 2 caractères",
    });
  } else if (data.title.trim().length > 200) {
    errors.push({
      field: "title",
      message: "Le titre de la tâche ne peut pas dépasser 200 caractères",
    });
  }

  // Validate the description
  if (data.description && data.description.trim().length > 1000) {
    errors.push({
      field: "description",
      message: "La description ne peut pas dépasser 1000 caractères",
    });
  }

  // Validate the priority
  if (
    data.priority &&
    !["LOW", "MEDIUM", "HIGH", "URGENT"].includes(data.priority)
  ) {
    errors.push({
      field: "priority",
      message: "La priorité doit être LOW, MEDIUM, HIGH ou URGENT",
    });
  }

  // Validate the due date
  if (data.dueDate && !isValidDate(data.dueDate)) {
    errors.push({
      field: "dueDate",
      message: "Format de date invalide (utilisez le format ISO)",
    });
  }

  // Validate the assignments
  if (data.assigneeIds) {
    if (!Array.isArray(data.assigneeIds)) {
      errors.push({
        field: "assigneeIds",
        message: "Les assignations doivent être un tableau",
      });
    } else {
      data.assigneeIds.forEach((userId, index) => {
        if (typeof userId !== "string" || !userId) {
          errors.push({
            field: `assigneeIds[${index}]`,
            message: "L'ID de l'utilisateur assigné est invalide",
          });
        }
      });
    }
  }

  return errors;
};

/**
 * Validates the task update data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateUpdateTaskData = (data: {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  dueDate?: string;
  assigneeIds?: string[];
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["title", "description", "status", "priority", "dueDate"]);
  if (errors.length > 0) return errors;

  // Validate the title, if provided
  if (data.title !== undefined) {
    if (!data.title.trim()) {
      errors.push({
        field: "title",
        message: "Le titre de la tâche ne peut pas être vide",
      });
    } else if (data.title.trim().length < 2) {
      errors.push({
        field: "title",
        message: "Le titre de la tâche doit contenir au moins 2 caractères",
      });
    } else if (data.title.trim().length > 200) {
      errors.push({
        field: "title",
        message: "Le titre de la tâche ne peut pas dépasser 200 caractères",
      });
    }
  }

  // Validate the description, if provided
  if (data.description && data.description.trim().length > 1000) {
    errors.push({
      field: "description",
      message: "La description ne peut pas dépasser 1000 caractères",
    });
  }

  // Validate the status, if provided
  if (
    data.status !== undefined &&
    !["TODO", "IN_PROGRESS", "DONE", "CANCELLED"].includes(data.status)
  ) {
    errors.push({
      field: "status",
      message: "Le statut doit être TODO, IN_PROGRESS, DONE ou CANCELLED",
    });
  }

  // Validate the priority, if provided
  if (
    data.priority !== undefined &&
    !["LOW", "MEDIUM", "HIGH", "URGENT"].includes(data.priority)
  ) {
    errors.push({
      field: "priority",
      message: "La priorité doit être LOW, MEDIUM, HIGH ou URGENT",
    });
  }

  // Validate the due date, if provided
  if (
    data.dueDate !== undefined &&
    data.dueDate &&
    !isValidDate(data.dueDate)
  ) {
    errors.push({
      field: "dueDate",
      message: "Format de date invalide (utilisez le format ISO)",
    });
  }

  // Validate the assignments, if provided
  if (data.assigneeIds !== undefined) {
    if (!Array.isArray(data.assigneeIds)) {
      errors.push({
        field: "assigneeIds",
        message: "Les assignations doivent être un tableau",
      });
    } else {
      data.assigneeIds.forEach((userId, index) => {
        if (typeof userId !== "string" || !userId) {
          errors.push({
            field: `assigneeIds[${index}]`,
            message: "L'ID de l'utilisateur assigné est invalide",
          });
        }
      });
    }
  }

  return errors;
};

/**
 * Validates the comment creation data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateCreateCommentData = (data: {
  content: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["content"]);
  if (errors.length > 0) return errors;

  // Validate the content
  if (!data.content) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire est requis",
    });
  } else if (data.content.trim().length < 1) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire ne peut pas être vide",
    });
  } else if (data.content.trim().length > 2000) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire ne peut pas dépasser 2000 caractères",
    });
  }

  return errors;
};

/**
 * Validates the comment update data
 * @param data - The data to validate
 * @returns An array of validation errors
 */
export const validateUpdateCommentData = (data: {
  content: string;
}): ValidationError[] => {
  const errors = findNonTextFields(data, ["content"]);
  if (errors.length > 0) return errors;

  // Validate the content
  if (!data.content) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire est requis",
    });
  } else if (data.content.trim().length < 1) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire ne peut pas être vide",
    });
  } else if (data.content.trim().length > 2000) {
    errors.push({
      field: "content",
      message: "Le contenu du commentaire ne peut pas dépasser 2000 caractères",
    });
  }

  return errors;
};

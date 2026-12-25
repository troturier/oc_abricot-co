import bcrypt from "bcryptjs";
import prisma from "../src/lib/prisma";

// Test data types
interface SeedUser {
  email: string;
  name: string;
  password: string;
}

interface SeedProject {
  name: string;
  description: string;
  ownerEmail: string;
  contributors: string[];
}

interface SeedTask {
  title: string;
  description: string;
  status: "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: Date;
  projectName: string;
  assignees: string[];
}

interface SeedComment {
  content: string;
  authorId: string;
}

// Test data
const users: SeedUser[] = [
  { email: "alice@example.com", name: "Alice Martin", password: "P@ssword123" },
  { email: "bob@example.com", name: "Bob Dupont", password: "P@ssword123" },
  {
    email: "caroline@example.com",
    name: "Caroline Leroy",
    password: "P@ssword123",
  },
  { email: "david@example.com", name: "David Moreau", password: "P@ssword123" },
  { email: "emma@example.com", name: "Emma Rousseau", password: "P@ssword123" },
  {
    email: "francois@example.com",
    name: "François Dubois",
    password: "P@ssword123",
  },
  {
    email: "gabrielle@example.com",
    name: "Gabrielle Simon",
    password: "P@ssword123",
  },
  {
    email: "henri@example.com",
    name: "Henri Laurent",
    password: "P@ssword123",
  },
  {
    email: "isabelle@example.com",
    name: "Isabelle Petit",
    password: "P@ssword123",
  },
  {
    email: "jacques@example.com",
    name: "Jacques Durand",
    password: "P@ssword123",
  },
];

const projects: SeedProject[] = [
  {
    name: "Application E-commerce",
    description:
      "Développement d'une plateforme de vente en ligne moderne avec paiement sécurisé et gestion des stocks.",
    ownerEmail: "alice@example.com",
    contributors: [
      "bob@example.com",
      "caroline@example.com",
      "david@example.com",
    ],
  },
  {
    name: "Système de Gestion RH",
    description:
      "Application web pour la gestion des ressources humaines : congés, évaluations, planning.",
    ownerEmail: "emma@example.com",
    contributors: [
      "francois@example.com",
      "gabrielle@example.com",
    ],
  },
  {
    name: "Application Mobile Fitness",
    description:
      "App mobile pour le suivi d'entraînement, nutrition et objectifs fitness personnalisés.",
    ownerEmail: "henri@example.com",
    contributors: ["isabelle@example.com"],
  },
  {
    name: "Plateforme de Formation",
    description:
      "Système de gestion de cours en ligne avec vidéos, quiz et suivi des progrès.",
    ownerEmail: "jacques@example.com",
    contributors: ["alice@example.com"],
  },
  {
    name: "Dashboard Analytics",
    description:
      "Interface de visualisation de données avec graphiques interactifs et rapports automatisés.",
    ownerEmail: "bob@example.com",
    contributors: ["emma@example.com", "henri@example.com"],
  },
];

const tasks: SeedTask[] = [
  // E-commerce project
  {
    title: "Conception de la base de données",
    description:
      "Créer le schéma de base de données pour les produits, utilisateurs, commandes et paiements.",
    status: "DONE",
    priority: "HIGH",
    dueDate: new Date("2024-01-15"),
    projectName: "Application E-commerce",
    assignees: ["bob@example.com", "caroline@example.com"],
  },
  {
    title: "Développement de l'API REST",
    description:
      "Implémenter les endpoints pour la gestion des produits, panier et commandes.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: new Date("2024-02-01"),
    projectName: "Application E-commerce",
    assignees: ["david@example.com"],
  },
  {
    title: "Interface utilisateur responsive",
    description:
      "Créer les composants React pour la liste des produits, panier et checkout.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-02-15"),
    projectName: "Application E-commerce",
    assignees: ["alice@example.com", "caroline@example.com"],
  },
  {
    title: "Intégration système de paiement",
    description: "Intégrer Stripe pour le traitement des paiements sécurisés.",
    status: "TODO",
    priority: "HIGH",
    dueDate: new Date("2024-02-28"),
    projectName: "Application E-commerce",
    assignees: ["bob@example.com"],
  },
  {
    title: "Tests automatisés",
    description:
      "Écrire les tests unitaires et d'intégration pour l'API et l'interface.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-03-10"),
    projectName: "Application E-commerce",
    assignees: ["david@example.com", "caroline@example.com"],
  },

  // HR project
  {
    title: "Module de gestion des congés",
    description:
      "Développer le système de demande et validation des congés avec workflow d'approbation.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: new Date("2024-01-20"),
    projectName: "Système de Gestion RH",
    assignees: ["emma@example.com", "francois@example.com"],
  },
  {
    title: "Interface d'évaluation des employés",
    description:
      "Créer les formulaires d'évaluation et le système de notation.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-02-05"),
    projectName: "Système de Gestion RH",
    assignees: ["gabrielle@example.com"],
  },
  {
    title: "Tableau de bord RH",
    description:
      "Dashboard avec statistiques sur les effectifs, congés et performances.",
    status: "TODO",
    priority: "LOW",
    dueDate: new Date("2024-02-20"),
    projectName: "Système de Gestion RH",
    assignees: ["emma@example.com"],
  },

  // Fitness project
  {
    title: "Design de l'interface mobile",
    description: "Créer les maquettes et prototypes pour l'application mobile.",
    status: "DONE",
    priority: "HIGH",
    dueDate: new Date("2024-01-10"),
    projectName: "Application Mobile Fitness",
    assignees: ["henri@example.com"],
  },
  {
    title: "Développement des écrans principaux",
    description:
      "Implémenter les écrans d'accueil, profil utilisateur et suivi d'entraînement.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: new Date("2024-01-25"),
    projectName: "Application Mobile Fitness",
    assignees: ["isabelle@example.com", "henri@example.com"],
  },
  {
    title: "Intégration API nutrition",
    description:
      "Connecter l'app à une API de données nutritionnelles pour les calories et nutriments.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-02-10"),
    projectName: "Application Mobile Fitness",
    assignees: ["henri@example.com"],
  },

  // Training project
  {
    title: "Système de gestion des cours",
    description:
      "Créer l'interface d'administration pour ajouter et organiser les cours.",
    status: "DONE",
    priority: "HIGH",
    dueDate: new Date("2024-01-05"),
    projectName: "Plateforme de Formation",
    assignees: ["jacques@example.com"],
  },
  {
    title: "Lecteur vidéo personnalisé",
    description:
      "Développer un lecteur vidéo avec contrôles de progression et notes.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: new Date("2024-01-30"),
    projectName: "Plateforme de Formation",
    assignees: ["alice@example.com", "jacques@example.com"],
  },
  {
    title: "Système de quiz interactif",
    description:
      "Créer les quiz avec questions à choix multiples et évaluation automatique.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-02-15"),
    projectName: "Plateforme de Formation",
    assignees: ["alice@example.com"],
  },

  // Analytics project
  {
    title: "Architecture des données",
    description:
      "Concevoir l'architecture pour la collecte et le stockage des données analytiques.",
    status: "DONE",
    priority: "HIGH",
    dueDate: new Date("2024-01-08"),
    projectName: "Dashboard Analytics",
    assignees: ["bob@example.com"],
  },
  {
    title: "Développement des graphiques",
    description:
      "Implémenter les composants de visualisation avec Chart.js ou D3.js.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: new Date("2024-01-22"),
    projectName: "Dashboard Analytics",
    assignees: ["emma@example.com", "henri@example.com"],
  },
  {
    title: "Système d'alertes",
    description:
      "Créer le système de notifications pour les seuils et anomalies détectées.",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: new Date("2024-02-08"),
    projectName: "Dashboard Analytics",
    assignees: ["bob@example.com"],
  },
];

const comments: SeedComment[] = [
  // Comments for various tasks
  {
    content:
      "Base de données créée avec succès. Toutes les tables sont en place et les relations sont correctes.",
    authorId: "",
  },
  {
    content:
      "API REST en cours de développement. Les endpoints produits et utilisateurs sont terminés.",
    authorId: "",
  },
  {
    content:
      "Interface responsive en cours. Les composants de base sont créés, reste à implémenter le panier.",
    authorId: "",
  },
  {
    content:
      "Intégration Stripe prévue pour la semaine prochaine. Documentation consultée.",
    authorId: "",
  },
  {
    content:
      "Tests unitaires écrits pour 80% des fonctions. Tests d'intégration à venir.",
    authorId: "",
  },
  {
    content: "Module congés bien avancé. Workflow d'approbation fonctionnel.",
    authorId: "",
  },
  {
    content:
      "Formulaires d'évaluation créés. Interface intuitive et responsive.",
    authorId: "",
  },
  {
    content: "Dashboard RH en cours. Statistiques de base affichées.",
    authorId: "",
  },
  {
    content:
      "Design mobile terminé et validé par le client. Interface moderne et intuitive.",
    authorId: "",
  },
  {
    content:
      "Écrans principaux en développement. Navigation fluide entre les sections.",
    authorId: "",
  },
  {
    content:
      "API nutrition identifiée. Documentation reçue, intégration prévue.",
    authorId: "",
  },
  {
    content:
      "Système de cours opérationnel. Interface d'administration complète.",
    authorId: "",
  },
  {
    content: "Lecteur vidéo en cours. Contrôles de base implémentés.",
    authorId: "",
  },
  {
    content: "Quiz interactif en développement. Système de notation en place.",
    authorId: "",
  },
  {
    content:
      "Architecture données validée. Performance optimisée pour les gros volumes.",
    authorId: "",
  },
  {
    content:
      "Graphiques en cours. Chart.js intégré, premiers graphiques affichés.",
    authorId: "",
  },
  {
    content:
      "Système d'alertes planifié. Notifications par email et push prévues.",
    authorId: "",
  },
  {
    content:
      "Excellent travail sur cette tâche ! Le code est propre et bien documenté.",
    authorId: "",
  },
  {
    content:
      "Attention à la sécurité des données. Vérifier les permissions utilisateur.",
    authorId: "",
  },
  { content: "Deadline respectée, bravo à toute l'équipe !", authorId: "" },
  {
    content: "Petit bug détecté sur mobile. À corriger avant la livraison.",
    authorId: "",
  },
  {
    content: "Documentation mise à jour. Tutoriel d'utilisation créé.",
    authorId: "",
  },
  {
    content: "Tests de charge effectués. Performance satisfaisante.",
    authorId: "",
  },
  {
    content: "Code review terminée. Quelques améliorations mineures suggérées.",
    authorId: "",
  },
  {
    content: "Déploiement en production réussi. Monitoring en place.",
    authorId: "",
  },
];

async function seed() {
  console.log("🌱 Seeding the database...");

  try {
    // Clean the database
    console.log("🧹 Cleaning the database...");
    await prisma.comment.deleteMany();
    await prisma.taskAssignee.deleteMany();
    await prisma.task.deleteMany();
    await prisma.projectMember.deleteMany();
    await prisma.project.deleteMany();
    await prisma.user.deleteMany();

    // Create the users
    console.log("👥 Creating the users...");
    const createdUsers: { [email: string]: string } = {};

    for (const userData of users) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await prisma.user.create({
        data: {
          email: userData.email,
          name: userData.name,
          password: hashedPassword,
        },
      });
      createdUsers[userData.email] = user.id;
      console.log(`✅ User created: ${userData.name} (${userData.email})`);
    }

    // Create the projects
    console.log("📁 Creating the projects...");
    const createdProjects: { [name: string]: string } = {};

    for (const projectData of projects) {
      const ownerId = createdUsers[projectData.ownerEmail];
      if (!ownerId) {
        throw new Error(
          `Owner not found for project ${projectData.name}: ${projectData.ownerEmail}`
        );
      }

      const project = await prisma.project.create({
        data: {
          name: projectData.name,
          description: projectData.description,
          ownerId,
        },
      });
      createdProjects[projectData.name] = project.id;
      console.log(
        `✅ Project created: ${projectData.name} (owner: ${projectData.ownerEmail})`
      );

      // Add the contributors
      for (const contributorEmail of projectData.contributors) {
        if (createdUsers[contributorEmail]) {
          await prisma.projectMember.create({
            data: {
              userId: createdUsers[contributorEmail],
              projectId: project.id,
              role: "CONTRIBUTOR",
            },
          });
          console.log(`  👤 Contributor added: ${contributorEmail}`);
        }
      }
    }

    // Create the tasks
    console.log("📋 Creating the tasks...");
    let taskIndex = 0;

    for (const taskData of tasks) {
      const projectId = createdProjects[taskData.projectName];
      if (!projectId) {
        throw new Error(
          `Project not found for task "${taskData.title}": ${taskData.projectName}`
        );
      }

      // The task creator is the project owner
      const projectData = projects.find((p) => p.name === taskData.projectName);
      const creatorId = createdUsers[projectData!.ownerEmail];

      const task = await prisma.task.create({
        data: {
          title: taskData.title,
          description: taskData.description,
          status: taskData.status,
          priority: taskData.priority,
          dueDate: taskData.dueDate,
          projectId,
          creatorId,
        },
      });
      console.log(`✅ Task created: ${taskData.title}`);

      // Assign the users
      for (const assigneeEmail of taskData.assignees) {
        if (createdUsers[assigneeEmail]) {
          await prisma.taskAssignee.create({
            data: {
              userId: createdUsers[assigneeEmail],
              taskId: task.id,
            },
          });
          console.log(`  👤 Assigned: ${assigneeEmail}`);
        }
      }

      // Add comments
      const commentCount = Math.floor(Math.random() * 3) + 1; // 1 to 3 comments per task
      for (let i = 0; i < commentCount; i++) {
        const commentIndex = (taskIndex * commentCount + i) % comments.length;
        const commentData = comments[commentIndex];

        // Pick a random author among the assignees and the project owner
        const possibleAuthors = [...taskData.assignees, projectData!.ownerEmail];
        const authorEmail =
          possibleAuthors[Math.floor(Math.random() * possibleAuthors.length)];

        if (createdUsers[authorEmail]) {
          await prisma.comment.create({
            data: {
              content: commentData.content,
              authorId: createdUsers[authorEmail],
              taskId: task.id,
            },
          });
          console.log(`  💬 Comment added by ${authorEmail}`);
        }
      }

      taskIndex++;
    }

    console.log("🎉 Seeding completed successfully!");
    console.log(`📊 Summary:`);
    console.log(`  - ${users.length} users created`);
    console.log(`  - ${projects.length} projects created`);
    console.log(`  - ${tasks.length} tasks created`);
    console.log(`  - ${comments.length} comments available`);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding
seed()
  .then(() => {
    console.log("✅ Seeding script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });

# OpenClassrooms - Abricot backend

This codebase is the full REST API of the Abricot project: authentication and project management, with roles and permissions.

## Installation and startup

1. Copy `.env.example` to `.env` and change the value of `JWT_SECRET`

2. Install the dependencies:

```bash
npm install
```

3. Set up the database:

```bash
npx prisma generate
npx prisma migrate deploy
```

4. Start the server:

```bash
npm run dev
```

The server starts on `http://localhost:8000`

## Browsing the database

The database can be browsed with Prisma Studio:

```bash
npx prisma studio
```

## Documentation

The API is documented interactively with Swagger/OpenAPI. Once the server is running and the database is
reachable, the documentation is available at:

```
http://localhost:8000/api-docs
```

## Database seed

A script fills the database with realistic test data covering every feature of the application.
**It first deletes the existing data.**

```bash
npm run seed
```

### Users (10)

- **Alice Martin** (alice@example.com) - Main owner
- **Bob Dupont** (bob@example.com)
- **Caroline Leroy** (caroline@example.com)
- **David Moreau** (david@example.com)
- **Emma Rousseau** (emma@example.com)
- **François Dubois** (francois@example.com)
- **Gabrielle Simon** (gabrielle@example.com)
- **Henri Laurent** (henri@example.com)
- **Isabelle Petit** (isabelle@example.com)
- **Jacques Durand** (jacques@example.com)

**Password of every user:** `P@ssword123`

## Roles

Any user can create a project and becomes its owner. The other rights depend on the role in the project:

| Action                     | Owner | Admin | Contributor |
| -------------------------- | ----- | ----- | ----------- |
| Edit the project           | ✅    | ✅    | ❌          |
| Delete the project         | ✅    | ❌    | ❌          |
| Add/remove contributors    | ✅    | ✅    | ❌          |
| List the tasks             | ✅    | ✅    | ✅          |
| Create tasks               | ✅    | ✅    | ✅          |
| Edit tasks                 | ✅    | ✅    | ✅          |
| Delete tasks               | ✅    | ✅    | ✅          |

A user without any role cannot access the project. Removing a contributor also removes their task
assignments in that project.

# Foundry — Campus Lost & Found Portal

Full-stack individual project built with HTML, CSS, JavaScript, Node.js, Express, and MongoDB. Students can report and search lost/found belongings, submit claims, and track their listings. Listing owners can approve or reject claims. An admin role and dashboard provide basic oversight and statistics.

## Features

- Responsive browse page with keyword, category, type, and campus-location filters; date sorting.
- Account registration, login, logout, password hashing, session authentication, role checks, and rate limiting.
- Listing create, read, update, and delete API with owner authorization.
- Claims with duplicate prevention, owner review, and returned-item status updates.
- Dashboard for personal listings, sent claims, and received claims; admin statistics and listing overview.
- Additional feature: similar-item warning at listing time based on name, category, location, and open status.
- Ten sample listings, loaded by the seed script.
- Postman collection with positive, validation, CRUD, claim, and unauthorized-access cases.

## Requirements

- Node.js 20 or newer
- MongoDB local instance or MongoDB Atlas connection string

## Run locally

1. Copy `.env.example` to `.env`; set `MONGODB_URI` and a long random `SESSION_SECRET`.
2. Set a strong `ADMIN_PASSWORD` and your preferred `ADMIN_EMAIL` before starting. The server creates the admin account on first startup if it does not exist.
3. Install dependencies: `npm install`.
4. Add sample records: `npm run seed`.
5. Start the server: `npm start` and open `http://localhost:3000`.

The demo seed account is `student@campus.edu` / `StudentDemo-123!`. Change/remove this account before public deployment. Do not commit `.env` or real credentials.

## API overview

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API and database health |
| GET | `/api/stats` | Public | Total and returned item counts |
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Start a session |
| POST | `/api/auth/logout` | Public | End a session |
| GET | `/api/items` | Public | Search and filter listings |
| GET | `/api/items/:id` | Public | Retrieve one listing |
| POST | `/api/items` | Signed in | Create a listing |
| PATCH/DELETE | `/api/items/:id` | Owner or admin | Update/remove listing |
| POST | `/api/items/:id/claims` | Signed in | Submit a claim |
| GET | `/api/claims/mine` | Signed in | View submitted claims |
| GET | `/api/claims/received` | Signed in | View claims on own listings |
| PATCH | `/api/claims/:id` | Listing owner or admin | Approve/reject claim |
| GET | `/api/dashboard` | Signed in | Dashboard data |
| GET | `/api/admin/stats` | Admin | Aggregate counts |
| GET | `/api/admin/items`, `/api/admin/claims` | Admin | Administrative records |

## Postman

Import `postman/Campus-Lost-and-Found.postman_collection.json`. Set `baseUrl` to the local or deployed server URL. Run the requests in order; Postman keeps the session cookie and collection variables. Capture the Collection Runner results and representative request/response screenshots for the submission evidence. The collection is prepared, but evidence must be captured from a run against your configured database/deployment.

## Deployment

Deploy the Node service to an instructor-approved host and configure `MONGODB_URI`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `NODE_ENV=production`. Use an HTTPS MongoDB connection and HTTPS site URL. Verify `/api/health`, registration, report creation, claim review, and logout after deployment.

## Submission details to complete

- GitHub repository: add the URL after creating/pushing the individual repository.
- Deployed URL: add after deployment.
- Author name, registration number, and faculty details: add to report.
- Report styling/order: transfer the report content to the official Sai University report template supplied by the course.
- AI-use disclosure: describe the actual assistance used and review/update the declaration to match university policy.

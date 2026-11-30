# Foundry — Campus Lost and Found Portal

A full-stack web application that helps students report, browse, and claim lost and found items within a campus.

## About the Project

Foundry provides a centralized platform for students to report lost belongings and items they have found on campus. Users can browse listings, submit claims, and manage their own listings through a dashboard.

## Features

- Browse lost and found listings
- Search and filter items by keyword, category, type and campus location
- User registration, login and logout
- Secure password hashing and session-based authentication
- Create, update and delete item listings
- Submit and manage item claims
- Personal dashboard for listings and claims
- Admin dashboard and management features
- Similar-item warnings
- Responsive web interface

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Page structure |
| CSS | Styling and responsive layout |
| JavaScript | Frontend functionality |
| Node.js | Server-side runtime |
| Express.js | Backend framework and REST API |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| bcryptjs | Password hashing |
| express-session | Session authentication |
| Postman | API testing |

## Requirements

- Node.js 20+
- MongoDB (local or MongoDB Atlas)
- npm

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/ravitejareddy2638-alt/campus-lost-and-found.git
cd campus-lost-and-found
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the required variables:

- `MONGODB_URI`
- `SESSION_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

### 4. Seed the database

```bash
npm run seed
```

### 5. Start the application

```bash
npm start
```

Open the application in your browser:

http://localhost:3000

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check server and database status |
| GET | `/api/stats` | Retrieve portal statistics |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/items` | Browse listings |
| GET | `/api/items/:id` | Retrieve a listing |
| POST | `/api/items` | Create a listing |
| PATCH | `/api/items/:id` | Update a listing |
| DELETE | `/api/items/:id` | Delete a listing |
| POST | `/api/items/:id/claims` | Submit a claim |
| GET | `/api/claims/mine` | View submitted claims |
| GET | `/api/claims/received` | View received claims |
| PATCH | `/api/claims/:id` | Update claim status |
| GET | `/api/dashboard` | Retrieve user dashboard |
| GET | `/api/admin/stats` | Admin statistics |
| GET | `/api/admin/items` | Admin
## Screenshots

![Foundry Homepage](screenshots/homepage.png.png)
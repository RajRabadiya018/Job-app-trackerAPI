# Job Application Tracker REST API

A NestJS REST API for tracking job applications with full CRUD operations, resume uploads, status history tracking, reminders, and dashboard statistics.

## Features

- **Authentication**: JWT-based user registration and login
- **Company CRUD**: Manage companies associated with job applications
- **Application CRUD**: Track job applications with status, work type, salary, tags, and more
- **Status History**: Automatic tracking of application status changes
- **Resume Upload**: File upload (PDF/Word, max 5MB) via Multer
- **Reminders**: Set and manage reminders for applications
- **Dashboard Statistics**: View application stats with response/offer rates
- **Application Filters**: Filter by status, work type, company, salary, date range, tag with pagination
- **Swagger Docs**: Interactive API documentation at `/api/docs`

## Tech Stack

- **NestJS** with TypeScript
- **TypeORM** with PostgreSQL
- **Passport JWT** for authentication
- **Multer** for file uploads
- **Swagger** for API documentation
- **class-validator** & **class-transformer** for DTO validation

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and update values:
   ```bash
   cp .env.example .env
   ```
4. Ensure PostgreSQL is running and create the database:
   ```sql
   CREATE DATABASE job_tracker;
   ```
5. Start the application:
   ```bash
   npm run start:dev
   ```
6. Access Swagger docs at: `http://localhost:3000/api/docs`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USERNAME` | Database username | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` |
| `DB_NAME` | Database name | `job_tracker` |
| `JWT_SECRET` | JWT signing secret | - |

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login and get JWT token |

### Companies (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/companies` | List all companies |
| POST | `/companies` | Create a company |
| GET | `/companies/:id` | Get company with applications |
| PATCH | `/companies/:id` | Update company |
| DELETE | `/companies/:id` | Delete company |

### Applications (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/applications` | List applications (filtered, paginated) |
| POST | `/applications` | Create application |
| GET | `/applications/:id` | Get with status history + reminders |
| PATCH | `/applications/:id` | Update application |
| DELETE | `/applications/:id` | Delete application |
| POST | `/applications/:id/status` | Change status (records history) |
| POST | `/applications/:id/resume` | Upload resume file |
| GET | `/applications/stats` | Dashboard statistics |

### Reminders (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/reminders` | List upcoming reminders |
| POST | `/reminders` | Create reminder |
| PATCH | `/reminders/:id` | Update reminder |
| DELETE | `/reminders/:id` | Delete reminder |

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e
```

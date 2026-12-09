# Workforce Management Platform

A full-stack workforce management system that brings core HR operations into one workspace. It helps an organization manage its people, teams, attendance, leave, payroll, recruitment, performance, and employee records with role-based access.

## What the Platform Includes

### 1. Employee Management
- Create and maintain employee profiles.
- Manage employment details, status, contact information, and profile photos.
- Search, filter, sort, and export employee records.
- Archive employee profiles and restore them when needed.
- Control which employee information each role can access.

### 2. Organization Management
- Create and manage departments.
- Add department-specific designations.
- Assign employees and department heads.
- Maintain reporting relationships and department rosters.

### 3. Attendance and Shifts
- Employee check-in and check-out.
- Daily attendance registers and monthly summaries.
- Track late arrivals, early departures, worked time, and absences.
- Submit and review attendance correction requests.
- Configure work schedules and time-zone settings.

### 4. Leave Management
- Submit and track leave requests.
- Support casual, sick, earned, and unpaid leave.
- Review, approve, or reject requests according to role permissions.
- Manage annual leave allowances and balances.
- View the approved-leave calendar.

### 5. Salary and Payroll
- Configure employee salary structures.
- Add earning and deduction components using fixed amounts or percentages.
- Maintain salary revision history.
- Generate monthly payroll records and payslip PDFs.
- Restrict organization-wide payroll information to authorized HR roles.

### 6. Recruitment and Onboarding
- Create and manage job openings.
- Add candidates and track their application stages.
- Schedule interviews and record ratings and feedback.
- Move candidates through the hiring pipeline.
- Start employee onboarding for hired candidates.

### 7. Performance Management
- Set employee goals and measurable KPIs.
- Track goal progress.
- Support quarterly employee self-reviews.
- Allow managers to submit reviews and development feedback for their direct reports.

### 8. Documents, Notifications, and Reports
- Upload, view, download, and manage employee documents with access controls.
- Store profile photos and documents using Cloudinary.
- Receive in-app notifications and real-time updates.
- Publish role-targeted company announcements.
- View workforce reports and export data in CSV, XLSX, or PDF formats.

## User Roles and Permissions

The platform has four main roles. What each user can see and do depends on their role and reporting relationships.

| Role | Responsibilities |
|---|---|
| **Super Admin** | Highest-level workspace administrator. Can manage organization accounts and invite users across all supported roles, including Super Admins, HR Managers, Team Managers, and Employees. |
| **HR Manager** | Manages day-to-day HR operations across the organization, including employee records, departments, recruitment, attendance, leave, payroll, documents, performance, and reports. Can invite Team Managers and Employees, but cannot view or manage Super Admin accounts. |
| **Team Manager** | Works with their own records and assigned direct reports. Can manage permitted team workflows such as reviewing direct reports' leave requests, goals, and performance reviews. Does not have organization-wide HR access. |
| **Employee** | Uses the workspace for personal information and employee self-service, including their own profile, attendance, leave requests, permitted documents, goals, reviews, notifications, salary information, and payslips. |

Sensitive information and actions are restricted by backend role and record-level permissions. Hiding a screen in the interface is not the only access control.

## Invitations and Account Security

Super Admins can invite all workspace roles. HR Managers can invite Team Managers and Employees. Invitations are shared as manual links, expire after 24 hours, and can be revoked or regenerated from the workspace access panel. The server stores only a hash of each invitation token; accepting a link activates the account and consumes that token.

Email remains an account identifier, but the application does not send email. Forgot-password recovery and administrator reset links are disabled. Regular users can change a password only from an authenticated session using their current password. Public demo account passwords are locked so shared credentials stay usable.

## Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, TypeScript
- **Database:** MongoDB
- **Authentication:** JWT with HTTP-only cookies
- **File Storage:** Cloudinary
- **Access links:** Single-use, expiring invitation links
- **Real-time Updates:** Socket.IO

## Project Structure

```text
workforce-management-platform/
├── client/       # Next.js frontend (port 3000)
├── server/       # Express API (port 4000)
├── .gitignore
└── README.md
```

The frontend and backend are separate applications. Install dependencies and run each one from its own directory.

## Requirements

- Node.js 20.9 or later
- npm
- A MongoDB database (MongoDB Atlas is suitable)
- Cloudinary credentials for production file and profile-photo storage

## 1. Get the Project Ready

Clone the repository and enter the project directory:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd workforce-management-platform
```

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies in a second terminal:

```bash
cd client
npm install
```

## 2. Configure Environment Variables

### Backend

Create `server/.env` by copying `server/.env.example`.

Run this command from the `server` directory using PowerShell:

```powershell
Copy-Item .env.example .env
```

Set the following values in `server/.env`:

- `MONGODB_URI` — MongoDB connection string.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — two different, randomly generated secrets of at least 32 characters each.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` — configure Cloudinary for file and profile-photo storage.
- `CLIENT_ORIGIN` — set this to the exact frontend URL; generated invitation links use this origin.
- `ATTENDANCE_TIMEZONE` — set the IANA time zone used for attendance calculations, for example `Asia/Kolkata`.

Check `server/.env.example` for the exact variable names and any additional application settings.

### Frontend

The default local API URL is:

```text
http://localhost:4000/api
```

If needed, create `client/.env.local` and set:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Check `client/.env.example` for the expected variable name.

**Security:** Never commit `.env`, `.env.local`, credentials, database connection strings, JWT secrets, or private keys. Use your hosting provider's environment-variable settings for production.

## 3. Create the First Super Admin

There is no public sign-up page. Create the first administrator using the backend bootstrap command.

Add these three values to `server/.env` before running the command:

- `BOOTSTRAP_ADMIN_EMAIL`
- `BOOTSTRAP_ADMIN_NAME`
- `BOOTSTRAP_ADMIN_PASSWORD`

Run from the `server` directory:

```bash
npm run bootstrap:admin
```

Use the resulting account to sign in. Remove the bootstrap password from the environment after the initial account has been created.

## 4. Run the Project Locally

Keep two terminals open.

### Terminal 1 — Backend API

```bash
cd server
npm run dev
```

The API runs at:

```text
http://localhost:4000
```

Health endpoint:

```text
http://localhost:4000/api/health
```

### Terminal 2 — Frontend

```bash
cd client
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

Make sure MongoDB is reachable and the backend environment variables are configured before testing database-backed features.

## Production Deployment Checklist

Before making the application public:

1. Deploy the Express API and configure its production environment variables.
2. Deploy the Next.js frontend.
3. Set the frontend API URL to the deployed API URL.
4. Set `CLIENT_ORIGIN` on the backend to the exact deployed frontend origin.
5. Use HTTPS for both frontend and API.
6. Configure production MongoDB, the frontend `CLIENT_ORIGIN`, and Cloudinary credentials.
7. Keep secrets in the hosting provider's environment settings, not in source files.
8. Create or verify the initial Super Admin account.
9. Test login, invitation links, file uploads/downloads, and role permissions on the deployed site.

Invitations are shared manually; no email provider is configured. Forgot-password recovery is disabled. Production requires Cloudinary for durable file storage. Do not rely on local file storage for production uploads.

## Useful Checks

Run these commands from the relevant application directory.

### Frontend

```bash
npm run lint
npm run build
```

### Backend

```bash
npm run build
```

## Security Notes

- Do not commit environment files or production credentials.
- Use different, strong JWT access and refresh secrets.
- Keep the frontend and API on HTTPS in production.
- Set the backend's allowed frontend origin to the exact deployed frontend URL.
- Restrict access to production database and Cloudinary credentials.
- Never share administrator passwords, session cookies, or access tokens.

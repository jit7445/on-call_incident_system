# Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or Vercel Postgres)
- Git

## Installation

### 1. Clone and Install Dependencies
\`\`\`bash
git clone <your-repo>
cd on-call-system
npm install
\`\`\`

### 2. Database Setup

#### Option A: Local PostgreSQL
\`\`\`bash
# Create database
createdb on_call_system

# Run migrations
psql on_call_system < scripts/01-init-schema.sql
psql on_call_system < scripts/02-seed-demo-data.sql
\`\`\`

#### Option B: Vercel Postgres
\`\`\`bash
# Use Vercel dashboard to create postgres integration
# Set DATABASE_URL in environment
\`\`\`

### 3. Environment Variables
Create `.env.local`:
\`\`\`
DATABASE_URL=postgresql://user:password@localhost:5432/on_call_system
ESCALATION_JOB_TOKEN=your-secret-token-here
NEXT_PUBLIC_ESCALATION_JOB_TOKEN=your-secret-token-here (for demo only)
\`\`\`

### 4. Run Development Server
\`\`\`bash
npm run dev
\`\`\`

Visit http://localhost:3000

## Demo Data

The seed script creates:
- 5 users (4 engineers, 1 manager)
- 3 services
- 1 schedule with 4 engineers on 24-hour rotation

Users:
- Alice Johnson (engineer)
- Bob Smith (engineer)
- Charlie Brown (engineer)
- Eve Wilson (engineer)
- Diana Prince (manager)

## Testing the System

### 1. Create an Incident
1. Go to http://localhost:3000
2. Click "Report New Incident"
3. Fill in title, description, severity
4. Click "Report Incident"
5. Verify it's assigned to current on-call engineer

### 2. Acknowledge Incident
1. Click "Acknowledge" on the incident
2. Verify status changes to "Acknowledged"

### 3. Resolve Incident
1. Click "Resolve" on the incident
2. Verify status changes to "Resolved"

### 4. Test Escalation
1. Create an incident
2. Wait 15 minutes (or manually call `/api/escalation/check`)
3. Verify escalation alert in console
4. Check incident_events table for "escalated" entry

### 5. Check Current On-Call
\`\`\`bash
curl "http://localhost:3000/api/on-call/current?serviceId=1"
\`\`\`

Response:
\`\`\`json
{
  "user_id": 1,
  "user_name": "Alice Johnson",
  "user_email": "alice@company.com",
  "service_id": 1,
  "service_name": "API Server",
  "started_at": "2024-01-20T12:00:00Z",
  "ends_at": "2024-01-21T12:00:00Z"
}
\`\`\`

## Troubleshooting

### Database Connection Error
\`\`\`
error: role "user" does not exist
\`\`\`
Fix: Update DATABASE_URL with correct credentials

### Incidents Not Assigning
1. Check: Is there a schedule for this service?
   \`\`\`sql
   SELECT * FROM on_call_schedules WHERE service_id = 1;
   \`\`\`
2. Check: Are there members in the schedule?
   \`\`\`sql
   SELECT * FROM schedule_members WHERE schedule_id = 1;
   \`\`\`

### Escalation Not Triggering
1. Verify ESCALATION_JOB_TOKEN is set
2. Check logs for API calls
3. Manually trigger: `/api/escalation/check` with proper Bearer token

## Production Deployment

### Vercel
\`\`\`bash
# Connect GitHub repo
vercel login
vercel link

# Set environment variables in Vercel dashboard
# Enable Postgres integration

# Deploy
vercel
\`\`\`

### Environment Setup for Production
\`\`\`
DATABASE_URL=postgresql://user:password@host:5432/db
ESCALATION_JOB_TOKEN=<strong-random-token>
NODE_ENV=production
\`\`\`

### Enable Cron Jobs
Create `vercel.json`:
\`\`\`json
{
  "crons": [{
    "path": "/api/escalation/check",
    "schedule": "*/5 * * * *"
  }]
}
\`\`\`

### Database Backups
- Enable automated backups in Vercel Postgres
- Configure daily snapshots
- Test restore procedures quarterly

## Common Customizations

### Change Escalation Time
Edit `scripts/02-seed-demo-data.sql`:
\`\`\`sql
INSERT INTO escalation_rules (incident_id, escalate_after_minutes)
VALUES (1, 30); -- Change 15 to desired minutes
\`\`\`

### Add New Service
\`\`\`sql
INSERT INTO services (name, description, slack_channel)
VALUES ('New Service', 'Description', '#incidents');
\`\`\`

### Change Rotation Interval
\`\`\`sql
UPDATE on_call_schedules SET rotation_interval_hours = 12 WHERE id = 1;
\`\`\`

### Add Team Member
\`\`\`sql
INSERT INTO users (email, name, role, phone)
VALUES ('newuser@company.com', 'New User', 'engineer', '+1-555-0106');

INSERT INTO schedule_members (schedule_id, user_id, position_in_rotation)
VALUES (1, 6, 4); -- Add to 5th position in rotation

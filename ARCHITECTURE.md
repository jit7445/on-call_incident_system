# On-Call Incident Management System - Architecture Guide

## Overview

This is a production-ready on-call incident management system designed to handle incident lifecycle management, on-call scheduling, automatic escalation, and engineer notification.

## Core Components

### 1. Data Model

#### Users
- **Role Types**: `engineer` | `manager`
- **Fields**: id, email, name, role, phone
- **Purpose**: Represents team members who can be on-call or managers who receive escalations

#### Services
- **Purpose**: Entities that can have incidents (microservices, applications, etc.)
- **Fields**: id, name, description, slack_channel
- **Extensibility**: Can add ownership, SLA definitions, etc.

#### On-Call Schedules
- **Rotation Types**: `weekly` | `daily` | `custom`
- **Calculation**: Current on-call engineer = (time_elapsed / rotation_interval) % member_count
- **Formula Benefits**:
  - No database queries needed for current assignment (computed in real-time)
  - Handles gaps gracefully (wraps around members)
  - Schedule can be edited without breaking running logic

#### Incidents
- **State Machine**:
  \`\`\`
  triggered → acknowledged → resolved
           ↓
       escalated (after 15 min unacknowledged)
  \`\`\`
- **Automatic Assignment**: Assigned to current on-call engineer when triggered
- **Audit Trail**: All state changes logged in incident_events

#### Escalation Rules
- **Default Behavior**: Escalate to manager if not acknowledged within 15 minutes
- **Extensibility**: Can add escalation chains (manager → director → etc.)

### 2. API Endpoints

#### Incident Management
\`\`\`
POST   /api/incidents              Create incident (auto-assigns to current on-call)
GET    /api/incidents              List incidents with filtering
PATCH  /api/incidents/:id          Acknowledge or resolve incident
\`\`\`

#### On-Call Information
\`\`\`
GET    /api/on-call/current        Get current on-call engineer for service
\`\`\`

#### Schedules
\`\`\`
GET    /api/schedule/list          List all schedules with members
\`\`\`

#### Escalation (Background Job)
\`\`\`
GET    /api/escalation/check       Trigger escalation check (bearer token auth)
\`\`\`

### 3. Key Algorithms

#### Current On-Call Calculation
\`\`\`typescript
const scheduleStartTime = new Date(schedule.start_date).getTime();
const elapsed = now - scheduleStartTime;
const elapsedHours = elapsed / (1000 * 60 * 60);
const rotationCount = Math.floor(elapsedHours / schedule.rotation_interval_hours);
const currentIndex = rotationCount % members.length; // Current on-call person
\`\`\`

**Why this approach:**
- O(1) computation (no looping through historical data)
- Handles overlapping schedules naturally
- Deterministic (same result regardless of when you query)
- Supports retroactive queries (what was the schedule on day X?)

#### Escalation Check
\`\`\`
For each unresolved incident with an escalation rule:
  IF (current_time - triggered_time) >= escalation_minutes AND state == "triggered":
    1. Find escalation target (manager)
    2. Update escalation_triggered_at
    3. Log incident_event with "escalated" type
    4. Send notifications (console, email, etc.)
\`\`\`

### 4. Notification System

#### Implementation Pattern
\`\`\`typescript
sendNotification({
  type: "incident_triggered" | "incident_acknowledged" | "incident_resolved" | "escalation_alert",
  incident, service, assignedTo, escalatedTo, triggeredBy
})
\`\`\`

#### Current Output
- Console logs with timestamps and context
- Can be extended to:
  - Slack webhooks
  - PagerDuty integration
  - Email services
  - SMS gateways

### 5. Data Persistence

#### Audit Trail
Every state change creates an `incident_event` entry:
- What changed (event_type)
- Who made the change (user_id)
- When (created_at)
- Additional context (notes)

This enables:
- Incident playbooks and RCAs
- SLA calculations
- Team performance metrics
- Full incident history

## System Behaviors

### Incident Lifecycle

1. **Trigger**
   - External system/monitoring tool creates incident via `/api/incidents`
   - System looks up current on-call engineer
   - Incident auto-assigned to on-call engineer
   - Notification sent to assigned engineer
   - Escalation rule created (15-minute timeout)

2. **Acknowledge**
   - Engineer acknowledges incident via `/api/incidents/:id`
   - State changes to "acknowledged"
   - Escalation rule remains (could escalate if resolved takes too long)
   - Notification sent to stakeholders

3. **Resolve**
   - Engineer resolves incident via `/api/incidents/:id`
   - State changes to "resolved"
   - Escalation rule is satisfied
   - Resolution notification sent
   - Incident closed in audit log

4. **Escalation** (if not acknowledged)
   - Background job checks every 5 minutes (configurable)
   - If triggered incident older than 15 minutes:
     - Find escalation target (current manager)
     - Mark as escalated
     - Send escalation alert
     - Log event for audit trail

## Deployment Considerations

### Environment Variables
- `ESCALATION_JOB_TOKEN`: Bearer token for escalation job API (prevents unauthorized access)
- `DATABASE_URL`: PostgreSQL connection string

### Background Jobs
The escalation check endpoint (`/api/escalation/check`) should be called periodically:

**Option 1: Vercel Cron** (Recommended)
\`\`\`json
{
  "crons": [{
    "path": "/api/escalation/check",
    "schedule": "*/5 * * * *"
  }]
}
\`\`\`

**Option 2: External Scheduler** (e.g., cron.io, Upstash)
\`\`\`bash
curl -H "Authorization: Bearer YOUR_TOKEN" https://your-app.com/api/escalation/check
\`\`\`

**Option 3: Manual Polling** (Demo only)
Use the "Escalation Monitor" component in the UI to manually trigger checks.

### Database Setup
1. Run migration: `scripts/01-init-schema.sql`
2. Seed demo data: `scripts/02-seed-demo-data.sql`
3. Create indexes for performance (included in migration)

### Scaling Considerations
- **High Volume Incidents**: Use pagination in incident list endpoint
- **Large Schedules**: Query performance is O(log n) due to indexes
- **Many Escalations**: Consider read replicas for escalation check job
- **Real-time Updates**: Frontend uses 5-second polling; upgrade to WebSockets for sub-second latency

## Security Considerations

### Authentication
- Current: Demo with hardcoded user_id (1)
- Production: Integrate with:
  - OIDC/OAuth2 (GitHub, Google, SAML)
  - Session management
  - Role-based access control (RBAC)

### Authorization
- Only assigned engineer can acknowledge/resolve their incident
- Only managers can modify schedules
- Audit log is read-only after creation

### API Security
- Escalation endpoint protected by bearer token
- Input validation on all POST/PATCH endpoints
- SQL injection prevention (parameterized queries via @vercel/postgres)

## Testing Strategy

### Unit Tests
- Schedule calculation algorithm
- Escalation logic
- State machine transitions

### Integration Tests
- Create incident → verify assignment
- Acknowledge incident → verify state change
- Escalation job → verify notification

### Load Tests
- 1000 concurrent incidents
- Escalation job with 10K pending escalations
- Real-time dashboard refresh performance

## Future Enhancements

### Phase 2
- [ ] Multi-team/service hierarchy
- [ ] SLA tracking and breach alerts
- [ ] Incident templates
- [ ] Custom escalation chains
- [ ] Responder feedback loop

### Phase 3
- [ ] ML-based incident severity prediction
- [ ] Auto-remediation hooks
- [ ] Incident correlation
- [ ] Post-incident review workflows
- [ ] Team performance metrics/dashboards

### Phase 4
- [ ] ChatOps integration (Slack commands)
- [ ] Mobile app (React Native)
- [ ] Predictive scheduling (based on incident patterns)
- [ ] Multi-region failover

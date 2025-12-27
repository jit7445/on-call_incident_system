# Demo Walkthrough

This guide walks you through all features of the On-Call Incident Management System.

## Prerequisites
- System running on http://localhost:3000
- Database seeded with demo data
- All 5 demo users created (Alice, Bob, Charlie, Diana, Eve)

## Demo Scenario: Production Incident

### Scenario: API Server Outage
**Timestamp**: January 20, 2024, 2:30 PM

---

## Demo Flow (30 minutes)

### Part 1: Dashboard Overview (5 minutes)

**What to show:**
1. Visit http://localhost:3000
2. Point out three main sections:
   - **Right side**: Incident list (currently empty or filtered)
   - **Left sidebar top**: Current on-call widget showing who's on duty
   - **Left sidebar bottom**: "Report New Incident" form

**Key insight**: The system shows in real-time who can respond to incidents

**Current On-Call Widget:**
- Shows Alice Johnson (assuming current time is in her shift)
- Displays shift times: "Started at: Jan 20, 12:00 PM → Ends at: Jan 21, 12:00 PM"
- Pulsing green indicator shows engineer is available

---

### Part 2: Create First Incident (5 minutes)

**Action**: Create an incident

1. **Fill the form:**
   - **Title**: "API Server Returning 500 Errors"
   - **Description**: "Payment endpoint is failing with internal server errors. Affecting checkout flow."
   - **Severity**: Select "Critical"
   - Click "Report Incident"

2. **What happens automatically:**
   \`\`\`
   System finds current on-call: Alice Johnson
   Creates incident in database
   Assigns to Alice
   Logs "triggered" event
   Creates escalation rule (15 minute timeout)
   Sends notification
   \`\`\`

3. **Verify in UI:**
   - Incident appears in list immediately
   - Status shows "Triggered" (red badge)
   - Assigned to: Alice Johnson
   - Shows severity as "Critical" (red badge)

4. **Check notification (console logs):**
   \`\`\`
   [NOTIFICATION] 2024-01-20T14:30:00.000Z - INCIDENT TRIGGERED
     Service: API Server
     Title: API Server Returning 500 Errors
     Severity: critical
     Assigned to: Alice Johnson
   \`\`\`

**Key insight**: Incidents are auto-assigned to current on-call engineer - no manual routing needed.

---

### Part 3: Engineer Acknowledges (3 minutes)

**Scenario**: Alice sees notification and acknowledges incident

1. **Click "Acknowledge" button on incident**
   - Button becomes disabled briefly
   - Status changes from "Triggered" to "Acknowledged" (yellow badge)

2. **What happens:**
   \`\`\`
   State updated: triggered → acknowledged
   acknowledged_at timestamp recorded
   Incident event logged
   Notification sent to stakeholders
   \`\`\`

3. **Check notification:**
   \`\`\`
   [NOTIFICATION] 2024-01-20T14:30:15.000Z - INCIDENT ACKNOWLEDGED
     Service: API Server
     Incident: API Server Returning 500 Errors
     Acknowledged by: Unknown
   \`\`\`

**Key insight**: Acknowledged prevents escalation. Incident is being actively handled.

---

### Part 4: Test Escalation Job (5 minutes)

**Scenario**: What if Alice didn't acknowledge? Show escalation in action.

1. **Create second incident** (different service):
   - **Title**: "Payment Service Database Connection Timeout"
   - **Severity**: "High"
   - Click "Report Incident"

2. **Do NOT acknowledge this one** - let it sit

3. **Trigger escalation check manually:**
   - Find "Escalation Monitor" component (if visible)
   - Or use curl:
   \`\`\`bash
   curl -H "Authorization: Bearer secret-escalation-token" \
     http://localhost:3000/api/escalation/check
   \`\`\`

4. **Escalation Job Response:**
   \`\`\`json
   {
     "success": true,
     "escalated": 1,
     "checkedAt": "2024-01-20T14:45:00Z"
   }
   \`\`\`

5. **Check console for escalation notification:**
   \`\`\`
   [NOTIFICATION] 2024-01-20T14:45:00.000Z - ESCALATION ALERT
     Service: Payment Service
     Incident: Payment Service Database Connection Timeout
     Escalated to: Diana Prince
     Reason: Not acknowledged within 15 minutes
   \`\`\`

**Key insight**: Escalation happens automatically if engineer doesn't respond in time.

---

### Part 5: Resolve Incident (2 minutes)

**Scenario**: Alice fixed the issue. Resolve the first incident.

1. **On the acknowledged incident, click "Resolve"**
   - Status changes to "Resolved" (green badge)

2. **What happens:**
   \`\`\`
   State updated: acknowledged → resolved
   resolved_at timestamp recorded
   Escalation rule satisfied
   Incident event logged
   Notification sent
   \`\`\`

3. **Check notification:**
   \`\`\`
   [NOTIFICATION] 2024-01-20T14:50:00.000Z - INCIDENT RESOLVED
     Service: API Server
     Incident: API Server Returning 500 Errors
     Resolved by: Unknown
   \`\`\`

**Key insight**: Resolved closes the incident lifecycle.

---

### Part 6: View Schedules (5 minutes)

**Show on-call rotation setup**

1. **In a separate window, create schedules view:**
   - Add component to sidebar or create `/schedules` page
   - Show schedule information

2. **What's displayed:**
   - Service: "API Server"
   - Rotation: Daily (24-hour shifts)
   - Rotation order:
     \`\`\`
     1. Alice Johnson (alice@company.com)
     2. Bob Smith (bob@company.com)
     3. Charlie Brown (charlie@company.com)
     4. Eve Wilson (eve@company.com)
     \`\`\`

3. **Explain rotation:**
   - Alice: Today 12 PM → Tomorrow 12 PM
   - Bob: Tomorrow 12 PM → Day after 12 PM
   - And so on...

4. **Time-based calculation:**
   - "Who's on-call is calculated from start date + elapsed time"
   - Deterministic: Always same result
   - Supports past queries: "Who was on-call 3 days ago?"

---

### Part 7: Test API Directly (3 minutes)

**Show that system is fully API-driven**

\`\`\`bash
# Create incident via API
curl -X POST http://localhost:3000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{
    "service_id": 2,
    "title": "Database Slow Queries",
    "severity": "high",
    "description": "Query response time exceeds 10 seconds"
  }'

# Get current on-call engineer
curl http://localhost:3000/api/on-call/current?serviceId=1

# List incidents
curl http://localhost:3000/api/incidents?state=triggered

# Acknowledge incident
curl -X PATCH http://localhost:3000/api/incidents/1 \
  -H "Content-Type: application/json" \
  -d '{"action": "acknowledge", "user_id": 1}'
\`\`\`

**Key insight**: System is headless - any monitoring tool can integrate.

---

## Demo Talking Points

### 1. Automatic Assignment
- Show how incident was auto-assigned to current on-call
- **Why**: Manual assignment causes delays, mistakes
- **Benefit**: No ops team needed for routing

### 2. State Machine
- Show triggered → acknowledged → resolved flow
- **Why**: Clear accountability and progress tracking
- **Benefit**: Easy to implement in any system (3 states)

### 3. Escalation
- Show how unacknowledged incidents automatically escalate
- **Why**: Ensures high-severity incidents get attention
- **Benefit**: Prevents incidents from being lost/forgotten

### 4. Audit Trail
- Show incident_events table (query in postgres)
  \`\`\`sql
  SELECT * FROM incident_events WHERE incident_id = 1;
  \`\`\`
- **Why**: Compliance, RCA, metrics
- **Benefit**: Complete incident history for review

### 5. Scheduling
- Show on-call rotation
- **Why**: Fair distribution of on-call burden
- **Benefit**: Team knows who's available without checking

### 6. API-First Design
- Show REST endpoints
- **Why**: Integration with monitoring (Datadog, New Relic, etc.)
- **Benefit**: Works with any observability platform

---

## Advanced Demo Topics (Optional)

### Multi-Service Scenario
1. Create incidents for different services
2. Show each has independent on-call rotation
3. Show escalation routed to correct manager per service

### High-Volume Test
1. Create 10 incidents in rapid succession
2. Show dashboard handles load
3. Show escalation job processes all in batch

### Time-Based Rotation Change
1. Modify start_date of schedule
2. Show on-call assignment changes automatically
3. Explain how deterministic calculation enables this

### Integration Demo
1. Show how external system (monitoring tool) would POST to `/api/incidents`
2. Walk through incident creation flow
3. Explain notification integration points (Slack webhook, PagerDuty, etc.)

---

## Common Questions

### Q: What if on-call engineer is unavailable?
**A**: 
1. Engineer acknowledges incident (or doesn't)
2. After 15 minutes unacknowledged → escalates to manager
3. Manager can resolve or reassign manually
4. In future: add "backup on-call" scheduling

### Q: How does it scale to 1000 engineers?
**A**:
1. Rotation still O(1) calculation
2. Escalation job indexed on unresolved incidents
3. Can split escalation jobs by service
4. Use read replicas for reporting

### Q: Can I change the 15-minute escalation time?
**A**: Yes, update `escalation_rules` table when creating rule:
\`\`\`sql
INSERT INTO escalation_rules (incident_id, escalate_after_minutes)
VALUES (1, 30); -- Change 15 to desired value
\`\`\`

### Q: How does it integrate with Slack?
**A**: 
1. In `sendNotification()`, add Slack webhook
2. Send POST to `https://hooks.slack.com/...`
3. Format message with incident details
4. Slack users see incident cards

### Q: Is this HIPAA/SOC2 compliant?
**A**:
1. Has audit trail (good for compliance)
2. Needs: encryption at rest, encryption in transit, access controls, automated backups
3. Current implementation is foundation - add these for compliance

---

## Troubleshooting During Demo

### Incident not appearing
- Check browser refresh (5-second auto-refresh should work)
- Verify database is running
- Check browser console for errors

### Escalation not triggering
- Verify ESCALATION_JOB_TOKEN is set in env
- Check API response for auth errors
- Ensure incident is older than 15 minutes

### Current on-call not updating
- Calculation is based on system time
- Clear browser cache if necessary
- Refresh page

### Database errors
- Confirm database is running
- Check DATABASE_URL in env
- Verify seed data was loaded: `SELECT COUNT(*) FROM users;` should return 5

---

## Demo Script (Live Coding Optional)

If you want to add escalation notification during demo:

\`\`\`typescript
// Add to sendNotification() switch case
case "escalation_alert":
  console.log(`[SLACK] #management: ESCALATION NEEDED`)
  console.log(`  ${payload.incident.title}`)
  console.log(`  Service: ${payload.service.name}`)
  console.log(`  Escalated to @${payload.escalatedTo?.name}`)
  break
\`\`\`

This simulates Slack integration without leaving your app.

---

## Post-Demo Discussion

**Highlight value proposition:**

1. **Eliminates manual routing** → Faster response
2. **Ensures escalation** → No incidents slip through
3. **Provides audit trail** → Compliance ready
4. **API-first** → Works with any monitoring tool
5. **Deterministic scheduling** → No database lookups needed

**Suggested next steps:**
- Integrate with your monitoring platform
- Add custom escalation chains
- Set up Slack/email notifications
- Build SLA tracking on top

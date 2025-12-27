# API Reference

## Base URL
\`\`\`
http://localhost:3000/api
\`\`\`

## Incidents

### Create Incident
\`\`\`http
POST /incidents
Content-Type: application/json

{
  "service_id": 1,
  "title": "API Server Down",
  "description": "500 errors on /api/users endpoint",
  "severity": "critical"
}
\`\`\`

**Response (201 Created):**
\`\`\`json
{
  "id": 42,
  "service_id": 1,
  "title": "API Server Down",
  "description": "500 errors on /api/users endpoint",
  "severity": "critical",
  "state": "triggered",
  "assigned_to": 1,
  "triggered_at": "2024-01-20T14:30:00Z",
  "created_at": "2024-01-20T14:30:00Z",
  "updated_at": "2024-01-20T14:30:00Z"
}
\`\`\`

**Error Responses:**
\`\`\`json
{ "error": "Missing required fields: service_id, title" }
{ "error": "Service not found" }
{ "error": "No on-call engineer available for this service" }
\`\`\`

---

### List Incidents
\`\`\`http
GET /incidents?state=triggered&serviceId=1
\`\`\`

**Query Parameters:**
- `state` (optional): `triggered` | `acknowledged` | `resolved`
- `serviceId` (optional): Filter by service ID

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 42,
    "service_id": 1,
    "title": "API Server Down",
    "state": "triggered",
    "severity": "critical",
    "assigned_to": 1,
    "assigned_to_name": "Alice Johnson",
    "service_name": "API Server",
    "triggered_at": "2024-01-20T14:30:00Z",
    "acknowledged_at": null,
    "resolved_at": null,
    "created_at": "2024-01-20T14:30:00Z",
    "updated_at": "2024-01-20T14:30:00Z"
  }
]
\`\`\`

---

### Update Incident
\`\`\`http
PATCH /incidents/:id
Content-Type: application/json

{
  "action": "acknowledge",
  "user_id": 1
}
\`\`\`

**Actions:**
- `acknowledge`: Mark incident as acknowledged
- `resolve`: Mark incident as resolved

**Response (200 OK):**
Returns updated incident object (same as list response)

**Error Responses:**
\`\`\`json
{ "error": "Can only acknowledge triggered incidents" }
{ "error": "Incident is already resolved" }
\`\`\`

---

## On-Call

### Get Current On-Call Engineer
\`\`\`http
GET /on-call/current?serviceId=1
\`\`\`

**Query Parameters:**
- `serviceId` (required): Service ID

**Response (200 OK):**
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

**Error Responses:**
\`\`\`json
{ "error": "Missing required parameter: serviceId" }
{ "error": "No on-call engineer available for this service" }
\`\`\`

---

## Schedules

### List Schedules
\`\`\`http
GET /schedule/list
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "service_id": 1,
    "rotation_type": "daily",
    "rotation_interval_hours": 24,
    "start_date": "2024-01-18T12:00:00Z",
    "created_at": "2024-01-20T10:00:00Z",
    "service": {
      "id": 1,
      "name": "API Server"
    },
    "members": [
      {
        "id": 1,
        "name": "Alice Johnson",
        "email": "alice@company.com",
        "position_in_rotation": 0
      },
      {
        "id": 2,
        "name": "Bob Smith",
        "email": "bob@company.com",
        "position_in_rotation": 1
      }
    ]
  }
]
\`\`\`

---

## Escalation (Background Job)

### Trigger Escalation Check
\`\`\`http
GET /escalation/check
Authorization: Bearer YOUR_TOKEN
\`\`\`

**Headers:**
- `Authorization: Bearer {ESCALATION_JOB_TOKEN}` (required)

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "escalated": 2,
  "checkedAt": "2024-01-20T14:35:00Z"
}
\`\`\`

**Error Responses:**
\`\`\`json
{ "error": "Unauthorized" }
{ "error": "Failed to process escalations" }
\`\`\`

---

## Database Queries

### Get All Incidents (with details)
\`\`\`sql
SELECT i.*, 
       u.name as assigned_to_name,
       s.name as service_name
FROM incidents i
LEFT JOIN users u ON i.assigned_to = u.id
LEFT JOIN services s ON i.service_id = s.id
ORDER BY i.triggered_at DESC;
\`\`\`

### Get Incident Audit Trail
\`\`\`sql
SELECT * FROM incident_events 
WHERE incident_id = 42
ORDER BY created_at ASC;
\`\`\`

### Get Current On-Call for Service
\`\`\`sql
SELECT u.* FROM users u
WHERE u.id = (
  SELECT sm.user_id 
  FROM schedule_members sm
  JOIN on_call_schedules ocs ON sm.schedule_id = ocs.id
  WHERE ocs.service_id = 1
  ORDER BY sm.position_in_rotation ASC
  LIMIT 1
  OFFSET (
    FLOOR(EXTRACT(EPOCH FROM NOW() - ocs.start_date) / 3600 / ocs.rotation_interval_hours)
  ) % (SELECT COUNT(*) FROM schedule_members WHERE schedule_id = ocs.id)
);
\`\`\`

### Find Unresolved Incidents Pending Escalation
\`\`\`sql
SELECT i.*, er.escalate_after_minutes
FROM incidents i
JOIN escalation_rules er ON i.id = er.incident_id
WHERE i.state != 'resolved' 
AND er.escalation_triggered_at IS NULL
AND (EXTRACT(EPOCH FROM NOW() - i.triggered_at) / 60) >= er.escalate_after_minutes;
\`\`\`

---

## Rate Limiting

Not currently implemented. Recommended for production:
- `/api/incidents`: 100 requests/minute
- `/api/escalation/check`: 1 request/minute (background job)
- Other endpoints: 1000 requests/minute

---

## Status Codes

- `200 OK`: Success
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Auth token missing/invalid
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

---

## Pagination

Not currently implemented. For large incident lists:
\`\`\`http
GET /incidents?page=1&limit=50
\`\`\`

Would return:
\`\`\`json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 342,
    "pages": 7
  }
}

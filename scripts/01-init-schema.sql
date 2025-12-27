-- Users table for engineers and managers
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'engineer', -- engineer, manager
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Services table (what can have incidents)
CREATE TABLE services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  slack_channel VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- On-call schedules
CREATE TABLE on_call_schedules (
  id SERIAL PRIMARY KEY,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  rotation_type VARCHAR(50) NOT NULL DEFAULT 'weekly', -- weekly, daily, custom
  rotation_interval_hours INTEGER DEFAULT 24,
  start_date TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Members in a rotation with their position
CREATE TABLE schedule_members (
  id SERIAL PRIMARY KEY,
  schedule_id INTEGER NOT NULL REFERENCES on_call_schedules(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  position_in_rotation INTEGER NOT NULL, -- 0-indexed position
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(schedule_id, user_id)
);

-- Incidents
CREATE TABLE incidents (
  id SERIAL PRIMARY KEY,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  severity VARCHAR(50) NOT NULL DEFAULT 'medium', -- low, medium, high, critical
  state VARCHAR(50) NOT NULL DEFAULT 'triggered', -- triggered, acknowledged, resolved
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  acknowledged_at TIMESTAMP,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Escalation rules and history
CREATE TABLE escalation_rules (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  escalate_after_minutes INTEGER NOT NULL DEFAULT 15,
  escalated_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  escalation_triggered_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit log of incident events
CREATE TABLE incident_events (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL, -- triggered, acknowledged, resolved, escalated, comment
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for common queries
CREATE INDEX idx_incidents_state ON incidents(state);
CREATE INDEX idx_incidents_service ON incidents(service_id);
CREATE INDEX idx_incidents_assigned ON incidents(assigned_to);
CREATE INDEX idx_schedule_members_schedule ON schedule_members(schedule_id);
CREATE INDEX idx_escalation_rules_incident ON escalation_rules(incident_id);
CREATE INDEX idx_incident_events_incident ON incident_events(incident_id);

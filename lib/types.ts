// Type definitions for the incident system

export interface User {
  id: number
  email: string
  name: string
  role: "engineer" | "manager"
  phone?: string
  created_at: string
}

export interface Service {
  id: number
  name: string
  description?: string
  slack_channel?: string
  created_at: string
}

export interface OnCallSchedule {
  id: number
  service_id: number
  rotation_type: "weekly" | "daily" | "custom"
  rotation_interval_hours: number
  start_date: string
  created_at: string
}

export interface ScheduleMember {
  id: number
  schedule_id: number
  user_id: number
  position_in_rotation: number
  created_at: string
}

export interface Incident {
  id: number
  service_id: number
  title: string
  description?: string
  severity: "low" | "medium" | "high" | "critical"
  state: "triggered" | "acknowledged" | "resolved"
  assigned_to?: number
  triggered_at: string
  acknowledged_at?: string
  resolved_at?: string
  created_at: string
  updated_at: string
}

export interface EscalationRule {
  id: number
  incident_id: number
  escalate_after_minutes: number
  escalated_to?: number
  escalation_triggered_at?: string
  created_at: string
}

export interface IncidentEvent {
  id: number
  incident_id: number
  event_type: string
  user_id?: number
  notes?: string
  created_at: string
}

export interface OnCallAssignment {
  user_id: number
  user_name: string
  user_email: string
  service_id: number
  service_name: string
  started_at: string
  ends_at: string
}

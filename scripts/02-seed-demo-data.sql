-- Seed demo data for testing

-- Insert demo users
INSERT INTO users (email, name, role, phone) VALUES
('alice@company.com', 'Alice Johnson', 'engineer', '+1-555-0101'),
('bob@company.com', 'Bob Smith', 'engineer', '+1-555-0102'),
('charlie@company.com', 'Charlie Brown', 'engineer', '+1-555-0103'),
('diana@company.com', 'Diana Prince', 'manager', '+1-555-0104'),
('eve@company.com', 'Eve Wilson', 'engineer', '+1-555-0105')
ON CONFLICT (email) DO NOTHING;

-- Insert demo services
INSERT INTO services (name, description, slack_channel) VALUES
('API Server', 'Core REST API service', '#api-incidents'),
('Payment Service', 'Payment processing system', '#payment-incidents'),
('Auth Service', 'Authentication and authorization', '#auth-incidents')
ON CONFLICT DO NOTHING;

-- Insert on-call schedule (assuming services exist)
INSERT INTO on_call_schedules (service_id, rotation_type, rotation_interval_hours, start_date) VALUES
(1, 'daily', 24, NOW() - INTERVAL '48 hours')
ON CONFLICT DO NOTHING;

-- Insert schedule members (rotation order)
INSERT INTO schedule_members (schedule_id, user_id, position_in_rotation) VALUES
(1, 1, 0),
(1, 2, 1),
(1, 3, 2),
(1, 5, 3)
ON CONFLICT DO NOTHING;

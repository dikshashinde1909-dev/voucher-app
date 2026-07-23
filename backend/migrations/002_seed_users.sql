-- Sample users for each role. Password for all seed accounts: "Password123!"
-- Hash generated with bcryptjs (10 rounds). Replace/remove before production use.

INSERT INTO users (name, email, password_hash, role, department, employee_code)
VALUES
  ('Asha Patil', 'employee@example.com', '$2a$10$f0vvB1iCEtv2aNEEmUNcgOOEKRqbqMSIWYNd.9giggCFNzXw33x0y', 'employee', 'Engineering', 'EMP-101'),
  ('Rahul Deshmukh', 'director@example.com', '$2a$10$f0vvB1iCEtv2aNEEmUNcgOOEKRqbqMSIWYNd.9giggCFNzXw33x0y', 'director', 'Management', NULL),
  ('Neha Kulkarni', 'accounts@example.com', '$2a$10$f0vvB1iCEtv2aNEEmUNcgOOEKRqbqMSIWYNd.9giggCFNzXw33x0y', 'accounts', 'Finance', NULL)
ON CONFLICT (email) DO NOTHING;

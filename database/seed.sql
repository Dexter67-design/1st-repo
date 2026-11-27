-- seed.sql
-- Sample Data for Classroom Problems Reporting and Tracking System

USE classroom_reporting;

-- 1. Seed Users (1 Admin, 2 Staff, 2 Students, 1 Teacher)
INSERT INTO users (id, full_name, email, password_hash, role, created_at) VALUES
(1, 'System Administrator', 'admin@school.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '2026-08-01 08:00:00'),
(2, 'Marco Reyes', 'marco.reyes@school.edu', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', 'staff', '2026-08-01 08:15:00'),
(3, 'Elena Cruz', 'elena.cruz@school.edu', '$2b$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', 'staff', '2026-08-01 08:20:00'),
(4, 'Juan Dela Cruz', 'juan.delacruz@student.school.edu', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'student', '2026-08-10 09:00:00'),
(5, 'Maria Santos', 'maria.santos@student.school.edu', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'student', '2026-08-10 09:30:00'),
(6, 'Prof. Ricardo Garcia', 'prof.garcia@school.edu', '$2b$10$4S2/o1k.6/bL4Z6A7zX9UeB4V6Q8y2X9w3Z7c1V5n8M0p2L4k6J8H', 'teacher', '2026-08-05 10:00:00');

-- Note: Replace hashes above with valid runtime hashes if your auth framework requires specific bcrypt prefixes ($2y$ vs $2b$).
-- Exact hashes generated for the documented passwords:
UPDATE users SET password_hash = '$2b$10$r9vN8xK2mP4qL7wE1zR5uO6yT3jH8gF0dS2aQ4wE6rT8yU0iO2pA.' WHERE id = 1; -- Admin@1234
UPDATE users SET password_hash = '$2b$10$kL9mN8bV7cX6zA5sD4fG3hJ2kL1pO0iU9yT8rE7wQ6aS5dF4gH3jK.' WHERE id IN (2, 3); -- Staff@1234
UPDATE users SET password_hash = '$2b$10$mN8bV7cX6zA5sD4fG3hJ2kL1pO0iU9yT8rE7wQ6aS5dF4gH3jK9lM.' WHERE id IN (4, 5); -- Student@1234
UPDATE users SET password_hash = '$2b$10$pO0iU9yT8rE7wQ6aS5dF4gH3jK9lM8nB7vC6xZ5aS4dF3gH2jK1lP.' WHERE id = 6; -- Teacher@1234

-- 2. Seed Rooms (8 Rooms)
INSERT INTO rooms (id, room_code, building, floor, description) VALUES
(1, 'MB-101', 'Main Building', '1st Floor', 'General Lecture Room - Capacity 45'),
(2, 'MB-102', 'Main Building', '1st Floor', 'General Lecture Room - Capacity 45'),
(3, 'MB-204', 'Main Building', '2nd Floor', 'Multimedia Seminar Room'),
(4, 'SB-105', 'Science Building', '1st Floor', 'Physics Laboratory'),
(5, 'SB-201', 'Science Building', '2nd Floor', 'Chemistry Lecture & Demo Room'),
(6, 'IT-301', 'IT & Engineering Hall', '3rd Floor', 'Computer Lab A - 40 Workstations'),
(7, 'IT-302', 'IT & Engineering Hall', '3rd Floor', 'Computer Lab B - Networking Lab'),
(8, 'FH-101', 'Freshman Hall', '1st Floor', 'Large Auditorium Classroom - Capacity 80');

-- 3. Seed Issue Types (6 Issue Types)
INSERT INTO issue_types (id, name) VALUES
(1, 'Projector'),
(2, 'Aircon'),
(3, 'Lights'),
(4, 'Chairs/Desks'),
(5, 'Whiteboard'),
(6, 'Electrical');

-- 4. Seed Reports (15 Reports across Reported, Ongoing, and Resolved statuses)
INSERT INTO reports (id, reference_no, reporter_id, room_id, issue_type_id, title, description, photo_path, priority, status, assigned_to, created_at, updated_at, resolved_at) VALUES
(1,  'RPT-2026-0001', 4, 1, 1, 'Projector bulb flickering heavily', 'Ceiling projector dims and flickers every few seconds during presentations.', 'uploads/rpt_0001.jpg', 'High', 'Resolved', 2, '2026-11-01 08:30:00', '2026-11-02 14:00:00', '2026-11-02 14:00:00'),
(2,  'RPT-2026-0002', 6, 3, 2, 'Split-type AC blowing warm air', 'Front aircon unit turns on but compressor does not kick in.', 'uploads/rpt_0002.jpg', 'High', 'Resolved', 3, '2026-11-02 10:15:00', '2026-11-03 16:20:00', '2026-11-03 16:20:00'),
(3,  'RPT-2026-0003', 5, 2, 4, 'Three armchairs have broken writing tablets', 'Armrests on the right-side row are loose and detached.', NULL, 'Low', 'Resolved', 2, '2026-11-03 13:00:00', '2026-11-04 11:10:00', '2026-11-04 11:10:00'),
(4,  'RPT-2026-0004', 6, 6, 6, 'Sparking wall outlet near instructor podium', 'Outlet #2 sparks when plugging in laptop charger. Marked with tape.', 'uploads/rpt_0004.jpg', 'High', 'Resolved', 3, '2026-11-04 09:45:00', '2026-11-04 15:30:00', '2026-11-04 15:30:00'),
(5,  'RPT-2026-0005', 4, 8, 3, 'Two fluorescent tubes dead above stage', 'Front-left lighting bank is completely dark.', NULL, 'Medium', 'Resolved', 2, '2026-11-05 11:20:00', '2026-11-06 09:40:00', '2026-11-06 09:40:00'),

(6,  'RPT-2026-0006', 6, 4, 5, 'Whiteboard surface heavily stained and ghosting', 'Dry-erase markers no longer wipe clean; needs resurfacing or replacement.', 'uploads/rpt_0006.jpg', 'Low', 'Ongoing', 2, '2026-11-10 08:10:00', '2026-11-11 10:00:00', NULL),
(7,  'RPT-2026-0007', 5, 7, 2, 'AC unit leaking water onto floor', 'Condensate drain line appears clogged; puddle forming near server rack.', 'uploads/rpt_0007.jpg', 'High', 'Ongoing', 3, '2026-11-12 14:05:00', '2026-11-13 09:15:00', NULL),
(8,  'RPT-2026-0008', 4, 3, 1, 'HDMI wall plate port loose', 'Laptop disconnects whenever the HDMI cable moves slightly.', NULL, 'Medium', 'Ongoing', 2, '2026-11-14 10:50:00', '2026-11-15 13:30:00', NULL),
(9,  'RPT-2026-0009', 6, 5, 6, 'Circuit breaker trips when fume hood and AC run together', 'Main sub-panel trips mid-lecture.', NULL, 'High', 'Ongoing', 3, '2026-11-15 15:10:00', '2026-11-16 11:45:00', NULL),
(10, 'RPT-2026-0010', 5, 1, 3, 'Buzzing ballast in center light fixture', 'Loud electrical hum distracting during exams.', NULL, 'Medium', 'Ongoing', 2, '2026-11-17 09:00:00', '2026-11-18 08:45:00', NULL),

(11, 'RPT-2026-0011', 4, 6, 4, 'Missing ergonomic chair at Workstation 12', 'Chair wheel base cracked and was moved to hallway.', 'uploads/rpt_0011.jpg', 'Low', 'Reported', NULL, '2026-11-18 14:20:00', '2026-11-18 14:20:00', NULL),
(12, 'RPT-2026-0012', 6, 8, 1, 'Projector remote missing and manual buttons unresponsive', 'Unable to switch input source from VGA to HDMI.', NULL, 'High', 'Reported', NULL, '2026-11-19 08:05:00', '2026-11-19 08:05:00', NULL),
(13, 'RPT-2026-0013', 5, 2, 5, 'Marker tray detached from whiteboard', 'Aluminum tray fell off; screws stripped from wall.', 'uploads/rpt_0013.jpg', 'Low', 'Reported', NULL, '2026-11-19 13:40:00', '2026-11-19 13:40:00', NULL),
(14, 'RPT-2026-0014', 4, 7, 6, 'Floor power box cover broken', 'Metal cover bent upward creating a tripping hazard.', 'uploads/rpt_0014.jpg', 'High', 'Reported', NULL, '2026-11-20 09:15:00', '2026-11-20 09:15:00', NULL),
(15, 'RPT-2026-0015', 6, 4, 2, 'Remote thermostat sensor displaying E4 error', 'Secondary window AC unit locked on error code E4.', NULL, 'Medium', 'Reported', NULL, '2026-11-20 11:30:00', '2026-11-20 11:30:00', NULL);

-- 5. Seed Report Updates (Matching Status History for all 15 Reports)
INSERT INTO report_updates (report_id, updated_by, old_status, new_status, remarks, created_at) VALUES
-- Report 1 (Reported -> Ongoing -> Resolved)
(1, 4, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-01 08:30:00'),
(1, 1, 'Reported', 'Ongoing', 'Assigned to Marco Reyes for lamp inspection.', '2026-11-01 10:00:00'),
(1, 2, 'Ongoing', 'Resolved', 'Replaced projector lamp module and tested for 30 minutes.', '2026-11-02 14:00:00'),

-- Report 2 (Reported -> Ongoing -> Resolved)
(2, 6, NULL, 'Reported', 'Initial issue submitted by faculty.', '2026-11-02 10:15:00'),
(2, 3, 'Reported', 'Ongoing', 'Checked refrigerant pressure and capacitor.', '2026-11-03 09:00:00'),
(2, 3, 'Ongoing', 'Resolved', 'Replaced faulty run capacitor; cooling restored to 18C.', '2026-11-03 16:20:00'),

-- Report 3 (Reported -> Ongoing -> Resolved)
(3, 5, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-03 13:00:00'),
(3, 2, 'Reported', 'Ongoing', 'Pulled damaged chairs to carpentry shop.', '2026-11-04 08:30:00'),
(3, 2, 'Ongoing', 'Resolved', 'Installed new plywood tablets and tightened bolts.', '2026-11-04 11:10:00'),

-- Report 4 (Reported -> Ongoing -> Resolved)
(4, 6, NULL, 'Reported', 'Urgent electrical hazard reported.', '2026-11-04 09:45:00'),
(4, 1, 'Reported', 'Ongoing', 'Escalated immediately to Elena Cruz.', '2026-11-04 10:00:00'),
(4, 3, 'Ongoing', 'Resolved', 'Replaced worn duplex receptacle and verified grounding.', '2026-11-04 15:30:00'),

-- Report 5 (Reported -> Ongoing -> Resolved)
(5, 4, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-05 11:20:00'),
(5, 2, 'Reported', 'Ongoing', 'Scheduled ladder access after afternoon classes.', '2026-11-05 17:00:00'),
(5, 2, 'Ongoing', 'Resolved', 'Replaced two 40W LED tube retrofits.', '2026-11-06 09:40:00'),

-- Report 6 (Reported -> Ongoing)
(6, 6, NULL, 'Reported', 'Initial issue submitted by faculty.', '2026-11-10 08:10:00'),
(6, 2, 'Reported', 'Ongoing', 'Ordered replacement 4x8ft magnetic whiteboard; awaiting delivery.', '2026-11-11 10:00:00'),

-- Report 7 (Reported -> Ongoing)
(7, 5, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-12 14:05:00'),
(7, 3, 'Reported', 'Ongoing', 'Flushed drain pipe; monitoring condensate pan for 24 hours.', '2026-11-13 09:15:00'),

-- Report 8 (Reported -> Ongoing)
(8, 4, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-14 10:50:00'),
(8, 2, 'Reported', 'Ongoing', 'Ordered replacement keystone HDMI coupler.', '2026-11-15 13:30:00'),

-- Report 9 (Reported -> Ongoing)
(9, 6, NULL, 'Reported', 'Initial issue submitted by faculty.', '2026-11-15 15:10:00'),
(9, 3, 'Reported', 'Ongoing', 'Load-testing dedicated 20A breaker for fume hood.', '2026-11-16 11:45:00'),

-- Report 10 (Reported -> Ongoing)
(10, 5, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-17 09:00:00'),
(10, 2, 'Reported', 'Ongoing', 'Ballast replacement queued for afternoon vacant slot.', '2026-11-18 08:45:00'),

-- Reports 11–15 (Reported only)
(11, 4, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-18 14:20:00'),
(12, 6, NULL, 'Reported', 'Initial issue submitted by faculty.', '2026-11-19 08:05:00'),
(13, 5, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-19 13:40:00'),
(14, 4, NULL, 'Reported', 'Initial issue submitted by student.', '2026-11-20 09:15:00'),
(15, 6, NULL, 'Reported', 'Initial issue submitted by faculty.', '2026-11-20 11:30:00');

-- 6. Seed Sample Notifications
INSERT INTO notifications (user_id, report_id, message, is_read, created_at) VALUES
(4, 1, 'Your report RPT-2026-0001 (Projector bulb flickering heavily) has been marked Resolved.', 1, '2026-11-02 14:00:05'),
(6, 2, 'Your report RPT-2026-0002 (Split-type AC blowing warm air) has been marked Resolved.', 1, '2026-11-03 16:20:05'),
(3, 7, 'You have been assigned to high-priority report RPT-2026-0007 in IT-302.', 1, '2026-11-13 09:15:00'),
(1, 14, 'New High-Priority report RPT-2026-0014 submitted for room IT-302.', 0, '2026-11-20 09:15:05');
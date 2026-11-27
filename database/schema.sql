CREATE DATABASE IF NOT EXISTS classroom_reporting
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE classroom_reporting;

-- Drop tables in reverse dependency order for clean re-runs
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS report_updates;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS issue_types;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS users;

-- 1. Users Table
CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff', 'student', 'teacher') NOT NULL DEFAULT 'student',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. Rooms Table
CREATE TABLE rooms (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    room_code VARCHAR(30) NOT NULL UNIQUE,
    building VARCHAR(100) NOT NULL,
    floor VARCHAR(30) NOT NULL,
    description VARCHAR(255) NULL,
    INDEX idx_rooms_building (building)
) ENGINE=InnoDB;

-- 3. Issue Types Table
CREATE TABLE issue_types (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- 4. Reports Table
CREATE TABLE reports (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference_no VARCHAR(30) NOT NULL UNIQUE,
    reporter_id INT UNSIGNED NOT NULL,
    room_id INT UNSIGNED NOT NULL,
    issue_type_id INT UNSIGNED NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    photo_path VARCHAR(255) NULL,
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    status ENUM('Reported', 'Ongoing', 'Resolved') NOT NULL DEFAULT 'Reported',
    assigned_to INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL DEFAULT NULL,

    CONSTRAINT fk_reports_reporter
        FOREIGN KEY (reporter_id) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_reports_room
        FOREIGN KEY (room_id) REFERENCES rooms(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_reports_issue_type
        FOREIGN KEY (issue_type_id) REFERENCES issue_types(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_reports_assigned_to
        FOREIGN KEY (assigned_to) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX idx_reports_status (status),
    INDEX idx_reports_priority (priority),
    INDEX idx_reports_room (room_id),
    INDEX idx_reports_assigned (assigned_to),
    INDEX idx_reports_created (created_at)
) ENGINE=InnoDB;

-- 5. Report Updates (Audit Trail / History)
CREATE TABLE report_updates (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id INT UNSIGNED NOT NULL,
    updated_by INT UNSIGNED NOT NULL,
    old_status ENUM('Reported', 'Ongoing', 'Resolved') NULL,
    new_status ENUM('Reported', 'Ongoing', 'Resolved') NOT NULL,
    remarks TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_updates_report
        FOREIGN KEY (report_id) REFERENCES reports(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_updates_user
        FOREIGN KEY (updated_by) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_updates_report (report_id)
) ENGINE=InnoDB;

-- 6. Notifications Table
CREATE TABLE notifications (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    report_id INT UNSIGNED NOT NULL,
    message VARCHAR(255) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_notifications_report
        FOREIGN KEY (report_id) REFERENCES reports(id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;
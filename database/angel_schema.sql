-- Angel Students and Faculty Profile Management System
-- MySQL schema generated from provided ERD
-- Engine/charset choices align with typical XAMPP MySQL defaults

-- Safety: create database if not exists and use it
CREATE DATABASE IF NOT EXISTS angel
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE angel;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Helper: standard timestamp defaults
-- Note: CURRENT_TIMESTAMP precision kept default for broad compatibility

-- =========================
-- Tables
-- =========================

-- Admins
CREATE TABLE IF NOT EXISTS admin (
  admin_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(50)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password      VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (admin_id),
  UNIQUE KEY uk_admin_username (username),
  UNIQUE KEY uk_admin_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Departments
CREATE TABLE IF NOT EXISTS department (
  department_id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_name VARCHAR(150) NOT NULL,
  department_head VARCHAR(150) DEFAULT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  archived_at     DATETIME DEFAULT NULL,

  PRIMARY KEY (department_id),
  UNIQUE KEY uk_department_name (department_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Courses
CREATE TABLE IF NOT EXISTS course (
  course_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_name  VARCHAR(150) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  archived_at  DATETIME DEFAULT NULL,

  PRIMARY KEY (course_id),
  UNIQUE KEY uk_course_name (course_name),
  KEY idx_course_department_id (department_id),
  CONSTRAINT fk_course_department
    FOREIGN KEY (department_id)
    REFERENCES department(department_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Academic Years
CREATE TABLE IF NOT EXISTS academic_year (
  academic_year_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  school_year      VARCHAR(9) NOT NULL, -- e.g., 2025-2026
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  archived_at      DATETIME DEFAULT NULL,

  PRIMARY KEY (academic_year_id),
  UNIQUE KEY uk_academic_year (school_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Faculty
CREATE TABLE IF NOT EXISTS faculty (
  faculty_id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name     VARCHAR(100) NOT NULL,
  middle_name    VARCHAR(100) DEFAULT NULL,
  last_name      VARCHAR(100) NOT NULL,
  suffix         VARCHAR(20) DEFAULT NULL,
  date_of_birth  DATE DEFAULT NULL,
  sex            ENUM('Male','Female','Other') DEFAULT NULL,
  email_address  VARCHAR(255) NOT NULL,
  phone_number   VARCHAR(25) DEFAULT NULL,
  address        TEXT DEFAULT NULL,
  position       VARCHAR(100) DEFAULT NULL,
  department_id  INT UNSIGNED NOT NULL,
  status         ENUM('active','archived') NOT NULL DEFAULT 'active',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  archived_at    DATETIME DEFAULT NULL,

  PRIMARY KEY (faculty_id),
  UNIQUE KEY uk_faculty_email (email_address),
  KEY idx_faculty_department_id (department_id),
  KEY idx_faculty_name (last_name, first_name),
  CONSTRAINT fk_faculty_department
    FOREIGN KEY (department_id)
    REFERENCES department(department_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Students
CREATE TABLE IF NOT EXISTS student (
  student_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name      VARCHAR(100) NOT NULL,
  middle_name     VARCHAR(100) DEFAULT NULL,
  last_name       VARCHAR(100) NOT NULL,
  suffix          VARCHAR(20) DEFAULT NULL,
  date_of_birth   DATE DEFAULT NULL,
  sex             ENUM('Male','Female','Other') DEFAULT NULL,
  email_address   VARCHAR(255) NOT NULL,
  phone_number    VARCHAR(25) DEFAULT NULL,
  address         TEXT DEFAULT NULL,
  status          ENUM('active','archived') NOT NULL DEFAULT 'active',
  department_id   INT UNSIGNED NOT NULL,
  course_id       INT UNSIGNED NOT NULL,
  academic_year_id INT UNSIGNED NOT NULL,
  year_level      TINYINT UNSIGNED DEFAULT NULL, -- 1..4/5 etc
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  archived_at     DATETIME DEFAULT NULL,

  PRIMARY KEY (student_id),
  UNIQUE KEY uk_student_email (email_address),
  KEY idx_student_name (last_name, first_name),
  KEY idx_student_course (course_id),
  KEY idx_student_department (department_id),
  KEY idx_student_acad_year (academic_year_id),
  CONSTRAINT fk_student_department
    FOREIGN KEY (department_id)
    REFERENCES department(department_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_student_course
    FOREIGN KEY (course_id)
    REFERENCES course(course_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_student_academic_year
    FOREIGN KEY (academic_year_id)
    REFERENCES academic_year(academic_year_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================
-- Views for dashboard & reports
-- =========================

-- Total counts for quick dashboard stats
CREATE OR REPLACE VIEW v_totals AS
SELECT
  (SELECT COUNT(*) FROM student WHERE status = 'active' AND archived_at IS NULL) AS total_students,
  (SELECT COUNT(*) FROM faculty WHERE status = 'active' AND archived_at IS NULL) AS total_faculty;

-- Students per course (active only)
CREATE OR REPLACE VIEW v_student_counts_by_course AS
SELECT
  c.course_id,
  c.course_name,
  c.department_id,
  COUNT(s.student_id) AS student_count
FROM course c
LEFT JOIN student s
  ON s.course_id = c.course_id
  AND s.status = 'active'
  AND s.archived_at IS NULL
GROUP BY c.course_id, c.course_name, c.department_id
ORDER BY c.course_name;

-- Faculty per department (active only)
CREATE OR REPLACE VIEW v_faculty_counts_by_department AS
SELECT
  d.department_id,
  d.department_name,
  COUNT(f.faculty_id) AS faculty_count
FROM department d
LEFT JOIN faculty f
  ON f.department_id = d.department_id
  AND f.status = 'active'
  AND f.archived_at IS NULL
GROUP BY d.department_id, d.department_name
ORDER BY d.department_name;

-- =========================
-- Sample seed data (minimal, safe to remove)
-- =========================

INSERT IGNORE INTO admin (admin_id, username, email, password)
VALUES (1, 'admin', 'admin@example.com', '$2y$10$examplehashchangeme'); -- bcrypt placeholder

INSERT IGNORE INTO department (department_id, department_name, department_head)
VALUES
  (1, 'Computer Science', 'Dr. Ada Lovelace'),
  (2, 'Mathematics', 'Dr. Carl Gauss');

INSERT IGNORE INTO course (course_id, course_name, department_id)
VALUES
  (1, 'BS Computer Science', 1),
  (2, 'BS Information Technology', 1),
  (3, 'BS Mathematics', 2);

INSERT IGNORE INTO academic_year (academic_year_id, school_year)
VALUES
  (1, '2025-2026');

-- Done



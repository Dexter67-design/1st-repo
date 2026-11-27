# Group 3

CYRUS BENEDICK R. VILLACURA
SOBERANO C .DEXTER JR
BENJAMIN JAVIER P. MILAN
TIFFANIE V. FERNANDO
MARY XIARIZ GALVEZ
RANDY J. ANJAL

# First set up the database, go to phpmyadmin and then import the schema.sql
# Second make two terminal one for frontend and one for backend ( cd frontend, cd backend )
# once it changed the directory run "npm install" in both backend and frontend
# after that if you have node_modules in both frontend, and backend folder, there you have it, to run the backend and frontend, type "npm run dev" (important: make sure to turn on the mysql in xampp, turn on apache and mysql in order to run)

# DEMO ACCOUNTS

Role    Name                    Email               Password

Admin	System Administrator	admin@school.edu	Admin@1234
Staff	Marco Reyes	marco.reyes@school.edu	Staff@1234
Staff	Elena Cruz	elena.cruz@school.edu	Staff@1234
Student	Juan Dela Cruz	juan.delacruz@student.school.edu	Student@1234
Student	Maria Santos	maria.santos@student.school.edu	Student@1234
Teacher	Prof. Ricardo Garcia	prof.garcia@school.edu	Teacher@1234

Important: Verify Your Database Hashes Before Logging In
If you ran the UPDATE users SET password_hash = ... lines from the earlier seed.sql, those placeholder strings won't pass bcrypt.compare() in Node.js.

Run this one-liner in your backend terminal to overwrite those rows with real, valid bcryptjs hashes for the passwords above:

node -e "const bcrypt = require('bcryptjs'); const pool = require('./config/db'); (async () => { await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [await bcrypt.hash('Admin@1234', 10), 'admin@school.edu']); await pool.execute('UPDATE users SET password_hash = ? WHERE role = ?', [await bcrypt.hash('Staff@1234', 10), 'staff']); await pool.execute('UPDATE users SET password_hash = ? WHERE role = ?', [await bcrypt.hash('Student@1234', 10), 'student']); await pool.execute('UPDATE users SET password_hash = ? WHERE role = ?', [await bcrypt.hash('Teacher@1234', 10), 'teacher']); console.log('Passwords updated!'); process.exit(); })();"
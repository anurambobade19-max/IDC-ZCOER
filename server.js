const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 5000;
const OWNER_PIN = process.env.IDC_OWNER_PIN || 'ZCOER2026';

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'idc_zcoer.db');
const db = new Database(dbPath);

// Create tables for members, contacts, events, and owner-editable site details
db.exec(`
    CREATE TABLE IF NOT EXISTS members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        zcoer_id TEXT,
        department TEXT NOT NULL,
        year TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        status TEXT NOT NULL DEFAULT 'UPCOMING',
        title TEXT NOT NULL,
        schedule_venue TEXT NOT NULL,
        description TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS site_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
`);

// Seed default upcoming/recent events if table is empty
const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
if (eventCount === 0) {
    const insertEvent = db.prepare(`
        INSERT INTO events (status, title, schedule_venue, description, sort_order)
        VALUES (?, ?, ?, ?, ?)
    `);
    insertEvent.run(
        'UPCOMING',
        'ZCOER AI Agents & RAG Bootcamp',
        'Dec 18, 2026 • AI & DS Seminar Hall, ZCOER',
        'Build autonomous LLM workflows using Python, vector databases, and modern APIs.',
        1
    );
    insertEvent.run(
        'COMPLETED',
        'Data Visualization & SQL Datathon',
        'Nov 22, 2026 • Computer Lab 4, ZCOER',
        '4-hour real-world dataset cleaning, exploratory analysis, and dashboard storytelling challenge.',
        2
    );
    insertEvent.run(
        'COMPLETED',
        'IDC ZCOER Chapter Inauguration',
        'Oct 16, 2026 • Zeal Auditorium, Pune',
        'Official launch of Indian Data Club at Zeal College of Engineering & Research with industry keynote speakers.',
        3
    );
}

// Seed default owner-editable site details if empty
const defaultDetails = {
    announcementText: 'Join AI workshops, Datathons, and collaborative project sprints at Zeal College of Engineering & Research.',
    heroSubtitle: 'ZEAL COLLEGE OF ENGINEERING & RESEARCH STUDENT CHAPTER',
    heroQuote: '“Built by Data Folks, For the Data Folks.”',
    heroDesc: 'A student-led technical community at ZCOER Narhe, Pune dedicated to exploring Data Science, Artificial Intelligence, and emerging technologies through hands-on workshops, peer collaboration, and real-world engineering projects.',
    clubPurpose: '“Bridging the gap between classroom engineering theory and real-world industry exposure by creating opportunities for ZCOER students to build with Data and AI together.”',
    missionText: 'To cultivate an active student community at ZCOER where learners develop practical Data & AI engineering skills, collaborate across departments, and apply their knowledge through live projects and hackathons.',
    visionText: 'To establish a premier Data & AI student ecosystem in Pune that encourages continuous peer learning, open-source innovation, and meaningful connections with industry practitioners.',
    campusAddress: 'Narhe, Pune • Maharashtra, India'
};

const upsertConfig = db.prepare(`
    INSERT OR IGNORE INTO site_config (key, value) VALUES (?, ?)
`);
for (const [k, v] of Object.entries(defaultDetails)) {
    upsertConfig.run(k, v);
}

// Helper: verify owner PIN from request header or body
function requireOwner(req, res, next) {
    const providedPin = req.headers['x-owner-pin'] || req.body.pin;
    if (!providedPin || String(providedPin) !== OWNER_PIN) {
        return res.status(401).json({
            success: false,
            message: 'Unauthorized: Invalid Owner Passkey. Only the club owner can edit.'
        });
    }
    next();
}

// POST: Verify Owner PIN
app.post('/api/owner/auth', (req, res) => {
    const { pin } = req.body;
    if (pin && String(pin) === OWNER_PIN) {
        return res.json({ success: true, message: 'Owner access granted.' });
    }
    return res.status(401).json({ success: false, message: 'Incorrect owner passkey.' });
});

// GET: Public Events & Site Details
app.get('/api/portal-data', (req, res) => {
    try {
        const events = db.prepare('SELECT * FROM events ORDER BY sort_order ASC, id ASC').all();
        const rows = db.prepare('SELECT key, value FROM site_config').all();
        const details = {};
        for (const row of rows) details[row.key] = row.value;
        res.json({ success: true, events, details });
    } catch (err) {
        console.error('Portal Data Error:', err);
        res.status(500).json({ success: false, message: 'Failed to load portal data.' });
    }
});

// OWNER ONLY: Create Event
app.post('/api/events', requireOwner, (req, res) => {
    const { status, title, schedule_venue, description } = req.body;
    if (!title || !schedule_venue || !description) {
        return res.status(400).json({ success: false, message: 'Title, schedule/venue, and description are required.' });
    }
    const cleanStatus = status === 'COMPLETED' ? 'COMPLETED' : 'UPCOMING';
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM events').get().m;

    const info = db.prepare(`
        INSERT INTO events (status, title, schedule_venue, description, sort_order)
        VALUES (?, ?, ?, ?, ?)
    `).run(cleanStatus, title.trim(), schedule_venue.trim(), description.trim(), maxOrder + 1);

    const created = db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ success: true, event: created, message: 'Event added by owner.' });
});

// OWNER ONLY: Update Event
app.put('/api/events/:id', requireOwner, (req, res) => {
    const eventId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!existing) {
        return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const status = req.body.status === 'COMPLETED' ? 'COMPLETED' : 'UPCOMING';
    const title = (req.body.title || existing.title).trim();
    const schedule_venue = (req.body.schedule_venue || existing.schedule_venue).trim();
    const description = (req.body.description || existing.description).trim();

    db.prepare(`
        UPDATE events
        SET status = ?, title = ?, schedule_venue = ?, description = ?
        WHERE id = ?
    `).run(status, title, schedule_venue, description, eventId);

    const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    res.json({ success: true, event: updated, message: 'Event updated by owner.' });
});

// OWNER ONLY: Delete Event
app.delete('/api/events/:id', requireOwner, (req, res) => {
    const eventId = Number(req.params.id);
    const result = db.prepare('DELETE FROM events WHERE id = ?').run(eventId);
    if (result.changes === 0) {
        return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    res.json({ success: true, message: 'Event deleted by owner.' });
});

// OWNER ONLY: Update All Site Details
app.put('/api/details', requireOwner, (req, res) => {
    const { details } = req.body;
    if (!details || typeof details !== 'object') {
        return res.status(400).json({ success: false, message: 'Details payload missing.' });
    }

    const updateStmt = db.prepare(`
        INSERT INTO site_config (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    const allowedKeys = Object.keys(defaultDetails);
    const tx = db.transaction(() => {
        for (const key of allowedKeys) {
            if (typeof details[key] === 'string') {
                updateStmt.run(key, details[key].trim());
            }
        }
    });
    tx();

    const rows = db.prepare('SELECT key, value FROM site_config').all();
    const saved = {};
    for (const r of rows) saved[r.key] = r.value;

    res.json({ success: true, details: saved, message: 'All club details updated by owner.' });
});

// POST: Save Club Join Application
app.post('/api/join', (req, res) => {
    const { fullName, email, phone, zcoerId, department, year } = req.body;
    if (!fullName || !email || !department || !year) {
        return res.status(400).json({
            success: false,
            message: 'Please fill in Full Name, Email, Department, and Academic Year.'
        });
    }

    try {
        const stmt = db.prepare(`
            INSERT INTO members (full_name, email, phone, zcoer_id, department, year)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        const info = stmt.run(
            fullName.trim(),
            email.trim(),
            (phone || '').trim(),
            (zcoerId || '').trim(),
            department.trim(),
            year.trim()
        );

        res.status(201).json({
            success: true,
            id: info.lastInsertRowid,
            message: 'Application saved to database! Welcome to IDC ZCOER.'
        });
    } catch (err) {
        console.error('Join DB Error:', err);
        res.status(500).json({ success: false, message: 'Database error while saving application.' });
    }
});

// POST: Save Contact Message & Details
app.post('/api/contact', (req, res) => {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
        return res.status(400).json({
            success: false,
            message: 'Please complete Name, Email, Subject, and Message.'
        });
    }

    try {
        const stmt = db.prepare(`
            INSERT INTO contacts (name, email, phone, subject, message)
            VALUES (?, ?, ?, ?, ?)
        `);
        const info = stmt.run(
            name.trim(),
            email.trim(),
            (phone || '').trim(),
            subject.trim(),
            message.trim()
        );

        res.status(201).json({
            success: true,
            id: info.lastInsertRowid,
            message: 'Contact details and message saved to database!'
        });
    } catch (err) {
        console.error('Contact DB Error:', err);
        res.status(500).json({ success: false, message: 'Database error while saving message.' });
    }
});

// OWNER ONLY: Fetch All Saved Members & Contact Records
app.get('/api/records', requireOwner, (req, res) => {
    try {
        const members = db.prepare('SELECT * FROM members ORDER BY id DESC').all();
        const contacts = db.prepare('SELECT * FROM contacts ORDER BY id DESC').all();
        res.json({ success: true, members, contacts });
    } catch (err) {
        console.error('Fetch Records Error:', err);
        res.status(500).json({ success: false, message: 'Failed to load database records.' });
    }
});

app.listen(PORT, () => {
    console.log(`IDC ZCOER SQLite Backend running at http://localhost:${PORT}`);
    console.log(`Owner Passkey: ${OWNER_PIN}`);
});
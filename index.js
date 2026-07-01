const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cron = require('node-cron');

const app = express();
const PORT = 3000;

// Initialize SQLite Database
const db = new sqlite3.Database('./logs.db', (err) => {
    if (err) console.error('Database connection error:', err.message);
    else console.log('Connected to SQLite log database.');
});

// Create tables for server metrics and logs
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS server_health (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            cpu_usage INTEGER,
            memory_usage INTEGER,
            status TEXT
        )
    `);
});

// Middleware
app.use(express.json());
app.use(express.static('public')); // This line serves your index.html dashboard from the public folder

// API Route to fetch recent logs
app.get('/api/logs', (req, res) => {
    db.all('SELECT * FROM server_health ORDER BY timestamp DESC LIMIT 50', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ logs: rows });
    });
});

// Cron Job: Simulate a server health check every 1 minute
cron.schedule('* * * * *', () => {
    const cpu = Math.floor(Math.random() * 40) + 20; // Simulated 20% - 60%
    const memory = Math.floor(Math.random() * 30) + 50; // Simulated 50% - 80%
    const status = cpu > 85 ? 'CRITICAL' : 'HEALTHY';

    const query = `INSERT INTO server_health (cpu_usage, memory_usage, status) VALUES (?, ?, ?)`;
    db.run(query, [cpu, memory, status], (err) => {
        if (err) console.error('Error logging health data:', err.message);
        else console.log(`[Cron Log] Server Check: CPU ${cpu}%, Mem ${memory}%, Status: ${status}`);
    });
});

app.listen(PORT, () => {
    console.log(`IT Log Monitor server is running on http://localhost:${PORT}`);
});
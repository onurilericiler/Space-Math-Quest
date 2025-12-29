import http from 'http';
import fs from 'fs';
import path from 'path';

const LOG_FILE = path.join(process.cwd(), 'logs', 'mobile_logs.txt');
const PORT = 3001;

const server = http.createServer((req, res) => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.method === 'POST' && req.url === '/log') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            const timestamp = new Date().toISOString();
            const logEntry = `[${timestamp}] ${body}\n---\n`;

            fs.appendFile(LOG_FILE, logEntry, (err) => {
                if (err) {
                    console.error('Failed to write log:', err);
                    res.writeHead(500);
                    res.end('Internal Server Error');
                } else {
                    console.log('Log received and saved.');
                    res.writeHead(200);
                    res.end('Log saved');
                }
            });
        });
    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Log server running on port ${PORT}`);
});

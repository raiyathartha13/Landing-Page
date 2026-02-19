const http = require('http');
const https = require('https');

const PORT = process.env.PORT || 8787;
const TOKEN = process.env.FRESHWORKS_TOKEN;
const HOSTNAME = 'healthclickaway-org.myfreshworks.com';
const PATH = '/crm/sales/api/contacts/upsert';

function sendJson(res, status, payload) {
    res.writeHead(status, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
        return sendJson(res, 200, { ok: true });
    }

    if (req.method !== 'POST' || req.url !== '/freshworks-upsert') {
        return sendJson(res, 404, { error: 'Not found' });
    }

    if (!TOKEN) {
        return sendJson(res, 500, { error: 'Missing FRESHWORKS_TOKEN env var' });
    }

    let body = '';
    req.on('data', (chunk) => {
        body += chunk;
    });
    req.on('end', () => {
        let payload;
        try {
            payload = JSON.parse(body || '{}');
        } catch (err) {
            return sendJson(res, 400, { error: 'Invalid JSON' });
        }

        const options = {
            hostname: HOSTNAME,
            path: PATH,
            method: 'POST',
            headers: {
                'Authorization': `Token token=${TOKEN}`,
                'Content-Type': 'application/json'
            }
        };

        const fwReq = https.request(options, (fwRes) => {
            let data = '';
            fwRes.on('data', (chunk) => {
                data += chunk;
            });
            fwRes.on('end', () => {
                const status = fwRes.statusCode || 500;
                res.writeHead(status, {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end(data || '{}');
            });
        });

        fwReq.on('error', (err) => {
            sendJson(res, 500, { error: 'Freshworks request failed', details: err.message });
        });

        fwReq.write(JSON.stringify(payload));
        fwReq.end();
    });
});

server.listen(PORT, () => {
    console.log(`Freshworks proxy listening on http://localhost:${PORT}`);
});

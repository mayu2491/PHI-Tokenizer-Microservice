"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRequestBody = getRequestBody;
exports.sendJson = sendJson;
exports.setCorsHeaders = setCorsHeaders;
function getRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on('data', (chunk) => {
            chunks.push(chunk);
        });
        req.on('end', () => {
            try {
                const raw = Buffer.concat(chunks).toString('utf8');
                if (!raw) {
                    resolve({});
                    return;
                }
                const parsed = JSON.parse(raw);
                resolve(parsed);
            }
            catch (err) {
                reject(err);
            }
        });
        req.on('error', (err) => {
            reject(err);
        });
    });
}
function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json');
    res.end(body);
}
function setCorsHeaders(res, origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
}

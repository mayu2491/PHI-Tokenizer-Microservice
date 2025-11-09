"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applySecurityHeaders = applySecurityHeaders;
function applySecurityHeaders(res) {
    const headers = {
        'X-DNS-Prefetch-Control': 'off',
        'X-Frame-Options': 'SAMEORIGIN',
        'Strict-Transport-Security': 'max-age=15552000; includeSubDomains',
        'X-Download-Options': 'noopen',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-XSS-Protection': '0',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    };
    for (const [key, value] of Object.entries(headers)) {
        res.setHeader(key, value);
    }
}

import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'http://localhost:5000';
const TOKEN = __ENV.TOKEN || '';
const EVENT_ID = __ENV.EVENT_ID || '';

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.05'],
  },
};

export default function () {
  const headers = { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' };

  const stats = http.get(`${API_URL}/api/events/statistics`, { headers });
  check(stats, { 'stats 200': (r) => r.status === 200 });

  const joined = http.get(`${API_URL}/api/events/joined/me`, { headers });
  check(joined, { 'joined 200': (r) => r.status === 200 });

  if (EVENT_ID) {
    const detail = http.get(`${API_URL}/api/events/${EVENT_ID}`, { headers });
    check(detail, { 'detail 200': (r) => r.status === 200 });

    const msgs = http.get(`${API_URL}/api/events/${EVENT_ID}/messages?pageNumber=1&pageSize=20`, { headers });
    check(msgs, { 'msgs 200': (r) => r.status === 200 });
  }

  sleep(0.5);
}
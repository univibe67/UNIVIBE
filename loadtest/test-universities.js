import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'http://localhost:5000';

export const options = {
  stages: [
    { duration: '10s', target: 50 },
    { duration: '20s', target: 150 },
    { duration: '20s', target: 250 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const res = http.get(`${API_URL}/api/universities`, {
    headers: { Accept: 'application/json' },
    timeout: '10s',
  });

  check(res, {
    'status 200': (r) => r.status === 200,
    'has data': (r) => {
      try {
        return Array.isArray(r.json()?.data);
      } catch {
        return false;
      }
    },
  });

  sleep(0.1);
}
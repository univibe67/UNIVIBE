import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'http://localhost:5000';
const TOKEN = __ENV.TOKEN || '';

export const options = {
  stages: [
    { duration: '20s', target: 100 },
    { duration: '30s', target: 300 },
    { duration: '30s', target: 600 },
    { duration: '30s', target: 1000 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<3000'],
  },
};

export default function () {
  if (!TOKEN) {
    throw new Error('TOKEN verilmedi. -e TOKEN="eyJ..." ile calistir.');
  }

  const url = `${API_URL}/api/events?pageNumber=1&pageSize=10&onlyActive=true`;
  const res = http.get(url, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/json',
    },
    timeout: '20s',
  });

  check(res, {
    'status 200': (r) => r.status === 200,
    'not 429/5xx': (r) => r.status !== 429 && r.status < 500,
  });

  sleep(0.5);
}
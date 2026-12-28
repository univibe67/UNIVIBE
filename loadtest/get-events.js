import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'http://localhost:5000';
const TOKEN = __ENV.TOKEN || '';

export const options = {
  stages: [
    { duration: '15s', target: 3 },   // Render cold-start / warm-up
    { duration: '30s', target: 10 },  // Kademeli okuma yükü
    { duration: '15s', target: 0 },   // Soğuma
  ],
  thresholds: {
    http_req_failed: ['rate<0.02'],       // %2 altı hata
    http_req_duration: ['p(95)<2000'],    // %95 istek 2s altı
  },
};

export default function () {
  if (!TOKEN) {
    throw new Error('TOKEN verilmedi. -e TOKEN="eyJ..." ile calistir.');
  }

  const url = `${API_URL}/api/events?pageNumber=1&pageSize=10&onlyActive=true`;
  const params = {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/json',
    },
    timeout: '15s',
  };

  const res = http.get(url, params);

  check(res, {
    'status 200': (r) => r.status === 200,
    'has items': (r) => {
      try {
        const body = r.json();
        return Array.isArray(body?.data?.items);
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
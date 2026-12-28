import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const API_URL = __ENV.API_URL || 'http://localhost:5000';
const TOKEN = __ENV.TOKEN || '';

const status200 = new Counter('status_200');
const status4xx = new Counter('status_4xx');
const status5xx = new Counter('status_5xx');
const statusTimeoutOrZero = new Counter('status_timeout_or_zero');

export const options = {
  stages: [
    { duration: '20s', target: 50 },
    { duration: '25s', target: 150 },
    { duration: '25s', target: 250 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    status_5xx: ['count<10'],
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
    timeout: '10s',
  });

  if (res.status === 0 || res.error_code === 1050) {
    statusTimeoutOrZero.add(1);
  } else if (res.status === 200) {
    status200.add(1);
  } else if (res.status >= 500) {
    status5xx.add(1);
  } else if (res.status >= 400) {
    status4xx.add(1);
  }

  check(res, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(0.3);
}
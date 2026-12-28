# UniVibe Load Tests (k6)

Bu klasör UniVibe API uçlarının okuma performansı, cache davranışı ve yüksek eşzamanlılıktaki kırılma noktalarını ölçmek için Grafana k6 senaryolarını içerir.

## Ön Koşullar

- [Grafana k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) kurulu olmalı (`k6 version`).
- `[Authorize]` gerektiren uçlar için geçerli bir JWT Bearer token.
- Detay/mesaj senaryoları için geçerli bir etkinlik `GUID` değeri.

## Senaryolar

| Dosya | Amaç | Auth |
| --- | --- | --- |
| `get-events.js` | `GET /api/events` için baseline / smoke okuma testi | Evet (`TOKEN`) |
| `slow-candidates.js` | `statistics`, `joined/me`, `{id}` ve `messages` uçlarının kıyaslaması | Evet (`TOKEN`, `EVENT_ID`) |
| `get-events-ramp.js` | `GET /api/events` için kademeli yük ve kırılma noktası testi | Evet (`TOKEN`) |
| `get-events-diag.js` | `50 -> 150 -> 250 VU` aralığında `200`, `4xx`, `5xx` ve `timeout` ayrımı | Evet (`TOKEN`) |
| `test-universities.js` | `GET /api/universities` lookup/cache davranışının yük altında doğrulanması | Hayır |

## Çalıştırma (Lokal Varsayılan: `http://localhost:5000`)

```powershell
k6 run get-events.js -e TOKEN="EYJ_TOKEN"
k6 run slow-candidates.js -e TOKEN="EYJ_TOKEN" -e EVENT_ID="11111111-1111-1111-1111-111111111111"
k6 run get-events-diag.js -e TOKEN="EYJ_TOKEN"
k6 run test-universities.js
```

## Uzak / Canlı Ortama Karşı Çalıştırma

```powershell
k6 run -e API_URL=[https://univibe-gitc.onrender.com](https://univibe-gitc.onrender.com) -e TOKEN="EYJ_TOKEN" get-events.js
k6 run -e API_URL=[https://univibe-gitc.onrender.com](https://univibe-gitc.onrender.com) test-universities.js
```

## Özet Bulgular (Son Koşumlardan)

- **Baseline `GET /api/events` (10 VU):** `0.00%` hata, `med = 82.18 ms`, `p95 = 231.45 ms`.
- **Kademeli `GET /api/events` (50 -> 250 VU diag):** `1019` adet `200`, `110` timeout, `21` adet `5xx` (`NpgsqlConnector.Open` / SASL aşamasında `TaskCanceledException` — bağlantı açma/pooler doygunluğu).
- **`GET /api/universities` (250 VU):** `11.689` istekte `0.00%` hata (`194.53 req/s`, `med = 501.62 ms`, `p95 = 1.09s`), cache katmanının DB bağlantı patlamasını absorbe ettiğini doğruladı.

## Güvenlik Notu

- JWT token, session cookie, gerçek kullanıcı verisi veya ham k6 çıktı/log dosyalarını repoya ekleme.
# Основной тур

Эта сборка предназначена для существующего репозитория GitHub Pages. Используются прежние Worker, база D1 и настройки Telegram. Старый маршрут `/api/ballot` сохраняется. Миграция добавляет только таблицу `main_votes`. Новое голосование использует `/api/main-ballot`.

Сборка подготовлена локально. После разрешения на публикацию перенесите её в репозиторий и запустите существующий workflow **Deploy Niche Awards** вручную. В workflow нужны прежние настройки Cloudflare и Telegram.

## Итоги в CSV

Выполните запрос из авторизованной сессии Wrangler. Пример для Bash из корня репозитория:

```sh
npx wrangler d1 execute niche-awards-ballots --remote --config wrangler.example.json --json --command 'SELECT nomination, nominee, COUNT(*) AS votes FROM main_votes GROUP BY nomination, nominee' > totals.json
node scripts/totals.mjs totals.json > totals.csv
```

При ручном запуске укажите реальный ID базы D1 в копии `wrangler.example.json` и передайте её через `--config`. Для подсчёта используется текущий голос каждого аккаунта. Отменённые голоса удаляются. CSV включает номинантов с нулём голосов и содержит только агрегаты.

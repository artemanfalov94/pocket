# Запуск игры в интернете

Проект уже подготовлен как Node.js сайт: главная игра открывается по `/`, админка по `/admin.html`, проверка сервера по `/api/health`.

## Вариант 1: Render

1. Создай репозиторий на GitHub и загрузи туда эту папку проекта.
2. На Render создай новый Blueprint или Web Service из репозитория.
3. Если Render подхватит `render.yaml`, настройки применятся автоматически.
4. Проверь переменные окружения:
   - `NODE_ENV=production`
   - `HOST=0.0.0.0`
   - `DATA_DIR=/var/data`
   - `ADMIN_KEY=<сложный пароль для админки>`
5. Включи persistent disk с mount path `/var/data`, иначе `db.json` будет сбрасываться при перезапусках.
6. После деплоя открой публичный адрес Render. Админка будет доступна по `/admin.html`.

## Вариант 2: Docker/VPS

```bash
docker build -t pocket-artillery .
docker run -d \
  --name pocket-artillery \
  -p 4189:4189 \
  -e NODE_ENV=production \
  -e HOST=0.0.0.0 \
  -e ADMIN_KEY=change-this-admin-key \
  -e DATA_DIR=/app/data \
  -v pocket-artillery-data:/app/data \
  pocket-artillery
```

После запуска сайт будет доступен на `http://SERVER_IP:4189/`.

## Домен

Когда сайт заработает на хостинге, домен подключается через DNS:

- для Render обычно используется `CNAME` на адрес, который покажет Render;
- для VPS можно использовать `A` record на IP сервера.

## Что важно перед настоящим релизом

Сейчас данные хранятся в `db.json`. Для первых тестов этого хватит, но для большой онлайн-игры лучше перейти на PostgreSQL или Supabase, чтобы регистрация, склад, прогресс и онлайн-комнаты переживали нагрузку и не зависели от одного JSON-файла.

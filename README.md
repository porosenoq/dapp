# OpsDesk — MERN Stack

## Бърз старт (локално)

```bash
# 1. Стартирай MongoDB локално или използвай Atlas
# 2. Server
cd server
cp .env.example .env   # редактирай JWT_SECRET
npm install
npm run seed           # зарежда служители, автомобили, прегради
npm run dev            # :4000

# 3. Client (нов терминал)
cd client
npm install
npm run dev            # :5173
```

## Docker (препоръчително за production)

```bash
cp server/.env.example .env
# Задай JWT_SECRET и CLIENT_URL в .env

docker-compose up -d
docker-compose exec server node seed.js   # първоначален seed
```

Приложението ще е достъпно на `http://localhost`

## Railway деплой

1. Създай проект в railway.app
2. Add service → MongoDB
3. Add service → GitHub repo → `/server`
   - Env vars: `MONGODB_URI` (от MongoDB service), `JWT_SECRET`, `CLIENT_URL`
4. Add service → GitHub repo → `/client` (Static site)
   - Build: `npm run build`, Publish: `dist`
   - Env var: `VITE_API_URL` (URL на server service)

## Акаунти по подразбиране

| Роля | Потребител | Парола |
|------|-----------|--------|
| Администратор | admin | admin123 |
| Диспечер | sergey.s | pass123 |
| Работник | worker01 | worker123 |

## Структура

```
opsdesk/
  server/
    models/      User, Task, DailyTeams, Vehicle, Barrier, Attendance, Schedule
    routes/      auth, users, tasks, teams, vehicles, barriers, attendance, schedule
    middleware/  auth.js (JWT)
    seed.js
    index.js
  client/
    src/
      api/       axios + всички API calls
      context/   AuthContext, SocketContext
      components/ Dashboard, Attendance, Schedule, Teams, Dispatch, Tasks, Barriers, Vehicles, Admin
      utils.js
      styles.css
```

## Технологии

- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.io, JWT
- **Frontend**: React 18, Vite, dnd-kit (drag & drop), Leaflet (карта)
- **Deploy**: Docker + nginx / Railway

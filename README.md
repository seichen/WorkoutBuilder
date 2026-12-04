# Workout Builder

Vue 3 (Vite) frontend, Express backend, MongoDB.

- **Builder** (`/`): filter exercises by name, push/pull, muscle group and compound/isolation, then add them to a workout with sets and reps.
- **Exercises** (`/exercises`): create and delete exercises in the database.

## Run it

You need Node 20+ and Docker.

Start MongoDB (port 27018), from the project root:

```sh
docker compose up -d
```

Backend (http://127.0.0.1:3001):

```sh
cd backend
npm install
cp .env.example .env   # then set JWT_SECRET
npm run dev
```

Frontend (http://localhost:5173), in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Set `MONGO_URL` or `PORT` to override the backend defaults. If you change `PORT`, update the proxy in `frontend/vite.config.js` too.

## Exercise fields

| Field | Type |
| --- | --- |
| `name` | text, unique ignoring case |
| `movement_type` | `push`, `pull` or `static` |
| `muscle_groups` | one or more of the list in `backend/src/models/Exercise.js` |
| `is_compound` | true / false |

## API

| Request | Does |
| --- | --- |
| `GET /api/exercises` | list; optional `name`, `movement_type`, `muscle_groups` (comma-separated, matches any), `is_compound` |
| `GET /api/exercises/options` | allowed movement types and muscle groups |
| `POST /api/exercises` | create (login required) |
| `DELETE /api/exercises/:id` | delete (login required) |
| `POST /api/auth/register` | `fname`, `lname`, `email`, `password` (8 to 128 characters); returns `token` and `user` |
| `POST /api/auth/login` | `email`, `password`; returns `token` and `user` |
| `GET /api/auth/me` | the logged-in user |

For routes that need a login, send `Authorization: Bearer <token>`. Tokens last one day.

The workout you build is stored in the browser (localStorage), not in the database.

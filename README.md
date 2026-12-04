# Workout Builder

Vue 3 (Vite) frontend, Express backend, MongoDB.

- **Builder** (`/`): filter exercises by name, push/pull, muscle group and compound/isolation, then add them to a workout with sets and reps.
- **Exercises** (`/exercises`): browse the exercises in the database; log in to create and delete them.
- **Log in** (top right): sign in or create an account. The session is stored in the browser (localStorage).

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
npm run seed   # optional starter exercises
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
| `movement_type` | number from `MOVEMENT_TYPES` |
| `muscle_groups` | one or more numbers from `MUSCLE_GROUPS` |
| `body_type` | number from `BODY_TYPES` |
| `equipment` | number from `EQUIPMENT`, default `0` (bodyweight) |
| `is_compound` | true / false |
| `is_stretch` | true / false |

The numbered lists are in `backend/src/models/Exercise.js`.

## API

| Request | Does |
| --- | --- |
| `GET /api/exercises` | list; optional `name`, `is_compound`, `is_stretch`, and comma-separated `movement_types`, `muscle_groups`, `body_types`, `equipment_types` (matches any) |
| `GET /api/exercises/options` | allowed movement types, muscle groups, body types and equipment |
| `POST /api/exercises` | create (login required) |
| `DELETE /api/exercises/:id` | delete (login required) |
| `POST /api/auth/register` | `fname`, `lname`, `email`, `password` (8 to 128 characters); returns `token` and `user` |
| `POST /api/auth/login` | `email`, `password`; returns `token` and `user` |
| `GET /api/auth/me` | the logged-in user |

For routes that need a login, send `Authorization: Bearer <token>`. Tokens last one day.

The workout you build is stored in the browser (localStorage), not in the database.

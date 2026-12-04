# Workout Builder

Vue 3 (Vite) frontend, Express backend, MongoDB.

- **Generator** (`/`): pick a goal (strength or cardio), body types, equipment and optionally movement types to get a random workout. Reorder, swap, add, remove and edit the exercises, then save it (login required).
- **Exercises** (`/exercises`): browse the exercises in the database; log in to create them and to delete your own.
- **Workouts** (`/workouts`): browse the workouts in the database; log in to play any of them and to edit or delete your own.
- **Player** (`/workouts/:id/play`, login required): shows the current set or rest, a timer, and what's next. Timed sets and rests advance by themselves; press Done after a set of reps. Progress is saved every second: refresh, or leave and press play again, to pick up at the same set or rest with the same time left. Time away doesn't count.
- **History** (`/history`, login required): your play sessions, newest first. Resume an unfinished one to pick up where you left off.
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
npm run seed   # starter exercises, stretches and cardio; the generator needs them
npm run dev
```

Frontend (http://localhost:5173), in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Set `MONGO_URL` or `PORT` to override the backend defaults. If you change `PORT`, update the proxy in `frontend/vite.config.js` too.

## Deploy

On a server with Docker, from the project root:

```sh
cp .env.example .env   # then set MONGO_PASSWORD and JWT_SECRET
chmod 600 .env
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec backend node src/seed.js
```

The app listens on `127.0.0.1:8080` over plain HTTP. Point your HTTPS proxy at it; don't expose it without one, or passwords travel unencrypted. The proxy must set `X-Forwarded-For`, which the rate limits count by.

To make an admin, create the account in the app, then:

```sh
docker compose -f docker-compose.prod.yml exec backend node src/make-admin.js you@example.com
```

Update with `git pull` and the `up -d --build` command. Back up the database with:

```sh
docker compose -f docker-compose.prod.yml exec -T mongo sh -c 'mongodump --archive --gzip -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin' > backup.gz
```

## Permissions

Anyone logged in can create exercises and workouts, edit the workouts they created, and delete the exercises and workouts they created. Admins can edit any workout and delete anything. Seeded exercises, and anything saved before creators were recorded, belong to nobody, so only admins can delete them. An exercise used in someone else's workout can only be deleted by an admin.

For a local admin: `node --env-file-if-exists=.env src/make-admin.js you@example.com` in `backend`.

Each account can have up to 1000 exercises and 1000 workouts.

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
| `GET /api/exercises` | list, 100 per `page`; optional `name`, `is_compound`, `is_stretch`, and comma-separated `movement_types`, `muscle_groups`, `body_types`, `equipment_types` (matches any) |
| `GET /api/exercises/options` | allowed movement types, muscle groups, body types and equipment |
| `POST /api/exercises` | create (login required) |
| `DELETE /api/exercises/:id` | delete (its creator or an admin) |
| `GET /api/workouts` | list, 100 per `page`, with each step's exercise filled in |
| `GET /api/workouts/:id` | one workout, with each step's exercise filled in |
| `PUT /api/workouts/:id` | replace `name` and `exercises` (its creator or an admin) |
| `DELETE /api/workouts/:id` | delete (its creator or an admin) |
| `POST /api/workouts/generate` | `goal` (`strength` or `cardio`), `body_types`, `equipment_types`, optional `movement_types` (arrays of numbers); returns an unsaved workout (login required) |
| `POST /api/workouts` | save: `name`, `exercises` (login required) |
| `POST /api/auth/register` | `fname`, `lname`, `email`, `password` (8 to 128 characters); returns `token` and `user` |
| `POST /api/auth/login` | `email`, `password`; returns `token` and `user` |
| `GET /api/auth/me` | the logged-in user |
| `PATCH /api/auth/me` | save your `theme`: `1` light, `2` dark (login required) |
| `GET /api/user-workouts` | your sessions, newest first, 100 per `page`, each with its workout filled in (`null` if deleted; login required) |
| `POST /api/user-workouts` | start playing: `workout` (id) and `mode`: `new` for a new session, or `resume` with `session` (id of your unfinished session of it) (login required) |
| `PATCH /api/user-workouts/:id` | record progress: `position`, `set_number`, `resting`, `elapsed_ms`, `finished: true` (your own session only; has its own, higher rate limit) |

For routes that need a login, send `Authorization: Bearer <token>`. Tokens last one day.

The unsaved workout in the generator is stored in the browser (localStorage) until you save it.

A saved workout is a `Workout`. A `UserWorkout` is one session of a user playing it: start time, position and end time.

## How workouts are generated

Every workout starts and ends with 5 minutes of stretching, split across 4 or 5 stretches.

- **Strength:** 2 or 3 compound lifts (4×6 or 5×5), then 4 or 5 accessory exercises (3 sets of 10 to 12 reps).
- **Cardio:** 30 minutes of cardio, in random blocks of 5 to 15 minutes.

If too few exercises match, the generator uses what there is and says so. A `full` body type uses every body type. Stretches may always be bodyweight.
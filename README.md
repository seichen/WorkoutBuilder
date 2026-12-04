# Workout Builder

Vue 3 (Vite) frontend, Express backend, MongoDB.

- **Generator** (`/`): pick a goal (strength or cardio), body types, equipment and optionally movement types to get a random workout. Reorder, swap, add, remove and edit the exercises, then save it (login required), with a date if you want it scheduled.
- **Exercises** (`/exercises`): browse the exercises in the database; log in to create and delete them.
- **Workouts** (`/workouts`): browse the workouts in the database; log in to delete them.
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
| `GET /api/workouts` | list, with each step's exercise filled in |
| `DELETE /api/workouts/:id` | delete (login required) |
| `POST /api/workouts/generate` | `goal` (`strength` or `cardio`), `body_types`, `equipment_types`, optional `movement_types` (arrays of numbers); returns an unsaved workout |
| `POST /api/workouts` | save: `name`, `exercises`, optional `date` (`YYYY-MM-DD`) to schedule it (login required) |
| `POST /api/auth/register` | `fname`, `lname`, `email`, `password` (8 to 128 characters); returns `token` and `user` |
| `POST /api/auth/login` | `email`, `password`; returns `token` and `user` |
| `GET /api/auth/me` | the logged-in user |

For routes that need a login, send `Authorization: Bearer <token>`. Tokens last one day.

The unsaved workout in the generator is stored in the browser (localStorage) until you save it.

## How workouts are generated

Every workout starts and ends with 5 minutes of stretching, split across 4 or 5 stretches.

- **Strength:** 2 or 3 compound lifts (4×6 or 5×5), then 4 or 5 accessory exercises (3 sets of 10 to 12 reps).
- **Cardio:** 30 minutes of cardio, in random blocks of 5 to 15 minutes.

If too few exercises match, the generator uses what there is and says so. A `full` body type uses every body type. Stretches may always be bodyweight.

A saved workout is a `Workout`. A `UserWorkout` is one session of a user doing it: scheduled date, start time, position and end time.

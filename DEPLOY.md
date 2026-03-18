# Color Walk Deployment

## Architecture

- Frontend: Vercel
- Backend: Render Web Service
- Database: SQLite on a Render persistent disk
- Images: local private files on the same Render persistent disk

## Frontend

Deploy `frontend/` to Vercel.

Set these environment variables in Vercel:

- `VITE_API_BASE_URL=https://your-render-service.onrender.com`
- `VITE_DEFAULT_SESSION_ID=default`

Build settings:

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`

## Backend

Deploy `backend/` to Render as a Python Web Service.

Build and start commands:

- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

Set these environment variables in Render:

- `COLOR_WALK_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`
- `COLOR_WALK_DATA_DIR=/var/data/color-walk/data`
- `COLOR_WALK_STORAGE_DIR=/var/data/color-walk/storage`
- `COLOR_WALK_DATABASE_PATH=/var/data/color-walk/data/color_walk.db`
- `COLOR_WALK_DEFAULT_SESSION_ID=default`

## Persistent Disk

Attach a Render persistent disk to the backend service and mount it at:

`/var/data/color-walk`

This matters because SQLite and uploaded photos will be lost on redeploy without a disk.

## First Deploy Checklist

1. Push this repo to GitHub.
2. Create the Render backend service and attach the persistent disk.
3. Set Render env vars and deploy.
4. Copy the Render backend URL.
5. Create the Vercel frontend project from `frontend/`.
6. Set `VITE_API_BASE_URL` to the Render backend URL.
7. Add the Vercel frontend URL to `COLOR_WALK_ALLOWED_ORIGINS`.
8. Redeploy both services.

## Notes

- The current app stores uploads privately on the backend server and serves them only through backend routes.
- For multi-user production later, move from SQLite + local files to Postgres + private object storage.

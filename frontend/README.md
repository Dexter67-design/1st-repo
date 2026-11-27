# Classroom Care frontend

## Requirements
- Node.js 18 or newer
- The Express API and its MySQL database running at `http://localhost:5000`

## Run locally
1. From this directory, install dependencies: `npm install`
2. Copy `.env.example` to `.env` (the default API URL is already correct).
3. Start Vite: `npm run dev`
4. Open `http://localhost:5173`.

To make a production build, run `npm run build`; preview it with `npm run preview`.

## API integration
The frontend expects the existing API routes under `/api`. JWTs are stored in local storage and attached by the Axios request interceptor. Reports and analytics are scoped by the API to the signed-in user's role. The API's `/stats` router should expose `/summary`, `/by-room`, `/by-issue`, and `/monthly`.

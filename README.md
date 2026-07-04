# PrepRoute Test Manager

A responsive React + TypeScript implementation of the supplied PrepRoute test-management flow.

## Run locally

```bash
npm install
npm run dev
```

Production verification:

```bash
npm run build
npm run preview
```

## Test account

- User ID: `vedant-admin`
- Password: `vedant123`

## Application flows

- JWT-backed login and protected routes
- Searchable test dashboard with view, edit, and delete actions
- Test creation/editing with dependent subject, topic, and sub-topic fields
- Marking scheme, difficulty, duration, question count, and draft support
- Multi-question MCQ authoring with answer selection and settings
- Preview, immediate/scheduled publishing, and availability controls

## Architecture

- `src/api.ts`: typed backend client and JWT header handling
- `src/store.ts`: local persistence fallback for design review when staging APIs are unavailable
- `src/App.tsx`: routed screens and workflow components
- `src/styles.css`: design tokens, desktop reference implementation, and responsive rules

API base URL: `https://admin-moderator-backend-staging.up.railway.app/api`

The app attempts every documented API operation first. Local storage is used only as a graceful fallback for test CRUD during staging outages; authentication remains server-backed.

During local development, Vite proxies `/api` to the staging backend. This is
required because the staging server does not currently return an
`Access-Control-Allow-Origin` header. For production, configure the hosting
platform to proxy `/api`, or set `VITE_API_URL` to a CORS-enabled API gateway.

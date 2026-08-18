# Donation Tracker

## Local setup
1. `npm install`
2. Copy `.env.example` to `.env` and add your PostgreSQL URL.
3. Run `npm run setup`
4. Run `npm run dev`

## Test accounts
Password for all three: `ChangeMe123!`

- Admin: `admin@example.com`
- Manager: `manager@example.com`
- User: `user@example.com`

Run `npm run reset-demo` to erase the app data and recreate the demo data.

## Render
The included `render.yaml` defines the web service and database. Keep real secrets out of GitHub.
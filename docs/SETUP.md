# Local Setup

## Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer, and npm
- A MySQL database. `backend/config/database.js` is set up for Azure Database
  for MySQL: it requires an encrypted connection and checks the server against
  Azure's certificate. To use a MySQL server on your own computer, change the
  `ssl` setting in that file first.

## 1. Create the database

Run `backend/db/schema.sql` on your MySQL server. It creates the `authdb`
database and all of its tables.

## 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `JWT_SECRET` and the `DB_` values in `backend/.env` (the file explains
each one), then run:

```bash
npm run dev
```

## 3. Start the frontend

Create `frontend/.env` containing:

```
VITE_BACKEND_API_URL=http://localhost:5175
```

Then, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and create an account on the sign-up page. To make
that account an admin, see [ADMIN.md](ADMIN.md).

## Tests

Run `npm test` in `backend` or `frontend`. In `frontend`, `npm run lint` checks
the code style.

## Parking Data

The official lots on the map come from two files in `frontend/src/data/`:

- `parkingLots.js`: Morgantown Parking Authority garages and lots plus WVU
  ST-2 and ST-5 (entered by hand), merged with the WVU hourly lots below.
- `wvuParkingLots.js`: **generated, don't edit by hand.** WVU's hourly visitor
  lots (ST-1 to ST-11 and the Coliseum) and about 90 permit lots (grey dots on
  the map, which can be hidden with the control in the map's top-right corner).
  Positions, space counts and ParkMobile zones come from WVU Transportation &
  Parking's public campus parking map; names, prices and hours from
  https://transportation.wvu.edu/parking.

To refresh the WVU lots (for example when WVU publishes a new year's map),
update the prices or map address in `backend/scripts/buildWvuParkingLots.js`
if they changed, then run:

```bash
cd backend
npm run build-parking-data
```

# WVU-CS330-Team4

Maverick Jacks
Lilly White - CS 330 Team 4
Jack Thompson
Clay Bittner
Nathan Dursa
Adriana Bond

## Running Not Locally
1. Go to https://zealous-moss-0704cf20f.3.azurestaticapps.net/login
2. Log in or create an account
3. Enjoy



## Running Locally

Follow these steps to set up and run the frontend application locally:
1. open terminal and type:
 a) cd backend 
 b) npm run dev

2. open a different terminal and type:
a) cd frontend
b) npm run dev

3. Login and password:
Username: example
Password: Password123!

4. To make your account an admin (so you can review shared spots), open a
terminal and type (replace `<username>` with your username):
a) cd backend
b) `npm run make-admin -- <username>`

Then log out and back in. See **Admin Accounts** below for details.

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

## Admin Accounts

Admins review the parking spots users share (the **Admin** link in the
top bar, or `/admin`), approve real spots, and delete fake spots or ones
with hate speech or abusive text.

### What's automatic

Every new spot is checked by the server when it is shared
(`backend/services/spotModeration.js`):

- **Offensive language** in the name or hours (including spellings like `sh1t`)
- **Outside the Morgantown area**
- **Possible duplicate**: another shared spot within 25 m
- **No road or parking area** within 50 m on OpenStreetMap (the public
  OpenStreetMap server is often busy; when it can't be reached, this one check
  is skipped so clean spots aren't held up, and the other checks still run)

A spot that passes every check goes on the map right away (**Auto-approved**).
A spot that fails one is **hidden and sent to the admin's Needs review queue**
with the reasons. The checks can be wrong in both directions, so nothing is
deleted or rejected automatically: an admin always makes the final call.
Users can also **report** a spot from its map pop-up. When 3 different users
report the same spot, it is hidden and goes back to the queue with their reasons.

The one hard limit: each user can share at most 5 spots per day.

The Share a Spot address search only finds places in the Morgantown area.
Short names like "Rec center" may not be found; use the full name (e.g.
"Student Recreation Center") or a street address.

To turn off the OpenStreetMap road check completely, set `SPOT_ROAD_CHECK=off`
in `backend/.env` or the App Service environment variables.

### Creating an admin account

1. Existing database only: run `backend/db/migrations/001_admin_and_user_spots.sql`
   once (it adds the `role` column and the `user_spots` table), then
   `backend/db/migrations/002_auto_moderation.sql` once (it adds the
   `flag_reason` column and the `spot_reports` table).
2. Register the account normally on the sign-up page.
3. Promote it:

   ```bash
   cd backend
   npm run make-admin -- <username>
   ```

   To remove admin rights: `npm run make-admin -- <username> --remove`
4. Log out and back in to see the Admin link.

### Using the admin account

1. Start the backend and frontend as described in **Running Locally**.
2. Log in with the admin account's username and password.
3. Click **Admin** in the top bar (on the Main Page or User Profile), or go
   to `http://localhost:5173/admin`. Non-admin accounts are sent back to the
   main page.
4. The page opens on **Needs review**, which lists only the spots a person
   needs to look at. Each card shows **why it needs review** (the checks it
   failed), any **user reports**, and the spot's name, price, hours,
   location, who posted it (username and email), and when.
5. Check each spot. The automatic reasons are a starting point, not a
   verdict: a real street name can look like a swear word, and a real spot
   can be missing from OpenStreetMap.
   - Click **view map** to open the location on OpenStreetMap and confirm
     it is a real place someone could park.
   - Read the name and hours for hate speech, slurs, harassment, or other
     abusive text.
6. Decide:
   - **Approve**: the spot is real and the text is fine. It goes on the map,
     moves to the **Approved** tab, records which admin approved it, and its
     old reports are cleared.
   - **Delete**: the spot is fake, not a parking spot, or contains hate
     speech or abusive text. Confirm the pop-up; the spot is removed from
     the map for everyone. This cannot be undone.
7. Use the **Approved** and **All** tabs to look back over earlier
   decisions. Spots the checks passed on their own are labeled
   **Auto-approved**; it's worth skimming these now and then, since the
   checks can miss things. An approved spot can still be deleted later.
8. Log out when finished.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended) and `npm`

### Steps
1. Navigate to the frontend directory:
```bash
   cd frontend
```

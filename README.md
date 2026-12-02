# WVU-CS330-Team4

Maverick Jacks
Lilly White - CS 330 Team 4
Jack Thompson
Clay Bittner
Nathan Dursa
Adriana Bond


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

## Admin Accounts

Admins can review the parking spots users share (the **Admin** link in the
top bar, or `/admin`), approve real spots, and delete fake spots or ones
with hate speech or abusive text.

### Creating an admin account

1. Existing database only: run `backend/db/migrations/001_admin_and_user_spots.sql`
   once (it adds the `role` column and the `user_spots` table).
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
4. The page opens on **Needs review**, which lists every spot nobody has
   approved yet. Each card shows the spot's name, price, hours, location,
   who posted it (username and email), and when.
5. Check each spot:
   - Click **view map** to open the location on OpenStreetMap and confirm
     it is a real place someone could park.
   - Read the name and hours for hate speech, slurs, harassment, or other
     abusive text.
6. Decide:
   - **Approve**: the spot is real and the text is fine. It moves to the
     **Approved** tab and records which admin approved it.
   - **Delete**: the spot is fake, not a parking spot, or contains hate
     speech or abusive text. Confirm the pop-up; the spot is removed from
     the map for everyone. This cannot be undone.
7. Use the **Approved** and **All** tabs to look back over earlier
   decisions. An approved spot can still be deleted later if needed.
8. Log out when finished.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended) and `npm`

### Steps
1. Navigate to the frontend directory:
```bash
   cd frontend
```

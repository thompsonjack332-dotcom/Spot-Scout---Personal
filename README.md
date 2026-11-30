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

## Admin Accounts

Admins can review the parking spots users share (the **Admin** link in the
top bar, or `/admin`), approve real spots, and delete fake spots or ones
with hate speech or abusive text.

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

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended) and `npm`

### Steps
1. Navigate to the frontend directory:
```bash
   cd frontend
```

# Spot Scout

**Find parking in Morgantown, WV.** Search for a destination, see the nearest
lots and garages with their prices and hours, and share spots with other drivers.

**Built with:** React 19, Vite, Leaflet, Node.js, Express 5, MySQL, GitHub Actions and Azure

## Features

- **Map search:** enter a place and see the closest parking on an interactive map
- **Preferences:** filter lots by budget and estimated walking time, and save favorites
- **Campus parking data:** about 100 West Virginia University lots, generated
  from the university's public parking map
- **Shared spots:** users add parking spots to the map and report bad ones
- **Moderation:** suspicious spots stay hidden until an admin reviews them

## My contributions

Spot Scout was built by a team for CS 330 at West Virginia University. I'm Jack
Thompson, and I worked on:

- **Moderation and admin review:** automatic checks for offensive language,
  location, duplicates and nearby roads, plus the admin page for flagged spots
- **Map search:** connecting place search to the map and the nearest-lot results
- **Campus parking data:** a script that builds the lot data from WVU's public map
- **Continuous integration:** tests, linting and a build on every pull request

I used Claude Code as a development tool for parts of this work.

## How it works

```mermaid
flowchart LR
    A[React frontend] --> B[Express API]
    B --> C[(MySQL)]
    A --> D[OpenStreetMap place search]
    B --> E[OpenStreetMap road check]
```

The team deployed the frontend to Azure Static Web Apps and the API to Azure App
Service, using GitHub Actions. The hosted version was taken down after the course.

## Technical decisions

- **Flag, don't reject.** Automatic checks make mistakes: a real street name can
  look like a swear word. A spot that fails a check is hidden for an admin to
  review, never deleted automatically.
- **Keep working through outages.** If OpenStreetMap can't be reached, only the
  road check is skipped, so valid spots aren't held up.
- **Check the admin role on every request.** The API reads it from the database
  instead of the login token, so removing an admin takes effect immediately.
- **Keep login tokens away from page scripts.** Sessions use an HTTP-only cookie,
  passwords are hashed with bcrypt, and login attempts are rate limited.

## Documentation

- [Local setup](docs/SETUP.md): run the app and refresh the parking data
- [Admin guide](docs/ADMIN.md): how moderation works and how to review spots

## Team

Maverick Jacks, Lilly White, Jack Thompson, Clay Bittner, Nathan Dursa and Adriana Bond

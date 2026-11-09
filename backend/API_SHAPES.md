
# Morgantown Parking App - API Shapes

## Overview

This document defines proposed REST API request and
response formats for the parking app frontend.

Base URL (local development):
http://localhost:3001

All request and response bodies use JSON.
These endpoints are API contracts, not yet implemented routes.

## 1. Get All Parking Spots

GET /api/spots

Request: No JSON body required.

Response (200 OK):

{
  "spots": [
    {
      "id": 1,
      "name": "Mountainlair Parking Garage",
      "address": "Morgantown, WV",
      "latitude": 39.635,
      "longitude": -79.955,
      "total_spaces": 200,
      "available_spaces": 75,
      "hourly_rate": 2.00
    }
  ]
}

Used by: Map markers and parking spot cards.

## 2. Get a Single Parking Spot

GET /api/spots/:id

Example: GET /api/spots/1

Response (200 OK):

{
  "id": 1,
  "name": "Mountainlair Parking Garage",
  "address": "Morgantown, WV",
  "latitude": 39.635,
  "longitude": -79.955,
  "total_spaces": 200,
  "available_spaces": 75,
  "hourly_rate": 2.00
}

Used by: Parking spot detail cards.

## 3. Get Saved Parking Spots

GET /api/saved-spots

Request: Authenticated user session required.

Response (200 OK):

{
  "saved_spots": [
    {
      "id": 1,
      "spot_id": 1,
      "name": "Mountainlair Parking Garage"
    }
  ]
}

Used by: Saved parking spots page.

## 4. Save a Parking Spot

POST /api/saved-spots

Request:

{
  "spot_id": 1
}

Response (201 Created):

{
  "id": 1,
  "spot_id": 1,
  "message": "Parking spot saved successfully"
}

Used by: Save or favorite button.

## 5. Remove a Saved Parking Spot

DELETE /api/saved-spots/:spotId

Example: DELETE /api/saved-spots/1

Response (200 OK):

{
  "message": "Saved parking spot removed"
}

Used by: Remove favorite button.

## 6. Submit a Parking Report

POST /api/reports

Request:

{
  "spot_id": 1,
  "report_type": "incorrect_availability",
  "description": "The garage is currently full."
}

Response (201 Created):

{
  "id": 1,
  "spot_id": 1,
  "report_type": "incorrect_availability",
  "description": "The garage is currently full.",
  "message": "Report submitted successfully"
}

Used by: Report parking issue form.

## 7. Get User Preferences

GET /api/preferences

Request: Authenticated user session required.

Response (200 OK):

{
  "preferred_max_rate": 5.00,
  "notifications_enabled": true
}

Used by: User settings page.

## 8. Update User Preferences

PUT /api/preferences

Request:

{
  "preferred_max_rate": 5.00,
  "notifications_enabled": true
}

Response (200 OK):

{
  "preferred_max_rate": 5.00,
  "notifications_enabled": true,
  "message": "Preferences updated successfully"
}

Used by: Save settings button.

## Authentication and User IDs

Saved spots, reports, and preferences belong to
authenticated users.

The backend determines user_id from the authenticated
user, rather than trusting a user_id supplied in JSON.

The authentication method must be confirmed with the
existing login implementation before these routes are built.

## Error Responses

Errors should use this format:

{
  "error": "Description of the error"
}

Suggested status codes:

400 - Invalid request
401 - Authentication required
404 - Parking spot or resource not found
409 - Duplicate saved spot
500 - Internal server error

## Notes

- These endpoints are proposed API designs.
- Parking location data shown above is illustrative.
- User IDs are managed by the backend.
- Database values should be validated before storage.
- Availability counts must be between zero and
  the total number of parking spaces.
- Actual route implementation is outside the scope
  of this documentation task.

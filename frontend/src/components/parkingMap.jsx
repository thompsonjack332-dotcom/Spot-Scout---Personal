import { useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Popup,
  CircleMarker,
  LayersControl,
  LayerGroup,
  useMap,
} from "react-leaflet";
import { parkingLots } from "../data/parkingLots";
import { wvuPermitLots } from "../data/wvuParkingLots";
import "leaflet/dist/leaflet.css";


const API_URL = import.meta.env.VITE_BACKEND_API_URL;

// Every place on the map is a dot; the colour says what kind of place it is.
// Any new kind of place should get its own colour here.
const DOT_STYLES = {
  publicLot: { color: "#1e3a8a", weight: 2, fillColor: "#2563eb", fillOpacity: 0.9 },
  userSpot: { color: "#166534", weight: 2, fillColor: "#22c55e", fillOpacity: 0.9 },
  permitLot: { color: "#4b5563", weight: 1, fillColor: "#9ca3af", fillOpacity: 0.85 },
  searchResult: { color: "#c0392b", fillColor: "#e74c3c", fillOpacity: 0.8 },
};

// Moves the map to a spot when one is added through the Share a Spot form
function FlyTo({ target }) {
  const map = useMap();

  useEffect(() => {
    if (target) {
      map.flyTo(target, 17);
    }
  }, [target, map]);

  return null;
}

// Moves the map to the searched place whenever a new search result comes in
function FlyToSearchResult({ searchResult }) {
  const map = useMap();

  useEffect(() => {
    if (searchResult) {
      map.flyTo([searchResult.lat, searchResult.lng], 16);
    }
  }, [map, searchResult]);

  return null;
}

// Moves the map to a lot picked from the Nearest Parking list and opens its popup

function FlyToLot({ lot, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!lot) {
      return;
    }

    const lat = Number(lot.lat ?? lot.location?.lat);
    const lng = Number(lot.lng ?? lot.location?.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }

    // Stop any previous map animation.
    map.stop();

    // Close the previous popup before moving.
    map.closePopup();

    // Open the selected spot's popup when movement finishes.
    const openSelectedPopup = () => {
      markerRefs.current[lot.id]?.openPopup();
    };

    map.once("moveend", openSelectedPopup);

    // Move smoothly to the selected parking spot.
    map.flyTo([lat, lng], 17, {
      duration: 0.6,
    });

    // Remove the listener if another spot is selected
    // before this animation finishes.
    return () => {
      map.off("moveend", openSelectedPopup);
    };
  }, [lot, map, markerRefs]);

  return null;
}


// userSpots: spots added through the Share a Spot form (UserSpot objects)
// focus: [lat, lng] to fly to after a spot is added
// searchResult: the place returned by the location search, if any
// selectedLot: a lot clicked in the Nearest Parking list, if any
// onSpotHidden(spotID): called when enough reports hide a spot until an admin reviews it

function ParkingMap({ userSpots = [], focus = null, searchResult = null, selectedLot = null, visibleLots = parkingLots, onSpotHidden }) {
  // Lot markers by lot id, so a selected lot's popup can be opened
  const markerRefs = useRef({});

// Report a shared spot (POST /api/spots/:id/report). After enough different
// users report it, the server hides it until an admin reviews it.
async function handleReport(spot) {
  const reason = window.prompt(
    `Why are you reporting "${spot.name}"? (for example: not a real spot, offensive text)`
  );

  if (reason === null) return;

  if (!reason.trim()) {
    window.alert("Please enter a reason for reporting.");
    return;
  }

  if (reason.trim().length > 500) {
    window.alert("Report reasons must be 500 characters or fewer.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/spots/${encodeURIComponent(spot.spotID)}/report`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({ reason: reason.trim() })
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      window.alert("Please log in to report a spot.");
      return;
    }
    if (!response.ok) {
      // e.g. 409 "You have already reported this spot."
      window.alert(data.error || "Could not submit report. Please try again.");
      return;
    }

    window.alert(data.message || "Thanks! Your report was sent to the admins.");
    if (data.hidden) {
      onSpotHidden?.(spot.spotID);
    }
  } catch (error) {
    console.error(error);
    window.alert("Could not submit report. Please try again.");
  }
}

  return (
    <MapContainer
      center={[39.635, -79.956]}
      zoom={15}
      scrollWheelZoom={true}
      className="parking-map"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        referrerPolicy="strict-origin-when-cross-origin"
      />

      <FlyTo target={focus} />
      <FlyToSearchResult searchResult={searchResult} />
      <FlyToLot lot={selectedLot} markerRefs={markerRefs} />

      {/* Official parking lots */}
      
        {visibleLots.map((lot) => (
        <CircleMarker
          key={lot.id}
          center={[lot.lat, lot.lng]}
          radius={8}
          pathOptions={DOT_STYLES.publicLot}
          ref={(marker) => {
            markerRefs.current[lot.id] = marker;
          }}
        >   
      <Popup closeButton={true} autoClose={true} autoPan={true}>
        <div>
          <h3>{lot.name}</h3>
          <p><strong>Price:</strong> {lot.price}</p>
          <p><strong>Hours:</strong> {lot.hours}</p>
          <p><strong>Type:</strong> {lot.type}</p>
          <p>
            <strong>Permit:</strong> {lot.permitRequirement ?? "Not specified"}
          </p>
          {lot.spaces != null && (
            <p><strong>Spaces:</strong> {lot.spaces}</p>
          )}
          {lot.parkMobileZone && (
            <p><strong>ParkMobile zone:</strong> {lot.parkMobileZone}</p>
          )}
        </div>
      </Popup>
        </CircleMarker>
      ))}

      {/* WVU permit lots: grey dots, kept out of the Nearest Parking list
          because most people can't park in them. The control in the top
          right corner hides or shows them. */}
      <LayersControl position="topright">
        <LayersControl.Overlay checked name="WVU permit lots (permit required)">
          <LayerGroup>
            {wvuPermitLots.map((lot) => (
              <CircleMarker
                key={lot.key}
                center={[lot.lat, lot.lng]}
                radius={6}
                pathOptions={DOT_STYLES.permitLot}
              >
                <Popup>
                  <div>
                    <h3>{lot.name}</h3>
                    <p><strong>WVU parking permit required</strong> (not open to visitors)</p>
                    {lot.hours && <p><strong>Hours:</strong> {lot.hours}</p>}
                    {lot.spaces != null && <p><strong>Spaces:</strong> {lot.spaces}</p>}
                    {lot.campus && <p><strong>Campus:</strong> {lot.campus}</p>}
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </LayerGroup>
        </LayersControl.Overlay>
      </LayersControl>

      {/* Spots added by users through the Share a Spot form */}
      {userSpots.map((spot) => (
        <CircleMarker key={spot.spotID}
          center={[spot.location.lat, spot.location.lng]}
          radius={8}
          pathOptions={DOT_STYLES.userSpot}
          ref={(marker) => {const key = `user-${spot.spotID}`;
          if (marker){
            markerRefs.current[key] = marker; 
          } 
          else 
          {
            delete markerRefs.current[key];
          }
        }}>
<Popup>
  <div>
    <strong>{spot.name}</strong>

    <p>
      Price: {spot.isFree()
        ? "Free"
        : `$${Number(spot.price).toFixed(2)}`}
    </p>

    {spot.hours && (
      <p>Hours: {spot.hours}</p>
    )}

    <p><em>Added by a user</em></p>

    <button
  type="button"
  onClick={() => handleReport(spot)}
  >
     Report this spot
    </button>
  </div>
</Popup>
        </CircleMarker>
      ))}

      {/* A bigger red dot keeps the searched place visually separate from the parking dots */}
      {searchResult && (
        <CircleMarker
          center={[searchResult.lat, searchResult.lng]}
          radius={10}
          pathOptions={DOT_STYLES.searchResult}
        >
          <Popup>
            <strong>Searched location</strong>
            <br />
            {searchResult.name}
          </Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}

export default ParkingMap;

/*
This code was made using AI and Maverick looked over it to make sure there were
no errors or bugs. User spot markers and search merge done with help from Claude (Anthropic).
*/
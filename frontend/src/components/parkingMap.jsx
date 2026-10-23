import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { parkingSpots } from "./parkingSpots.js";

// Moves the map to a spot when one is added
function FlyTo({ target }) {
  const map = useMap();

  useEffect(() => {
    if (target) {
      map.flyTo(target, 17);
    }
  }, [target, map]);

  return null;
}

// userSpots: spots added through the Share a Spot form (UserSpot objects)
// focus: [lat, lng] to fly to after a spot is added
function ParkingMap({ userSpots = [], focus = null }) {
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
      />

      <FlyTo target={focus} />

      {parkingSpots.map((spot) => (
        <Marker key={spot.id} position={spot.position}>
          <Popup>
            <strong>{spot.name}</strong>
            <br />
            Price: {spot.price}
          </Popup>
        </Marker>
      ))}

      {/* Spots added by users through the Share a Spot form */}
      {userSpots.map((spot) => (
        <Marker key={spot.spotID} position={[spot.location.lat, spot.location.lng]}>
          <Popup>
            <strong>{spot.name}</strong>
            <br />
            Price: {spot.isFree() ? "Free" : `$${Number(spot.price).toFixed(2)}`}
            {spot.hours && (
              <>
                <br />
                Hours: {spot.hours}
              </>
            )}
            <br />
            <em>Added by a user</em>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default ParkingMap;
/*
this code was made using AI and Maverick looked over it to make sure there were no errors
or bugs
User spot markers added with help from Claude (Anthropic).
*/
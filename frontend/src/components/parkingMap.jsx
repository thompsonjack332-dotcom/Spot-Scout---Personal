import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import { parkingLots } from "../data/parkingLots";
import "leaflet/dist/leaflet.css";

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

// userSpots: spots added through the Share a Spot form (UserSpot objects)
// focus: [lat, lng] to fly to after a spot is added
// searchResult: the place returned by the location search, if any
function ParkingMap({ userSpots = [], focus = null, searchResult = null }) {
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
      <FlyToSearchResult searchResult={searchResult} />

      {/* Official parking lots */}
      {parkingLots.map((lot) => (
        <Marker key={lot.id} position={[lot.lat, lot.lng]}>
          <Popup closeButton={true} autoClose={true} autoPan={true}>
            <div>
              <h3>{lot.name}</h3>
              <p><strong>Price:</strong> {lot.price}</p>
              <p><strong>Hours:</strong> {lot.hours}</p>
              <p><strong>Type:</strong> {lot.type}</p>
            </div>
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

      {/* A circle keeps the searched place visually separate from the parking lot pins */}
      {searchResult && (
        <CircleMarker
          center={[searchResult.lat, searchResult.lng]}
          radius={10}
          pathOptions={{ color: "#c0392b", fillColor: "#e74c3c", fillOpacity: 0.8 }}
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
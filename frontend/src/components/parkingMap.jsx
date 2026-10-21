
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

function ParkingMap({ searchResult }) {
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

      {parkingLots.map((lot) => (
        <Marker
          key={lot.id}
          position={[lot.lat, lot.lng]}
        >
          <Popup
            closeButton={true}
            autoClose={true}
            autoPan={true}
          >
            <div>
              <h3>{lot.name}</h3>
              <p><strong>Price:</strong> {lot.price}</p>
              <p><strong>Hours:</strong> {lot.hours}</p>
              <p><strong>Type:</strong> {lot.type}</p>
            </div>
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

      <FlyToSearchResult searchResult={searchResult} />
    </MapContainer>
  );
}

export default ParkingMap;

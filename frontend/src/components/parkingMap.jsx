
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { parkingLots } from "../data/parkingLots";
import "leaflet/dist/leaflet.css";

function ParkingMap() {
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
    </MapContainer>
  );
}

export default ParkingMap;

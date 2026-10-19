
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// Sample parking locations around WVU in Morgantown.
// These are demonstration markers, not verified parking availability.
const parkingSpots = [
  {
    id: 1,
    name: "Sample Parking Spot 1",
    position: [39.634, -79.954],
    price: "$5 per hour",
  },
  {
    id: 2,
    name: "Sample Parking Spot 2",
    position: [39.637, -79.962],
    price: "$8 per hour",
  },
  {
    id: 3,
    name: "Sample Parking Spot 3",
    position: [39.629, -79.951],
    price: "Free",
  },
];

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

      {parkingSpots.map((spot) => (
        <Marker key={spot.id} position={spot.position}>
          <Popup>
            <strong>{spot.name}</strong>
            <br />
            Price: {spot.price}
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
*/
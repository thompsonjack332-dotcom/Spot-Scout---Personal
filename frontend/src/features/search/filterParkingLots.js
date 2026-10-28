
export function filterParkingLots(lots, maxPrice, maxDistance) {
  return lots.filter((lot) => {
    return (
      lot.pricePerDay <= maxPrice &&
      lot.walkingMinutes <= maxDistance
    );
  });
}

export function getParkingResultsMessage(lots) {
  if (lots.length === 0) {
    return "No lots match your preferences";
  }

  return "";
}

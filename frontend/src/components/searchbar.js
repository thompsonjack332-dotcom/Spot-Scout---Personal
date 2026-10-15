/*
*  searchbar component code
*
* 
*/
export function SearchBar(
    enteredLocation,
    user,
    addNewLocation,
    AddUserSpot,
    findParkingSpots
) {
    const requestedLocation = enteredLocation.trim();

    // Check if the user entered a location
    if (requestedLocation === "") {
        console.log("Please enter a location.");
        return;
    }

    // Handle adding a new location
    if (addNewLocation == true) {
        //AddUserSpot handled by component2
        const newLocation = AddUserSpot(requestedLocation);

        console.log("New location added:", newLocation);
        return newLocation;
    }

    // Find parking spots near the requested location
    const parkingSpots = findParkingSpots(requestedLocation);

    // Filter parking spots based on user preferences
    const displayList = parkingSpots.filter((parkingSpot) => {
        return (
            parkingSpot.price <= user.preferences.price &&
            parkingSpot.distance <= user.preferences.distance
        );
    });

    // Display the results
    if (displayList.length === 0) {
        console.log("No parking spots match your preference.");
    } else {
        console.log("Available parking spots:", displayList);
    }

    return displayList;
}
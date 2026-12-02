/*
 * React hook that connects UserSpot.addUserSpot to the modal form and the map
 * (card #45), and loads/saves spots on the server (card #64).
 *
 * addUserSpot asks for the spot details by calling ui.promptSpotDetails(),
 * which waits for the user. Here that opens the modal and returns a promise
 * that resolves when the user submits the form (the details) or cancels (null).
 * If the address can't be found, addUserSpot asks again and the modal stays
 * open with the error shown.
 *
 * When the page opens, saved spots are loaded from GET /api/spots so they are
 * still on the map after a refresh.
 *
 * Code written with help from Claude (Anthropic).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { UserSpot } from "./UserSpot.js";
import { createUserSpotServices, fetchUserSpots } from "./userSpotServices.js";

export function useAddUserSpot({ user, officialSpots }) {
  const [isOpen, setIsOpen] = useState(false); // is the modal showing?
  const [awaitingInput, setAwaitingInput] = useState(false); // waiting for the user to submit?
  const [notice, setNotice] = useState(null); // { type: "error" | "success", text }
  const [userSpots, setUserSpots] = useState([]); // spots from the server plus any added this session
  const [focus, setFocus] = useState(null); // [lat, lng] the map should fly to

  const resolverRef = useRef(null); // resolves the pending promptSpotDetails promise
  const runningRef = useRef(false); // prevents starting a second add at the same time

  // Load the saved spots from the server when the page opens
  useEffect(() => {
    let cancelled = false;

    async function loadSpots() {
      const loaded = await fetchUserSpots();
      if (cancelled) return; // the page was left before the request finished

      if (loaded === null) {
        setNotice({ type: "error", text: "Could not load shared spots from the server" });
        return;
      }

      // Merge by spotID so a spot added while loading, or a double load, is never shown twice
      setUserSpots((current) => {
        const known = new Set(current.map((spot) => spot.spotID));
        return [...current, ...loaded.filter((spot) => !known.has(spot.spotID))];
      });
    }

    loadSpots();
    return () => {
      cancelled = true;
    };
  }, []);

  // Start the add-spot flow (call this from the "+ Share a Spot" button)
  const startAddSpot = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setNotice(null);

    const services = createUserSpotServices({
      officialSpots,
      ui: {
        promptSpotDetails: () =>
          new Promise((resolve) => {
            resolverRef.current = resolve;
            setIsOpen(true);
            setAwaitingInput(true);
          }),
        showError: (text) => setNotice({ type: "error", text }),
        showAlert: (text) => setNotice({ type: "success", text }),
        showSpotOnHomeMap: (spot) => {
           if (spot.status !== "approved") return;

             setUserSpots((current) =>
               current.some((existing) => existing.spotID === spot.spotID) ? current : [...current, spot]
            );
             setFocus([spot.location.lat, spot.location.lng]);
          },
      },
    });

    try {
      await UserSpot.addUserSpot(user, services);
    } catch {
      setNotice({ type: "error", text: "Something went wrong adding the spot" });
    } finally {
      resolverRef.current = null;
      runningRef.current = false;
      setAwaitingInput(false);
      setIsOpen(false);
    }
  }, [user, officialSpots]);

  // The user pressed "Add spot" in the modal
  const submit = useCallback((values) => {
    const resolve = resolverRef.current;
    if (!resolve) return;
    resolverRef.current = null;
    setNotice(null);
    setAwaitingInput(false); // modal shows "Checking address..." while addUserSpot works
    resolve(values);
  }, []);

  // The user closed the modal
  const cancel = useCallback(() => {
    const resolve = resolverRef.current;
    if (!resolve) return;
    resolverRef.current = null;
    setNotice(null);
    setAwaitingInput(false);
    resolve(null);
  }, []);

  // Take a spot off the map (it was hidden for review after being reported)
  const removeSpot = useCallback((spotID) => {
    setUserSpots((current) => current.filter((spot) => spot.spotID !== spotID));
  }, []);

  return { isOpen, awaitingInput, notice, userSpots, focus, startAddSpot, submit, cancel, removeSpot };
}
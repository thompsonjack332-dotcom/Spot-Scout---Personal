/*
 * React hook that connects UserSpot.addUserSpot to the modal form and the map
 * (card #45).
 *
 * addUserSpot asks for the spot details by calling ui.promptSpotDetails(),
 * which waits for the user. Here that opens the modal and returns a promise
 * that resolves when the user submits the form (the details) or cancels (null).
 * If the address can't be found, addUserSpot asks again and the modal stays
 * open with the error shown.
 *
 * Code written with help from Claude (Anthropic). Nathan Dursa.
 */

import { useCallback, useRef, useState } from "react";
import { UserSpot } from "./UserSpot.js";
import { createUserSpotServices } from "./userSpotServices.js";

export function useAddUserSpot({ user, officialSpots }) {
  const [isOpen, setIsOpen] = useState(false); // is the modal showing?
  const [awaitingInput, setAwaitingInput] = useState(false); // waiting for the user to submit?
  const [notice, setNotice] = useState(null); // { type: "error" | "success", text }
  const [userSpots, setUserSpots] = useState([]); // spots added this session
  const [focus, setFocus] = useState(null); // [lat, lng] the map should fly to

  const resolverRef = useRef(null); // resolves the pending promptSpotDetails promise
  const runningRef = useRef(false); // prevents starting a second add at the same time

  // Start the add-spot flow (call this from the "Add a parking spot" button)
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
          setUserSpots((current) => [...current, spot]);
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

  return { isOpen, awaitingInput, notice, userSpots, focus, startAddSpot, submit, cancel };
}
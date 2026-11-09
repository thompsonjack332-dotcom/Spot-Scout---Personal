// Pink mode glitter: tiny flakes burst out wherever you click,
// then flutter down and fade. Only turned on while the pink theme is active.

const COLORS = ["#f7c6d6", "#e89bb5", "#fbe6ee", "#f5d58a", "#ffffff", "#d9a7c7"];
const FLAKES_PER_CLICK = 18;

function burst(x, y) {
  for (let i = 0; i < FLAKES_PER_CLICK; i++) {
    const flake = document.createElement("span");
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const size = 3 + Math.random() * 4;

    Object.assign(flake.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size}px`,
      background: color,
      borderRadius: Math.random() < 0.5 ? "50%" : "1px",
      boxShadow: `0 0 4px ${color}`,
      pointerEvents: "none",
      zIndex: "9999", // above the map and the Add Spot popup
    });
    document.body.appendChild(flake);

    // Scatter outward, then drift down while spinning and twinkling out
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 50;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const fall = 40 + Math.random() * 40;
    const spin = Math.random() * 720 - 360;

    const animation = flake.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg)`,
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin * 0.7}deg)`,
          opacity: 0.4,
          offset: 0.6,
        },
        {
          transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy + fall}px)) rotate(${spin}deg) scale(0.6)`,
          opacity: 0,
        },
      ],
      { duration: 900 + Math.random() * 500, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" }
    );
    animation.onfinish = () => flake.remove();
  }
}

// Starts listening for clicks anywhere on the page. Returns a function that stops it.
export function enableGlitter() {
  // Respect people who have asked their device to reduce motion
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  function handleClick(event) {
    let x = event.clientX;
    let y = event.clientY;

    // Keyboard presses (Enter/Space) have no mouse position: use the element's center
    if (event.detail === 0 && event.target instanceof Element) {
      const rect = event.target.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    burst(x, y);
  }

  // Capture phase (the `true`) runs before anything else handles the click, so
  // nav links (Main Page, User Profile) still glitter even though they change
  // the page, and so do map clicks that Leaflet would otherwise swallow.
  // Flakes live on <body>, outside the React app, so they keep falling during
  // the page change.
  document.addEventListener("click", handleClick, true);
  return () => document.removeEventListener("click", handleClick, true);
}

// Load the final responsive HUD layer after React and its bundled historical CSS.
const apply = () => {
  if (document.querySelector('link[data-arty-hud="v88"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${import.meta.env.BASE_URL || './'}hud-v88.css`;
  link.dataset.artyHud = 'v88';
  document.head.appendChild(link);
};

// Separate module scripts execute in document order. A microtask plus animation frame
// ensures the application stylesheet has already been inserted by Vite.
queueMicrotask(() => requestAnimationFrame(apply));
window.addEventListener('pageshow', apply);

// Load the final responsive HUD layer after React and its bundled historical CSS.
const apply = () => {
  if (document.querySelector('link[data-arty-hud="v88"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${import.meta.env.BASE_URL || './'}hud-v88.css`;
  link.dataset.artyHud = 'v88';
  document.head.appendChild(link);
};

const SVG_NS = 'http://www.w3.org/2000/svg';
const svgNode = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
};

function decorateMap(svg) {
  if (svg.querySelector('[data-v88-map]')) return;
  const mini = svg.classList.contains('minimap-live-svg');
  const group = svgNode('g', { 'data-v88-map': 'north-civic', 'pointer-events': 'none' });
  const roadStyle = { stroke: mini ? '#c8cdc7' : '#d1d5d0', 'stroke-width': mini ? 10 : 18, fill: 'none' };
  const outlineStyle = { stroke: '#253137', 'stroke-width': mini ? 15 : 27, fill: 'none' };
  const roads = [
    [0, 1370, 0, 3230],
    [-1250, 1750, 1250, 1750],
    [-1250, 2200, 1250, 2200],
    [-1250, 2650, 1250, 2650],
    [-1250, 3100, 1250, 3100],
    [-1000, 1750, -1000, 3100],
    [1000, 1750, 1000, 3100]
  ];
  for (const [x1, z1, x2, z2] of roads) {
    group.appendChild(svgNode('path', { d: `M${x1} ${z1}L${x2} ${z2}`, ...outlineStyle }));
    group.appendChild(svgNode('path', { d: `M${x1} ${z1}L${x2} ${z2}`, ...roadStyle }));
  }
  group.appendChild(svgNode('path', {
    d: 'M-1250 2810H1250', stroke: '#2c94ad', 'stroke-width': mini ? 16 : 34, fill: 'none'
  }));
  const pois = [
    [-700,1960,'M'],[-350,1960,'C'],[350,1960,'BUS'],[760,1960,'G'],
    [-760,2425,'P'],[-440,2425,'S'],[440,2425,'H'],[760,2425,'A'],
    [-700,3000,'MK'],[-350,3000,'F'],[0,3000,'T'],[760,3000,'A']
  ];
  for (const [x, z, label] of pois) {
    const marker = svgNode('g', { transform: `translate(${x} ${z})` });
    marker.appendChild(svgNode('circle', {
      r: mini ? 13 : 35,
      fill: label === 'H' ? '#bc4449' : label === 'P' ? '#397dc2' : label === 'T' ? '#d5a73e' : '#294757',
      stroke: '#fff', 'stroke-width': mini ? 2 : 5
    }));
    const text = svgNode('text', {
      x: 0, y: mini ? 4 : 11, 'text-anchor': 'middle', fill: '#fff',
      'font-size': mini ? (label.length > 1 ? 8 : 12) : (label.length > 1 ? 20 : 29),
      'font-weight': 900
    });
    text.textContent = label;
    marker.appendChild(text);
    group.appendChild(marker);
  }
  if (!mini) {
    const label = svgNode('text', {
      x: 0, y: 1450, 'text-anchor': 'middle', fill: '#fff6c9',
      'font-size': 54, 'font-weight': 900, stroke: '#152831', 'stroke-width': 4,
      'paint-order': 'stroke'
    });
    label.textContent = 'เมืองเหนือเคหะบางพลี • CIVIC / CULTURE / CANAL';
    group.appendChild(label);
  }
  svg.insertBefore(group, svg.firstChild?.nextSibling || null);
}

function decorateMaps() {
  document.querySelectorAll('svg.minimap-live-svg, svg.district-plan-svg').forEach(decorateMap);
}

// Separate module scripts execute in document order. A microtask plus animation frame
// ensures the application stylesheet has already been inserted by Vite.
queueMicrotask(() => requestAnimationFrame(() => {
  apply();
  decorateMaps();
}));
window.addEventListener('pageshow', () => { apply(); decorateMaps(); });

const root = document.getElementById('root');
if (root) {
  const observer = new MutationObserver(decorateMaps);
  observer.observe(root, { childList: true, subtree: true });
}

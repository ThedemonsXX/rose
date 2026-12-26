import * from "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js";
export function createSwirl(THREE, count = 900) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1 + Math.random() * 3.8;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (Math.random() - .5) * 3;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    const pink = .72 + Math.random() * .28;
    colors[i * 3] = pink;
    colors[i * 3 + 1] = .32 + Math.random() * .28;
    colors[i * 3 + 2] = .62 + Math.random() * .38;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: .018,
    vertexColors: true,
    transparent: true,
    opacity: .85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const points = new THREE.Points(geometry, material);
  points.userData.basePositions = positions.slice();
  return points;
}

export function updateSwirl(points, elapsed, bloom) {
  if (!points) return;
  const positions = points.geometry.attributes.position.array;
  const base = points.userData.basePositions;
  for (let i = 0; i < positions.length / 3; i++) {
    const bx = base[i * 3];
    const bz = base[i * 3 + 2];
    const radius = Math.sqrt(bx * bx + bz * bz) || 1;
    const angle = Math.atan2(bz, bx) + elapsed * .00008 * (1.8 / radius);
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    positions[i * 3 + 1] = base[i * 3 + 1] + Math.sin(elapsed * .0005 + i) * .09;
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.material.opacity = .18 + bloom * .67;
  points.rotation.y = elapsed * .00004;
}

/**
 * Keep a circle (the player seen from above) out of solid boxes and inside the level.
 * Returns the corrected position.
 */
export function resolveCollisions(x, z, radius, boxes, bounds) {
  for (const b of boxes) {
    const nearX = Math.min(Math.max(x, b.minX), b.maxX);
    const nearZ = Math.min(Math.max(z, b.minZ), b.maxZ);
    const dx = x - nearX;
    const dz = z - nearZ;
    const distance = Math.hypot(dx, dz);
    if (distance >= radius) continue;

    if (distance > 0) {
      x = nearX + (dx / distance) * radius;
      z = nearZ + (dz / distance) * radius;
    } else {
      // The centre is inside the box: leave by the closest side.
      const exits = [
        [x - b.minX, () => { x = b.minX - radius; }],
        [b.maxX - x, () => { x = b.maxX + radius; }],
        [z - b.minZ, () => { z = b.minZ - radius; }],
        [b.maxZ - z, () => { z = b.maxZ + radius; }],
      ];
      exits.sort((a, c) => a[0] - c[0])[0][1]();
    }
  }
  return {
    x: Math.min(Math.max(x, bounds.minX + radius), bounds.maxX - radius),
    z: Math.min(Math.max(z, bounds.minZ + radius), bounds.maxZ - radius),
  };
}

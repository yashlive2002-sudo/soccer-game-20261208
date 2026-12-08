// Pitch metres to screen pixels and back. A ball in the air is drawn higher up the screen by
// its height, with its shadow left on the grass.

export function createCamera(scale, ox, oy) {
  return { scale, ox, oy };
}

export function toScreen(cam, x, y, z = 0) {
  return { x: cam.ox + x * cam.scale, y: cam.oy + y * cam.scale - z * cam.scale * 0.85 };
}

export function toWorld(cam, sx, sy) {
  return { x: (sx - cam.ox) / cam.scale, y: (sy - cam.oy) / cam.scale };
}

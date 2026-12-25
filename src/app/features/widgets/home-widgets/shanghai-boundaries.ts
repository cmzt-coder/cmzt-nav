type Point = [number, number]
type Polygon = Point[][]
export type ShanghaiBoundaries = Record<string, Polygon[]>

export function nearShanghai({ latitude, longitude }: GeolocationCoordinates) {
  return (
    latitude >= 30.6 &&
    latitude <= 32 &&
    longitude >= 120.8 &&
    longitude <= 122.3
  )
}

function ringMatch(ring: Point[], [x, y]: Point, radius: number) {
  let inside = false
  let nearEdge = false
  const metersX = 111000 * Math.cos((y * Math.PI) / 180)
  const metersY = 111000
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j]
    const [bx, by] = ring[i]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside
    if (nearEdge) continue
    const px = (ax - x) * metersX
    const py = (ay - y) * metersY
    const dx = (bx - ax) * metersX
    const dy = (by - ay) * metersY
    const norm = dx * dx + dy * dy
    const t = norm ? Math.max(0, Math.min(1, -(px * dx + py * dy) / norm)) : 0
    nearEdge = (px + t * dx) ** 2 + (py + t * dy) ** 2 <= radius ** 2
  }
  return { inside, nearEdge }
}

export function matchShanghaiDistrict(
  data: ShanghaiBoundaries,
  point: Point,
  accuracy: number,
) {
  const matches: { district: string; nearEdge: boolean }[] = []
  for (const [district, polygons] of Object.entries(data)) {
    for (const polygon of polygons) {
      const [outer, ...holes] = polygon.map((ring) =>
        ringMatch(ring, point, accuracy),
      )
      if (outer?.inside && !holes.some((hole) => hole.inside)) {
        matches.push({
          district,
          nearEdge: outer.nearEdge || holes.some((hole) => hole.nearEdge),
        })
        break
      }
    }
  }
  if (matches.length > 1) return { district: '', nearEdge: true }
  return matches[0] ?? null
}

/** Triangle mesh in metres: x east, y north, z up, relative to origin [lng, lat]. */
export interface EnvelopeMesh { positions: Float32Array; indices: Uint32Array; origin: [number, number] }

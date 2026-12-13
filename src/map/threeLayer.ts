// three.js scene drawn inside MapLibre's WebGL context as a custom layer.
// Meshes are in metres (x east, y north, z up) from their origin; the model matrix maps them to Mercator.
import * as maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import type { EnvelopeMesh } from './mesh-types';

export type ThreeLayer = maplibregl.CustomLayerInterface & {
  setEnvelope(m: EnvelopeMesh | null): void;
  setDesign(floors: EnvelopeMesh[] | null): void;
  /** For tests: triangles in the envelope, frames drawn, envelope updates and when the last one arrived. */
  stats(): { envelopeTriangles: number; frames: number; envelopeSets: number; lastEnvelopeAt: number; dashedTopSegments: number };
};


function toGeometry(m: EnvelopeMesh, reuse?: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = reuse ?? new THREE.BufferGeometry();
  const pos = g.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (pos && pos.array.length === m.positions.length) {
    (pos.array as Float32Array).set(m.positions);
    pos.needsUpdate = true;
  } else {
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  }
  const idx = g.getIndex();
  if (idx && idx.array.length === m.indices.length) {
    (idx.array as Uint32Array).set(m.indices);
    idx.needsUpdate = true;
  } else {
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export interface ThreeColours { envelope: string; envelopeOpacity: number; envelopeEdge: string; design: string; lightAzimuth: number; lightPolar: number }

export function createThreeLayer(id: string, c: ThreeColours): ThreeLayer {
  let map: maplibregl.Map | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cc, 1.5));
  // Same sun as the map's light: azimuth clockwise from north, polar angle from straight up.
  const az = (c.lightAzimuth * Math.PI) / 180; const pol = (c.lightPolar * Math.PI) / 180;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(Math.sin(az) * Math.sin(pol), Math.cos(az) * Math.sin(pol), Math.cos(pol));
  scene.add(sun);

  // The envelope's walls lie exactly on the design's walls wherever the design is cut to the building lines: drawn
  // at the same depth, the two fought per triangle and the tower showed white stripes. A polygon offset pulls the
  // envelope a hair towards the eye, so it always wins on a shared face and the tint is even.
  const envMat = new THREE.MeshLambertMaterial({ color: c.envelope, transparent: true, opacity: c.envelopeOpacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const edgeMat = new THREE.LineBasicMaterial({ color: c.envelopeEdge });
  // A space with no height rule is drawn flat at the tallest design: its top outline is dashed, so it never reads
  // as a limit (the candidate's call, 13 Dec).
  const dashMat = new THREE.LineDashedMaterial({ color: c.envelopeEdge, dashSize: 2, gapSize: 1.4 });
  let topEdges: THREE.LineSegments | null = null;
  // Flat shading: walls and caps share vertices, so averaged normals tilted every wall and each floor shaded light at
  // one end and dark at the other, which read as stripes. Each face now takes its own normal.
  const designMat = new THREE.MeshLambertMaterial({ color: c.design, flatShading: true });
  let envelope: THREE.Mesh | null = null;
  let edges: THREE.LineSegments | null = null;
  let designGroup: THREE.Group | null = null;
  let origin: [number, number] | null = null;
  let frames = 0;
  let envelopeSets = 0;
  let lastEnvelopeAt = 0;

  const model = new THREE.Matrix4();
  function updateModel(o: [number, number]) {
    const mc = maplibregl.MercatorCoordinate.fromLngLat(o, 0);
    const s = mc.meterInMercatorCoordinateUnits();
    model.makeTranslation(mc.x, mc.y, mc.z).scale(new THREE.Vector3(s, -s, s));
  }

  const layer: ThreeLayer = {
    id,
    type: 'custom',
    renderingMode: '3d',
    onAdd(m, gl) {
      map = m;
      renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    onRemove() {
      renderer?.dispose();
      renderer = null;
      map = null;
    },
    render(_gl, options) {
      if (!renderer || !origin) return;
      const vp = new THREE.Matrix4().fromArray(options.defaultProjectionData.mainMatrix as unknown as number[]);
      camera.projectionMatrix = vp.multiply(model);
      renderer.resetState();
      renderer.render(scene, camera);
      frames++;
    },
    stats() {
      return { envelopeTriangles: envelope ? (envelope.geometry.getIndex()?.count ?? 0) / 3 : 0, frames, envelopeSets, lastEnvelopeAt, dashedTopSegments: topEdges ? topEdges.geometry.getAttribute('position').count / 2 : 0 };
    },
    setEnvelope(m) {
      envelopeSets++;
      lastEnvelopeAt = performance.now();
      if (!m || m.indices.length === 0) {
        if (envelope) { group.remove(envelope); envelope.geometry.dispose(); envelope = null; }
        if (edges) { group.remove(edges); edges.geometry.dispose(); edges = null; }
        if (topEdges) { group.remove(topEdges); topEdges.geometry.dispose(); topEdges = null; }
      } else {
        if (!origin || origin[0] !== m.origin[0] || origin[1] !== m.origin[1]) { origin = m.origin; updateModel(origin); }
        if (envelope) toGeometry(m, envelope.geometry);
        else { envelope = new THREE.Mesh(toGeometry(m), envMat); envelope.renderOrder = 2; group.add(envelope); }
        if (edges) { group.remove(edges); edges.geometry.dispose(); }
        if (topEdges) { group.remove(topEdges); topEdges.geometry.dispose(); topEdges = null; }
        const all = new THREE.EdgesGeometry(envelope.geometry, 20);
        if (m.flatTopM === undefined) {
          edges = new THREE.LineSegments(all, edgeMat);
        } else {
          // Split the outline: segments along the flat top dashed, the rest solid.
          const p = all.getAttribute('position').array as Float32Array;
          const solid: number[] = [], dashed: number[] = [];
          for (let k = 0; k < p.length; k += 6) {
            const onTop = Math.abs(p[k + 2]! - m.flatTopM) < 1e-3 && Math.abs(p[k + 5]! - m.flatTopM) < 1e-3;
            (onTop ? dashed : solid).push(...p.subarray(k, k + 6));
          }
          all.dispose();
          const geo = (a: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
          edges = new THREE.LineSegments(geo(solid), edgeMat);
          topEdges = new THREE.LineSegments(geo(dashed), dashMat);
          topEdges.computeLineDistances();
          group.add(topEdges);
        }
        group.add(edges);
      }
      map?.triggerRepaint();
    },
    setDesign(floors) {
      if (designGroup) {
        group.remove(designGroup);
        designGroup.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
        designGroup = null;
      }
      if (floors && floors.length) {
        if (!origin) { origin = floors[0]!.origin; updateModel(origin); }
        designGroup = new THREE.Group();
        for (const f of floors) designGroup.add(new THREE.Mesh(toGeometry(f), designMat));
        group.add(designGroup);
      }
      map?.triggerRepaint();
    },
  };
  return layer;
}

import { useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { Canvas, invalidate, useFrame, useThree } from '@react-three/fiber';
import { Box } from '@mui/material';
import { Vector3, type OrthographicCamera } from 'three';
import { styleById } from '../../content/styles';
import type { StyleCode } from '../../content/taxonomy';
import { colors } from '../../theme/tokens';
import { LAYERS, type LayerId } from './layers';
import { BOUNDS, DIMENSIONS, FOOTPRINT, GAP, LABEL_HEIGHT, LAYER_EXTENT, STACK, TINTS, buildRoom, tintsFor, type Swatches } from './roomScene';
import { EL_MAX, type CameraAngles } from './views';

type Rig = CameraAngles & { explode: number };

export type RoomCanvasProps = {
  style: StyleCode;
  visible: Record<LayerId, boolean>;
  camera: CameraAngles;
  exploded: boolean;
  reduced: boolean;
  /** Called when a drag ends, with the angles the visitor turned the model to. */
  onCameraChange: (camera: CameraAngles) => void;
  /** Called if the browser takes the WebGL context away (the section falls back to the drawing). */
  onLost: () => void;
};

/**
 * The sample room as an interactive 3D model (three.js through React Three
 * Fiber). Loaded on demand by RoomModelSection, so neither library is part
 * of the first page load. It renders only while something moves
 * (frameloop "demand"), and with reduced motion every change is instant.
 */
export default function RoomCanvas({ style, visible, camera, exploded, reduced, onCameraChange, onLost }: RoomCanvasProps) {
  const rig = useRef<Rig>({ ...camera, explode: exploded ? 1 : 0 });
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const drag = useRef<{ id: number; x: number; y: number; touch: boolean } | null>(null);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    rig.current.az = camera.az;
    rig.current.el = camera.el;
    invalidate();
  }, [camera]);

  useEffect(() => {
    rig.current.explode = exploded ? 1 : 0;
    invalidate();
  }, [exploded]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
    event.currentTarget.setPointerCapture(event.pointerId);
    setGrabbing(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    rig.current.az -= (event.clientX - current.x) * 0.01;
    // On touch screens a vertical swipe scrolls the page (touch-action: pan-y); tilt is for mouse and pen.
    if (!current.touch) rig.current.el = Math.min(EL_MAX, Math.max(0, rig.current.el + (event.clientY - current.y) * 0.008));
    current.x = event.clientX;
    current.y = event.clientY;
    invalidate();
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    setGrabbing(false);
    onCameraChange({ az: rig.current.az, el: rig.current.el });
  };

  return (
    <Box
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      sx={{ position: 'absolute', inset: 0, touchAction: 'pan-y', cursor: grabbing ? 'grabbing' : 'grab', userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      <Canvas
        orthographic
        flat
        frameloop="demand"
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        camera={{ position: [10, 8, 10], zoom: 40, near: 0.1, far: 200 }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault();
              onLost();
            },
            { once: true },
          );
        }}
      >
        <hemisphereLight args={['#ffffff', colors.limestone, 2.6]} />
        <directionalLight position={[-3, 7, 5]} intensity={1.4} />
        <Scene swatches={styleById(style).swatches} visible={visible} reduced={reduced} rig={rig} labels={labels} />
      </Canvas>

      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
          fontSize: 11,
          lineHeight: '16px',
          letterSpacing: '0.06em',
          color: colors.inkSoft,
          '& > div': { position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', opacity: 0, willChange: 'transform' },
        }}
      >
        {STACK.map((id, i) => (
          <Box
            key={id}
            ref={(node: HTMLDivElement | null) => {
              labels.current[i] = node;
            }}
            sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
          >
            <Box component="span" sx={{ width: 28, height: '1px', bgcolor: colors.inkSoft }} />
            <Box component="span" sx={{ color: colors.copperDeep }}>
              {String(i + 1).padStart(2, '0')}
            </Box>
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              {LAYERS.find((layer) => layer.id === id)?.label.toUpperCase()}
            </Box>
          </Box>
        ))}
        {DIMENSIONS.map((dimension, i) => (
          <Box
            key={dimension.text}
            ref={(node: HTMLDivElement | null) => {
              labels.current[STACK.length + i] = node;
            }}
            sx={{ px: 0.5, bgcolor: colors.canvas }}
          >
            {dimension.text}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

type SceneProps = {
  swatches: Swatches;
  visible: Record<LayerId, boolean>;
  reduced: boolean;
  rig: RefObject<Rig>;
  labels: RefObject<(HTMLDivElement | null)[]>;
};

type Shown = CameraAngles & { explode: number; presence: Record<LayerId, number> };

function Scene({ swatches, visible, reduced, rig, labels }: SceneProps) {
  const [room] = useState(() => buildRoom(swatches));
  const targets = useMemo(() => tintsFor(swatches), [swatches]);
  const shown = useRef<Shown | null>(null);
  const scratch = useMemo(() => ({ dir: new Vector3(), centre: new Vector3(), right: new Vector3(), point: new Vector3() }), []);
  const requestFrame = useThree((state) => state.invalidate);

  useEffect(() => () => room.dispose(), [room]);
  useEffect(() => requestFrame(), [swatches, visible, reduced, requestFrame]);

  useFrame((frame, delta) => {
    const target = rig.current;
    // First frame: start assembled and a little turned, then come apart (skipped with reduced motion).
    const s = (shown.current ??= {
      az: target.az - (reduced ? 0 : 0.55),
      el: target.el,
      explode: reduced ? target.explode : 0,
      presence: { structure: +visible.structure, surfaces: +visible.surfaces, furniture: +visible.furniture, light: +visible.light },
    });

    const k = reduced ? 1 : 1 - Math.exp(-Math.min(delta, 1 / 30) * 6);
    const status = { moving: false };
    const approach = (from: number, to: number) => {
      const next = from + (to - from) * k;
      if (Math.abs(to - next) < 1e-4) return to;
      status.moving = true;
      return next;
    };

    s.az = approach(s.az, target.az);
    s.el = approach(s.el, target.el);
    s.explode = approach(s.explode, target.explode);
    for (const id of STACK) s.presence[id] = approach(s.presence[id], visible[id] ? 1 : 0);

    for (const tint of TINTS) {
      const color = room.tinted[tint].color;
      const goal = targets[tint];
      if (color.equals(goal)) continue;
      color.lerp(goal, k);
      if (Math.abs(color.r - goal.r) + Math.abs(color.g - goal.g) + Math.abs(color.b - goal.b) < 0.002) color.copy(goal);
      else status.moving = true;
    }

    // Layers: each rises by GAP per step when exploded; a hidden layer folds flat and disappears.
    let minY = Infinity;
    let maxY = -Infinity;
    STACK.forEach((id, i) => {
      const group = room.layers[id];
      const p = s.presence[id];
      group.position.y = i * GAP * s.explode;
      group.scale.y = Math.max(p, 1e-3);
      group.visible = p > 0.01;
      if (!group.visible) return;
      const [low, high] = LAYER_EXTENT[id];
      minY = Math.min(minY, group.position.y + low * p);
      maxY = Math.max(maxY, group.position.y + high * p);
    });
    if (minY > maxY) {
      minY = -0.2;
      maxY = 1.35;
    }

    // Camera: orbit the model's centre, then zoom so the whole model fits beside the label column.
    const camera = frame.camera as OrthographicCamera;
    const { width, height } = frame.size;
    const { dir, centre, right, point } = scratch;
    dir.set(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el));
    centre.set((BOUNDS.x0 + BOUNDS.x1) / 2, (minY + maxY) / 2, (BOUNDS.z0 + BOUNDS.z1) / 2);
    camera.up.set(0, 1, 0);
    camera.position.copy(centre).addScaledVector(dir, 40);
    camera.lookAt(centre);
    camera.updateMatrixWorld();

    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const x of [BOUNDS.x0, BOUNDS.x1])
      for (const y of [minY, maxY])
        for (const z of [BOUNDS.z0, BOUNDS.z1]) {
          point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          x0 = Math.min(x0, point.x);
          x1 = Math.max(x1, point.x);
          y0 = Math.min(y0, point.y);
          y1 = Math.max(y1, point.y);
        }
    const margin = 16;
    const labelColumn = width >= 560 ? 150 : 48;
    const zoom = Math.max(1, Math.min((width - labelColumn - margin) / Math.max(x1 - x0, 0.01), (height - 2 * margin - 16) / Math.max(y1 - y0, 0.01)));
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    camera.position.addScaledVector(right, (labelColumn - margin) / 2 / zoom);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // Annotations: each layer's label points at the right-most corner of its plate.
    const nodes = labels.current;
    let anchorX = 0;
    let anchorZ = 0;
    let best = -Infinity;
    for (const [fx, fz] of FOOTPRINT) {
      const onScreen = fx * right.x + fz * right.z;
      if (onScreen > best) {
        best = onScreen;
        anchorX = fx;
        anchorZ = fz;
      }
    }
    const toScreen = (x: number, y: number, z: number) => {
      point.set(x, y, z).project(camera);
      return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
    };

    // Read every width before writing any style, so the browser lays out once.
    const widths = nodes.map((node) => node?.offsetWidth ?? 0);
    // Top layer first: the labels keep the stack's order and never overlap.
    const placed = STACK.flatMap((id, i) => {
      const node = nodes[i];
      const p = s.presence[id];
      if (!node) return [];
      if (p <= 0.01) {
        node.style.opacity = '0';
        return [];
      }
      const at = toScreen(anchorX, room.layers[id].position.y + LABEL_HEIGHT[id] * p, anchorZ);
      return [{ node, ...at, opacity: p, w: widths[i] ?? 0 }];
    }).reverse();
    placed.forEach((label, i) => {
      const previous = placed[i - 1];
      if (previous) label.y = Math.max(label.y, previous.y + 20);
      const x = Math.min(label.x + 4, width - label.w - 6);
      label.node.style.opacity = String(label.opacity);
      label.node.style.transform = `translate3d(${x.toFixed(1)}px, ${Math.min(label.y, height - 10).toFixed(1)}px, 0) translateY(-50%)`;
    });

    // Dimension figures sit on their lines; each fades out when its line is seen end-on.
    const structure = room.layers.structure;
    DIMENSIONS.forEach((dimension, i) => {
      const node = nodes[STACK.length + i];
      if (!node) return;
      const across = dimension.along === 'x' ? Math.abs(Math.cos(s.az)) : Math.abs(Math.sin(s.az));
      const legible = Math.min(1, Math.max(across, Math.sin(s.el)) * 1.6 - 0.2);
      const at = toScreen(dimension.at[0], structure.position.y + dimension.at[1] * s.presence.structure, dimension.at[2]);
      node.style.opacity = String(Math.max(0, legible) * s.presence.structure);
      node.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    });

    if (status.moving) frame.invalidate();
  });

  return <primitive object={room.root} />;
}

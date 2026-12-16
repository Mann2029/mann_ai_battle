import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, OrbitControls, RoundedBox } from '@react-three/drei';
import { Building2, CheckCircle2, Pause, Play, QrCode, RotateCcw, ShieldCheck } from 'lucide-react';
import type * as THREE from 'three';
import { CONCEPTUAL_ZONES, type CampusZone } from './Campus3DFallback';

interface BuildingSpec {
  zone: CampusZone;
  position: [number, number, number];
  size: [number, number, number];
  roofColor: string;
  accentColor: string;
}

const BUILDINGS: BuildingSpec[] = [
  { zone: CONCEPTUAL_ZONES[0], position: [-1.7, 0.55, -1.2], size: [1.5, 1.1, 1.2], roofColor: '#DBEAFE', accentColor: '#2563EB' },
  { zone: CONCEPTUAL_ZONES[1], position: [1.7, 0.65, -1.1], size: [1.4, 1.3, 1.2], roofColor: '#EDE9FE', accentColor: '#7C3AED' },
  { zone: CONCEPTUAL_ZONES[2], position: [-1.5, 0.45, 1.4], size: [1.6, 0.9, 1.1], roofColor: '#D1FAE5', accentColor: '#059669' },
  { zone: CONCEPTUAL_ZONES[3], position: [1.55, 0.55, 1.35], size: [1.45, 1.1, 1.2], roofColor: '#E0F2FE', accentColor: '#0EA5E9' },
];

const TREES: Array<[number, number]> = [
  [-2.9, 0.1], [2.9, -0.1], [0, -2.6], [0, 2.6], [-2.6, 2.2], [2.7, 2.2],
];

function CampusScene({
  selectedId,
  onSelect,
  rotating,
}: {
  selectedId: string;
  onSelect: (zone: CampusZone) => void;
  rotating: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  useFrame((_, delta) => {
    if (rotating && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.25, 0]}>
      {/* Base Campus Lawn */}
      <RoundedBox args={[7.2, 0.24, 6.4]} radius={0.12} smoothness={4} position={[0, -0.12, 0]} receiveShadow>
        <meshStandardMaterial color="#ECFDF5" roughness={0.85} />
      </RoundedBox>

      {/* Pathways */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.55, 5.8]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[0.55, 6.4]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.9} />
      </mesh>

      {/* Buildings */}
      {BUILDINGS.map(({ zone, position, size, roofColor, accentColor }) => {
        const isActive = selectedId === zone.id || hovered === zone.id;
        return (
          <group
            key={zone.id}
            position={position}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(zone);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(zone.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHovered(null);
              document.body.style.cursor = 'auto';
            }}
          >
            {/* Main White Body */}
            <RoundedBox args={size} radius={0.08} smoothness={4} castShadow receiveShadow>
              <meshStandardMaterial color={isActive ? '#FFFFFF' : '#F8FAFC'} roughness={0.45} metalness={0.05} />
            </RoundedBox>
            {/* Pastel Roof Cap */}
            <RoundedBox
              args={[size[0] + 0.08, 0.14, size[2] + 0.08]}
              radius={0.04}
              smoothness={3}
              position={[0, size[1] / 2 + 0.05, 0]}
            >
              <meshStandardMaterial color={isActive ? accentColor : roofColor} roughness={0.35} />
            </RoundedBox>
            {/* Floating QR / Status Beacon */}
            <Float speed={2} rotationIntensity={0} floatIntensity={0.25}>
              <mesh position={[0, size[1] / 2 + 0.42, 0]}>
                <octahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={isActive ? 0.45 : 0.15} />
              </mesh>
            </Float>
          </group>
        );
      })}

      {/* Stylized Trees */}
      {TREES.map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 0.3, 8]} />
            <meshStandardMaterial color="#94A3B8" />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <icosahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial color="#A7F3D0" roughness={0.7} />
          </mesh>
        </group>
      ))}

      <ContactShadows position={[0, 0.02, 0]} opacity={0.22} scale={10} blur={2.4} far={4} color="#1E293B" />
    </group>
  );
}

export default function Campus3DHero({
  selected,
  onSelect,
}: {
  selected: CampusZone;
  onSelect: (zone: CampusZone) => void;
}) {
  const [rotating, setRotating] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="campus-3d-shell" role="region" aria-label="Interactive 3D conceptual smart campus">
      <div className="campus-3d-badge">
        <Building2 size={14} />
        <span>Conceptual 3D Smart Campus · Click a building</span>
      </div>

      <div className="campus-3d-controls">
        <button
          type="button"
          className="campus-3d-btn"
          onClick={() => setRotating((v) => !v)}
          aria-label={rotating ? 'Pause campus rotation' : 'Resume campus rotation'}
        >
          {rotating ? <Pause size={13} /> : <Play size={13} />}
          <span>{rotating ? 'Pause' : 'Rotate'}</span>
        </button>
        <button
          type="button"
          className="campus-3d-btn"
          onClick={() => setResetKey((k) => k + 1)}
          aria-label="Reset 3D camera view"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>

      <div className="campus-3d-canvas">
        <Canvas
          key={resetKey}
          dpr={[1, 1.75]}
          camera={{ position: [5.4, 4.4, 5.8], fov: 38 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.95} />
          <directionalLight position={[6, 10, 6]} intensity={0.9} color="#FFFFFF" />
          <directionalLight position={[-5, 4, -4]} intensity={0.35} color="#DBEAFE" />
          <CampusScene selectedId={selected.id} onSelect={onSelect} rotating={rotating} />
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 2.3}
          />
        </Canvas>
      </div>

      <div className="campus-3d-tooltip">
        <div>
          <strong>{selected.name} · {selected.kind}</strong>
          <small>{selected.detail}</small>
        </div>
        <span className="status-badge status--resolved">
          <CheckCircle2 size={13} />
          {selected.status}
        </span>
      </div>

      <div className="preview-float-card preview-float-card--top">
        <span className="preview-float-icon"><QrCode size={15} /></span>
        <span><b>QR Smart Reporting</b><small>Scan &amp; prefill location</small></span>
      </div>
      <div className="preview-float-card preview-float-card--bottom">
        <span className="preview-float-icon preview-float-icon--violet"><ShieldCheck size={15} /></span>
        <span><b>Verified Accountability</b><small>SLA &amp; repair proof</small></span>
      </div>
    </div>
  );
}

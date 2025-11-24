import React, { useRef, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { TextureLoader, Mesh, Group, AdditiveBlending, ShaderMaterial, BackSide } from 'three';
import { Stars } from '@react-three/drei';
import { vertexShader, fragmentShader } from './AtmosphereShader';

// Augment JSX namespace to include R3F intrinsic elements to satisfy TypeScript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      ambientLight: any;
      pointLight: any;
      group: any;
      mesh: any;
      sphereGeometry: any;
      meshPhongMaterial: any;
      meshStandardMaterial: any;
      primitive: any;
    }
  }
}

interface EarthSceneProps {
  rotation: { x: number; y: number };
  zoom: number;
}

const EarthScene: React.FC<EarthSceneProps> = ({ rotation, zoom }) => {
  const earthRef = useRef<Group>(null);
  const cloudsRef = useRef<Mesh>(null);

  // Load textures
  const [colorMap, specularMap, cloudsMap] = useLoader(TextureLoader, [
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png',
  ]);

  useFrame((state, delta) => {
    if (earthRef.current) {
      // Smooth interpolation for manual control
      earthRef.current.rotation.y += (rotation.x - earthRef.current.rotation.y) * 0.1;
      earthRef.current.rotation.x += (rotation.y - earthRef.current.rotation.x) * 0.1;

      // Auto rotation if idle? No, strictly controlled or very slow drift
      // earthRef.current.rotation.y += 0.0005; 
      
      // Zoom interpolation
      const currentScale = earthRef.current.scale.x;
      const targetScale = Math.max(1, Math.min(3, zoom));
      const newScale = currentScale + (targetScale - currentScale) * 0.1;
      earthRef.current.scale.set(newScale, newScale, newScale);
    }
    
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += 0.0008; // Clouds move independently
    }
  });

  const atmosphereMaterial = useMemo(() => new ShaderMaterial({
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    side: BackSide,
    transparent: true,
  }), []);

  return (
    <>
      <ambientLight intensity={0.2} color="#ffffff" />
      <pointLight position={[10, 10, 10]} intensity={1.5} color="#ffeebb" />
      <Stars radius={300} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      <group ref={earthRef}>
        {/* Main Earth Sphere */}
        <mesh>
          <sphereGeometry args={[2, 64, 64]} />
          <meshPhongMaterial
            map={colorMap}
            specularMap={specularMap}
            specular={0x333333}
            shininess={15}
          />
        </mesh>

        {/* Clouds Sphere */}
        <mesh ref={cloudsRef} scale={[1.02, 1.02, 1.02]}>
          <sphereGeometry args={[2, 64, 64]} />
          <meshStandardMaterial
            map={cloudsMap}
            transparent={true}
            opacity={0.8}
            blending={AdditiveBlending}
            side={2} // DoubleSide
          />
        </mesh>

        {/* Atmosphere Glow Mesh (Outer) */}
        <mesh scale={[1.2, 1.2, 1.2]}>
          <sphereGeometry args={[2, 64, 64]} />
          <primitive object={atmosphereMaterial} attach="material" />
        </mesh>
      </group>
    </>
  );
};

export default EarthScene;
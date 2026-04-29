import { useRef, useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MODEL_BASE64 } from './modelBase64.js'

function Model() {
  const groupRef = useRef()

  useEffect(() => {
    const binary = atob(MODEL_BASE64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    const blob = new Blob([bytes], { type: 'model/gltf-binary' })
    const url = URL.createObjectURL(blob)

    const loader = new GLTFLoader()
    loader.load(url, (gltf) => {
      const loadedScene = gltf.scene
      const box = new THREE.Box3().setFromObject(loadedScene)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      const scale = 3.5 / maxDim

      loadedScene.scale.setScalar(scale)
      loadedScene.position.sub(center.multiplyScalar(scale))
      loadedScene.position.y = -0.1

      loadedScene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })

      groupRef.current.add(loadedScene)
      URL.revokeObjectURL(url)
    })
  }, [])

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime
      groupRef.current.rotation.y = Math.sin(t * 0.4) * Math.PI / 4
    }
  })

  return <group ref={groupRef} />
}

function FloatingBubble({ position, text, color, solid, bubbleScale = 0.45 }) {
  const groupRef = useRef()

  const texture = (() => {
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    const r = size / 2

    if (solid) {
      ctx.beginPath()
      ctx.arc(r, r, r * 0.88, 0, Math.PI * 2)
      ctx.fillStyle = color.start
      ctx.fill()

      ctx.fillStyle = color.text
      ctx.font = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, r, r)
    } else {
      const gradient = ctx.createRadialGradient(r, r * 0.85, 0, r, r, r * 0.88)
      gradient.addColorStop(0, color.start)
      gradient.addColorStop(0.7, color.mid)
      gradient.addColorStop(1, 'rgba(0,0,0,0)')

      ctx.beginPath()
      ctx.arc(r, r, r * 0.88, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.fill()

      const gloss = ctx.createRadialGradient(r * 0.65, r * 0.5, 0, r * 0.65, r * 0.5, r * 0.3)
      gloss.addColorStop(0, 'rgba(255,255,255,0.45)')
      gloss.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.beginPath()
      ctx.arc(r * 0.65, r * 0.52, r * 0.32, 0, Math.PI * 2)
      ctx.fillStyle = gloss
      ctx.fill()

      ctx.strokeStyle = color.border
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = color.text
      ctx.font = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, r, r)
    }

    return new THREE.CanvasTexture(canvas)
  })()

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime
      const offset = position[0] < 0 ? 1 : -1
      groupRef.current.position.y = position[1] + Math.sin(t * 0.8 + offset) * 0.05
    }
  })

  return (
    <group ref={groupRef} position={position}>
      <sprite scale={[bubbleScale, bubbleScale, 1]}>
        <spriteMaterial map={texture} transparent opacity={0.85} />
      </sprite>
      <sprite scale={[bubbleScale * 1.3, bubbleScale * 1.3, 1]}>
        <spriteMaterial
          map={(() => {
            const size = 256
            const canvas = document.createElement('canvas')
            canvas.width = size
            canvas.height = size
            const ctx = canvas.getContext('2d')
            const r = size / 2
            const gradient = ctx.createRadialGradient(r, r, r * 0.5, r, r, r * 0.9)
            gradient.addColorStop(0, 'rgba(255,255,255,0)')
            gradient.addColorStop(0.6, color.border.replace('0.9', '0.3'))
            gradient.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.beginPath()
            ctx.arc(r, r, r * 0.9, 0, Math.PI * 2)
            ctx.fillStyle = gradient
            ctx.fill()
            return new THREE.CanvasTexture(canvas)
          })()}
          transparent
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}

function Particles() {
  const count = 60
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 1 + Math.random() * 4
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.5 - 1.5
    sizes[i] = Math.random() * 1.5 + 0.5
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float size;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 pos = position;
        pos.x += sin(uTime * 0.2 + position.y * 0.5) * 0.05;
        pos.y += cos(uTime * 0.15 + position.x * 0.3) * 0.03;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * (150.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
        vAlpha = 0.2 + 0.15 * sin(uTime * 0.3 + position.x + position.y);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = distance(gl_PointCoord, vec2(0.5));
        if (d > 0.5) discard;
        float alpha = pow(1.0 - d * 2.0, 1.5) * vAlpha;
        gl_FragColor = vec4(0.6, 0.67, 1.0, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const pointsRef = useRef()

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
  })

  return <points ref={pointsRef} geometry={geometry} material={material} />
}

function Footglow() {
  const meshRef = useRef()

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float d = distance(vUv, vec2(0.5));
        float pulse = 0.85 + 0.15 * sin(uTime * 0.8);
        float alpha = smoothstep(0.5, 0.0, d) * 0.3 * pulse;
        gl_FragColor = vec4(0.3, 0.4, 0.7, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
  })

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.62, 0]}>
      <planeGeometry args={[2.5, 2.5]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

function BackgroundParticles() {
  const canvasRef = useRef()
  const animationRef = useRef()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = []
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 1,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
        opacity: Math.random() * 0.4 + 0.1,
      })
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.speedX
        p.y += p.speedY
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(150, 170, 255, ${p.opacity})`
        ctx.fill()
      })
      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationRef.current)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  )
}

function generateBubbleConfig(text, baseX, color) {
  const scale = 0.45 + Math.random() * 0.15
  return {
    text,
    position: [baseX + (Math.random() - 0.5) * 0.15, 0.02 + Math.random() * 0.08, 0],
    color,
    solid: true,
    bubbleScale: scale
  }
}

export default function App() {
  const [locked, setLocked] = useState(false)
  const [bubbles, setBubbles] = useState([])

  useEffect(() => {
    const bubbleData = [
      { text: 'MBTI测试', baseX: -1.0, color: { start: 'rgba(180, 150, 255, 0.95)', mid: 'rgba(180, 150, 255, 0.95)', border: 'rgba(200, 170, 255, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
      { text: '脑健筛查', baseX: 1.0, color: { start: 'rgba(255, 180, 200, 0.95)', mid: 'rgba(255, 180, 200, 0.95)', border: 'rgba(255, 200, 220, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
      { text: '脑部测评', baseX: -0.8, color: { start: 'rgba(100, 220, 180, 0.95)', mid: 'rgba(100, 220, 180, 0.95)', border: 'rgba(150, 240, 210, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
      { text: '睡眠监测', baseX: 0.8, color: { start: 'rgba(255, 220, 100, 0.95)', mid: 'rgba(255, 220, 100, 0.95)', border: 'rgba(255, 235, 150, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
      { text: '抑郁评估', baseX: -0.5, color: { start: 'rgba(255, 150, 150, 0.95)', mid: 'rgba(255, 150, 150, 0.95)', border: 'rgba(255, 180, 180, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
      { text: '意识障碍', baseX: 0.5, color: { start: 'rgba(150, 180, 255, 0.95)', mid: 'rgba(150, 180, 255, 0.95)', border: 'rgba(180, 200, 255, 0.9)', text: 'rgba(255, 255, 255, 1)' } },
    ]

    const configs = bubbleData.map(b => generateBubbleConfig(b.text, b.baseX, b.color))

    for (let i = 0; i < configs.length; i++) {
      for (let j = 0; j < 10; j++) {
        let overlapping = false
        for (let k = 0; k < i; k++) {
          const dx = configs[i].position[0] - configs[k].position[0]
          const dy = configs[i].position[1] - configs[k].position[1]
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 0.5) {
            overlapping = true
            break
          }
        }
        if (!overlapping) break
        configs[i].position = [configs[i].position[0] + (Math.random() - 0.5) * 0.4, configs[i].position[1] - 0.2, 0]
      }
    }

    setBubbles(configs)
  }, [])

  return (
    <div style={{ width: '100vw', minHeight: '100vh', background: '#080d1a', position: 'relative', overflow: 'hidden' }}>
      {/* 背景粒子效果 */}
      <BackgroundParticles />

      {/* 3D 场景区域 */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: '30vh',
      }}>
        <div style={{
          width: '600px',
          height: '910px',
          position: 'relative',
        }}>
          {/* 顶部功能气泡 - 圆弧形布局，覆盖在3D区域上方 */}
          {[
            { text: 'MBTI测试', color: 'rgba(180, 150, 255, 0.95)', angle: -70 },
            { text: '脑健筛查', color: 'rgba(255, 180, 200, 0.95)', angle: -40 },
            { text: '脑部测评', color: 'rgba(100, 220, 180, 0.95)', angle: -15 },
            { text: '睡眠监测', color: 'rgba(255, 220, 100, 0.95)', angle: 15 },
            { text: '抑郁评估', color: 'rgba(255, 150, 150, 0.95)', angle: 40 },
            { text: '意识障碍', color: 'rgba(150, 180, 255, 0.95)', angle: 70 },
          ].map((item, idx) => {
            const rad = (item.angle * Math.PI) / 180
            const radius = 400
            const centerX = 300
            const centerY = 0
            const x = centerX + radius * Math.sin(rad) - 50
            const y = centerY - radius * Math.cos(rad) + 80

            return (
              <div key={idx} style={{
                position: 'absolute',
                left: `${x}px`,
                top: `${y}px`,
                width: '120px',
                height: '120px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: item.color,
                borderRadius: '50%',
                color: '#fff',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer',
                boxShadow: `0 0 30px ${item.color.replace('0.95', '0.6')}, 0 0 60px ${item.color.replace('0.95', '0.3')}, inset 0 0 20px rgba(255,255,255,0.2)`,
                textAlign: 'center',
                lineHeight: '1.2',
                zIndex: 10,
                border: '2px solid rgba(255,255,255,0.3)',
              }}>
                {item.text}
              </div>
            )
          })}

          <Canvas
            camera={{ position: [0, -1.0, 5], fov: 40 }}
            gl={{ antialias: true, alpha: true }}
            style={{ background: '#080d1a', borderRadius: '12px', position: 'relative', zIndex: 2 }}
          >
            <ambientLight intensity={1.5} color="#ffffff" />
            <directionalLight position={[0, 10, 10]} intensity={8.0} color="#ffffff" />
            <directionalLight position={[0, -5, -5]} intensity={4.0} color="#ddddff" />
            <pointLight position={[0, 5, 5]} intensity={4.0} color="#ffffff" />
            <pointLight position={[-5, 0, 5]} intensity={2.5} color="#eeeeff" />
            <pointLight position={[5, 0, 5]} intensity={2.5} color="#ffffff" />

            <OrbitControls
              enableDamping
              dampingFactor={0.08}
              minDistance={2}
              maxDistance={6}
              minAzimuthAngle={-Math.PI / 4}
              maxAzimuthAngle={Math.PI / 4}
              minPolarAngle={Math.PI / 2}
              maxPolarAngle={Math.PI / 2}
              target={[0, 0, 0]}
              enableZoom={!locked}
            />

            <Model />
            <Particles />
            <Footglow />
          </Canvas>

          {/* 锁定按钮 */}
          <div
            onClick={() => setLocked(!locked)}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 28,
              height: 28,
              lineHeight: '28px',
              textAlign: 'center',
              color: locked ? 'rgba(100,200,255,0.9)' : 'rgba(100,140,255,0.3)',
              fontSize: 18,
              cursor: 'pointer',
              zIndex: 10,
              transition: 'color 0.2s',
            }}
          >
            {locked ? '🧠' : '🧠'}
          </div>

          {/* 提示文字 */}
          <div style={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'rgba(255,255,255,0.25)',
            fontSize: 12,
            fontFamily: 'system-ui',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}>
            拖拽旋转 · 滚轮缩放
          </div>
        </div>
      </div>
    </div>
  )
}

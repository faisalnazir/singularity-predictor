import { onMount, onCleanup, createEffect, createSignal } from 'solid-js';
import * as THREE from 'three';
import * as d3 from 'd3';

export default function ThreeHorizons(props) {
  let containerRef;
  let scene, camera, renderer;
  let animationId;
  let journey = 0;
  let targetJourney = 0;
  let isDragging = false;
  let mouseX = 0;
  let terrain, particles, singularityCore;
  let neuralNodes = [];
  let overlaySvg;
  let raycaster, mouse;
  let clickableStructures = [];
  let hoveredStructure = null;
  let tooltipEl = null;

  const [activeStructure, setActiveStructure] = createSignal(null);

  const SCENES = [
    { id: 'present', name: 'THE PRESENT', year: '2024-2029', color: 0x4ade80 },
    { id: 'agi', name: 'AGI EMERGENCE', year: '2029-2032', color: 0x00f0ff },
    { id: 'singularity', name: 'SINGULARITY', year: '2032+', color: 0xc8ff00 }
  ];

  const STRUCTURES = [
    // Present Stage
    {
      id: 'research-labs',
      name: 'Research Labs',
      description: 'Where AI breakthroughs begin',
      explanation: 'Major AI labs like OpenAI, DeepMind, Anthropic, and Meta AI are racing to develop more capable systems. These labs employ thousands of researchers and engineers, consuming massive computational resources to train increasingly large neural networks.',
      icon: '🔬',
      stage: 0,
      position: { x: -30, y: 0, z: 5 },
      type: 'building',
      color: 0x4ade80
    },
    {
      id: 'data-centers',
      name: 'Data Centers',
      description: 'The backbone of AI compute',
      explanation: 'GPU clusters and specialized AI hardware (TPUs, NPUs) are concentrated in massive data centers. Training a single frontier model can cost $100M+ in compute. The race for more compute is driving exponential growth in AI capabilities.',
      icon: '🖥️',
      stage: 0,
      position: { x: -22, y: 0, z: -3 },
      type: 'server',
      color: 0x4ade80
    },
    {
      id: 'investment',
      name: 'Investment Flows',
      description: 'Billions flowing into AI',
      explanation: 'Venture capital, corporate investment, and government funding are pouring into AI. Microsoft invested $13B in OpenAI. The total AI market is projected to reach $1.8 trillion by 2030. This capital accelerates every aspect of AI development.',
      icon: '💰',
      stage: 0,
      position: { x: -14, y: 0, z: 8 },
      type: 'coins',
      color: 0xffd700
    },
    // AGI Stage
    {
      id: 'agi',
      name: 'AGI',
      description: 'Human-level artificial intelligence',
      explanation: 'Artificial General Intelligence: AI that can perform any intellectual task a human can. This includes reasoning, learning from limited data, transferring knowledge between domains, and understanding context. Current estimates for AGI arrival range from 2026-2035.',
      icon: '🧠',
      stage: 1,
      position: { x: 5, y: 2, z: 0 },
      type: 'brain',
      color: 0x00f0ff
    },
    {
      id: 'scaling-laws',
      name: 'Scaling Laws',
      description: 'Predictable AI improvement',
      explanation: 'Discovered by OpenAI in 2020, scaling laws show that AI performance improves predictably with more compute, data, and parameters. This predictability has enabled trillion-parameter models and suggests a clear path to AGI through continued scaling.',
      icon: '📈',
      stage: 1,
      position: { x: 15, y: 0, z: 6 },
      type: 'graph',
      color: 0x00f0ff
    },
    {
      id: 'transformers',
      name: 'Transformers',
      description: 'The architecture behind modern AI',
      explanation: 'The attention mechanism and transformer architecture, introduced in 2017, revolutionized AI. GPT, Claude, Gemini, and virtually all modern language models use this architecture. Transformers enabled scaling to billions of parameters efficiently.',
      icon: '⚡',
      stage: 1,
      position: { x: 12, y: 1, z: -5 },
      type: 'circuit',
      color: 0x8b5cf6
    },
    {
      id: 'alignment',
      name: 'Alignment',
      description: 'Ensuring AI acts humanely',
      explanation: 'AI Alignment research aims to ensure AI systems pursue goals beneficial to humanity. Challenges include: specification gaming, reward hacking, and value lock-in. Success in alignment may determine whether AGI leads to utopia or catastrophe.',
      icon: '🛡️',
      stage: 1,
      position: { x: 22, y: 0, z: 4 },
      type: 'shield',
      color: 0x22c55e
    },
    // Singularity Stage
    {
      id: 'asi',
      name: 'ASI',
      description: 'Superintelligence beyond human',
      explanation: 'Artificial Superintelligence: AI vastly exceeding human cognitive abilities in all domains. An ASI could solve problems in physics, medicine, and engineering that humans find intractable. It could improve itself recursively, leading to intelligence explosion.',
      icon: '✨',
      stage: 2,
      position: { x: 45, y: 5, z: 0 },
      type: 'star',
      color: 0xc8ff00
    },
    {
      id: 'recursion',
      name: 'Recursive Improvement',
      description: 'AI building better AI',
      explanation: 'Once an AI can improve its own code, it can create a smarter version of itself. That smarter version can improve faster, creating a feedback loop. This could lead to intelligence growing exponentially—doubling in months, then weeks, then days.',
      icon: '🌀',
      stage: 2,
      position: { x: 52, y: 3, z: -5 },
      type: 'spiral',
      color: 0xec4899
    },
    {
      id: 'singularity',
      name: 'Singularity',
      description: 'The point of no return',
      explanation: 'The technological singularity: a hypothetical future point when technological growth becomes uncontrollable and irreversible. Beyond this horizon, prediction becomes impossible. Humanity may merge with AI, or be left behind entirely.',
      icon: '🌌',
      stage: 2,
      position: { x: 60, y: 8, z: 0 },
      type: 'portal',
      color: 0x8b5cf6
    }
  ];

  const TERMS = [
    { name: 'COMPUTE', full: 'Computational Power', desc: 'The raw processing capability driving AI advancement', x: 0.08 },
    { name: 'ALIGNMENT', full: 'AI Alignment', desc: 'Ensuring AI systems act in accordance with human values', x: 0.18 },
    { name: 'SCALING', full: 'Scaling Laws', desc: 'Predictable improvements from more compute and data', x: 0.28 },
    { name: 'AGI', full: 'Artificial General Intelligence', desc: 'AI that matches human abilities across all domains', x: 0.42 },
    { name: 'TRANSFORMERS', full: 'Transformer Architecture', desc: 'Neural network architecture enabling modern AI', x: 0.52 },
    { name: 'ASI', full: 'Artificial Superintelligence', desc: 'AI vastly exceeding human intelligence', x: 0.68 },
    { name: 'RECURSION', full: 'Recursive Self-Improvement', desc: 'AI improving itself exponentially', x: 0.78 },
    { name: 'SINGULARITY', full: 'Technological Singularity', desc: 'Point of irreversible, unpredictable change', x: 0.92 }
  ];

  onMount(() => {
    initThree();
    initOverlay();
    initTooltip();
    animate();
    
    containerRef.addEventListener('mousedown', onMouseDown);
    containerRef.addEventListener('mousemove', onMouseMove);
    containerRef.addEventListener('mouseup', onMouseUp);
    containerRef.addEventListener('mouseleave', onMouseUp);
    containerRef.addEventListener('wheel', onWheel, { passive: false });
    containerRef.addEventListener('touchstart', onTouchStart, { passive: false });
    containerRef.addEventListener('touchmove', onTouchMove, { passive: false });
    containerRef.addEventListener('touchend', onTouchEnd);
    containerRef.addEventListener('click', onClick);
    window.addEventListener('resize', onResize);
  });

  onCleanup(() => {
    cancelAnimationFrame(animationId);
    containerRef.removeEventListener('mousedown', onMouseDown);
    containerRef.removeEventListener('mousemove', onMouseMove);
    containerRef.removeEventListener('mouseup', onMouseUp);
    containerRef.removeEventListener('mouseleave', onMouseUp);
    containerRef.removeEventListener('wheel', onWheel);
    containerRef.removeEventListener('touchstart', onTouchStart);
    containerRef.removeEventListener('touchmove', onTouchMove);
    containerRef.removeEventListener('touchend', onTouchEnd);
    containerRef.removeEventListener('click', onClick);
    window.removeEventListener('resize', onResize);
    
    if (renderer) {
      renderer.dispose();
    }
    if (tooltipEl) {
      tooltipEl.remove();
    }
  });

  createEffect(() => {
    if (props.levers) {
      updateSceneFromParams();
    }
  });

  function initThree() {
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.002);

    camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 15, 30);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 1);
    containerRef.appendChild(renderer.domElement);

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);

    createTerrain();
    createParticles();
    createStructures();
    createNeuralNetwork();
    createSingularityCore();
    createStars();
  }

  function createTerrain() {
    const geometry = new THREE.PlaneGeometry(200, 100, 128, 64);
    const positions = geometry.attributes.position.array;

    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const z = positions[i + 1];
      positions[i + 2] = Math.sin(x * 0.05) * 3 + Math.sin(z * 0.1) * 2 + Math.random() * 0.5;
    }

    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      roughness: 0.9,
      metalness: 0.1,
      wireframe: false,
      flatShading: true
    });

    terrain = new THREE.Mesh(geometry, material);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -5;
    scene.add(terrain);
  }

  function createParticles() {
    const particleCount = 800;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = Math.random() * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 100;

      const color = new THREE.Color();
      color.setHSL(0.5 + Math.random() * 0.2, 0.8, 0.6);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
  }

  function createStructures() {
    STRUCTURES.forEach(struct => {
      let mesh;
      switch(struct.type) {
        case 'building':
          mesh = createBuilding(struct);
          break;
        case 'server':
          mesh = createServerRoom(struct);
          break;
        case 'coins':
          mesh = createInvestmentFlow(struct);
          break;
        case 'brain':
          mesh = createAGIBrain(struct);
          break;
        case 'graph':
          mesh = createScalingGraph(struct);
          break;
        case 'circuit':
          mesh = createTransformerCircuit(struct);
          break;
        case 'shield':
          mesh = createAlignmentShield(struct);
          break;
        case 'star':
          mesh = createASIStar(struct);
          break;
        case 'spiral':
          mesh = createRecursionSpiral(struct);
          break;
        case 'portal':
          mesh = createSingularityPortal(struct);
          break;
        default:
          mesh = createBuilding(struct);
      }
      if (mesh) {
        mesh.userData = { ...struct };
        clickableStructures.push(mesh);
        scene.add(mesh);
      }
    });
  }

  function createBuilding(struct) {
    const group = new THREE.Group();
    const height = 6 + Math.random() * 4;
    const width = 2 + Math.random() * 1.5;
    
    const bodyGeo = new THREE.BoxGeometry(width, height, width);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: struct.color,
      roughness: 0.7,
      metalness: 0.3,
      transparent: true,
      opacity: 0.9
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = height / 2;
    group.add(body);

    // Windows
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.8 });
    for (let floor = 0; floor < 3; floor++) {
      for (let side = 0; side < 4; side++) {
        const windowGeo = new THREE.PlaneGeometry(0.3, 0.4);
        const win = new THREE.Mesh(windowGeo, windowMat);
        win.position.y = 1.5 + floor * 1.5;
        const angle = (side * Math.PI) / 2;
        win.position.x = Math.sin(angle) * (width / 2 + 0.01);
        win.position.z = Math.cos(angle) * (width / 2 + 0.01);
        win.rotation.y = angle;
        group.add(win);
      }
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createServerRoom(struct) {
    const group = new THREE.Group();
    
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const rackGeo = new THREE.BoxGeometry(1.2, 4, 0.8);
        const rackMat = new THREE.MeshStandardMaterial({
          color: 0x1a1a2e,
          roughness: 0.5,
          metalness: 0.8
        });
        const rack = new THREE.Mesh(rackGeo, rackMat);
        rack.position.set(col * 1.5 - 1.5, 2, row * 1.2);
        group.add(rack);

        // LED lights
        const ledMat = new THREE.MeshBasicMaterial({ color: struct.color });
        for (let led = 0; led < 5; led++) {
          const ledGeo = new THREE.BoxGeometry(0.1, 0.1, 0.05);
          const ledMesh = new THREE.Mesh(ledGeo, ledMat);
          ledMesh.position.set(col * 1.5 - 1.5, 0.5 + led * 0.6, row * 1.2 + 0.42);
          group.add(ledMesh);
        }
      }
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createInvestmentFlow(struct) {
    const group = new THREE.Group();
    
    for (let i = 0; i < 8; i++) {
      const coinGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16);
      const coinMat = new THREE.MeshStandardMaterial({
        color: struct.color,
        roughness: 0.2,
        metalness: 0.9
      });
      const coin = new THREE.Mesh(coinGeo, coinMat);
      coin.position.set(
        (Math.random() - 0.5) * 3,
        2 + Math.random() * 3,
        (Math.random() - 0.5) * 3
      );
      coin.rotation.x = Math.random() * Math.PI;
      coin.rotation.z = Math.random() * Math.PI;
      coin.userData.floatOffset = Math.random() * Math.PI * 2;
      group.add(coin);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createAGIBrain(struct) {
    const group = new THREE.Group();

    const brainGeo = new THREE.IcosahedronGeometry(2.5, 1);
    const brainMat = new THREE.MeshStandardMaterial({
      color: struct.color,
      roughness: 0.3,
      metalness: 0.7,
      wireframe: false,
      transparent: true,
      opacity: 0.85
    });
    const brain = new THREE.Mesh(brainGeo, brainMat);
    group.add(brain);

    // Orbiting nodes
    for (let i = 0; i < 12; i++) {
      const nodeGeo = new THREE.SphereGeometry(0.3, 8, 8);
      const nodeMat = new THREE.MeshBasicMaterial({ color: struct.color });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      const angle = (i / 12) * Math.PI * 2;
      node.position.x = Math.cos(angle) * 4;
      node.position.z = Math.sin(angle) * 4;
      node.position.y = Math.sin(angle * 2) * 1.5;
      node.userData.orbitAngle = angle;
      group.add(node);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createScalingGraph(struct) {
    const group = new THREE.Group();
    
    // Exponential curve
    const curvePoints = [];
    for (let t = 0; t <= 1; t += 0.05) {
      const x = (t - 0.5) * 4;
      const y = Math.pow(t, 2) * 5;
      curvePoints.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.1, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: struct.color });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    group.add(tube);

    // Data points
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const pointGeo = new THREE.SphereGeometry(0.25, 8, 8);
      const pointMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const point = new THREE.Mesh(pointGeo, pointMat);
      point.position.x = (t - 0.5) * 4;
      point.position.y = Math.pow(t, 2) * 5;
      group.add(point);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createTransformerCircuit(struct) {
    const group = new THREE.Group();
    
    // Layered nodes representing transformer layers
    const layers = 4;
    const nodesPerLayer = 3;
    
    for (let layer = 0; layer < layers; layer++) {
      for (let node = 0; node < nodesPerLayer; node++) {
        const nodeGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const nodeMat = new THREE.MeshStandardMaterial({
          color: struct.color,
          transparent: true,
          opacity: 0.8
        });
        const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
        nodeMesh.position.set(
          (node - 1) * 1.2,
          layer * 1.5,
          0
        );
        group.add(nodeMesh);
      }
    }

    // Connection lines
    const lineMat = new THREE.LineBasicMaterial({ color: struct.color, transparent: true, opacity: 0.4 });
    for (let layer = 0; layer < layers - 1; layer++) {
      for (let n1 = 0; n1 < nodesPerLayer; n1++) {
        for (let n2 = 0; n2 < nodesPerLayer; n2++) {
          const points = [
            new THREE.Vector3((n1 - 1) * 1.2, layer * 1.5, 0),
            new THREE.Vector3((n2 - 1) * 1.2, (layer + 1) * 1.5, 0)
          ];
          const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
          const line = new THREE.Line(lineGeo, lineMat);
          group.add(line);
        }
      }
    }

    group.position.set(struct.position.x, struct.position.y + 1, struct.position.z);
    return group;
  }

  function createAlignmentShield(struct) {
    const group = new THREE.Group();

    // Shield shape
    const shieldGeo = new THREE.CylinderGeometry(0, 2, 4, 6);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: struct.color,
      roughness: 0.2,
      metalness: 0.8,
      transparent: true,
      opacity: 0.7
    });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.rotation.x = Math.PI;
    group.add(shield);

    // Core
    const coreGeo = new THREE.OctahedronGeometry(0.8, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    group.position.set(struct.position.x, struct.position.y + 2, struct.position.z);
    return group;
  }

  function createASIStar(struct) {
    const group = new THREE.Group();

    // Star core
    const starGeo = new THREE.OctahedronGeometry(2, 2);
    const starMat = new THREE.MeshBasicMaterial({
      color: struct.color,
      transparent: true,
      opacity: 0.9
    });
    const star = new THREE.Mesh(starGeo, starMat);
    group.add(star);

    // Radiating rays
    for (let i = 0; i < 8; i++) {
      const rayGeo = new THREE.CylinderGeometry(0.05, 0.2, 4, 8);
      const rayMat = new THREE.MeshBasicMaterial({ color: struct.color, transparent: true, opacity: 0.6 });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.rotation.z = (i / 8) * Math.PI * 2;
      ray.rotation.x = Math.PI / 2;
      ray.position.y = 2 * Math.cos((i / 8) * Math.PI * 2);
      ray.position.x = 2 * Math.sin((i / 8) * Math.PI * 2);
      group.add(ray);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createRecursionSpiral(struct) {
    const group = new THREE.Group();

    // Spiral helix
    const spiralPoints = [];
    for (let t = 0; t < 4; t += 0.1) {
      const x = Math.cos(t * 2) * (1 + t * 0.3);
      const y = t * 1.2;
      const z = Math.sin(t * 2) * (1 + t * 0.3);
      spiralPoints.push(new THREE.Vector3(x, y, z));
    }
    
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const spiralGeo = new THREE.TubeGeometry(spiralCurve, 64, 0.15, 8, false);
    const spiralMat = new THREE.MeshBasicMaterial({ color: struct.color });
    const spiral = new THREE.Mesh(spiralGeo, spiralMat);
    group.add(spiral);

    // Nodes along spiral
    for (let i = 0; i < 8; i++) {
      const t = i / 7 * 3.9;
      const nodeGeo = new THREE.SphereGeometry(0.25, 8, 8);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.x = Math.cos(t * 2) * (1 + t * 0.3);
      node.position.y = t * 1.2;
      node.position.z = Math.sin(t * 2) * (1 + t * 0.3);
      group.add(node);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createSingularityPortal(struct) {
    const group = new THREE.Group();

    // Central sphere
    const portalGeo = new THREE.SphereGeometry(3, 32, 32);
    const portalMat = new THREE.MeshBasicMaterial({
      color: struct.color,
      transparent: true,
      opacity: 0.85
    });
    const portal = new THREE.Mesh(portalGeo, portalMat);
    group.add(portal);

    // Orbital rings
    const ringColors = [0xc8ff00, 0x8b5cf6, 0xec4899, 0x00f0ff];
    for (let i = 0; i < 4; i++) {
      const ringGeo = new THREE.TorusGeometry(4 + i * 2, 0.15, 16, 100);
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0.6
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2 + i * 0.3;
      ring.rotation.y = i * 0.5;
      group.add(ring);
    }

    // Particle cloud
    for (let i = 0; i < 50; i++) {
      const particleGeo = new THREE.SphereGeometry(0.1, 4, 4);
      const particleMat = new THREE.MeshBasicMaterial({ color: ringColors[i % 4] });
      const particle = new THREE.Mesh(particleGeo, particleMat);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const r = 5 + Math.random() * 3;
      particle.position.x = r * Math.sin(phi) * Math.cos(theta);
      particle.position.y = r * Math.sin(phi) * Math.sin(theta);
      particle.position.z = r * Math.cos(phi);
      particle.userData.orbitData = { theta, phi, r, speed: 0.5 + Math.random() * 0.5 };
      group.add(particle);
    }

    group.position.set(struct.position.x, struct.position.y, struct.position.z);
    return group;
  }

  function createNeuralNetwork() {
    const nodeGeometry = new THREE.SphereGeometry(0.4, 16, 16);

    for (let i = 0; i < 20; i++) {
      const nodeMaterial = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.8
      });
      
      const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
      node.position.x = 15 + Math.random() * 20;
      node.position.y = 5 + Math.random() * 10;
      node.position.z = (Math.random() - 0.5) * 15;
      node.userData.pulseOffset = Math.random() * Math.PI * 2;
      neuralNodes.push(node);
      scene.add(node);
    }

    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.15
    });

    for (let i = 0; i < neuralNodes.length; i++) {
      for (let j = i + 1; j < neuralNodes.length; j++) {
        if (Math.random() > 0.75) {
          const points = [
            neuralNodes[i].position.clone(),
            neuralNodes[j].position.clone()
          ];
          const geometry = new THREE.BufferGeometry().setFromPoints(points);
          const line = new THREE.Line(geometry, lineMaterial);
          scene.add(line);
        }
      }
    }
  }

  function createSingularityCore() {
    const coreGroup = new THREE.Group();

    const coreGeometry = new THREE.SphereGeometry(3, 32, 32);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xc8ff00,
      transparent: true,
      opacity: 0.9
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    coreGroup.add(core);

    const ringColors = [0xc8ff00, 0x8b5cf6, 0xec4899];
    for (let i = 0; i < 3; i++) {
      const ringGeometry = new THREE.TorusGeometry(5 + i * 3, 0.15, 16, 100);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0.6
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2 + i * 0.3;
      ring.rotation.y = i * 0.5;
      coreGroup.add(ring);
    }

    coreGroup.position.set(55, 8, 0);
    singularityCore = coreGroup;
    scene.add(singularityCore);
  }

  function createStars() {
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 2000;
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 1] = 20 + Math.random() * 50;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.3,
      transparent: true,
      opacity: 0.8
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
  }

  function initOverlay() {
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;

    overlaySvg = d3.select(containerRef)
      .append('svg')
      .attr('class', 'overlay-svg')
      .style('position', 'absolute')
      .style('top', '0')
      .style('left', '0')
      .style('width', '100%')
      .style('height', '100%')
      .style('pointer-events', 'none');

    const defs = overlaySvg.append('defs');
    
    const gradient = defs.append('linearGradient')
      .attr('id', 'titleGradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '0%');
    gradient.append('stop').attr('offset', '0%').attr('stop-color', '#4ade80');
    gradient.append('stop').attr('offset', '50%').attr('stop-color', '#00f0ff');
    gradient.append('stop').attr('offset', '100%').attr('stop-color', '#c8ff00');

    overlaySvg.append('text')
      .attr('class', 'scene-title')
      .attr('x', 30)
      .attr('y', 40)
      .attr('fill', 'url(#titleGradient)')
      .attr('font-family', '"Space Mono", monospace')
      .attr('font-size', '18px')
      .attr('font-weight', 'bold');

    overlaySvg.append('text')
      .attr('class', 'scene-subtitle')
      .attr('x', 30)
      .attr('y', 62)
      .attr('fill', '#737373')
      .attr('font-family', '"DM Sans", sans-serif')
      .attr('font-size', '12px');

    overlaySvg.append('text')
      .attr('class', 'scene-description')
      .attr('x', 30)
      .attr('y', 85)
      .attr('fill', '#a3a3a3')
      .attr('font-family', '"DM Sans", sans-serif')
      .attr('font-size', '14px');

    const markersGroup = overlaySvg.append('g').attr('class', 'markers');

    markersGroup.selectAll('.term-marker')
      .data(TERMS)
      .enter()
      .append('g')
      .attr('class', 'term-marker')
      .style('pointer-events', 'all')
      .call(g => {
        g.append('circle')
          .attr('class', 'marker-dot')
          .attr('r', 10)
          .attr('fill', '#ffffff')
          .attr('stroke', '#000000')
          .attr('stroke-width', 2)
          .style('cursor', 'pointer');

        g.append('text')
          .attr('class', 'term-name')
          .attr('y', 28)
          .attr('text-anchor', 'middle')
          .attr('fill', '#ffffff')
          .attr('font-family', '"Space Mono", monospace')
          .attr('font-size', '12px')
          .attr('font-weight', 'bold');

        g.append('text')
          .attr('class', 'term-full')
          .attr('y', 45)
          .attr('text-anchor', 'middle')
          .attr('fill', '#c8ff00')
          .attr('font-family', '"DM Sans", sans-serif')
          .attr('font-size', '11px')
          .attr('opacity', 0);

        g.append('text')
          .attr('class', 'term-desc')
          .attr('y', 62)
          .attr('text-anchor', 'middle')
          .attr('fill', '#e5e5e5')
          .attr('font-family', '"DM Sans", sans-serif')
          .attr('font-size', '12px')
          .attr('opacity', 0);
      });

    const progressGroup = overlaySvg.append('g')
      .attr('class', 'progress-bar');

    progressGroup.append('rect')
      .attr('class', 'progress-track')
      .attr('y', -20)
      .attr('height', 6)
      .attr('fill', '#262626');

    progressGroup.append('rect')
      .attr('class', 'progress-fill')
      .attr('y', -20)
      .attr('height', 6)
      .attr('fill', 'url(#titleGradient)');

    SCENES.forEach((s, i) => {
      progressGroup.append('circle')
        .attr('class', `progress-dot-${s.id}`)
        .attr('cy', -17)
        .attr('r', 8)
        .attr('fill', '#404040')
        .attr('stroke', '#000000')
        .attr('stroke-width', 2);

      progressGroup.append('text')
        .attr('class', `progress-label-${s.id}`)
        .attr('y', 5)
        .attr('text-anchor', 'middle')
        .attr('fill', '#525252')
        .attr('font-family', '"Space Mono", monospace')
        .attr('font-size', '10px')
        .text(s.id.toUpperCase());
    });

    overlaySvg.append('text')
      .attr('class', 'scroll-hint')
      .attr('text-anchor', 'middle')
      .attr('fill', '#525252')
      .attr('font-family', '"DM Sans", sans-serif')
      .attr('font-size', '12px')
      .text('← DRAG OR SCROLL TO JOURNEY → • CLICK STRUCTURES FOR INFO');
  }

  function initTooltip() {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'structure-tooltip';
    tooltipEl.style.display = 'none';
    containerRef.appendChild(tooltipEl);
  }

  function showTooltip(struct, x, y) {
    if (!tooltipEl || !struct) return;
    
    tooltipEl.innerHTML = `
      <div class="tooltip-header">
        <span class="tooltip-icon">${struct.icon}</span>
        <span class="tooltip-name">${struct.name}</span>
      </div>
      <div class="tooltip-description">${struct.description}</div>
      <div class="tooltip-explanation">${struct.explanation}</div>
    `;
    tooltipEl.style.display = 'block';
    tooltipEl.style.left = `${Math.min(x + 15, containerRef.clientWidth - 320)}px`;
    tooltipEl.style.top = `${Math.min(y + 15, containerRef.clientHeight - 200)}px`;
  }

  function hideTooltip() {
    if (tooltipEl) {
      tooltipEl.style.display = 'none';
    }
  }

  function updateSceneFromParams() {
    const levers = props.levers || {};
    const alignment = levers.alignmentSuccess || 0;
    const regulation = levers.regulation || 0;
    const investment = levers.investment || 0;
    const compute = levers.compute || 0;
    const adoption = levers.adoption || 0;
    
    const utopiaShift = (alignment + regulation) / 20;
    const progressShift = (investment + compute + adoption) / 30;

    if (singularityCore && singularityCore.children[0]) {
      const coreMaterial = singularityCore.children[0].material;
      if (utopiaShift > 0.5) {
        coreMaterial.color.setHex(0xfef3c7);
      } else if (utopiaShift < -0.5) {
        coreMaterial.color.setHex(0xef4444);
      } else {
        coreMaterial.color.setHex(0xc8ff00);
      }
    }

    // Update clickable structures based on parameters
    clickableStructures.forEach(mesh => {
      if (mesh.userData.stage === 2) {
        const scale = utopiaShift > 0 ? 1 + utopiaShift * 0.3 : 1 - utopiaShift * 0.2;
        mesh.scale.setScalar(scale);
      }
    });
  }

  function onMouseDown(e) {
    isDragging = true;
    mouseX = e.clientX;
    containerRef.style.cursor = 'grabbing';
  }

  function onMouseMove(e) {
    if (isDragging) {
      const delta = (mouseX - e.clientX) * 0.002;
      targetJourney = Math.max(0, Math.min(1, targetJourney + delta));
      mouseX = e.clientX;
    }

    // Check for hover
    const rect = containerRef.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(clickableStructures, true);

    if (intersects.length > 0) {
      let obj = intersects[0].object;
      while (obj.parent && !obj.userData.id) {
        obj = obj.parent;
      }
      if (obj.userData.id) {
        containerRef.style.cursor = 'pointer';
        hoveredStructure = obj.userData;
        showTooltip(obj.userData, e.clientX - rect.left, e.clientY - rect.top);
      }
    } else {
      if (!isDragging) {
        containerRef.style.cursor = 'grab';
      }
      hoveredStructure = null;
      hideTooltip();
    }
  }

  function onMouseUp() {
    isDragging = false;
    containerRef.style.cursor = hoveredStructure ? 'pointer' : 'grab';
  }

  function onClick(e) {
    const rect = containerRef.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(clickableStructures, true);

    if (intersects.length > 0) {
      let obj = intersects[0].object;
      while (obj.parent && !obj.userData.id) {
        obj = obj.parent;
      }
      if (obj.userData.id) {
        setActiveStructure(obj.userData);
      }
    } else {
      setActiveStructure(null);
    }
  }

  function onWheel(e) {
    e.preventDefault();
    targetJourney = Math.max(0, Math.min(1, targetJourney + e.deltaY * 0.0005));
  }

  function onTouchStart(e) {
    e.preventDefault();
    isDragging = true;
    mouseX = e.touches[0].clientX;
  }

  function onTouchMove(e) {
    e.preventDefault();
    if (!isDragging) return;
    const delta = (mouseX - e.touches[0].clientX) * 0.003;
    targetJourney = Math.max(0, Math.min(1, targetJourney + delta));
    mouseX = e.touches[0].clientX;
  }

  function onTouchEnd() {
    isDragging = false;
  }

  function onResize() {
    if (!containerRef) return;
    
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function animate() {
    animationId = requestAnimationFrame(animate);

    journey = lerp(journey, targetJourney, 0.05);

    const cameraX = lerp(-35, 70, journey);
    camera.position.x = cameraX;
    camera.lookAt(cameraX + 10, 5, 0);

    const sceneIndex = Math.floor(journey * 2.99);
    const currentScene = SCENES[Math.min(sceneIndex, 2)];

    if (terrain && terrain.geometry) {
      const positions = terrain.geometry.attributes.position.array;
      const time = Date.now() * 0.001;

      for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const z = positions[i + 1];
        
        let h = Math.sin(x * 0.05) * 3 + Math.sin(z * 0.1) * 2;

        if (journey > 0.5) {
          h += Math.sin(x * 0.2 + time) * (journey - 0.5) * 2;
        }
        if (journey > 0.7) {
          h += Math.cos(z * 0.15 + time * 0.5) * (journey - 0.7) * 3;
        }

        positions[i + 2] = h;
      }
      terrain.geometry.attributes.position.needsUpdate = true;
    }

    if (particles && particles.geometry) {
      const positions = particles.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += 0.03;
        if (positions[i + 1] > 30) positions[i + 1] = 0;
      }
      particles.geometry.attributes.position.needsUpdate = true;

      const colors = [0x4ade80, 0x00f0ff, 0xc8ff00];
      const colorIndex = Math.floor(journey * 2.99);
      particles.material.color.setHex(colors[Math.min(colorIndex, 2)]);
    }

    const time = Date.now() * 0.001;
    neuralNodes.forEach((node) => {
      const pulse = Math.sin(time * 2 + node.userData.pulseOffset) * 0.5 + 0.5;
      node.scale.setScalar(0.7 + pulse * 0.6);
      if (node.material) {
        node.material.opacity = 0.4 + pulse * 0.6;
      }
    });

    // Animate clickable structures
    clickableStructures.forEach((mesh, i) => {
      const stageThreshold = mesh.userData.stage / 2;
      mesh.visible = journey >= stageThreshold - 0.2;
      
      // Rotate some structures
      if (['brain', 'portal', 'star', 'spiral'].includes(mesh.userData.type)) {
        mesh.rotation.y += 0.005;
      }
      
      // Float coins
      if (mesh.userData.type === 'coins') {
        mesh.children.forEach((child, ci) => {
          if (child.userData.floatOffset !== undefined) {
            child.position.y = 2 + Math.sin(time + child.userData.floatOffset) * 0.5;
          }
        });
      }
    });

    if (singularityCore) {
      singularityCore.visible = journey > 0.5;
      singularityCore.rotation.y += 0.008;
      const scale = journey > 0.5 ? (journey - 0.5) * 2.5 : 0;
      singularityCore.scale.setScalar(scale);
    }

    if (scene.fog) {
      scene.fog.density = 0.002 + journey * 0.003;
    }

    updateOverlay(currentScene);

    renderer.render(scene, camera);
  }

  function updateOverlay(currentScene) {
    if (!containerRef) return;
    
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;

    overlaySvg.select('.scene-title')
      .text(currentScene.name);

    overlaySvg.select('.scene-subtitle')
      .text(`${currentScene.id.charAt(0).toUpperCase() + currentScene.id.slice(1)} Era • ${currentScene.year}`);

    const descriptions = [
      'Our world today — beautiful, complex, human.',
      'Machine minds awaken. Intelligence explodes.',
      'Beyond comprehension. Reality transforms.'
    ];
    overlaySvg.select('.scene-description')
      .text(descriptions[SCENES.indexOf(currentScene)]);

    overlaySvg.selectAll('.term-marker')
      .select('.term-name')
      .text(d => d.name);

    overlaySvg.selectAll('.term-marker')
      .each(function(d) {
        const markerX = (d.x - journey * 0.7) * width * 1.5;
        const isVisible = markerX > 30 && markerX < width - 30;
        
        d3.select(this)
          .attr('transform', `translate(${markerX}, ${height * 0.55})`)
          .select('.marker-dot')
          .attr('opacity', isVisible ? 1 : 0);
      });

    const progressWidth = width - 60;
    
    overlaySvg.select('.progress-track')
      .attr('width', progressWidth);
    
    overlaySvg.select('.progress-fill')
      .attr('width', progressWidth * journey);

    overlaySvg.select('.progress-bar')
      .attr('transform', `translate(30, ${height - 30})`);

    SCENES.forEach((s, i) => {
      const x = (i / (SCENES.length - 1)) * progressWidth;
      const isActive = journey >= i / (SCENES.length - 1) - 0.1;
      
      overlaySvg.select(`.progress-dot-${s.id}`)
        .attr('cx', x)
        .attr('fill', isActive ? s.color : '#404040');
      
      overlaySvg.select(`.progress-label-${s.id}`)
        .attr('x', 30 + x);
    });

    overlaySvg.select('.scroll-hint')
      .attr('x', width / 2)
      .attr('y', height - 8);
  }

  return (
    <div class="horizons-container" ref={containerRef}></div>
  );
}

import { onMount, onCleanup, createEffect, createSignal } from 'solid-js';
import * as THREE from 'three';

export default function SpaceJourney(props) {
  let containerRef;
  let scene, camera, renderer;
  let animationId;
  let journey = 0;
  let targetJourney = 0;
  let isDragging = false;
  let mouseX = 0;
  let spaceship, pilot;
  let celestialObjects = [];
  let stars;
  let tooltipEl = null;
  let raycaster, mouse;
  let hoveredObject = null;
  let labelsContainer = null;
  let labels = [];
  let shipLight, shipSpotlight;

  const STAGES = [
    { id: 'present', name: 'THE PRESENT', color: '#4ade80', description: 'Current AI landscape' },
    { id: 'agi', name: 'AGI EMERGENCE', color: '#00f0ff', description: 'Machine minds awaken' },
    { id: 'singularity', name: 'SINGULARITY', color: '#c8ff00', description: 'Beyond comprehension' }
  ];

  const CELESTIAL_OBJECTS = [
    {
      id: 'earth',
      name: 'Current AI',
      type: 'planet',
      description: 'Where we are today',
      explanation: 'Large language models, computer vision, and narrow AI systems are transforming every industry. We are at the dawn of the AI revolution.',
      stage: 0,
      position: { x: 0, y: 0, z: 0 },
      size: 3,
      color: 0x4ade80,
      hasRing: false
    },
    {
      id: 'mars',
      name: 'GPU Clusters',
      type: 'planet',
      description: 'The engine of AI progress',
      explanation: 'NVIDIA H100s, custom TPUs, and massive data centers are the computational backbone training frontier models. Compute is the currency of AI.',
      stage: 0,
      position: { x: 30, y: 5, z: -10 },
      size: 2,
      color: 0xef4444,
      hasRing: false
    },
    {
      id: 'jupiter',
      name: 'Investment Surge',
      type: 'gas-giant',
      description: 'Billions fueling the race',
      explanation: 'Microsoft ($13B in OpenAI), Google, Amazon, and venture capital are pouring unprecedented resources into AI. Money accelerates everything.',
      stage: 0,
      position: { x: 70, y: -8, z: 5 },
      size: 5,
      color: 0xfbbf24,
      hasRing: true
    },
    {
      id: 'sun1',
      name: 'GPT-4 / Claude',
      type: 'star',
      description: 'The brightest minds today',
      explanation: 'Current frontier models demonstrate near-human reasoning in many domains. They are the foundation upon which AGI will be built.',
      stage: 0,
      position: { x: 110, y: 0, z: -5 },
      size: 4,
      color: 0xfef3c7,
      glowColor: 0xfbbf24
    },
    {
      id: 'saturn',
      name: 'Scaling Laws',
      type: 'gas-giant',
      description: 'Predictable improvement',
      explanation: 'More compute + more data = better AI. This simple law, discovered by OpenAI, predicts the path to superintelligence.',
      stage: 0,
      position: { x: 150, y: 10, z: 0 },
      size: 4.5,
      color: 0xc9a962,
      hasRing: true
    },
    {
      id: 'nebula1',
      name: 'AGI Threshold',
      type: 'nebula',
      description: 'Human-level intelligence emerges',
      explanation: 'Artificial General Intelligence: AI that matches or exceeds human capabilities across all cognitive tasks. The moment when machines truly think.',
      stage: 1,
      position: { x: 220, y: 0, z: 0 },
      size: 15,
      color: 0x00f0ff
    },
    {
      id: 'neutron-star',
      name: 'Recursive Improvement',
      type: 'pulsar',
      description: 'AI improving AI',
      explanation: 'Once AI can write better AI, exponential acceleration begins. Each generation improves faster than the last. Intelligence explosion.',
      stage: 1,
      position: { x: 280, y: 5, z: 10 },
      size: 2,
      color: 0x8b5cf6
    },
    {
      id: 'galaxy1',
      name: 'ASI Emergence',
      type: 'galaxy',
      description: 'Superintelligence awakens',
      explanation: 'Artificial Superintelligence: cognitive abilities vastly exceeding the smartest humans in every domain. A new form of intelligence.',
      stage: 1,
      position: { x: 350, y: -5, z: -15 },
      size: 25,
      color: 0x06b6d4
    },
    {
      id: 'cluster',
      name: 'Intelligence Explosion',
      type: 'cluster',
      description: 'Comprehension breaks down',
      explanation: 'Multiple ASIs, recursively improving, creating technologies beyond human understanding. The future becomes unpredictable.',
      stage: 1,
      position: { x: 420, y: 0, z: 0 },
      size: 30,
      color: 0xec4899
    },
    {
      id: 'wormhole',
      name: 'Event Horizon',
      type: 'wormhole',
      description: 'Point of no return',
      explanation: 'Beyond this point, prediction fails. Humanity may merge with AI, be replaced, or something entirely new may emerge.',
      stage: 2,
      position: { x: 500, y: 0, z: 0 },
      size: 8,
      color: 0x8b5cf6
    },
    {
      id: 'blackhole',
      name: 'SINGULARITY',
      type: 'blackhole',
      description: 'The end of the known',
      explanation: 'Technological change so rapid and profound that nothing after can be predicted. The ultimate unknown. Transcendence or extinction.',
      stage: 2,
      position: { x: 600, y: 0, z: 0 },
      size: 12,
      color: 0x000000,
      ringColor: 0xc8ff00
    }
  ];

  onMount(() => {
    initThree();
    initLabels();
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
    window.removeEventListener('resize', onResize);
    
    if (renderer) renderer.dispose();
    if (tooltipEl) tooltipEl.remove();
    if (labelsContainer) labelsContainer.remove();
  });

  createEffect(() => {
    if (props.levers) updateSceneFromParams();
  });

  function initThree() {
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;

    scene = new THREE.Scene();
    
    camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 5000);
    camera.position.set(-15, 5, 25);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000005, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.appendChild(renderer.domElement);

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    const ambientLight = new THREE.AmbientLight(0x404050, 0.4);
    scene.add(ambientLight);

    const hemisphereLight = new THREE.HemisphereLight(0x606080, 0x202040, 0.5);
    scene.add(hemisphereLight);

    createStars();
    createSpaceship();
    createCelestialObjects();
  }

  function createStars() {
    const starCount = 5000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2000;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 500;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;

      const brightness = 0.5 + Math.random() * 0.5;
      colors[i * 3] = brightness;
      colors[i * 3 + 1] = brightness;
      colors[i * 3 + 2] = brightness + Math.random() * 0.2;

      sizes[i] = 0.5 + Math.random() * 1.5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true
    });

    stars = new THREE.Points(geometry, material);
    scene.add(stars);
  }

  function createSpaceship() {
    spaceship = new THREE.Group();

    const bodyGeo = new THREE.ConeGeometry(1.5, 5, 8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe5e5e5,
      metalness: 0.7,
      roughness: 0.3
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    spaceship.add(body);

    const cockpitGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const cockpitMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.8,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.3
    });
    const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
    cockpit.position.z = -1;
    cockpit.position.y = 0.5;
    spaceship.add(cockpit);

    const wingGeo = new THREE.BoxGeometry(6, 0.2, 1.5);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xff6b35,
      metalness: 0.5,
      roughness: 0.5
    });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    wings.position.z = 1;
    wings.castShadow = true;
    spaceship.add(wings);

    const engineGeo = new THREE.CylinderGeometry(0.5, 0.8, 1, 8);
    const engineMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.8,
      roughness: 0.2
    });
    const engine1 = new THREE.Mesh(engineGeo, engineMat);
    engine1.rotation.x = Math.PI / 2;
    engine1.position.set(-1.2, 0, 2.5);
    spaceship.add(engine1);

    const engine2 = engine1.clone();
    engine2.position.set(1.2, 0, 2.5);
    spaceship.add(engine2);

    const thrustGeo = new THREE.ConeGeometry(0.4, 2, 8);
    const thrustMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.7
    });
    const thrust1 = new THREE.Mesh(thrustGeo, thrustMat);
    thrust1.rotation.x = -Math.PI / 2;
    thrust1.position.set(-1.2, 0, 4);
    thrust1.userData.isThrust = true;
    spaceship.add(thrust1);

    const thrust2 = thrust1.clone();
    thrust2.position.set(1.2, 0, 4);
    spaceship.add(thrust2);

    const thrustLight1 = new THREE.PointLight(0x00f0ff, 2, 10);
    thrustLight1.position.set(0, 0, 5);
    spaceship.add(thrustLight1);

    pilot = new THREE.Group();
    
    const headGeo = new THREE.SphereGeometry(0.4, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ 
      color: 0xfbbf24,
      roughness: 0.7,
      metalness: 0.1
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 0.6;
    head.castShadow = true;
    pilot.add(head);

    const visorGeo = new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x000033,
      transparent: true,
      opacity: 0.9,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x000066,
      emissiveIntensity: 0.5
    });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.y = 0.65;
    visor.position.z = 0.15;
    visor.rotation.x = Math.PI / 6;
    pilot.add(visor);

    const helmetGeo = new THREE.SphereGeometry(0.5, 16, 16);
    const helmetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
      metalness: 0.3,
      roughness: 0.1
    });
    const helmet = new THREE.Mesh(helmetGeo, helmetMat);
    helmet.position.y = 0.6;
    pilot.add(helmet);

    const bodyGeo2 = new THREE.CylinderGeometry(0.25, 0.35, 0.8, 8);
    const bodyMat2 = new THREE.MeshStandardMaterial({ 
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0.3
    });
    const pilotBody = new THREE.Mesh(bodyGeo2, bodyMat2);
    pilotBody.position.y = 0;
    pilot.add(pilotBody);

    pilot.position.set(0, 0.3, -1.5);
    pilot.scale.setScalar(0.6);
    spaceship.add(pilot);

    shipLight = new THREE.PointLight(0xffffff, 1.5, 30);
    shipLight.position.set(0, 2, 0);
    shipLight.castShadow = true;
    shipLight.shadow.mapSize.width = 512;
    shipLight.shadow.mapSize.height = 512;
    spaceship.add(shipLight);

    shipSpotlight = new THREE.SpotLight(0xffffff, 2, 100, Math.PI / 8, 0.5, 1);
    shipSpotlight.position.set(0, 0, -3);
    shipSpotlight.target.position.set(0, 0, -20);
    spaceship.add(shipSpotlight);
    spaceship.add(shipSpotlight.target);

    spaceship.rotation.y = -Math.PI / 2;
    spaceship.position.set(-10, 0, 0);
    scene.add(spaceship);
  }

  function createCelestialObjects() {
    CELESTIAL_OBJECTS.forEach(obj => {
      let mesh;
      switch(obj.type) {
        case 'planet':
          mesh = createPlanet(obj);
          break;
        case 'gas-giant':
          mesh = createGasGiant(obj);
          break;
        case 'star':
          mesh = createStar(obj);
          break;
        case 'nebula':
          mesh = createNebula(obj);
          break;
        case 'pulsar':
          mesh = createPulsar(obj);
          break;
        case 'galaxy':
          mesh = createGalaxy(obj);
          break;
        case 'cluster':
          mesh = createCluster(obj);
          break;
        case 'wormhole':
          mesh = createWormhole(obj);
          break;
        case 'blackhole':
          mesh = createBlackHole(obj);
          break;
        default:
          mesh = createPlanet(obj);
      }
      if (mesh) {
        mesh.userData = { ...obj };
        celestialObjects.push(mesh);
        scene.add(mesh);
      }
    });
  }

  function initLabels() {
    labelsContainer = document.createElement('div');
    labelsContainer.className = 'space-labels-container';
    containerRef.appendChild(labelsContainer);

    CELESTIAL_OBJECTS.forEach(obj => {
      const label = document.createElement('div');
      label.className = 'space-object-label';
      const stageColors = { 0: '#4ade80', 1: '#00f0ff', 2: '#c8ff00' };
      label.innerHTML = `
        <div class="label-name" style="color: ${stageColors[obj.stage]}">${obj.name}</div>
        <div class="label-desc">${obj.description}</div>
      `;
      label.style.display = 'none';
      labelsContainer.appendChild(label);
      labels.push({ el: label, obj });
    });
  }

  function updateLabels() {
    if (!containerRef || !labels.length) return;
    
    const width = containerRef.clientWidth;
    const height = containerRef.clientHeight;
    
    labels.forEach(({ el, obj }) => {
      const pos = new THREE.Vector3(obj.position.x, obj.position.y + obj.size + 2, obj.position.z);
      pos.project(camera);
      
      const x = (pos.x * 0.5 + 0.5) * width;
      const y = (-pos.y * 0.5 + 0.5) * height;
      
      const distance = Math.abs(obj.position.x - spaceship.position.x);
      
      if (pos.z < 1 && distance < 80) {
        el.style.display = 'block';
        el.style.left = `${Math.max(10, Math.min(x, width - 150))}px`;
        el.style.top = `${Math.max(10, Math.min(y - 50, height - 60))}px`;
        const opacity = Math.max(0, 1 - distance / 80);
        el.style.opacity = opacity;
      } else {
        el.style.display = 'none';
      }
    });
  }

  function createPlanet(obj) {
    const group = new THREE.Group();

    const geometry = new THREE.SphereGeometry(obj.size, 32, 32);
    const material = new THREE.MeshStandardMaterial({
      color: obj.color,
      roughness: 0.8,
      metalness: 0.2
    });
    const planet = new THREE.Mesh(geometry, material);
    planet.castShadow = true;
    planet.receiveShadow = true;
    group.add(planet);

    if (obj.hasRing) {
      const ringGeo = new THREE.RingGeometry(obj.size * 1.4, obj.size * 2, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: obj.color,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.5;
      group.add(ring);
    }

    const pointLight = new THREE.PointLight(obj.color, 0.5, obj.size * 10);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createGasGiant(obj) {
    const group = new THREE.Group();

    const geometry = new THREE.SphereGeometry(obj.size, 32, 32);
    const material = new THREE.MeshStandardMaterial({
      color: obj.color,
      roughness: 0.9,
      metalness: 0.1
    });
    const planet = new THREE.Mesh(geometry, material);
    planet.castShadow = true;
    planet.receiveShadow = true;
    group.add(planet);

    const ringGeo = new THREE.RingGeometry(obj.size * 1.3, obj.size * 2.2, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 3;
    group.add(ring);

    const pointLight = new THREE.PointLight(obj.color, 0.4, obj.size * 15);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createStar(obj) {
    const group = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(obj.size, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: obj.color
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const glowGeo = new THREE.SphereGeometry(obj.size * 1.3, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: obj.glowColor || obj.color,
      transparent: true,
      opacity: 0.3
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    group.add(glow);

    for (let i = 0; i < 8; i++) {
      const rayGeo = new THREE.CylinderGeometry(0.1, 0.05, obj.size * 2, 8);
      const rayMat = new THREE.MeshBasicMaterial({
        color: obj.color,
        transparent: true,
        opacity: 0.5
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.rotation.z = (i / 8) * Math.PI;
      ray.position.x = Math.cos((i / 8) * Math.PI * 2) * obj.size * 0.5;
      ray.position.y = Math.sin((i / 8) * Math.PI * 2) * obj.size * 0.5;
      group.add(ray);
    }

    const pointLight = new THREE.PointLight(obj.color, 2, obj.size * 30);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createNebula(obj) {
    const group = new THREE.Group();

    for (let i = 0; i < 50; i++) {
      const size = obj.size * (0.3 + Math.random() * 0.7);
      const geo = new THREE.SphereGeometry(size, 16, 16);
      const mat = new THREE.MeshBasicMaterial({
        color: obj.color,
        transparent: true,
        opacity: 0.1 + Math.random() * 0.15
      });
      const cloud = new THREE.Mesh(geo, mat);
      cloud.position.set(
        (Math.random() - 0.5) * obj.size * 2,
        (Math.random() - 0.5) * obj.size * 1.5,
        (Math.random() - 0.5) * obj.size * 2
      );
      group.add(cloud);
    }

    for (let i = 0; i < 30; i++) {
      const starGeo = new THREE.SphereGeometry(0.3 + Math.random() * 0.5, 8, 8);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(
        (Math.random() - 0.5) * obj.size * 3,
        (Math.random() - 0.5) * obj.size * 2,
        (Math.random() - 0.5) * obj.size * 3
      );
      group.add(star);
    }

    const pointLight = new THREE.PointLight(obj.color, 1, obj.size * 5);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createPulsar(obj) {
    const group = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(obj.size, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: obj.color });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    for (let i = 0; i < 2; i++) {
      const beamGeo = new THREE.CylinderGeometry(0.1, 2, obj.size * 15, 8);
      const beamMat = new THREE.MeshBasicMaterial({
        color: obj.color,
        transparent: true,
        opacity: 0.4
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.x = Math.PI / 2;
      beam.rotation.z = i * Math.PI;
      beam.userData.isBeam = true;
      group.add(beam);
    }

    const pointLight = new THREE.PointLight(obj.color, 2, obj.size * 40);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createGalaxy(obj) {
    const group = new THREE.Group();

    const particleCount = 2000;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 8;
      const radius = (i / particleCount) * obj.size;
      const spiralOffset = Math.random() * 2;
      
      positions[i * 3] = Math.cos(angle + spiralOffset) * (radius + Math.random() * 3);
      positions[i * 3 + 1] = (Math.random() - 0.5) * obj.size * 0.1;
      positions[i * 3 + 2] = Math.sin(angle + spiralOffset) * (radius + Math.random() * 3);

      const brightness = 0.5 + Math.random() * 0.5;
      colors[i * 3] = brightness * 0.5;
      colors[i * 3 + 1] = brightness * 0.8;
      colors[i * 3 + 2] = brightness;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      transparent: true,
      opacity: 0.8
    });

    const particles = new THREE.Points(geometry, material);
    group.add(particles);

    const coreGeo = new THREE.SphereGeometry(obj.size * 0.15, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const pointLight = new THREE.PointLight(obj.color, 1.5, obj.size * 3);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    group.rotation.x = Math.PI / 4;
    return group;
  }

  function createCluster(obj) {
    const group = new THREE.Group();

    for (let i = 0; i < 100; i++) {
      const size = 0.5 + Math.random() * 1.5;
      const geo = new THREE.SphereGeometry(size, 8, 8);
      const color = new THREE.Color().setHSL(Math.random() * 0.3 + 0.5, 0.8, 0.6);
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.7
      });
      const star = new THREE.Mesh(geo, mat);
      star.position.set(
        (Math.random() - 0.5) * obj.size * 2,
        (Math.random() - 0.5) * obj.size * 2,
        (Math.random() - 0.5) * obj.size * 2
      );
      group.add(star);
    }

    const pointLight = new THREE.PointLight(obj.color, 1, obj.size * 2);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createWormhole(obj) {
    const group = new THREE.Group();

    for (let i = 0; i < 5; i++) {
      const ringGeo = new THREE.TorusGeometry(obj.size * (0.5 + i * 0.3), 0.3, 16, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: obj.color,
        transparent: true,
        opacity: 0.6 - i * 0.1
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.userData.ringIndex = i;
      group.add(ring);
    }

    const portalGeo = new THREE.CircleGeometry(obj.size * 0.5, 32);
    const portalMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const portal = new THREE.Mesh(portalGeo, portalMat);
    portal.userData.isPortal = true;
    group.add(portal);

    const pointLight = new THREE.PointLight(obj.color, 1.5, obj.size * 5);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function createBlackHole(obj) {
    const group = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(obj.size * 0.5, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const eventHorizonGeo = new THREE.SphereGeometry(obj.size * 0.6, 32, 32);
    const eventHorizonMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.95
    });
    const eventHorizon = new THREE.Mesh(eventHorizonGeo, eventHorizonMat);
    group.add(eventHorizon);

    for (let i = 0; i < 3; i++) {
      const accretionGeo = new THREE.TorusGeometry(obj.size * (1 + i * 0.4), obj.size * 0.15, 8, 64);
      const accretionMat = new THREE.MeshBasicMaterial({
        color: obj.ringColor || 0xc8ff00,
        transparent: true,
        opacity: 0.8 - i * 0.2
      });
      const accretion = new THREE.Mesh(accretionGeo, accretionMat);
      accretion.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.3;
      accretion.rotation.y = (Math.random() - 0.5) * 0.5;
      accretion.userData.isAccretion = true;
      accretion.userData.rotationSpeed = 0.02 + i * 0.01;
      group.add(accretion);
    }

    const distortionGeo = new THREE.RingGeometry(obj.size * 0.6, obj.size * 2, 64);
    const distortionMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    });
    const distortion = new THREE.Mesh(distortionGeo, distortionMat);
    distortion.rotation.x = Math.PI / 2;
    distortion.userData.isDistortion = true;
    group.add(distortion);

    const pointLight = new THREE.PointLight(obj.ringColor || 0xc8ff00, 3, obj.size * 10);
    group.add(pointLight);

    group.position.set(obj.position.x, obj.position.y, obj.position.z);
    return group;
  }

  function initTooltip() {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'space-tooltip';
    tooltipEl.style.display = 'none';
    containerRef.appendChild(tooltipEl);
  }

  function showTooltip(obj, x, y) {
    if (!tooltipEl || !obj) return;

    const stageColors = { 0: '#4ade80', 1: '#00f0ff', 2: '#c8ff00' };
    const stageNames = { 0: 'PRESENT', 1: 'AGI', 2: 'SINGULARITY' };
    
    tooltipEl.innerHTML = `
      <div class="tooltip-stage" style="color: ${stageColors[obj.stage]}">${stageNames[obj.stage]}</div>
      <div class="tooltip-header">
        <span class="tooltip-name">${obj.name}</span>
      </div>
      <div class="tooltip-type">${obj.type.toUpperCase()}</div>
      <div class="tooltip-description">${obj.description}</div>
      <div class="tooltip-explanation">${obj.explanation}</div>
    `;
    tooltipEl.style.display = 'block';
    tooltipEl.style.left = `${Math.min(x + 20, containerRef.clientWidth - 350)}px`;
    tooltipEl.style.top = `${Math.min(y + 20, containerRef.clientHeight - 250)}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.style.display = 'none';
  }

  function updateSceneFromParams() {
    const levers = props.levers || {};
    const alignment = levers.alignmentSuccess || 0;
    const regulation = levers.regulation || 0;
    const investment = levers.investment || 0;
    const compute = levers.compute || 0;
    
    const progressBoost = (investment + compute) / 20;
    const speedMultiplier = 1 + progressBoost;
    
    if (spaceship) {
      spaceship.children.forEach(child => {
        if (child.userData.isThrust) {
          child.scale.y = speedMultiplier;
          child.material.opacity = 0.5 + progressBoost * 0.3;
        }
      });
    }

    const utopiaShift = (alignment + regulation) / 20;
    celestialObjects.forEach(obj => {
      if (obj.userData.type === 'blackhole' && obj.children.length > 0) {
        const ringColor = utopiaShift > 0.3 ? 0xc8ff00 : utopiaShift < -0.3 ? 0xef4444 : 0x8b5cf6;
        obj.children.forEach(child => {
          if (child.userData.isAccretion && child.material) {
            child.material.color.setHex(ringColor);
          }
        });
      }
    });
  }

  function onMouseDown(e) {
    isDragging = true;
    mouseX = e.clientX;
    containerRef.style.cursor = 'grabbing';
  }

  function onMouseMove(e) {
    const rect = containerRef.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDragging) {
      const delta = (mouseX - e.clientX) * 0.001;
      targetJourney = Math.max(0, Math.min(1, targetJourney + delta));
      mouseX = e.clientX;
    }

    raycaster.setFromCamera(mouse, camera);
    const meshesToCheck = [];
    celestialObjects.forEach(obj => {
      obj.traverse(child => {
        if (child.isMesh) meshesToCheck.push(child);
      });
    });
    
    const intersects = raycaster.intersectObjects(meshesToCheck);
    
    if (intersects.length > 0) {
      let obj = intersects[0].object;
      while (obj.parent && !obj.userData.id) {
        obj = obj.parent;
      }
      if (obj.userData.id) {
        containerRef.style.cursor = 'pointer';
        hoveredObject = obj.userData;
        showTooltip(obj.userData, e.clientX - rect.left, e.clientY - rect.top);
        return;
      }
    }
    
    if (!isDragging) containerRef.style.cursor = 'grab';
    hoveredObject = null;
    hideTooltip();
  }

  function onMouseUp() {
    isDragging = false;
    containerRef.style.cursor = hoveredObject ? 'pointer' : 'grab';
  }

  function onWheel(e) {
    e.preventDefault();
    targetJourney = Math.max(0, Math.min(1, targetJourney + e.deltaY * 0.0003));
  }

  function onTouchStart(e) {
    e.preventDefault();
    isDragging = true;
    mouseX = e.touches[0].clientX;
  }

  function onTouchMove(e) {
    e.preventDefault();
    if (!isDragging) return;
    const delta = (mouseX - e.touches[0].clientX) * 0.002;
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

  function getCurrentStage() {
    if (journey < 0.35) return 0;
    if (journey < 0.75) return 1;
    return 2;
  }

  function animate() {
    animationId = requestAnimationFrame(animate);

    journey = lerp(journey, targetJourney, 0.03);

    const maxX = 650;
    const shipX = lerp(-15, maxX, journey);
    spaceship.position.x = shipX;

    const shipY = Math.sin(Date.now() * 0.002) * 1.5;
    spaceship.position.y = shipY;
    spaceship.rotation.z = Math.sin(Date.now() * 0.003) * 0.1;

    camera.position.x = shipX - 15;
    camera.position.y = 5 + shipY * 0.5;
    camera.position.z = 25;
    camera.lookAt(shipX + 20, shipY * 0.5, 0);

    const time = Date.now() * 0.001;

    celestialObjects.forEach(obj => {
      obj.rotation.y += 0.002;
      
      obj.children.forEach(child => {
        if (child.userData.isBeam) {
          child.rotation.y += 0.1;
        }
        if (child.userData.isAccretion) {
          child.rotation.z += child.userData.rotationSpeed || 0.02;
        }
        if (child.userData.isPortal) {
          child.material.opacity = 0.5 + Math.sin(time * 3) * 0.3;
        }
        if (child.userData.ringIndex !== undefined) {
          child.rotation.x = time * (0.5 + child.userData.ringIndex * 0.2);
          child.rotation.y = time * (0.3 + child.userData.ringIndex * 0.1);
        }
        if (child.userData.isThrust) {
          child.scale.y = 1 + Math.sin(time * 10) * 0.2;
        }
      });

      const distance = Math.abs(obj.position.x - shipX);
      if (distance < 50) {
        const pulse = 1 + Math.sin(time * 2) * 0.05;
        obj.scale.setScalar(pulse);
      }
    });

    if (shipLight) {
      shipLight.intensity = 1.5 + Math.sin(time * 3) * 0.3;
    }

    updateLabels();
    renderer.render(scene, camera);
  }

  const currentStage = STAGES[getCurrentStage()];

  return (
    <div class="space-journey-container" ref={containerRef}>
      <div class="stage-indicator" style={{ color: currentStage.color }}>
        <div class="stage-name">{currentStage.name}</div>
        <div class="stage-desc">{currentStage.description}</div>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style={{ width: `${journey * 100}%` }}></div>
        {STAGES.map((s, i) => {
          const positions = [0, 35, 75];
          return (
            <div 
              class={`progress-marker ${getCurrentStage() >= i ? 'active' : ''}`}
              style={{ left: `${positions[i]}%`, borderColor: s.color }}
            >
              <span style={{ color: s.color }}>{s.id.toUpperCase()}</span>
            </div>
          );
        })}
      </div>
      <div class="scroll-hint">← SCROLL OR DRAG TO TRAVEL THROUGH THE COSMOS →</div>
    </div>
  );
}

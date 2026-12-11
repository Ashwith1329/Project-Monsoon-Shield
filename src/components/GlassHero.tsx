import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Moon, Sun } from 'lucide-react';

type HeroTargetTab =
  | 'dashboard'
  | 'hotspots'
  | 'quality'
  | 'report'
  | 'assistant'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';

interface GlassHeroProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onEnterPlatform: (tab?: HeroTargetTab) => void;
}

const MODEL_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260929_212926_92423081-b0e4-4f5a-b650-14af6c05c058.glb';

const HERO_SLIDES: Array<{
  lines: [string, string, string];
  sr: string;
  taglinePrefix: string;
  taglineStrong: string;
  cta: string;
  count: string;
  targetTab: HeroTargetTab;
}> = [
  {
    lines: ['Expose', 'Drain', 'Gaps'],
    sr: 'Expose Drain Gaps',
    taglinePrefix: 'Audit NGT Sewer',
    taglineStrong: 'Diversions.',
    cta: 'Inspect Hotspots',
    count: '06',
    targetTab: 'hotspots',
  },
  {
    lines: ['Narmada', 'River', 'Shield'],
    sr: 'Narmada River Shield',
    taglinePrefix: 'Protect Narmada’s',
    taglineStrong: 'Living Flow.',
    cta: 'Enter Dashboard',
    count: '07',
    targetTab: 'dashboard',
  },
  {
    lines: ['Report', 'Clean', 'Water'],
    sr: 'Report Clean Water',
    taglinePrefix: 'Citizen Science &',
    taglineStrong: 'Conservation.',
    cta: 'Report Incident',
    count: '08',
    targetTab: 'report',
  },
];

const GLASS_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vEye;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec4 mvPos = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPos;
    vNormal = normalize(normalMatrix * normal);
    vEye = normalize(mvPos.xyz);
  }
`;

const GLASS_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform float uIorR;
  uniform float uIorY;
  uniform float uIorG;
  uniform float uIorC;
  uniform float uIorB;
  uniform float uIorP;
  uniform float uRefractPower;
  uniform float uChromatic;
  uniform float uSaturation;
  uniform float uShininess;
  uniform float uDiffuseness;
  uniform float uFresnelPower;
  uniform vec3 uLight;
  uniform float uBackside;
  uniform float uLightTheme;

  varying vec3 vNormal;
  varying vec3 vEye;

  float specular(vec3 lightPos, vec3 n, vec3 eye, float shininess, float diffuseness) {
    vec3 lightVec = normalize(-lightPos);
    vec3 viewVec = -eye;
    vec3 halfVec = normalize(lightVec + viewVec);
    return pow(max(dot(n, halfVec), 0.0), shininess) + max(dot(n, lightVec), 0.0) * diffuseness;
  }

  vec3 satAdjust(vec3 rgb, float adjustment) {
    const vec3 W = vec3(0.2125, 0.7154, 0.0721);
    vec3 intensity = vec3(dot(rgb, W));
    return mix(intensity, rgb, adjustment);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec3 n = normalize(vNormal);
    if (uBackside > 0.5) n = -n;
    vec3 eye = normalize(vEye);

    const int LOOP = 16;
    vec3 color = vec3(0.0);

    for (int i = 0; i < LOOP; i++) {
      float slide = (float(i) / float(LOOP)) * 0.045;

      vec3 refrR = refract(eye, n, 1.0 / uIorR);
      vec3 refrY = refract(eye, n, 1.0 / uIorY);
      vec3 refrG = refract(eye, n, 1.0 / uIorG);
      vec3 refrC = refract(eye, n, 1.0 / uIorC);
      vec3 refrB = refract(eye, n, 1.0 / uIorB);
      vec3 refrP = refract(eye, n, 1.0 / uIorP);

      vec3 texR = texture2D(uTexture, uv + refrR.xy * (uRefractPower + slide * 1.0) * uChromatic).rgb;
      vec3 texY = texture2D(uTexture, uv + refrY.xy * (uRefractPower + slide * 1.0) * uChromatic).rgb;
      vec3 texG = texture2D(uTexture, uv + refrG.xy * (uRefractPower + slide * 2.0) * uChromatic).rgb;
      vec3 texC = texture2D(uTexture, uv + refrC.xy * (uRefractPower + slide * 2.5) * uChromatic).rgb;
      vec3 texB = texture2D(uTexture, uv + refrB.xy * (uRefractPower + slide * 3.0) * uChromatic).rgb;
      vec3 texP = texture2D(uTexture, uv + refrP.xy * (uRefractPower + slide * 1.0) * uChromatic).rgb;

      float r = texR.x * 0.5;
      float y = (texY.x * 2.0 + texY.y * 2.0 - texY.z) / 6.0;
      float g = texG.y * 0.5;
      float c = (texC.y * 2.0 + texC.z * 2.0 - texC.x) / 6.0;
      float b = texB.z * 0.5;
      float p = (texP.z * 2.0 + texP.x * 2.0 - texP.y) / 6.0;

      float R = r + (2.0 * p + 2.0 * y - c) / 3.0;
      float G = g + (2.0 * y + 2.0 * c - p) / 3.0;
      float B = b + (2.0 * c + 2.0 * p - y) / 3.0;

      color += vec3(R, G, B);
    }

    color /= float(LOOP);
    color = satAdjust(color, uSaturation);

    float spec = specular(uLight, n, eye, uShininess, uDiffuseness)
               + 0.6 * specular(vec3(1.0, 1.0, -1.0), n, eye, uShininess * 0.6, uDiffuseness * 0.5);
    color += spec * (uBackside > 0.5 ? 0.35 : 1.0);

    float f = pow(clamp(1.0 + dot(eye, n), 0.0, 1.0), uFresnelPower);
    vec3 fresnelTarget = mix(vec3(1.0), vec3(0.68, 0.76, 0.86), uLightTheme);
    color = mix(color, fresnelTarget, f * (uBackside > 0.5 ? 0.25 : 0.55));

    if (uLightTheme > 0.5) {
      color *= mix(vec3(1.0), vec3(0.95, 0.975, 1.0), 0.55);
    } else {
      color += vec3(0.004, 0.005, 0.007);
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function GlassHero({ isDark, onToggleTheme, onEnterPlatform }: GlassHeroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(1);
  const [modelLoaded, setModelLoaded] = useState(false);

  const activeSlideRef = useRef(activeSlide);
  activeSlideRef.current = activeSlide;

  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const spinTriggerRef = useRef<((dir: number) => void) | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setClearColor(isDarkRef.current ? 0x000000 : 0xffffff, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);

    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');
    const bgTexture = new THREE.CanvasTexture(bgCanvas);
    bgTexture.colorSpace = THREE.SRGBColorSpace;
    bgTexture.minFilter = THREE.LinearFilter;
    bgTexture.magFilter = THREE.LinearFilter;
    bgTexture.generateMipmaps = false;

    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgQuadGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: bgTexture } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(uTex, vUv);
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    const bgQuad = new THREE.Mesh(bgQuadGeo, bgMat);
    bgQuad.frustumCulled = false;
    bgScene.add(bgQuad);

    function drawHeadlineCanvas(W: number, H: number, dpr: number) {
      if (!bgCtx) return;
      const cw = Math.max(1, Math.round(W * dpr));
      const ch = Math.max(1, Math.round(H * dpr));
      if (bgCanvas.width !== cw || bgCanvas.height !== ch) {
        bgCanvas.width = cw;
        bgCanvas.height = ch;
      }

      const dark = isDarkRef.current;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.fillStyle = dark ? '#000000' : '#ffffff';
      bgCtx.fillRect(0, 0, W, H);

      const mobile = W < 768 || W / H < 1;
      let fs = Math.min(H * 0.21, W * (mobile ? 0.21 : 0.118));
      bgCtx.font = `800 ${fs}px Poppins, sans-serif`;

      const lines = HERO_SLIDES[activeSlideRef.current].lines;
      const maxAllow = W * (mobile ? 0.9 : 0.5);
      let widest = 0;
      for (const line of lines) {
        widest = Math.max(widest, bgCtx.measureText(line).width);
      }
      if (widest > maxAllow && widest > 0) {
        fs *= maxAllow / widest;
        bgCtx.font = `800 ${fs}px Poppins, sans-serif`;
      }

      bgCtx.fillStyle = dark ? '#e9e9e9' : '#111318';
      bgCtx.textAlign = 'center';
      bgCtx.textBaseline = 'alphabetic';

      const cx = W * (mobile ? 0.5 : 0.505);
      const cy = H * (mobile ? 0.45 : 0.468);
      const gap = fs * 1.07;
      const cap = fs * 0.7;

      for (let i = 0; i < lines.length; i++) {
        bgCtx.fillText(lines[i], cx, cy + cap / 2 + (i - 1) * gap);
      }
      bgTexture.needsUpdate = true;
    }

    const rtBack = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const rtFront = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });

    function makeGlassMaterial(isBack: boolean) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: isBack ? rtBack.texture : rtFront.texture },
          uResolution: { value: new THREE.Vector2(1, 1) },
          uIorR: { value: 1.15 },
          uIorY: { value: 1.16 },
          uIorG: { value: 1.18 },
          uIorC: { value: 1.22 },
          uIorB: { value: 1.22 },
          uIorP: { value: 1.22 },
          uRefractPower: { value: isBack ? 0.22 : 0.3 },
          uChromatic: { value: 0.5 },
          uSaturation: { value: 1.08 },
          uShininess: { value: 90.0 },
          uDiffuseness: { value: 0.02 },
          uFresnelPower: { value: 5.0 },
          uLight: { value: new THREE.Vector3(-1, 1, 1) },
          uBackside: { value: isBack ? 1.0 : 0.0 },
          uLightTheme: { value: isDarkRef.current ? 0.0 : 1.0 },
        },
        vertexShader: GLASS_VERTEX_SHADER,
        fragmentShader: GLASS_FRAGMENT_SHADER,
        side: isBack ? THREE.BackSide : THREE.FrontSide,
      });
    }

    const backMat = makeGlassMaterial(true);
    const frontMat = makeGlassMaterial(false);

    const pivot = new THREE.Group();
    const spinner = new THREE.Group();
    spinner.rotation.set(-0.42, 0.62, 0.18);
    pivot.add(spinner);
    scene.add(pivot);

    let cubeMesh: THREE.Mesh | null = null;

    function normalizeGeometry(geometry: THREE.BufferGeometry) {
      geometry.computeBoundingBox();
      const box = geometry.boundingBox!;
      const center = new THREE.Vector3();
      box.getCenter(center);
      geometry.translate(-center.x, -center.y, -center.z);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      geometry.scale(1 / maxDim, 1 / maxDim, 1 / maxDim);
      return geometry;
    }

    function setCubeGeometry(geometry: THREE.BufferGeometry) {
      if (disposed) {
        geometry.dispose();
        return;
      }
      if (cubeMesh) {
        spinner.remove(cubeMesh);
        cubeMesh.geometry.dispose();
      }
      cubeMesh = new THREE.Mesh(geometry, frontMat);
      spinner.add(cubeMesh);
      setModelLoaded(true);
    }

    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        try {
          const parts: THREE.BufferGeometry[] = [];
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh && mesh.geometry) {
              let g = mesh.geometry.clone();
              g.deleteAttribute('uv');
              g.deleteAttribute('color');
              g.deleteAttribute('tangent');
              g = mergeVertices(g, 1e-4);
              g.computeVertexNormals();
              g.applyMatrix4(mesh.matrixWorld);
              parts.push(g);
            }
          });
          if (parts.length > 0) {
            const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
            if (merged) {
              setCubeGeometry(normalizeGeometry(merged));
              return;
            }
          }
        } catch {
          // fallback below
        }
        setCubeGeometry(normalizeGeometry(new RoundedBoxGeometry(1, 1, 1, 8, 0.12)));
      },
      undefined,
      () => {
        setCubeGeometry(normalizeGeometry(new RoundedBoxGeometry(1, 1, 1, 8, 0.12)));
      }
    );

    function layout() {
      if (disposed) return;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      renderer.setClearColor(isDarkRef.current ? 0x000000 : 0xffffff, 1);

      const bufW = Math.max(1, Math.floor(W * dpr));
      const bufH = Math.max(1, Math.floor(H * dpr));
      rtBack.setSize(bufW, bufH);
      rtFront.setSize(bufW, bufH);

      backMat.uniforms.uResolution.value.set(bufW, bufH);
      frontMat.uniforms.uResolution.value.set(bufW, bufH);

      camera.aspect = W / H;
      camera.updateProjectionMatrix();

      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * 10;
      const visW = visH * camera.aspect;
      const mobile = W < 768 || W / H < 1;

      const sx = mobile ? 0.5 : 0.517;
      const sy = mobile ? 0.45 : 0.488;
      pivot.position.set((sx - 0.5) * visW, (0.5 - sy) * visH, 0);

      const px = Math.min(H * 0.44, W * (mobile ? 0.45 : 0.29));
      pivot.scale.setScalar((px / H) * visH);

      drawHeadlineCanvas(W, H, dpr);
    }

    redrawRef.current = () => {
      const lightVal = isDarkRef.current ? 0.0 : 1.0;
      backMat.uniforms.uLightTheme.value = lightVal;
      frontMat.uniforms.uLightTheme.value = lightVal;
      renderer.setClearColor(isDarkRef.current ? 0x000000 : 0xffffff, 1);
      drawHeadlineCanvas(
        window.innerWidth,
        window.innerHeight,
        Math.min(window.devicePixelRatio || 1, 2)
      );
    };

    const axisY = new THREE.Vector3(0, 1, 0);
    const axisX = new THREE.Vector3(1, 0, 0);
    const qStep = new THREE.Quaternion();

    function rotateWorld(dx: number, dy: number) {
      if (dx !== 0) {
        qStep.setFromAxisAngle(axisY, dx);
        spinner.quaternion.premultiply(qStep);
      }
      if (dy !== 0) {
        qStep.setFromAxisAngle(axisX, dy);
        spinner.quaternion.premultiply(qStep);
      }
    }

    let isDragging = false;
    let activePointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let lastMoveTime = 0;
    let velX = 0;
    let velY = 0;
    let releaseTime = -Infinity;
    let spinTarget = 0;

    spinTriggerRef.current = (dir: number) => {
      velX = 0;
      velY = 0;
      spinTarget += dir * (Math.PI / 2);
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTime = performance.now();
      velX = 0;
      velY = 0;
      spinTarget = 0;
      canvas.classList.add('dragging');
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      const nowMove = performance.now();
      const moveDt = Math.max(4, nowMove - lastMoveTime);
      const dx = (e.clientX - lastX) * 0.008;
      const dy = (e.clientY - lastY) * 0.008;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTime = nowMove;
      rotateWorld(dx, dy);
      const scale = 16.67 / moveDt;
      velX = Math.max(-0.18, Math.min(0.18, dx * scale));
      velY = Math.max(-0.18, Math.min(0.18, dy * scale));
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      isDragging = false;
      activePointerId = null;
      canvas.classList.remove('dragging');
      const nowEnd = performance.now();
      if (nowEnd - lastMoveTime > 80) {
        velX = 0;
        velY = 0;
      }
      releaseTime = nowEnd;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);

    const onFontsDone = () => {
      drawHeadlineCanvas(
        window.innerWidth,
        window.innerHeight,
        Math.min(window.devicePixelRatio || 1, 2)
      );
    };
    document.fonts.addEventListener('loadingdone', onFontsDone);
    window.addEventListener('resize', layout);

    let lastTime = performance.now();
    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const frames = dt * 60;

      if (!isDragging) {
        if (Math.abs(spinTarget) >= 0.0005) {
          const step = spinTarget * Math.min(1, 0.09 * frames);
          rotateWorld(step, 0);
          spinTarget -= step;
          if (Math.abs(spinTarget) < 0.0005) spinTarget = 0;
        } else {
          if (Math.abs(velX) > 1e-5 || Math.abs(velY) > 1e-5) {
            rotateWorld(velX * frames, velY * frames);
            const damp = Math.pow(0.94, frames);
            velX *= damp;
            velY *= damp;
          }
          const sinceRelease = (now - releaseTime) / 1000;
          if (sinceRelease >= 0.6) {
            const blend =
              releaseTime === -Infinity ? 1 : Math.min(1, (sinceRelease - 0.6) / 1.0);
            rotateWorld(0.0035 * frames * blend, 0.0012 * frames * blend);
          }
        }
      }

      renderer.setRenderTarget(rtBack);
      renderer.autoClear = true;
      renderer.render(bgScene, bgCam);

      renderer.setRenderTarget(rtFront);
      renderer.autoClear = true;
      renderer.render(bgScene, bgCam);
      if (cubeMesh) {
        renderer.autoClear = false;
        cubeMesh.material = backMat;
        renderer.render(scene, camera);
      }

      renderer.setRenderTarget(null);
      renderer.autoClear = true;
      renderer.render(bgScene, bgCam);
      if (cubeMesh) {
        renderer.autoClear = false;
        renderer.clearDepth();
        cubeMesh.material = frontMat;
        renderer.render(scene, camera);
      }
      renderer.autoClear = true;
    };

    const fontWait = Promise.all([
      document.fonts.load('800 100px Poppins'),
      document.fonts.ready,
    ]);
    const timeoutWait = new Promise((resolve) => setTimeout(resolve, 2500));

    void Promise.race([fontWait, timeoutWait]).then(() => {
      if (disposed) return;
      layout();
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      document.fonts.removeEventListener('loadingdone', onFontsDone);
      window.removeEventListener('resize', layout);
      rtBack.dispose();
      rtFront.dispose();
      bgTexture.dispose();
      bgQuadGeo.dispose();
      bgMat.dispose();
      backMat.dispose();
      frontMat.dispose();
      if (cubeMesh) cubeMesh.geometry.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    redrawRef.current?.();
  }, [isDark, activeSlide]);

  function changeSlide(nextIdx: number, dir: number) {
    const normalized = ((nextIdx % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length;
    setActiveSlide(normalized);
    spinTriggerRef.current?.(dir);
  }

  const current = HERO_SLIDES[activeSlide];

  return (
    <section className={`gh-hero ${isDark ? '' : 'gh-light'}`} id="hero">
      <canvas
        ref={canvasRef}
        className="gh-canvas"
        aria-label="Rotatable glass cube. Drag to rotate."
      />
      <div className="gh-ui">
        <h1 className="sr-only">{current.sr}</h1>

        <header className="gh-nav">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              onEnterPlatform('dashboard');
            }}
            className="gh-logo"
          >
            <i className="gh-logo-mark" aria-hidden="true" />
            <b>Narmada</b>
            <span>Watch</span>
          </a>

          <div className="gh-nav-right">
            <ul className="gh-nav-links">
              <li>
                <button type="button" onClick={() => onEnterPlatform('dashboard')}>
                  River Health
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onEnterPlatform('hotspots')}>
                  Hotspots
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onEnterPlatform('report')}>
                  Report
                </button>
              </li>
            </ul>

            <button
              type="button"
              onClick={onToggleTheme}
              className="gh-theme-toggle"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={!isDark}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <div className="gh-arrows">
          <button
            type="button"
            className="gh-arrow"
            onClick={() => changeSlide(activeSlide - 1, -1)}
            aria-label="Previous focus slide"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            className="gh-arrow"
            onClick={() => changeSlide(activeSlide + 1, 1)}
            aria-label="Next focus slide"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        <nav className="gh-dots" aria-label="Hero slides">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.sr}
              type="button"
              onClick={() => {
                if (idx !== activeSlide) changeSlide(idx, idx > activeSlide ? 1 : -1);
              }}
              className={`gh-dot ${idx === activeSlide ? 'active' : ''}`}
              aria-label={s.sr}
            />
          ))}
        </nav>

        <p className="gh-tagline">
          {current.taglinePrefix}
          <strong>{current.taglineStrong}</strong>
        </p>

        <div className="gh-cta-row">
          <button
            type="button"
            onClick={() => onEnterPlatform(current.targetTab)}
            className="gh-cta"
          >
            {current.cta}
          </button>
          <span className="gh-cta-line" aria-hidden="true" />
          <span className="gh-count" aria-hidden="true">
            {current.count}
          </span>
        </div>

        <nav className="gh-legal-links" aria-label="Site Policies and Information">
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onEnterPlatform('about');
            }}
          >
            About Us
          </a>
          <a
            href="/privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onEnterPlatform('privacy');
            }}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onEnterPlatform('terms');
            }}
          >
            Terms &amp; Conditions
          </a>
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              onEnterPlatform('contact');
            }}
          >
            Contact Us
          </a>
        </nav>

        <div className={`gh-loader ${modelLoaded ? 'done' : ''}`}>Loading model</div>
      </div>
    </section>
  );
}

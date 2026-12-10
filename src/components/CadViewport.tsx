import { useEffect, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Compass,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraPreset,
  CustomModelState,
  LightPreset,
  MaterialKey,
  PresetModelKey,
  PrintSmoothness,
  ViewMode3D,
} from '../types/studio';
import {
  buildPresetGeometryGroup,
  createBuildPlateMesh,
  createContactShadowTexture,
  createFdmLayerBumpTexture,
  detectSoftwareWebGL,
  disposeObject3D,
  getPolymerPbrProfile,
} from '../utils/threeStudio';

interface CadViewportProps {
  activeModelKey: PresetModelKey;
  customModel: CustomModelState | null;
  partScalePct: number;
  filamentColor: string;
  materialType: MaterialKey;
  printSmoothness: PrintSmoothness;
  viewMode: ViewMode3D;
  lightPreset: LightPreset;
  sectionPct: number;
  showBounds: boolean;
  autoRotate: boolean;
  watertight: boolean;
  cameraRequest: { preset: CameraPreset; seq: number };
  fileName: string;
  hudDimensionsText: string;
  onSetViewMode: (mode: ViewMode3D) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onToggleAutoRotate: () => void;
  onToggleBounds: () => void;
  onCycleLightPreset: () => void;
  onSetSectionPct: (pct: number) => void;
  onResetView: () => void;
}

export function CadViewport({
  activeModelKey,
  customModel,
  partScalePct,
  filamentColor,
  materialType,
  printSmoothness,
  viewMode,
  lightPreset,
  sectionPct,
  showBounds,
  autoRotate,
  watertight,
  cameraRequest,
  fileName,
  hudDimensionsText,
  onSetViewMode,
  onSelectCameraPreset,
  onToggleAutoRotate,
  onToggleBounds,
  onCycleLightPreset,
  onSetSectionPct,
  onResetView,
}: CadViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useFallback2D, setUseFallback2D] = useState(false);

  const propsRef = useRef({
    activeModelKey,
    customModel,
    partScalePct,
    filamentColor,
    materialType,
    printSmoothness,
    viewMode,
    lightPreset,
    sectionPct,
    showBounds,
    autoRotate,
  });
  propsRef.current = {
    activeModelKey,
    customModel,
    partScalePct,
    filamentColor,
    materialType,
    printSmoothness,
    viewMode,
    lightPreset,
    sectionPct,
    showBounds,
    autoRotate,
  };

  const controllerRef = useRef<{
    rebuildMesh: () => void;
    updateMaterialVisuals: () => void;
    updateLighting: () => void;
    updateSectionPlane: () => void;
    updateBoundsHelper: () => void;
    setCameraTarget: (preset: CameraPreset) => void;
    requestRender: () => void;
    resize: () => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const mount = canvasMountRef.current;
    if (!container || !mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseFallback2D(true);
      return;
    }

    const canvas = renderer.domElement;
    canvas.className = 'w-full h-full block cursor-grab active:cursor-grabbing';
    canvas.setAttribute('data-testid', 'cad-webgl-canvas');
    mount.innerHTML = '';
    mount.appendChild(canvas);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 500;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#13151C');
    scene.fog = new THREE.FogExp2('#13151C', 0.015);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    // Calibrated 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x27272a, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(4.5, 7.8, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.52);
    rimLight.position.set(-5, 3.8, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.45);
    fillLight.position.set(-3, 2, 4);
    scene.add(fillLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy?.() || 4;
    const buildPlateGroup = createBuildPlateMesh(maxAnisotropy);
    scene.add(buildPlateGroup);

    // Contact shadow plane directly below part on the build sheet
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.65, 2.65);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex || undefined,
      color: 0x000000,
      transparent: true,
      opacity: shadowTex ? 0.55 : 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const contactShadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadowPlane.position.y = -0.632;
    scene.add(contactShadowPlane);

    const blueprintGrid = new THREE.GridHelper(3.4, 16, 0xc83e2b, 0x3f3f46);
    blueprintGrid.position.y = -0.635;
    blueprintGrid.visible = false;
    scene.add(blueprintGrid);

    // Cross-Section Clipping Plane + Visual Slice Ring
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
    const sliceRingGeo = new THREE.RingGeometry(1.22, 1.28, 64);
    sliceRingGeo.rotateX(-Math.PI / 2);
    const sliceRingMat = new THREE.MeshBasicMaterial({
      color: 0xc83e2b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const sliceRing = new THREE.Mesh(sliceRingGeo, sliceRingMat);
    sliceRing.visible = false;
    scene.add(sliceRing);

    const fdmBumpTex = createFdmLayerBumpTexture();
    if (fdmBumpTex) {
      fdmBumpTex.anisotropy = maxAnisotropy;
    }
    const initPbr = getPolymerPbrProfile(
      propsRef.current.materialType,
      propsRef.current.printSmoothness,
    );

    const primaryMaterial = new THREE.MeshPhysicalMaterial({
      color: propsRef.current.filamentColor,
      roughness: initPbr.roughness,
      metalness: initPbr.metalness,
      clearcoat: initPbr.clearcoat,
      clearcoatRoughness: initPbr.clearcoatRoughness,
      bumpMap: fdmBumpTex,
      bumpScale: initPbr.bumpScale,
      clippingPlanes: [clipPlane],
      clipShadows: true,
      side: THREE.DoubleSide,
    });

    const accentMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xb5291a,
      roughness: Math.max(0.24, initPbr.roughness - 0.1),
      metalness: Math.min(0.25, initPbr.metalness + 0.08),
      clearcoat: Math.min(0.75, initPbr.clearcoat + 0.14),
      clearcoatRoughness: initPbr.clearcoatRoughness,
      bumpMap: fdmBumpTex,
      bumpScale: initPbr.bumpScale * 0.75,
      clippingPlanes: [clipPlane],
      clipShadows: true,
      side: THREE.DoubleSide,
    });

    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: 0xc83e2b,
      wireframe: true,
      clippingPlanes: [clipPlane],
    });

    const blueprintFillMaterial = new THREE.MeshBasicMaterial({
      color: 0xc83e2b,
      transparent: true,
      opacity: 0.25,
      clippingPlanes: [clipPlane],
      side: THREE.DoubleSide,
    });

    const blueprintWireMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      clippingPlanes: [clipPlane],
    });

    const xrayMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      clippingPlanes: [clipPlane],
      side: THREE.DoubleSide,
    });

    const xrayWireMaterial = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
      clippingPlanes: [clipPlane],
    });

    const spherical = { radius: 4.35, theta: 0.68, phi: 1.02 };
    const targetSpherical = { radius: 4.35, theta: 0.68, phi: 1.02 };
    let lookTargetY = -0.18;
    let meshGroup: THREE.Group | null = null;
    let boundsHelper: THREE.BoxHelper | null = null;
    let meshMinY = -0.63;
    let meshMaxY = 0.6;
    let isDragging = false;
    let prevPointer = { x: 0, y: 0 };
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const applyCameraFromSpherical = () => {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = lookTargetY + spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(0, lookTargetY, 0);
    };

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 100);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const dampLambda = isSoftwareGl ? 18 : 9;
        spherical.radius = THREE.MathUtils.damp(spherical.radius, targetSpherical.radius, dampLambda, dt);
        spherical.theta = THREE.MathUtils.damp(spherical.theta, targetSpherical.theta, dampLambda, dt);
        spherical.phi = THREE.MathUtils.damp(spherical.phi, targetSpherical.phi, dampLambda, dt);
        applyCameraFromSpherical();

        const stillMoving =
          Math.abs(spherical.radius - targetSpherical.radius) > 0.004 ||
          Math.abs(spherical.theta - targetSpherical.theta) > 0.004 ||
          Math.abs(spherical.phi - targetSpherical.phi) > 0.004;

        if (!isSoftwareGl && propsRef.current.autoRotate && !isDragging && meshGroup) {
          meshGroup.rotation.y += dt * 0.4;
          if (boundsHelper && boundsHelper.visible) {
            boundsHelper.update();
          }
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || stillMoving || (!isSoftwareGl && propsRef.current.autoRotate)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const updateSectionPlane = () => {
      const pct = propsRef.current.sectionPct;
      if (pct >= 100) {
        clipPlane.constant = 10;
        sliceRing.visible = false;
      } else {
        const span = Math.max(0.2, meshMaxY - meshMinY);
        const cutY = meshMinY + span * (pct / 100);
        clipPlane.constant = cutY;
        sliceRing.position.y = cutY;
        sliceRing.visible = true;
      }
      requestRender();
    };

    const updateBoundsHelper = () => {
      if (boundsHelper) {
        scene.remove(boundsHelper);
        boundsHelper.geometry.dispose();
        (boundsHelper.material as THREE.Material).dispose();
        boundsHelper = null;
      }
      if (propsRef.current.showBounds && meshGroup) {
        boundsHelper = new THREE.BoxHelper(meshGroup, 0xf59e0b);
        scene.add(boundsHelper);
      }
      requestRender();
    };

    const updateLighting = () => {
      const preset = propsRef.current.lightPreset;
      if (preset === 'warm') {
        keyLight.color.setHex(0xffedd5);
        keyLight.intensity = 1.55;
        rimLight.color.setHex(0xfb7185);
        rimLight.intensity = 0.72;
        hemiLight.color.setHex(0xfef3c7);
        hemiLight.intensity = 0.9;
      } else if (preset === 'cool') {
        keyLight.color.setHex(0xe0f2fe);
        keyLight.intensity = 1.48;
        rimLight.color.setHex(0x60a5fa);
        rimLight.intensity = 0.78;
        hemiLight.color.setHex(0xe2e8f0);
        hemiLight.intensity = 1.02;
      } else {
        keyLight.color.setHex(0xfff7ed);
        keyLight.intensity = 1.42;
        rimLight.color.setHex(0xdbeafe);
        rimLight.intensity = 0.52;
        hemiLight.color.setHex(0xf8fafc);
        hemiLight.intensity = 0.92;
      }
      requestRender();
    };

    const updateMaterialVisuals = () => {
      const { filamentColor: hex, materialType: mat, printSmoothness: smooth } = propsRef.current;
      const pbr = getPolymerPbrProfile(mat, smooth);
      primaryMaterial.color.set(hex);
      primaryMaterial.roughness = pbr.roughness;
      primaryMaterial.metalness = pbr.metalness;
      primaryMaterial.clearcoat = pbr.clearcoat;
      primaryMaterial.clearcoatRoughness = pbr.clearcoatRoughness;
      primaryMaterial.bumpScale = pbr.bumpScale;
      primaryMaterial.needsUpdate = true;

      accentMaterial.roughness = Math.max(0.24, pbr.roughness - 0.1);
      accentMaterial.metalness = Math.min(0.25, pbr.metalness + 0.08);
      accentMaterial.clearcoat = Math.min(0.75, pbr.clearcoat + 0.14);
      accentMaterial.clearcoatRoughness = pbr.clearcoatRoughness;
      accentMaterial.bumpScale = pbr.bumpScale * 0.75;
      accentMaterial.needsUpdate = true;
      requestRender();
    };

    const rebuildMesh = () => {
      if (meshGroup) {
        scene.remove(meshGroup);
        disposeObject3D(meshGroup);
        meshGroup = null;
      }

      const { activeModelKey: modelKey, customModel: custom, partScalePct: scalePct, viewMode: mode } =
        propsRef.current;
      const isBlueprint = mode === 'blueprint';
      const isXray = mode === 'xray';

      const bgHex = isBlueprint ? '#0F1118' : isXray ? '#0A1221' : '#13151C';
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.015);
      buildPlateGroup.visible = !isBlueprint;
      contactShadowPlane.visible = !isBlueprint && !isXray;
      blueprintGrid.visible = isBlueprint;

      const activePrimary =
        mode === 'wireframe'
          ? wireframeMaterial
          : isBlueprint
            ? blueprintFillMaterial
            : isXray
              ? xrayMaterial
              : primaryMaterial;
      const activeAccent =
        mode === 'wireframe'
          ? wireframeMaterial
          : isBlueprint
            ? blueprintFillMaterial
            : isXray
              ? xrayMaterial
              : accentMaterial;
      const wireOverlay = isBlueprint
        ? blueprintWireMaterial
        : isXray
          ? xrayWireMaterial
          : null;

      if (custom) {
        const group = new THREE.Group();
        let geo: THREE.BufferGeometry;
        if (custom.positions && custom.positions.length >= 9) {
          geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(custom.positions, 3));
          geo.computeVertexNormals();
          geo.rotateX(-Math.PI / 2);
        } else {
          geo = new THREE.BoxGeometry(
            custom.rawDimensions.x,
            custom.rawDimensions.z,
            custom.rawDimensions.y,
          );
        }

        geo.computeBoundingBox();
        const box = geo.boundingBox!;
        const center = new THREE.Vector3();
        box.getCenter(center);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const visualScale =
          (2.15 * Math.max(0.45, Math.min(1.5, scalePct / 100))) / maxDim;

        geo.translate(-center.x, -box.min.y, -center.z);
        const mesh = new THREE.Mesh(geo, activePrimary);
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        mesh.scale.set(visualScale, visualScale, visualScale);
        group.add(mesh);

        if (wireOverlay) {
          const overlay = new THREE.Mesh(geo, wireOverlay);
          overlay.scale.set(visualScale, visualScale, visualScale);
          group.add(overlay);
        }

        group.position.y = -0.63;
        meshGroup = group;
      } else {
        const group = buildPresetGeometryGroup(
          modelKey,
          activePrimary,
          activeAccent,
          wireOverlay,
        );
        const presetScale = Math.max(0.45, Math.min(1.5, scalePct / 100));
        group.scale.set(presetScale, presetScale, presetScale);
        group.position.y = -0.63;
        meshGroup = group;
      }

      scene.add(meshGroup);
      const worldBox = new THREE.Box3().setFromObject(meshGroup);
      meshMinY = worldBox.min.y;
      meshMaxY = worldBox.max.y;

      const worldCenter = new THREE.Vector3();
      worldBox.getCenter(worldCenter);
      lookTargetY = Math.max(-0.35, Math.min(0.1, worldCenter.y * 0.68));

      const boxSize = new THREE.Vector3();
      worldBox.getSize(boxSize);
      const shadowScale = Math.max(0.85, Math.min(1.45, Math.max(boxSize.x, boxSize.z) / 2.0));
      contactShadowPlane.scale.set(shadowScale, 1, shadowScale);

      updateSectionPlane();
      updateBoundsHelper();
      requestRender();
    };

    const setCameraTarget = (preset: CameraPreset) => {
      if (preset === 'top') {
        targetSpherical.radius = 4.35;
        targetSpherical.theta = 0;
        targetSpherical.phi = 0.14;
      } else if (preset === 'front') {
        targetSpherical.radius = 4.25;
        targetSpherical.theta = 0;
        targetSpherical.phi = 1.44;
      } else if (preset === 'side') {
        targetSpherical.radius = 4.25;
        targetSpherical.theta = Math.PI / 2;
        targetSpherical.phi = 1.38;
      } else {
        targetSpherical.radius = 4.35;
        targetSpherical.theta = 0.68;
        targetSpherical.phi = 1.02;
        if (meshGroup) meshGroup.rotation.y = 0;
      }
      requestRender();
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        requestRender();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevPointer = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPointer.x;
      const dy = e.clientY - prevPointer.y;
      prevPointer = { x: e.clientX, y: e.clientY };
      targetSpherical.theta -= dx * 0.008;
      targetSpherical.phi = Math.max(
        0.14,
        Math.min(Math.PI * 0.49, targetSpherical.phi - dy * 0.008),
      );
      spherical.theta = targetSpherical.theta;
      spherical.phi = targetSpherical.phi;
      requestRender();
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetSpherical.radius = Math.max(
        2.1,
        Math.min(8.2, targetSpherical.radius + e.deltaY * 0.003),
      );
      requestRender();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseFallback2D(true);
    };
    const onContextRestored = () => {
      setUseFallback2D(false);
      requestRender();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    resizeObserver?.observe(container);

    controllerRef.current = {
      rebuildMesh,
      updateMaterialVisuals,
      updateLighting,
      updateSectionPlane,
      updateBoundsHelper,
      setCameraTarget,
      requestRender,
      resize: handleResize,
    };

    applyCameraFromSpherical();
    updateLighting();
    rebuildMesh();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();

      if (boundsHelper) {
        scene.remove(boundsHelper);
        boundsHelper.geometry.dispose();
        (boundsHelper.material as THREE.Material).dispose();
      }
      disposeObject3D(meshGroup);
      disposeObject3D(buildPlateGroup);
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex?.dispose();
      sliceRingGeo.dispose();
      sliceRingMat.dispose();
      fdmBumpTex?.dispose();
      primaryMaterial.dispose();
      accentMaterial.dispose();
      wireframeMaterial.dispose();
      blueprintFillMaterial.dispose();
      blueprintWireMaterial.dispose();
      xrayMaterial.dispose();
      xrayWireMaterial.dispose();
      envTex.dispose();
      renderer.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.rebuildMesh();
  }, [activeModelKey, customModel, partScalePct, viewMode]);

  useEffect(() => {
    controllerRef.current?.updateMaterialVisuals();
  }, [filamentColor, materialType, printSmoothness]);

  useEffect(() => {
    controllerRef.current?.updateLighting();
  }, [lightPreset]);

  useEffect(() => {
    controllerRef.current?.updateSectionPlane();
  }, [sectionPct]);

  useEffect(() => {
    controllerRef.current?.updateBoundsHelper();
  }, [showBounds]);

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [autoRotate]);

  useEffect(() => {
    if (cameraRequest.seq > 0) {
      controllerRef.current?.setCameraTarget(cameraRequest.preset);
    }
  }, [cameraRequest]);

  useEffect(() => {
    if (!useFallback2D) return;
    const canvas = fallbackCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    canvas.width = container.clientWidth || 600;
    canvas.height = container.clientHeight || 500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = viewMode === 'blueprint' ? '#0F1118' : viewMode === 'xray' ? '#0A1221' : '#13151C';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2 + 28;
    ctx.strokeStyle = viewMode === 'blueprint' ? 'rgba(200,62,43,0.4)' : '#2E2E34';
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 26 - 90, cy + i * 13 + 45);
      ctx.lineTo(cx + i * 26 + 90, cy + i * 13 - 45);
      ctx.stroke();
    }

    const scale = Math.max(0.55, Math.min(1.4, partScalePct / 100));
    const bw = 90 * scale;
    const bd = 50 * scale;
    const bh = 44 * scale * (sectionPct / 100);

    ctx.fillStyle =
      viewMode === 'wireframe'
        ? 'rgba(200, 62, 43, 0.14)'
        : viewMode === 'xray'
          ? 'rgba(56, 189, 248, 0.28)'
          : filamentColor === '#18181B'
            ? '#3F3F46'
            : filamentColor;
    ctx.strokeStyle = viewMode === 'xray' ? '#38BDF8' : '#C83E2B';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(cx, cy - bh - bd);
    ctx.lineTo(cx + bw, cy - bh);
    ctx.lineTo(cx, cy - bh + bd);
    ctx.lineTo(cx - bw, cy - bh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }, [useFallback2D, viewMode, partScalePct, filamentColor, sectionPct, activeModelKey, customModel]);

  const lightLabel = lightPreset === 'studio' ? 'Studio' : lightPreset === 'warm' ? 'Warm' : 'Cool';

  return (
    <div
      ref={containerRef}
      data-testid="cad-viewport-container"
      className="cad-stage-bg relative w-full h-[500px] sm:h-[540px] lg:h-auto lg:flex-1 lg:min-h-[620px] overflow-hidden select-none"
    >
      {/* Top Floating Meshy-Style HUD Bar (solid dark rgba, no backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 right-3 sm:top-3.5 sm:left-3.5 sm:right-3.5 z-10 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        {/* Top-Left Model Badge */}
        <div className="meshy-hud-pill pointer-events-auto rounded-2xl px-3 py-2 sm:px-3.5 sm:py-2.5 max-w-[210px] sm:max-w-[300px]">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <p className="text-[11px] sm:text-sm font-semibold text-white truncate">{fileName}</p>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                watertight ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              <span>{watertight ? 'Watertight' : 'Check'}</span>
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-[#9CA3AF] tabular-nums mt-0.5 truncate">
            {hudDimensionsText}
          </p>
        </div>

        {/* Top-Center/Right Shader Mode Switcher */}
        <div
          role="group"
          aria-label="3D shading mode"
          className="meshy-hud-pill pointer-events-auto inline-flex rounded-xl p-1 gap-0.5 mr-10 sm:mr-0"
        >
          {(
            [
              ['solid', 'Solid'],
              ['wireframe', 'Wireframe'],
              ['blueprint', 'Blueprint'],
              ['xray', 'X-Ray'],
            ] as [ViewMode3D, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetViewMode(mode)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 min-h-[30px] sm:min-h-[32px] rounded-lg text-[11px] sm:text-xs whitespace-nowrap transition-colors ${
                viewMode === mode
                  ? mode === 'blueprint'
                    ? 'font-semibold bg-[#C83E2B] text-white'
                    : mode === 'xray'
                      ? 'font-semibold bg-[#0284C7] text-white'
                      : 'font-semibold bg-white text-[#111111]'
                  : 'font-medium text-[#A1A1AA] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Right-Edge Floating Meshy Vertical Tool Dock */}
      <div
        aria-label="Viewport tools"
        className="meshy-hud-pill absolute right-2.5 sm:right-3.5 top-[58%] sm:top-1/2 -translate-y-1/2 z-10 rounded-2xl p-1 sm:p-1.5 flex flex-col items-center gap-0.5 sm:gap-1"
      >
        {(
          [
            ['iso', 'Iso', 'Isometric camera view'],
            ['top', 'Top', 'Top camera view'],
            ['front', 'Front', 'Front camera view'],
            ['side', 'Side', 'Side camera view'],
          ] as [CameraPreset, string, string][]
        ).map(([preset, shortLabel, title]) => (
          <button
            key={preset}
            type="button"
            title={title}
            aria-label={title}
            onClick={() => onSelectCameraPreset(preset)}
            className="meshy-dock-btn w-9 sm:w-11 py-1 sm:py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-[#D4D4D8] hover:text-white hover:bg-white/10"
          >
            <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span>{shortLabel}</span>
          </button>
        ))}

        <div className="w-6 sm:w-7 h-px bg-white/10 my-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={onToggleBounds}
          aria-pressed={showBounds}
          aria-label="Toggle bounding box"
          title="Bounding box"
          className={`meshy-dock-btn w-9 sm:w-11 py-1 sm:py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold ${
            showBounds
              ? 'bg-[#F59E0B]/20 text-[#FBBF24]'
              : 'text-[#D4D4D8] hover:text-white hover:bg-white/10'
          }`}
        >
          <Box className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          <span>Bounds</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
          aria-label="Toggle auto rotate"
          title="Auto rotate"
          className={`meshy-dock-btn w-9 sm:w-11 py-1 sm:py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold ${
            autoRotate
              ? 'bg-white text-[#111111]'
              : 'text-[#D4D4D8] hover:text-white hover:bg-white/10'
          }`}
        >
          <RotateCw className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          <span>Spin</span>
        </button>

        <button
          type="button"
          onClick={onCycleLightPreset}
          aria-label={`Cycle studio lighting (${lightLabel})`}
          title={`Light: ${lightLabel}`}
          className="meshy-dock-btn w-9 sm:w-11 py-1 sm:py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-[#D4D4D8] hover:text-white hover:bg-white/10"
        >
          <Sun className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          <span>{lightLabel}</span>
        </button>

        <button
          type="button"
          onClick={onResetView}
          aria-label="Reset camera and slice"
          title="Reset viewport"
          className="meshy-dock-btn w-9 sm:w-11 py-1 sm:py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-[#D4D4D8] hover:text-white hover:bg-white/10"
        >
          <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* WebGL / Fallback Canvas Mount */}
      {!useFallback2D ? (
        <div ref={canvasMountRef} className="w-full h-full" />
      ) : (
        <canvas ref={fallbackCanvasRef} className="w-full h-full block" />
      )}

      {/* Bottom-Center Floating Z-Section Scrubber Pill */}
      <div className="meshy-hud-pill absolute bottom-3 left-3 right-14 sm:bottom-3.5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-10 rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3 text-xs text-[#E4E4E7]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white whitespace-nowrap">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#C83E2B]" aria-hidden="true" />
          <span>Z-Section</span>
        </span>
        <input
          type="range"
          min={15}
          max={100}
          step={5}
          value={sectionPct}
          onChange={(e) => onSetSectionPct(Number(e.target.value))}
          aria-label="Cross-section Z slice height"
          className="w-24 sm:w-32 cursor-pointer"
        />
        <span className="font-semibold tabular-nums text-white w-9 text-right">
          {sectionPct}%
        </span>
        <span className="hidden md:inline text-[11px] text-[#9CA3AF] border-l border-white/15 pl-3 whitespace-nowrap">
          Drag to orbit · Scroll to zoom
        </span>
      </div>
    </div>
  );
}

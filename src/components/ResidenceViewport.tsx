import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Filter,
  Footprints,
  Layers,
  LogOut,
  Pause,
  Play,
  Sparkles,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CAMERA_VIEWS,
  CUTAWAY_VIEWS,
  CameraViewPreset,
  RoomSpec,
  formatLxB,
} from '../data/geometry_rev_g';
import {
  SEASON_PRESETS,
  SeasonId,
  computeDailySunPath,
  computeSolarState,
  getCompassDirectionLabel,
  getFriendlySunHeightLabel,
} from '../engine/solarSimulation';
import {
  DEFAULT_FILTERED_STATE,
  DEFAULT_UNFILTERED_STATE,
  DIRECT_ROOM_JUMPS,
  FloorKey,
  WALKTHROUGH_FLOORS,
  WalkthroughFilterState,
  WalkthroughZoneFocus,
  ZONE_FOCUS_OPTIONS,
  findRoomAtPoint,
  findWalkthroughStopForRoom,
  sampleWalkthroughPose,
} from '../engine/walkthroughPaths';
import { CutawayMode, buildResidenceScene, ResidenceSceneHandles } from '../three/buildResidence';
import { CAR_OPTIONS, CarOption } from '../three/furniture';
import { createResidenceMaterials } from '../three/materials';
import { downloadDataUrlAsBlob, triggerBlobDownload } from '../utils/download';

export interface DossierRenderBundle {
  nwExterior: string;
  northFront: string;
  westLane: string;
  aerialCorner: string;
  rearSe: string;
  terraceInterior: string;
  isoGf: string;
  isoFf: string;
  isoTf: string;
}

export interface ViewportExportHandle {
  exportViewPng: (view: CameraViewPreset, width: number, height: number) => Promise<void>;
  exportCutawayPng: (view: (typeof CUTAWAY_VIEWS)[number], width: number, height: number) => Promise<void>;
  exportAllViews: (width: number, height: number) => Promise<void>;
  exportGlbModel: () => Promise<void>;
  captureDossierRenders: () => Promise<DossierRenderBundle | null>;
  getCameraPreset: () => string;
}

interface ResidenceViewportProps {
  activeViewId: string;
  onSelectView: (viewId: string) => void;
  solarMinutes: number;
  solarSeason: SeasonId;
  onChangeSolarMinutes: (minutes: number) => void;
  onChangeSolarSeason: (season: SeasonId) => void;
  carOption: CarOption;
  onChangeCarOption: (car: CarOption) => void;
  onExportStatus?: (msg: string | null) => void;
}

function lensMmToVerticalFov(lensMm: number): number {
  const sensorHeightMm = 24;
  return THREE.MathUtils.radToDeg(2 * Math.atan(sensorHeightMm / (2 * lensMm)));
}

function specToThreeVec(v: [number, number, number]): THREE.Vector3 {
  return new THREE.Vector3(v[0], v[2], v[1]);
}

const FRIENDLY_VIEW_TITLES: Record<string, string> = {
  view_1: 'Front-Side Street Corner View',
  view_2: 'North Front Street View',
  view_3: 'West Side Lane View',
  view_4: 'Aerial Roof & Corner View',
  view_5: 'Back Corner View',
  view_6: 'Roof Terrace Seating View',
  iso_gf: 'Ground Floor 3D Cutout',
  iso_ff: 'First Floor 3D Cutout',
  iso_tf: 'Terrace Floor 3D Cutout',
};

const FRIENDLY_VIEW_SHORT: Record<string, string> = {
  view_1: '1 · NW Corner',
  view_2: '2 · Front Road',
  view_3: '3 · Side Lane',
  view_4: '4 · Top View',
  view_5: '5 · Back Side',
  view_6: '6 · Terrace',
  iso_gf: 'Ground Cutout',
  iso_ff: 'First Cutout',
  iso_tf: 'Terrace Cutout',
};

const FRIENDLY_ROOM_NAMES: Record<string, string> = {
  g_stair: 'Staircase Shaft',
  g_sland: 'Staircase Bottom Landing',
  g_car: 'Car Parking Porch',
  g_bike: 'Scooter & Bike Bay',
  g_bath1: 'Attached Bathroom 1',
  g_entry: 'Main Front Entrance',
  g_mandir: 'Pooja / Mandir Corner',
  g_liv: 'Living & Dining Hall',
  g_bed1: 'Bedroom 1 (Queen Bed)',
  g_pass: 'Bedroom Hallway',
  g_master: 'Master Bedroom (King Bed)',
  g_bath2: 'Common Bathroom',
  g_ots: 'Open Washing & Air Shaft',
  g_kit: 'Kitchen',
  f_stair: 'Staircase Shaft',
  f_land: 'Upstairs Stair Landing',
  f_nbal: 'North Front Balcony',
  f_ac: 'AC & Utility Corner',
  f_guest: 'Guest Bedroom (King Bed)',
  f_gbath: 'Guest Bathroom',
  f_tea: 'Tea Counter & Wardrobe',
  f_tentry: '1BHK Apartment Entrance',
  f_store: 'Owner Store Room',
  f_wbal: 'West Side Balcony',
  f_tliv: '1BHK Living & Dining',
  f_throat: 'Kitchen Entrance',
  f_bed: '1BHK Bedroom (King Bed)',
  f_bath: '1BHK Bathroom',
  f_ots: 'Open Washing & Air Shaft',
  f_kit: '1BHK Kitchen',
  t_mumty: 'Stair Mumty & Water Tanks',
  t_mland: 'Mumty Upper Landing',
  t_entry: 'Terrace Doorway',
  t_open: 'Open Roof Terrace',
  t_west: 'West Terrace Sit-Out',
  t_studio: 'Terrace Studio Room (Queen Bed)',
  t_bath: 'Terrace Bathroom',
  t_ots: 'Air Shaft Glass Cover',
  t_bar: 'Outdoor Kitchen & Bar',
};

function friendlyRoomTitle(room: RoomSpec): string {
  return FRIENDLY_ROOM_NAMES[room.id] ?? room.name;
}

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

export const ResidenceViewport = forwardRef<ViewportExportHandle, ResidenceViewportProps>(
  function ResidenceViewport(
    {
      activeViewId,
      onSelectView,
      solarMinutes,
      solarSeason,
      onChangeSolarMinutes,
      onChangeSolarSeason,
      carOption,
      onChangeCarOption,
      onExportStatus,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [dockCollapsed, setDockCollapsed] = useState(false);
    const [dockTab, setDockTab] = useState<'scene' | 'solar' | 'walk'>('scene');
    const [showSunPath, setShowSunPath] = useState(false);
    const [isPlayingSun, setIsPlayingSun] = useState(false);
    const [exploded, setExploded] = useState(0);
    const [visibleFloors, setVisibleFloors] = useState({ gf: true, ff: true, tf: true, roof: true });
    const [showTodoCols, setShowTodoCols] = useState(false);
    const [showContext, setShowContext] = useState(true);
    const [selectedRoom, setSelectedRoom] = useState<{ room: RoomSpec; floorLabel: string } | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Floor-wise Walkthrough state
    const [walkFloor, setWalkFloor] = useState<FloorKey>('gf');
    const [walkPlaying, setWalkPlaying] = useState(false);
    const [walkProgress, setWalkProgress] = useState(0);
    const [walkZoomPct, setWalkZoomPct] = useState(100);
    const [walkFilters, setWalkFilters] = useState<WalkthroughFilterState>(DEFAULT_UNFILTERED_STATE);
    const [walkHud, setWalkHud] = useState<{
      room: RoomSpec | null;
      waypointLabel: string;
      waypointIndex: number;
    }>({
      room: null,
      waypointLabel: WALKTHROUGH_FLOORS.gf.waypoints[0].label,
      waypointIndex: 0,
    });

    const walkRef = useRef<{
      active: boolean;
      floor: FloorKey;
      autoTour: boolean;
      progress: number;
      yaw: number;
      pitch: number;
      targetYaw: number;
      targetPitch: number;
      fov: number;
      targetFov: number;
      hoverActive: boolean;
      hoverEdgeX: number;
      pos: THREE.Vector3;
      keys: Set<string>;
      lastRoomId: string | null;
      lastWaypointIdx: number;
      lastProgressEmit: number;
      lastZoomEmit: number;
    }>({
      active: false,
      floor: 'gf',
      autoTour: false,
      progress: 0,
      yaw: 0,
      pitch: 0,
      targetYaw: 0,
      targetPitch: 0,
      fov: 62,
      targetFov: 62,
      hoverActive: false,
      hoverEdgeX: 0,
      pos: new THREE.Vector3(12.5, 5.2, -8.5),
      keys: new Set<string>(),
      lastRoomId: null,
      lastWaypointIdx: -1,
      lastProgressEmit: 0,
      lastZoomEmit: 100,
    });

    const walkUiCallbacksRef = useRef({
      onProgress: (p: number) => setWalkProgress(p),
      onAutoTourStop: () => setWalkPlaying(false),
      onZoomChange: (pct: number) => setWalkZoomPct(pct),
      onHudChange: (room: RoomSpec | null, waypointLabel: string, waypointIndex: number) =>
        setWalkHud({ room, waypointLabel, waypointIndex }),
    });
    const walkFiltersRef = useRef<WalkthroughFilterState>(walkFilters);
    walkFiltersRef.current = walkFilters;

    const solarControlRef = useRef({
      minutes: solarMinutes,
      season: solarSeason,
      playing: false,
      onMinutes: onChangeSolarMinutes,
    });
    solarControlRef.current.minutes = solarMinutes;
    solarControlRef.current.season = solarSeason;
    solarControlRef.current.playing = isPlayingSun;
    solarControlRef.current.onMinutes = onChangeSolarMinutes;

    const threeRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      handles: ResidenceSceneHandles;
      sunKey: THREE.DirectionalLight;
      fillNE: THREE.DirectionalLight;
      hemi: THREE.HemisphereLight;
      interiorLamp: THREE.PointLight;
      sunOverlayGroup: THREE.Group;
      sunArcGroup: THREE.Group;
      sunOrbGroup: THREE.Group;
      sunRayLine: THREE.Line;
      rebuildSunArc: (season: SeasonId) => void;
      requestRender: () => void;
      isSoftwareGl: boolean;
      targetExploded: number;
      currentExploded: number;
      transitionActive: boolean;
      targetPos: THREE.Vector3;
      targetLook: THREE.Vector3;
      targetFov: number;
      currentCutaway: CutawayMode;
    } | null>(null);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#D8EAF8');
      scene.fog = new THREE.FogExp2('#D8EAF8', 0.0022);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();

      const initialView = CAMERA_VIEWS.find((v) => v.id === activeViewId) ?? CAMERA_VIEWS[0];
      const camera = new THREE.PerspectiveCamera(
        lensMmToVerticalFov(initialView.lensMm),
        container.clientWidth / Math.max(1, container.clientHeight),
        0.5,
        800,
      );
      camera.position.copy(specToThreeVec(initialView.specPosition));
      camera.layers.enable(1);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(specToThreeVec(initialView.specTarget));
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.minDistance = 8;
      controls.maxDistance = 260;
      controls.update();

      const sunKey = new THREE.DirectionalLight('#FFF5E4', 2.4);
      sunKey.position.set(55, 78, 34);
      sunKey.castShadow = !isSoftwareGl;
      sunKey.shadow.mapSize.set(2048, 2048);
      sunKey.shadow.camera.near = 10;
      sunKey.shadow.camera.far = 220;
      sunKey.shadow.camera.left = -48;
      sunKey.shadow.camera.right = 48;
      sunKey.shadow.camera.top = 48;
      sunKey.shadow.camera.bottom = -48;
      sunKey.shadow.bias = -0.0005;
      sunKey.shadow.normalBias = 0.025;
      sunKey.target.position.set(12.5, 14, 20);
      scene.add(sunKey, sunKey.target);

      const fillNE = new THREE.DirectionalLight('#E0F2FE', 0.96);
      fillNE.position.set(45, 38, -55);
      fillNE.target.position.set(12.5, 12, 20);
      scene.add(fillNE, fillNE.target);

      const hemi = new THREE.HemisphereLight('#BAE6FD', '#C7BBAE', 0.65);
      scene.add(hemi);

      const interiorLamp = new THREE.PointLight('#FFF7ED', 0, 34, 1.2);
      scene.add(interiorLamp);

      // 3D Sun-Path Sky Arc Overlay
      const sunOverlayGroup = new THREE.Group();
      sunOverlayGroup.name = 'SOLAR_SUN_PATH';
      sunOverlayGroup.visible = false;

      const compassCenter = new THREE.Vector3(12.5, 0.3, 20);
      const compassRingGeo = new THREE.RingGeometry(55.4, 56.1, 96);
      compassRingGeo.rotateX(-Math.PI / 2);
      const compassRingMat = new THREE.MeshBasicMaterial({
        color: '#64748B',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      });
      const compassRing = new THREE.Mesh(compassRingGeo, compassRingMat);
      compassRing.position.copy(compassCenter);
      sunOverlayGroup.add(compassRing);

      const cardinalDirs: [number, number, string][] = [
        [0, -1, '#DC2626'],
        [1, 0, '#475569'],
        [0, 1, '#475569'],
        [-1, 0, '#475569'],
      ];
      cardinalDirs.forEach(([cx, cz, hex]) => {
        const tickGeo = new THREE.BoxGeometry(cx === 0 ? 1.0 : 4.0, 0.4, cz === 0 ? 1.0 : 4.0);
        const tickMat = new THREE.MeshBasicMaterial({ color: hex });
        const tick = new THREE.Mesh(tickGeo, tickMat);
        tick.position.set(12.5 + cx * 56, 0.4, 20 + cz * 56);
        sunOverlayGroup.add(tick);
      });

      const sunArcGroup = new THREE.Group();
      sunOverlayGroup.add(sunArcGroup);

      const sunArcMat = new THREE.LineBasicMaterial({
        color: '#D97706',
        transparent: true,
        opacity: 0.9,
      });
      const hourDotMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
      const hourDotGeo = new THREE.SphereGeometry(0.65, 10, 10);

      const rebuildSunArc = (season: SeasonId) => {
        while (sunArcGroup.children.length > 0) {
          const child = sunArcGroup.children[0];
          sunArcGroup.remove(child);
          if (child instanceof THREE.Line) child.geometry.dispose();
        }
        const samples = computeDailySunPath(season, [12.5, 2.5, 20], 56);
        if (samples.length >= 2) {
          const pts = samples.map((s) => new THREE.Vector3(...s.pointThree));
          const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const arcLine = new THREE.Line(arcGeo, sunArcMat);
          sunArcGroup.add(arcLine);
          samples
            .filter((s) => s.isHourMarker)
            .forEach((s) => {
              const dot = new THREE.Mesh(hourDotGeo, hourDotMat);
              dot.position.set(...s.pointThree);
              sunArcGroup.add(dot);
            });
        }
      };
      rebuildSunArc(solarSeason);

      const sunOrbGroup = new THREE.Group();
      const sunCoreMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 20, 16),
        new THREE.MeshBasicMaterial({ color: '#FACC15', toneMapped: false }),
      );
      const sunHaloMesh = new THREE.Mesh(
        new THREE.SphereGeometry(3.4, 16, 12),
        new THREE.MeshBasicMaterial({
          color: '#FEF08A',
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      sunOrbGroup.add(sunCoreMesh, sunHaloMesh);
      sunOverlayGroup.add(sunOrbGroup);

      const rayPositions = new Float32Array([12.5, 14, 20, 55, 45, 34]);
      const sunRayGeo = new THREE.BufferGeometry();
      sunRayGeo.setAttribute('position', new THREE.BufferAttribute(rayPositions, 3));
      const sunRayLine = new THREE.Line(
        sunRayGeo,
        new THREE.LineBasicMaterial({
          color: '#F59E0B',
          transparent: true,
          opacity: 0.65,
        }),
      );
      sunOverlayGroup.add(sunRayLine);
      scene.add(sunOverlayGroup);

      const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const mats = createResidenceMaterials(maxAniso);
      const handles = buildResidenceScene(mats);
      handles.setCarOption(carOption);
      scene.add(handles.root);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const state = {
        renderer,
        scene,
        camera,
        controls,
        handles,
        sunKey,
        fillNE,
        hemi,
        interiorLamp,
        sunOverlayGroup,
        sunArcGroup,
        sunOrbGroup,
        sunRayLine,
        rebuildSunArc,
        requestRender: () => {},
        isSoftwareGl,
        targetExploded: 0,
        currentExploded: 0,
        transitionActive: false,
        targetPos: camera.position.clone(),
        targetLook: controls.target.clone(),
        targetFov: camera.fov,
        currentCutaway: 'none' as CutawayMode,
      };
      threeRef.current = state;

      function requestRender() {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          renderDirty = false;
          const dt = Math.min(clock.getDelta(), 0.1);
          let needsAnotherFrame = false;

          if (solarControlRef.current.playing) {
            const probe = computeSolarState(720, solarControlRef.current.season);
            const minM = Math.max(330, probe.sunriseMin - 10);
            const maxM = Math.min(1140, probe.sunsetMin + 10);
            let nextMin = solarControlRef.current.minutes + Math.max(1.2, dt * 48);
            if (nextMin > maxM) nextMin = minM;
            solarControlRef.current.minutes = nextMin;
            solarControlRef.current.onMinutes(Math.round(nextMin));
            needsAnotherFrame = true;
          }

          if (Math.abs(state.currentExploded - state.targetExploded) > 0.001) {
            state.currentExploded = THREE.MathUtils.damp(state.currentExploded, state.targetExploded, 8, dt);
            handles.setExplodedFactor(state.currentExploded);
            needsAnotherFrame = true;
          } else if (state.currentExploded !== state.targetExploded) {
            state.currentExploded = state.targetExploded;
            handles.setExplodedFactor(state.currentExploded);
          }

          const wr = walkRef.current;
          if (wr.active) {
            const cfg = WALKTHROUGH_FLOORS[wr.floor];

            if (wr.autoTour) {
              const step = isSoftwareGl ? Math.max(0.012, dt * 0.065) : dt * 0.06;
              wr.progress += step;
              if (wr.progress >= 1) {
                wr.progress = 0;
              }
              const pose = sampleWalkthroughPose(wr.floor, wr.progress);
              wr.pos.set(pose.threePos[0], pose.threePos[1], pose.threePos[2]);
              wr.yaw = pose.yaw;
              wr.targetYaw = pose.yaw;
              wr.pitch = pose.pitch;
              wr.targetPitch = pose.pitch;
              if (Math.abs(wr.progress - wr.lastProgressEmit) > 0.008 || wr.progress === 0) {
                wr.lastProgressEmit = wr.progress;
                walkUiCallbacksRef.current.onProgress(wr.progress);
              }
              needsAnotherFrame = true;
            } else {
              if (wr.hoverActive && Math.abs(wr.hoverEdgeX) > 0.02) {
                wr.targetYaw -= wr.hoverEdgeX * 0.9 * Math.max(dt, isSoftwareGl ? 0.03 : 0.016);
                needsAnotherFrame = true;
              }

              const lookLambda = isSoftwareGl ? 22 : 16;
              if (
                Math.abs(wr.yaw - wr.targetYaw) > 0.0004 ||
                Math.abs(wr.pitch - wr.targetPitch) > 0.0004
              ) {
                wr.yaw = THREE.MathUtils.damp(wr.yaw, wr.targetYaw, lookLambda, Math.max(dt, 0.016));
                wr.pitch = THREE.MathUtils.damp(wr.pitch, wr.targetPitch, lookLambda, Math.max(dt, 0.016));
                needsAnotherFrame = true;
              } else {
                wr.yaw = wr.targetYaw;
                wr.pitch = wr.targetPitch;
              }

              if (wr.keys.size > 0) {
                const fwd =
                  (wr.keys.has('KeyW') || wr.keys.has('ArrowUp') ? 1 : 0) -
                  (wr.keys.has('KeyS') || wr.keys.has('ArrowDown') ? 1 : 0);
                const strafe =
                  (wr.keys.has('KeyD') || wr.keys.has('ArrowRight') ? 1 : 0) -
                  (wr.keys.has('KeyA') || wr.keys.has('ArrowLeft') ? 1 : 0);
                if (fwd !== 0 || strafe !== 0) {
                  const walkSpeed = 9.0 * Math.max(dt, isSoftwareGl ? 0.04 : 0.016);
                  const sinY = Math.sin(wr.yaw);
                  const cosY = Math.cos(wr.yaw);
                  const dirX = -sinY * fwd + cosY * strafe;
                  const dirZ = -cosY * fwd - sinY * strafe;
                  const len = Math.max(0.0001, Math.hypot(dirX, dirZ));
                  wr.pos.x = THREE.MathUtils.clamp(wr.pos.x + (dirX / len) * walkSpeed, -14, 24.4);
                  wr.pos.z = THREE.MathUtils.clamp(wr.pos.z + (dirZ / len) * walkSpeed, -16, 39.2);

                  let targetEyeY = cfg.fflFt + cfg.eyeHeightFt;
                  if (wr.floor === 'gf' && (wr.pos.z < -0.2 || wr.pos.x < -0.2)) {
                    targetEyeY = cfg.eyeHeightFt;
                  }
                  wr.pos.y = THREE.MathUtils.damp(wr.pos.y, targetEyeY, 14, Math.max(dt, 0.03));
                  needsAnotherFrame = true;
                }
              }
            }

            // Smooth pinch / wheel zoom (camera FOV damping)
            if (Math.abs(camera.fov - wr.targetFov) > 0.03) {
              const fovLambda = isSoftwareGl ? 20 : 12;
              const nextFov = THREE.MathUtils.damp(camera.fov, wr.targetFov, fovLambda, Math.max(dt, 0.016));
              camera.fov = nextFov;
              wr.fov = nextFov;
              camera.updateProjectionMatrix();
              const zoomPct = Math.round((62 / nextFov) * 100);
              if (Math.abs(zoomPct - wr.lastZoomEmit) >= 2) {
                wr.lastZoomEmit = zoomPct;
                walkUiCallbacksRef.current.onZoomChange(zoomPct);
              }
              needsAnotherFrame = true;
            } else if (Math.abs(camera.fov - wr.targetFov) > 0.0001) {
              camera.fov = wr.targetFov;
              wr.fov = wr.targetFov;
              camera.updateProjectionMatrix();
              const zoomPct = Math.round((62 / wr.targetFov) * 100);
              if (zoomPct !== wr.lastZoomEmit) {
                wr.lastZoomEmit = zoomPct;
                walkUiCallbacksRef.current.onZoomChange(zoomPct);
              }
            }

            camera.position.copy(wr.pos);
            camera.rotation.set(wr.pitch, wr.yaw, 0, 'YXZ');

            const enclosed = !walkFiltersRef.current.enabled || !walkFiltersRef.current.openCeiling;
            if (enclosed) {
              interiorLamp.intensity = 1.05;
              interiorLamp.position.set(camera.position.x, camera.position.y + 2.6, camera.position.z);
            } else {
              interiorLamp.intensity = 0;
            }

            const roomNow = findRoomAtPoint(wr.floor, wr.pos.x, wr.pos.z);
            const poseSnap = sampleWalkthroughPose(wr.floor, wr.progress);
            const nextRoomId = roomNow ? roomNow.id : null;
            if (
              nextRoomId !== wr.lastRoomId ||
              poseSnap.nearestWaypointIndex !== wr.lastWaypointIdx
            ) {
              wr.lastRoomId = nextRoomId;
              wr.lastWaypointIdx = poseSnap.nearestWaypointIndex;
              walkUiCallbacksRef.current.onHudChange(
                roomNow,
                poseSnap.nearestWaypoint.label,
                poseSnap.nearestWaypointIndex,
              );
            }
          } else {
            interiorLamp.intensity = 0;
            if (state.transitionActive) {
              const lambda = isSoftwareGl ? 18 : 7;
              camera.position.x = THREE.MathUtils.damp(camera.position.x, state.targetPos.x, lambda, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, state.targetPos.y, lambda, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, state.targetPos.z, lambda, dt);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, state.targetLook.x, lambda, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, state.targetLook.y, lambda, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, state.targetLook.z, lambda, dt);
              camera.fov = THREE.MathUtils.damp(camera.fov, state.targetFov, lambda, dt);
              camera.updateProjectionMatrix();

              const posDist = camera.position.distanceTo(state.targetPos);
              const lookDist = controls.target.distanceTo(state.targetLook);
              if (posDist < 0.05 && lookDist < 0.05 && Math.abs(camera.fov - state.targetFov) < 0.05) {
                camera.position.copy(state.targetPos);
                controls.target.copy(state.targetLook);
                camera.fov = state.targetFov;
                camera.updateProjectionMatrix();
                state.transitionActive = false;
              } else {
                needsAnotherFrame = true;
              }
            }
            controls.update();
          }

          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || needsAnotherFrame) {
              requestRender();
            }
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }
      state.requestRender = requestRender;

      const onControlsChange = () => {
        if (!walkRef.current.active) requestRender();
      };
      const onControlsStart = () => {
        state.transitionActive = false;
      };
      controls.addEventListener('change', onControlsChange);
      controls.addEventListener('start', onControlsStart);

      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointerDownPos = new THREE.Vector2();
      const mouseNdc = new THREE.Vector2();
      const activePointers = new Map<number, { x: number; y: number }>();
      let lastPinchDist = 0;
      let wasMultiTouch = false;
      let isLooking = false;
      let lastLookX = 0;
      let lastLookY = 0;
      let lastHoverValid = false;
      let lastHoverX = 0;
      let lastHoverY = 0;

      const onPointerDown = (e: PointerEvent) => {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        pointerDownPos.set(e.clientX, e.clientY);
        if (walkRef.current.active && activePointers.size >= 2) {
          wasMultiTouch = true;
          isLooking = false;
          const pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          return;
        }
        wasMultiTouch = false;
        if (walkRef.current.active && e.button === 0) {
          isLooking = true;
          lastLookX = e.clientX;
          lastLookY = e.clientY;
        }
      };

      const onCanvasPointerMove = (e: PointerEvent) => {
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (!walkRef.current.active) return;

        // 1. Two-finger pinch zoom-in / zoom-out on touchscreens
        if (activePointers.size >= 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDist > 1) {
            const delta = dist - lastPinchDist;
            walkRef.current.targetFov = THREE.MathUtils.clamp(
              walkRef.current.targetFov - delta * 0.24,
              22,
              85,
            );
            requestRender();
          }
          lastPinchDist = dist;
          lastHoverValid = false;
          return;
        }

        // 2. Active mouse-drag or single-finger touch drag look-around
        if (isLooking) {
          const dx = e.clientX - lastLookX;
          const dy = e.clientY - lastLookY;
          lastLookX = e.clientX;
          lastLookY = e.clientY;
          lastHoverX = e.clientX;
          lastHoverY = e.clientY;
          lastHoverValid = true;
          if (walkRef.current.autoTour && Math.hypot(dx, dy) > 2) {
            walkRef.current.autoTour = false;
            walkUiCallbacksRef.current.onAutoTourStop();
          }
          walkRef.current.targetYaw -= dx * 0.0044;
          walkRef.current.targetPitch = THREE.MathUtils.clamp(
            walkRef.current.targetPitch - dy * 0.0034,
            -1.08,
            1.08,
          );
          requestRender();
          return;
        }

        // 3. Mouse hover left-right & up-down look-around on canvas
        if (e.pointerType === 'mouse' && activePointers.size === 0 && !walkRef.current.autoTour) {
          const rect = renderer.domElement.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
          walkRef.current.hoverActive = true;
          walkRef.current.hoverEdgeX =
            nx < 0.08 ? -(0.08 - nx) / 0.08 : nx > 0.92 ? (nx - 0.92) / 0.08 : 0;

          if (!lastHoverValid) {
            lastHoverX = e.clientX;
            lastHoverY = e.clientY;
            lastHoverValid = true;
            requestRender();
            return;
          }
          const dx = e.clientX - lastHoverX;
          const dy = e.clientY - lastHoverY;
          lastHoverX = e.clientX;
          lastHoverY = e.clientY;
          walkRef.current.targetYaw -= dx * 0.0042;
          walkRef.current.targetPitch = THREE.MathUtils.clamp(
            walkRef.current.targetPitch - dy * 0.0032,
            -1.08,
            1.08,
          );
          requestRender();
        }
      };

      const onCanvasPointerLeave = () => {
        lastHoverValid = false;
        walkRef.current.hoverActive = false;
        walkRef.current.hoverEdgeX = 0;
      };

      const onPointerUp = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
          lastPinchDist = 0;
        }
        isLooking = false;
        if (wasMultiTouch) {
          if (activePointers.size === 0) wasMultiTouch = false;
          return;
        }
        const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (moveDist > 5) return;
        const rect = renderer.domElement.getBoundingClientRect();
        mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouseNdc, camera);
        const hits = raycaster.intersectObjects(handles.roomProxies, false);
        if (hits.length > 0) {
          const hit = hits[0].object;
          const room = hit.userData.roomSpec as RoomSpec | undefined;
          const floorLabel = hit.userData.floorLabel as string | undefined;
          if (room && floorLabel) {
            setSelectedRoom({ room, floorLabel });
          }
        } else {
          setSelectedRoom(null);
        }
      };

      const onPointerCancel = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
          lastPinchDist = 0;
          wasMultiTouch = false;
        }
        isLooking = false;
      };

      const onTouchGuard = (e: TouchEvent) => {
        if (walkRef.current.active && e.touches.length >= 2) {
          e.preventDefault();
        }
      };

      const onWheelZoom = (e: WheelEvent) => {
        if (!walkRef.current.active) return;
        e.preventDefault();
        // Trackpad pinch gestures emit wheel events with ctrlKey = true
        const sensitivity = e.ctrlKey ? 0.22 : 0.045;
        walkRef.current.targetFov = THREE.MathUtils.clamp(
          walkRef.current.targetFov + e.deltaY * sensitivity,
          22,
          85,
        );
        requestRender();
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (!walkRef.current.active) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        if (
          e.code === 'KeyW' ||
          e.code === 'KeyA' ||
          e.code === 'KeyS' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight'
        ) {
          e.preventDefault();
          if (walkRef.current.autoTour) {
            walkRef.current.autoTour = false;
            walkUiCallbacksRef.current.onAutoTourStop();
          }
          walkRef.current.keys.add(e.code);
          requestRender();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        walkRef.current.keys.delete(e.code);
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onCanvasPointerMove);
      renderer.domElement.addEventListener('pointerleave', onCanvasPointerLeave);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerCancel);
      renderer.domElement.addEventListener('touchstart', onTouchGuard, { passive: false });
      renderer.domElement.addEventListener('touchmove', onTouchGuard, { passive: false });
      renderer.domElement.addEventListener('wheel', onWheelZoom, { passive: false });
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      requestRender();

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('change', onControlsChange);
        controls.removeEventListener('start', onControlsStart);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onCanvasPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onCanvasPointerLeave);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
        renderer.domElement.removeEventListener('touchstart', onTouchGuard);
        renderer.domElement.removeEventListener('touchmove', onTouchGuard);
        renderer.domElement.removeEventListener('wheel', onWheelZoom);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        sunOverlayGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        handles.dispose();
        mats.dispose();
        if (scene.environment) scene.environment.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        threeRef.current = null;
      };
    }, []);

    // Sync car option dynamically (Brezza / Thar / Swift / None)
    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      st.handles.setCarOption(carOption);
      st.requestRender();
    }, [carOption]);

    const applyWalkthroughCameraToPose = (floor: FloorKey, progress01: number) => {
      const pose = sampleWalkthroughPose(floor, progress01);
      walkRef.current.floor = floor;
      walkRef.current.progress = progress01;
      walkRef.current.pos.set(pose.threePos[0], pose.threePos[1], pose.threePos[2]);
      walkRef.current.yaw = pose.yaw;
      walkRef.current.targetYaw = pose.yaw;
      walkRef.current.pitch = pose.pitch;
      walkRef.current.targetPitch = pose.pitch;
      walkRef.current.lastProgressEmit = progress01;
      walkRef.current.lastWaypointIdx = pose.nearestWaypointIndex;
      const room = findRoomAtPoint(floor, pose.specX, pose.specY);
      walkRef.current.lastRoomId = room ? room.id : null;
      setWalkHud({
        room,
        waypointLabel: pose.nearestWaypoint.label,
        waypointIndex: pose.nearestWaypointIndex,
      });
    };

    const adjustWalkZoom = (deltaFov: number) => {
      if (!walkRef.current.active) return;
      walkRef.current.targetFov = THREE.MathUtils.clamp(
        walkRef.current.targetFov + deltaFov,
        22,
        85,
      );
      threeRef.current?.requestRender();
    };

    const resetWalkZoom = () => {
      if (!walkRef.current.active) return;
      walkRef.current.targetFov = 62;
      threeRef.current?.requestRender();
    };

    const enterWalkthrough = (floor: FloorKey = walkFloor, startProgress = 0) => {
      const st = threeRef.current;
      if (!st) return;
      setDockTab('walk');
      setWalkFloor(floor);
      setWalkProgress(startProgress);
      setWalkZoomPct(100);
      setSelectedRoom(null);
      setExploded(0);
      st.targetExploded = 0;
      st.currentExploded = 0;
      st.handles.setExplodedFactor(0);
      st.transitionActive = false;
      st.controls.enabled = false;
      st.sunOverlayGroup.visible = false;
      st.camera.rotation.order = 'YXZ';
      st.camera.near = 0.25;
      st.camera.fov = 62;
      st.camera.updateProjectionMatrix();

      walkRef.current.active = true;
      walkRef.current.fov = 62;
      walkRef.current.targetFov = 62;
      walkRef.current.lastZoomEmit = 100;
      walkRef.current.hoverActive = false;
      walkRef.current.hoverEdgeX = 0;
      walkRef.current.keys.clear();
      applyWalkthroughCameraToPose(floor, startProgress);

      st.handles.setWalkthroughFilters(floor, walkFiltersRef.current);
      if (walkFiltersRef.current.enabled && walkFiltersRef.current.openCeiling) {
        st.scene.background = new THREE.Color('#E2EEF8');
        st.scene.fog = null;
      } else {
        const solar = computeSolarState(solarMinutes, solarSeason);
        st.scene.background = new THREE.Color(solar.skyColorHex);
        st.scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
      }
      st.requestRender();
    };

    const jumpDirectToRoom = (floor: FloorKey, waypointIndex: number) => {
      const wps = WALKTHROUGH_FLOORS[floor].waypoints;
      const clampedIdx = Math.max(0, Math.min(wps.length - 1, waypointIndex));
      const progress01 = wps.length > 1 ? clampedIdx / (wps.length - 1) : 0;
      walkRef.current.autoTour = false;
      setWalkPlaying(false);
      enterWalkthrough(floor, progress01);
    };

    const exitWalkthrough = () => {
      const st = threeRef.current;
      if (!walkRef.current.active) return;
      walkRef.current.active = false;
      walkRef.current.autoTour = false;
      walkRef.current.hoverActive = false;
      walkRef.current.hoverEdgeX = 0;
      walkRef.current.keys.clear();
      setWalkPlaying(false);
      if (!st) return;
      st.interiorLamp.intensity = 0;
      st.camera.rotation.order = 'XYZ';
      st.camera.near = 0.5;
      st.camera.updateProjectionMatrix();
      st.controls.enabled = true;
      st.handles.setWalkthroughFilters(null, null);

      const extView = CAMERA_VIEWS.find((v) => v.id === activeViewId);
      const isoView = CUTAWAY_VIEWS.find((v) => v.id === activeViewId);
      const chosen = extView ?? isoView ?? CAMERA_VIEWS[0];
      const cutaway: CutawayMode = isoView ? isoView.cutaway : 'none';
      st.currentCutaway = cutaway;
      st.handles.setCutawayMode(cutaway);
      if (cutaway === 'none') {
        st.handles.floors.gf.visible = visibleFloors.gf;
        st.handles.floors.ff.visible = visibleFloors.ff;
        st.handles.floors.tf.visible = visibleFloors.tf;
        st.handles.floors.roof.visible = visibleFloors.roof;
        const solar = computeSolarState(solarMinutes, solarSeason);
        st.scene.background = new THREE.Color(solar.skyColorHex);
        st.scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
      } else {
        st.scene.background = new THREE.Color('#FFFFFF');
        st.scene.fog = null;
      }
      st.targetPos.copy(specToThreeVec(chosen.specPosition));
      st.targetLook.copy(specToThreeVec(chosen.specTarget));
      st.targetFov = lensMmToVerticalFov(chosen.lensMm);
      st.transitionActive = true;
      st.requestRender();
    };

    // Sync Walkthrough floor/filter changes while active
    useEffect(() => {
      const st = threeRef.current;
      if (!st || !walkRef.current.active) return;
      st.handles.setWalkthroughFilters(walkFloor, walkFilters);
      if (walkFilters.enabled && walkFilters.openCeiling) {
        st.scene.background = new THREE.Color('#E2EEF8');
        st.scene.fog = null;
      } else {
        const solar = computeSolarState(solarMinutes, solarSeason);
        st.scene.background = new THREE.Color(solar.skyColorHex);
        st.scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
      }
      st.requestRender();
    }, [walkFloor, walkFilters, dockTab]);

    // Sync camera view changes (exterior views + isometric cutaway views)
    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      if (walkRef.current.active) {
        walkRef.current.active = false;
        walkRef.current.autoTour = false;
        walkRef.current.hoverActive = false;
        walkRef.current.hoverEdgeX = 0;
        setWalkPlaying(false);
        setDockTab((t) => (t === 'walk' ? 'scene' : t));
        st.interiorLamp.intensity = 0;
        st.camera.rotation.order = 'XYZ';
        st.camera.near = 0.5;
        st.controls.enabled = true;
        st.handles.setWalkthroughFilters(null, null);
      }

      const extView = CAMERA_VIEWS.find((v) => v.id === activeViewId);
      const isoView = CUTAWAY_VIEWS.find((v) => v.id === activeViewId);
      const chosen = extView ?? isoView;
      if (!chosen) return;

      const cutaway: CutawayMode = isoView ? isoView.cutaway : 'none';
      st.currentCutaway = cutaway;
      st.handles.setCutawayMode(cutaway);
      st.sunOverlayGroup.visible = showSunPath && cutaway === 'none';
      if (cutaway === 'none') {
        const solar = computeSolarState(solarMinutes, solarSeason);
        st.scene.background = new THREE.Color(solar.skyColorHex);
        st.scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
      } else {
        st.scene.background = new THREE.Color('#FFFFFF');
        st.scene.fog = null;
      }

      _targetCamPos.copy(specToThreeVec(chosen.specPosition));
      _targetLookAt.copy(specToThreeVec(chosen.specTarget));
      st.targetPos.copy(_targetCamPos);
      st.targetLook.copy(_targetLookAt);
      st.targetFov = lensMmToVerticalFov(chosen.lensMm);
      st.transitionActive = true;
      st.requestRender();
    }, [activeViewId]);

    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      st.rebuildSunArc(solarSeason);
      st.requestRender();
    }, [solarSeason]);

    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      const solar = computeSolarState(solarMinutes, solarSeason);
      const dist = 92;
      st.sunKey.position.set(
        12.5 + solar.sunDirThree[0] * dist,
        Math.max(4, 14 + solar.sunDirThree[1] * dist),
        20 + solar.sunDirThree[2] * dist,
      );
      st.sunKey.color.set(solar.keyColorHex);
      st.sunKey.intensity = solar.keyIntensity;
      st.fillNE.color.set(solar.fillColorHex);
      st.fillNE.intensity = solar.fillIntensity;
      st.hemi.color.set(solar.hemiSkyHex);
      st.hemi.groundColor.set(solar.hemiGroundHex);
      st.hemi.intensity = solar.hemiIntensity;

      const keepClearSky =
        walkRef.current.active && walkFiltersRef.current.enabled && walkFiltersRef.current.openCeiling;
      if (st.currentCutaway === 'none' && !keepClearSky) {
        st.scene.background = new THREE.Color(solar.skyColorHex);
        st.scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
      }

      const orbX = 12.5 + solar.sunDirThree[0] * 56;
      const orbY = Math.max(1.5, 2.5 + solar.sunDirThree[1] * 56);
      const orbZ = 20 + solar.sunDirThree[2] * 56;
      st.sunOrbGroup.position.set(orbX, orbY, orbZ);
      st.sunOrbGroup.visible = solar.altitudeDeg > -2;
      const rayAttr = st.sunRayLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      rayAttr.setXYZ(0, 12.5, 14, 20);
      rayAttr.setXYZ(1, orbX, orbY, orbZ);
      rayAttr.needsUpdate = true;
      st.sunRayLine.visible = solar.isDaylight;

      st.sunOverlayGroup.visible = showSunPath && st.currentCutaway === 'none' && !walkRef.current.active;
      st.requestRender();
    }, [solarMinutes, solarSeason, showSunPath]);

    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      if (isPlayingSun) {
        st.requestRender();
      }
    }, [isPlayingSun]);

    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      st.targetExploded = exploded;
      st.requestRender();
    }, [exploded]);

    useEffect(() => {
      const st = threeRef.current;
      if (!st) return;
      if (st.currentCutaway === 'none' && !walkRef.current.active) {
        st.handles.floors.gf.visible = visibleFloors.gf;
        st.handles.floors.ff.visible = visibleFloors.ff;
        st.handles.floors.tf.visible = visibleFloors.tf;
        st.handles.floors.roof.visible = visibleFloors.roof;
      }
      st.handles.todoStructureGroup.visible = showTodoCols;
      st.handles.contextNeighboursGroup.visible = showContext;
      st.requestRender();
    }, [visibleFloors, showTodoCols, showContext]);

    useImperativeHandle(ref, () => {
      const drawNorthArrowOverlay = (
        baseDataUrl: string,
        w: number,
        h: number,
        northAngleRad: number,
      ): Promise<string> =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            if (!ctx) {
              resolve(baseDataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);
            const scale = Math.max(1, w / 1100);
            const cx = w - 58 * scale;
            const cy = 58 * scale;
            const r = 28 * scale;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeStyle = '#991B1B';
            ctx.lineWidth = 2 * scale;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.rotate(northAngleRad);
            ctx.fillStyle = '#DC2626';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.72);
            ctx.lineTo(-r * 0.28, r * 0.25);
            ctx.lineTo(0, r * 0.05);
            ctx.lineTo(r * 0.28, r * 0.25);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#0F172A';
            ctx.font = `bold ${Math.round(13 * scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('N', 0, r * 0.56);
            ctx.restore();
            resolve(c.toDataURL('image/png'));
          };
          img.onerror = () => resolve(baseDataUrl);
          img.src = baseDataUrl;
        });

      const renderPresetToDataUrl = async (
        specPosition: [number, number, number],
        specTarget: [number, number, number],
        lensMm: number,
        cutaway: CutawayMode,
        width: number,
        height: number,
      ): Promise<string | null> => {
        const st = threeRef.current;
        if (!st) return null;
        const { renderer, scene, camera, handles } = st;
        const container = mountRef.current;
        if (!container) return null;

        const prevW = Math.max(1, container.clientWidth);
        const prevH = Math.max(1, container.clientHeight);
        const prevPr = renderer.getPixelRatio();
        const prevBg = scene.background;
        const prevFog = scene.fog;
        const prevOverlayVis = st.sunOverlayGroup.visible;
        const prevLampIntensity = st.interiorLamp.intensity;
        const wasWalk = walkRef.current.active;

        st.interiorLamp.intensity = 0;
        st.sunOverlayGroup.visible = false;
        if (wasWalk) handles.setWalkthroughFilters(null, null);
        handles.setCutawayMode(cutaway);
        if (cutaway !== 'none') {
          scene.background = new THREE.Color('#FFFFFF');
          scene.fog = null;
        } else {
          const solar = computeSolarState(solarControlRef.current.minutes, solarControlRef.current.season);
          scene.background = new THREE.Color(solar.skyColorHex);
          scene.fog = new THREE.FogExp2(solar.fogColorHex, 0.0022);
        }

        const gl = renderer.getContext();
        const maxDim = Math.min(
          gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096,
          gl.getParameter(gl.MAX_VIEWPORT_DIMS)?.[0] || 4096,
        );
        const renderW = Math.min(width, maxDim);
        const renderH = Math.round((renderW * height) / width);

        const exportCam = new THREE.PerspectiveCamera(
          lensMmToVerticalFov(lensMm),
          renderW / renderH,
          0.5,
          800,
        );
        exportCam.position.copy(specToThreeVec(specPosition));
        exportCam.lookAt(specToThreeVec(specTarget));
        exportCam.updateProjectionMatrix();
        exportCam.updateMatrixWorld(true);

        // Compute exact projected screen North vector (Spec -Y = Three -Z)
        const pOrigin = new THREE.Vector3(12.5, 0, 20).project(exportCam);
        const pNorth = new THREE.Vector3(12.5, 0, 10).project(exportCam);
        const dxN = (pNorth.x - pOrigin.x) * renderW;
        const dyN = -(pNorth.y - pOrigin.y) * renderH;
        const northAngleRad = Math.atan2(dxN, -dyN);

        renderer.setPixelRatio(1);
        renderer.setSize(renderW, renderH, false);
        let rawDataUrl = '';
        try {
          renderer.render(scene, exportCam);
          rawDataUrl = renderer.domElement.toDataURL('image/png');
        } finally {
          st.interiorLamp.intensity = prevLampIntensity;
          st.sunOverlayGroup.visible = prevOverlayVis;
          if (wasWalk) {
            handles.setWalkthroughFilters(walkRef.current.floor, walkFiltersRef.current);
          } else {
            handles.setCutawayMode(st.currentCutaway);
          }
          scene.background = prevBg;
          scene.fog = prevFog;
          renderer.setPixelRatio(prevPr);
          renderer.setSize(prevW, prevH, false);
          renderer.render(scene, camera);
        }

        if (cutaway !== 'none' && rawDataUrl) {
          return drawNorthArrowOverlay(rawDataUrl, renderW, renderH, northAngleRad);
        }
        return rawDataUrl;
      };

      const captureViewPng = async (view: CameraViewPreset, width: number, height: number) => {
        onExportStatus?.(`Saving image: ${FRIENDLY_VIEW_TITLES[view.id] ?? view.name}…`);
        try {
          const dataUrl = await renderPresetToDataUrl(
            view.specPosition,
            view.specTarget,
            view.lensMm,
            'none',
            width,
            height,
          );
          if (dataUrl) {
            await downloadDataUrlAsBlob(
              dataUrl,
              `bhagalpur_rev_g_view${view.index}_${view.id}_${width}x${height}.png`,
            );
          }
        } catch (err) {
          onExportStatus?.(`Image export failed: ${err instanceof Error ? err.message : String(err)}`);
          return;
        }
        onExportStatus?.(null);
      };

      const captureCutawayPng = async (
        view: (typeof CUTAWAY_VIEWS)[number],
        width: number,
        height: number,
      ) => {
        onExportStatus?.(`Saving cutout image: ${view.name}…`);
        try {
          const dataUrl = await renderPresetToDataUrl(
            view.specPosition,
            view.specTarget,
            view.lensMm,
            view.cutaway,
            width,
            height,
          );
          if (dataUrl) {
            await downloadDataUrlAsBlob(dataUrl, `bhagalpur_rev_g_${view.id}_${width}x${height}.png`);
          }
        } catch (err) {
          onExportStatus?.(`Cutout export failed: ${err instanceof Error ? err.message : String(err)}`);
          return;
        }
        onExportStatus?.(null);
      };

      const yieldFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

      return {
        getCameraPreset: () => activeViewId,
        exportViewPng: captureViewPng,
        exportCutawayPng: captureCutawayPng,
        exportAllViews: async (width: number, height: number) => {
          for (const view of CAMERA_VIEWS) {
            await captureViewPng(view, width, height);
            await new Promise((r) => setTimeout(r, 150));
          }
        },
        captureDossierRenders: async (): Promise<DossierRenderBundle | null> => {
          const [v1, v2, v3, v4, v5, v6] = CAMERA_VIEWS;
          const [isoGf, isoFf, isoTf] = CUTAWAY_VIEWS;
          const nwExterior = (await renderPresetToDataUrl(v1.specPosition, v1.specTarget, v1.lensMm, 'none', 1280, 820)) ?? '';
          await yieldFrame();
          const northFront = (await renderPresetToDataUrl(v2.specPosition, v2.specTarget, v2.lensMm, 'none', 1200, 820)) ?? '';
          await yieldFrame();
          const westLane = (await renderPresetToDataUrl(v3.specPosition, v3.specTarget, v3.lensMm, 'none', 1200, 820)) ?? '';
          await yieldFrame();
          const aerialCorner = (await renderPresetToDataUrl(v4.specPosition, v4.specTarget, v4.lensMm, 'none', 1200, 820)) ?? '';
          await yieldFrame();
          const rearSe = (await renderPresetToDataUrl(v5.specPosition, v5.specTarget, v5.lensMm, 'none', 1200, 820)) ?? '';
          await yieldFrame();
          const terraceInterior = (await renderPresetToDataUrl(v6.specPosition, v6.specTarget, v6.lensMm, 'none', 1200, 820)) ?? '';
          await yieldFrame();
          const isoGfImg = (await renderPresetToDataUrl(isoGf.specPosition, isoGf.specTarget, isoGf.lensMm, 'gf', 1100, 850)) ?? '';
          await yieldFrame();
          const isoFfImg = (await renderPresetToDataUrl(isoFf.specPosition, isoFf.specTarget, isoFf.lensMm, 'ff', 1100, 850)) ?? '';
          await yieldFrame();
          const isoTfImg = (await renderPresetToDataUrl(isoTf.specPosition, isoTf.specTarget, isoTf.lensMm, 'tf', 1100, 850)) ?? '';
          return {
            nwExterior,
            northFront,
            westLane,
            aerialCorner,
            rearSe,
            terraceInterior,
            isoGf: isoGfImg,
            isoFf: isoFfImg,
            isoTf: isoTfImg,
          };
        },
        exportGlbModel: async () => {
          const st = threeRef.current;
          if (!st) return;
          onExportStatus?.('Saving 3D Model file…');
          try {
            const exporter = new GLTFExporter();
            const glbBuffer = await exporter.parseAsync(st.handles.root, { binary: true });
            const blob = new Blob([glbBuffer as ArrayBuffer], { type: 'model/gltf-binary' });
            triggerBlobDownload(blob, 'bhagalpur_25x40_rev_g.glb');
          } catch (err) {
            onExportStatus?.(`GLB export failed: ${err instanceof Error ? err.message : String(err)}`);
            return;
          }
          onExportStatus?.(null);
        },
      };
    });

    const solarState = computeSolarState(solarMinutes, solarSeason);
    const activeExtView = CAMERA_VIEWS.find((v) => v.id === activeViewId);
    const activeIsoView = CUTAWAY_VIEWS.find((v) => v.id === activeViewId);
    const walkCfg = WALKTHROUGH_FLOORS[walkFloor];

    const sunHeightFriendly = getFriendlySunHeightLabel(solarState.altitudeDeg);
    const sunDirFriendly = getCompassDirectionLabel(solarState.azimuthDeg);

    const activeLabel =
      dockTab === 'walk'
        ? `Walking Inside ${walkCfg.shortLabel} · ${walkHud.room ? friendlyRoomTitle(walkHud.room) : walkHud.waypointLabel}`
        : activeExtView
          ? FRIENDLY_VIEW_TITLES[activeExtView.id] ?? activeExtView.name
          : activeIsoView
            ? FRIENDLY_VIEW_TITLES[activeIsoView.id] ?? activeIsoView.name
            : '3D Home View';

    const activeSubline =
      dockTab === 'walk'
        ? `${
            walkFilters.enabled
              ? [
                  walkFilters.openCeiling && 'Roof Hidden',
                  walkFilters.ghostWalls && 'See-Through Walls',
                  !walkFilters.showFurniture && 'Empty Floor',
                  walkFilters.vastuZoneTint && 'Colored Zones',
                  walkFilters.zoneFocus !== 'all' &&
                    ZONE_FOCUS_OPTIONS.find((z) => z.id === walkFilters.zoneFocus)?.label,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Helpful Filters On'
              : 'Realistic View (Walls & Ceiling On)'
          }${
            walkHud.room ? ` · Size: ${formatLxB(walkHud.room.w_ft, walkHud.room.h_ft)}` : ''
          } · Hover mouse to look around · Pinch or scroll to zoom (${walkZoomPct}%) · W A S D to walk`
        : `${solarState.timeFormatted} (${solarState.season.dateLabel}) · Sun: ${sunHeightFriendly}, shining from ${sunDirFriendly} · Click any room for details`;

    const jumpToWaypoint = (idx: number) => {
      const wps = walkCfg.waypoints;
      const clampedIdx = Math.max(0, Math.min(wps.length - 1, idx));
      const p = wps.length > 1 ? clampedIdx / (wps.length - 1) : 0;
      walkRef.current.autoTour = false;
      setWalkPlaying(false);
      setWalkProgress(p);
      applyWalkthroughCameraToPose(walkFloor, p);
      threeRef.current?.requestRender();
    };

    const toggleWalkPlay = () => {
      const next = !walkPlaying;
      setWalkPlaying(next);
      walkRef.current.autoTour = next;
      if (next) threeRef.current?.requestRender();
    };

    const floorDirectRooms = DIRECT_ROOM_JUMPS.filter((d) => d.floor === walkFloor);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#D8EAF8]">
        <div ref={mountRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-white z-20">
            <div className="text-center space-y-2 p-6 rounded-xl bg-slate-900 border border-slate-700">
              <p className="font-display text-lg font-semibold">3D View Paused</p>
              <p className="text-sm text-slate-300">Reloading display…</p>
            </div>
          </div>
        )}

        {/* Top-Right North Compass Indicator (F10c) */}
        <div
          className="absolute top-4 right-4 z-10 pointer-events-none bg-white/90 border border-slate-200 rounded-xl px-3 py-2 shadow-sm flex items-center gap-2"
          title="North = Front Road · West = 10 ft Side Lane"
        >
          <svg width="24" height="24" viewBox="-14 -14 28 28" className="shrink-0">
            <circle cx="0" cy="0" r="12" fill="#FFF7ED" stroke="#991B1B" strokeWidth="1.2" />
            <polygon points="0,-9 -4,4 0,1.5 4,4" fill="#DC2626" />
          </svg>
          <div className="text-[11px] leading-tight">
            <div className="font-bold text-slate-900">N ↑ Front Road</div>
            <div className="text-slate-500">W ← 10 ft Lane</div>
          </div>
        </div>

        {/* Top-Left Summary & Selected Room Card */}
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-2 max-w-xl">
          <div className="pointer-events-auto bg-white/95 border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm">
            <div className="text-xs font-semibold text-slate-900">{activeLabel}</div>
            <p className="text-xs text-slate-600 mt-0.5">{activeSubline}</p>
          </div>

          {selectedRoom && (
            <div className="pointer-events-auto bg-white border border-slate-200 rounded-xl p-4 shadow-sm max-w-md">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">{selectedRoom.floorLabel}</div>
                  <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                    {friendlyRoomTitle(selectedRoom.room)}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-slate-400">Room Size</div>
                  <div className="font-mono-tabular font-medium text-slate-800 mt-0.5">
                    {formatLxB(selectedRoom.room.w_ft, selectedRoom.room.h_ft)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Total Area</div>
                  <div className="font-mono-tabular font-medium text-slate-800 mt-0.5">
                    {Math.round(selectedRoom.room.w_ft * selectedRoom.room.h_ft)} sq ft
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 truncate">{selectedRoom.room.source}</span>
                <button
                  onClick={() => {
                    const stop = findWalkthroughStopForRoom(selectedRoom.room.id);
                    if (stop) {
                      jumpDirectToRoom(stop.floor, stop.waypointIndex);
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-emerald-900 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <Footprints className="w-3.5 h-3.5" />
                  Walk Into Room
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-10 transition-transform duration-200 ease-out w-[min(1080px,96vw)] ${
            dockCollapsed ? 'bottom-0 translate-y-[calc(100%-36px)]' : 'bottom-4 translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              onClick={() => setDockCollapsed((c) => !c)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-white border border-b-0 border-slate-200 rounded-t-lg text-slate-700 hover:text-slate-900 shadow-sm whitespace-nowrap shrink-0"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-md px-4 py-3 flex flex-col gap-2.5">
            {/* Row 1: Mode Switch + Primary Selectors */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                  <button
                    onClick={() => {
                      exitWalkthrough();
                      setDockTab('scene');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      dockTab === 'scene'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    3D Views
                  </button>
                  <button
                    onClick={() => {
                      exitWalkthrough();
                      setDockTab('solar');
                      setShowSunPath(true);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      dockTab === 'solar'
                        ? 'bg-amber-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Sunlight
                  </button>
                  <button
                    onClick={() => enterWalkthrough(walkFloor, walkProgress)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      dockTab === 'walk'
                        ? 'bg-emerald-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    Walk Inside
                  </button>
                </div>

                {dockTab === 'scene' && (
                  <>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {CAMERA_VIEWS.map((view) => (
                        <button
                          key={view.id}
                          onClick={() => onSelectView(view.id)}
                          className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeViewId === view.id
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                          }`}
                        >
                          {FRIENDLY_VIEW_SHORT[view.id] ?? view.shortName}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-amber-50 border border-amber-200/80 rounded-lg">
                      {CUTAWAY_VIEWS.map((view) => (
                        <button
                          key={view.id}
                          onClick={() => onSelectView(view.id)}
                          className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeViewId === view.id
                              ? 'bg-amber-900 text-white shadow-sm'
                              : 'text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {FRIENDLY_VIEW_SHORT[view.id] ?? view.shortName}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {dockTab === 'solar' && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {SEASON_PRESETS.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => onChangeSolarSeason(s.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            solarSeason === s.id
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {s.shortLabel}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(
                        [
                          ['view_2', 'Front Wall'],
                          ['view_3', 'Side Wall'],
                          ['view_1', 'Street Corner'],
                          ['view_4', 'Top View'],
                        ] as const
                      ).map(([vId, lbl]) => (
                        <button
                          key={vId}
                          onClick={() => onSelectView(vId)}
                          className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeViewId === vId
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {dockTab === 'walk' && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(['gf', 'ff', 'tf'] as FloorKey[]).map((fk) => (
                        <button
                          key={fk}
                          onClick={() => {
                            setWalkFloor(fk);
                            setWalkProgress(0);
                            setWalkPlaying(false);
                            walkRef.current.autoTour = false;
                            enterWalkthrough(fk, 0);
                          }}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            walkFloor === fk
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {WALKTHROUGH_FLOORS[fk].shortLabel}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        onClick={() => setWalkFilters(DEFAULT_UNFILTERED_STATE)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          !walkFilters.enabled
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Without Filters
                      </button>
                      <button
                        onClick={() =>
                          setWalkFilters((prev) =>
                            prev.enabled ? prev : DEFAULT_FILTERED_STATE,
                          )
                        }
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                          walkFilters.enabled
                            ? 'bg-emerald-900 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Filter className="w-3 h-3" />
                        With Filters
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Row 2: Floor Controls, Car Switcher, Direct Room Jumps & Filters */}
            {dockTab === 'scene' && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 flex items-center gap-1 mr-1">
                    <Layers className="w-3.5 h-3.5" />
                    Floors:
                  </span>
                  {(
                    [
                      ['gf', 'Ground'],
                      ['ff', 'First'],
                      ['tf', 'Terrace'],
                      ['roof', 'Water Tanks'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setVisibleFloors((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        visibleFloors[key]
                          ? 'bg-slate-100 border-slate-300 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}

                  <div className="h-4 w-px bg-slate-200 mx-1" />

                  <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                    <Car className="w-3.5 h-3.5 text-slate-500" />
                    <span>Car:</span>
                    <select
                      value={carOption}
                      onChange={(e) => onChangeCarOption(e.target.value as CarOption)}
                      aria-label="Select Parked Car"
                      className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-800"
                    >
                      {CAR_OPTIONS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.shortLabel} ({c.dimensions})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value=""
                    onChange={(e) => {
                      const chosen = DIRECT_ROOM_JUMPS.find((d) => d.id === e.target.value);
                      if (chosen) jumpDirectToRoom(chosen.floor, chosen.waypointIndex);
                    }}
                    aria-label="Jump straight into a room"
                    className="text-xs font-medium bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1 text-emerald-900 cursor-pointer"
                  >
                    <option value="" disabled>
                      Go Inside Room…
                    </option>
                    {DIRECT_ROOM_JUMPS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                    <span>Spread Floors</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={exploded}
                      onChange={(e) => setExploded(parseFloat(e.target.value))}
                      className="w-20 accent-slate-900 cursor-pointer"
                    />
                  </label>

                  <button
                    onClick={() => setShowTodoCols((v) => !v)}
                    title="Column layout pending structural engineer"
                    className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      showTodoCols
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Structure TBD
                  </button>

                  <button
                    onClick={() => setShowContext((v) => !v)}
                    className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      showContext
                        ? 'bg-slate-100 border-slate-300 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    Nearby Houses
                  </button>
                </div>
              </div>
            )}

            {dockTab === 'solar' && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setIsPlayingSun((p) => !p)}
                    className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {isPlayingSun ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlayingSun ? 'Pause' : 'Play Full Day'}</span>
                  </button>

                  <label className="flex items-center gap-2 text-xs text-slate-700 whitespace-nowrap shrink-0">
                    <span className="font-mono-tabular font-semibold text-slate-900 w-16">
                      {solarState.timeFormatted}
                    </span>
                    <input
                      type="range"
                      min={330}
                      max={1140}
                      step={5}
                      value={solarMinutes}
                      onChange={(e) => {
                        setIsPlayingSun(false);
                        onChangeSolarMinutes(parseInt(e.target.value, 10));
                      }}
                      className="w-40 accent-amber-700 cursor-pointer"
                    />
                  </label>

                  <div className="hidden sm:flex items-center gap-1">
                    {(
                      [
                        [450, '7:30 AM'],
                        [630, '10:30 AM'],
                        [750, '12:30 PM'],
                        [990, '4:30 PM'],
                        [1050, '5:30 PM'],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        onClick={() => {
                          setIsPlayingSun(false);
                          onChangeSolarMinutes(m);
                        }}
                        className={`px-2 py-1 text-xs font-mono-tabular rounded border whitespace-nowrap ${
                          Math.abs(solarMinutes - m) < 10
                            ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span>
                    Front Sun: <strong className="font-mono-tabular text-slate-900">{Math.round(solarState.northDirectFactor * 100)}%</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Side Sun: <strong className="font-mono-tabular text-slate-900">{Math.round(solarState.westDirectFactor * 100)}%</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Window Shade: <strong className="font-mono-tabular text-slate-900">{solarState.westChajjaShadePct}%</strong>
                  </span>
                  <button
                    onClick={() => setShowSunPath((v) => !v)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      showSunPath
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Sky Sun Arc
                  </button>
                </div>
              </div>
            )}

            {dockTab === 'walk' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {/* Direct Room Navigation Buttons for Current Floor */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
                      Go Straight To:
                    </span>
                    {floorDirectRooms.map((rm) => (
                      <button
                        key={rm.id}
                        onClick={() => jumpDirectToRoom(rm.floor, rm.waypointIndex)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          walkHud.waypointIndex === rm.waypointIndex
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {rm.shortLabel}
                      </button>
                    ))}
                  </div>

                  {walkFloor === 'gf' && (
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap shrink-0">
                      <Car className="w-3.5 h-3.5 text-slate-500" />
                      <span>Car:</span>
                      <select
                        value={carOption}
                        onChange={(e) => onChangeCarOption(e.target.value as CarOption)}
                        aria-label="Select Parked Car"
                        className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-800"
                      >
                        {CAR_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortLabel}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                {/* Playback & Filter Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1.5 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleWalkPlay}
                      className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {walkPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{walkPlaying ? 'Pause Walk' : 'Auto-Walk'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => jumpToWaypoint(walkHud.waypointIndex - 1)}
                        disabled={walkHud.waypointIndex <= 0}
                        title="Previous room"
                        className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={walkProgress}
                        onChange={(e) => {
                          const p = parseFloat(e.target.value);
                          walkRef.current.autoTour = false;
                          setWalkPlaying(false);
                          setWalkProgress(p);
                          applyWalkthroughCameraToPose(walkFloor, p);
                          threeRef.current?.requestRender();
                        }}
                        className="w-24 sm:w-32 accent-emerald-800 cursor-pointer"
                      />
                      <button
                        onClick={() => jumpToWaypoint(walkHud.waypointIndex + 1)}
                        disabled={walkHud.waypointIndex >= walkCfg.waypoints.length - 1}
                        title="Next room"
                        className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5 border border-slate-200 rounded-md px-1 py-0.5 bg-slate-50">
                      <button
                        onClick={() => adjustWalkZoom(8)}
                        title="Zoom Out"
                        className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={resetWalkZoom}
                        title="Reset Zoom to 100%"
                        className="px-1.5 text-[11px] font-mono-tabular font-semibold text-slate-700 hover:text-slate-900"
                      >
                        {walkZoomPct}%
                      </button>
                      <button
                        onClick={() => adjustWalkZoom(-8)}
                        title="Zoom In"
                        className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {walkFilters.enabled ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['openCeiling', 'Remove Roof'],
                          ['ghostWalls', 'See-Through Walls'],
                          ['showFurniture', 'Furniture'],
                          ['vastuZoneTint', 'Color Zones'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          onClick={() =>
                            setWalkFilters((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                            walkFilters[key]
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {label}
                        </button>
                      ))}

                      <select
                        value={walkFilters.zoneFocus}
                        onChange={(e) =>
                          setWalkFilters((prev) => ({
                            ...prev,
                            zoneFocus: e.target.value as WalkthroughZoneFocus,
                          }))
                        }
                        aria-label="Highlight Rooms"
                        className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-800"
                      >
                        {ZONE_FOCUS_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            Show: {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => {
                          exitWalkthrough();
                          setDockTab('scene');
                        }}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Exit Walk
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 text-xs text-slate-500">
                      <span className="hidden md:inline">
                        Realistic room view · Switch to <strong className="text-slate-700">With Filters</strong> for see-through walls &amp; color zones
                      </span>
                      <button
                        onClick={() => {
                          exitWalkthrough();
                          setDockTab('scene');
                        }}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Exit Walk
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
);

import type {
  FilamentColor,
  MaterialKey,
  MaterialSpec,
  PolicyKey,
  PosterProduct,
  PosterSize,
  PresetModelKey,
  PresetModelSpec,
  SizeSpec,
  StudioShowcaseItem,
} from '../types/studio';

export const BUILD_VOLUME_MM = 256;
export const MINIMUM_3D_ORDER_INR = 299;
export const FREE_SHIPPING_THRESHOLD_INR = 999;

export const SIZE_SPECS: Record<PosterSize, SizeSpec> = {
  A4: { label: 'A4', dims: '210 × 297 mm', unframed: 399, framed: 699, wallScale: 0.62 },
  A3: { label: 'A3', dims: '297 × 420 mm', unframed: 699, framed: 1099, wallScale: 0.82 },
  A2: { label: 'A2', dims: '420 × 594 mm', unframed: 1199, framed: 1799, wallScale: 1.0 },
};

export const INITIAL_POSTERS: PosterProduct[] = [
  {
    id: 'honjo-masamune',
    title: 'Honjo Masamune Blueprint',
    category: 'katana',
    categoryLabel: 'Katana Blueprint',
    subtitle: 'Exploded blade geometry, hamon wave & tang callouts',
    selectedSize: 'A3',
    withFrame: false,
  },
  {
    id: 'muramasa-hamon',
    title: 'Muramasa Hamon Study',
    category: 'katana',
    categoryLabel: 'Katana Blueprint',
    subtitle: 'Crimson-ink temper line study & cross-section profile',
    selectedSize: 'A3',
    withFrame: true,
  },
  {
    id: 'kogarasu-maru',
    title: 'Kogarasu Maru Schematic',
    category: 'katana',
    categoryLabel: 'Katana Blueprint',
    subtitle: 'Double-edged kissaki elevation & silk tsuka wrap spec',
    selectedSize: 'A3',
    withFrame: false,
  },
  {
    id: 'odachi-greatsword',
    title: 'Odachi Great-Sword Spec',
    category: 'katana',
    categoryLabel: 'Katana Blueprint',
    subtitle: '165 cm field-sword scale drawing & hilt balance chart',
    selectedSize: 'A3',
    withFrame: true,
  },
  {
    id: 'iron-tsuba-guard',
    title: 'Iron Tsuba Guard Blueprint',
    category: 'katana',
    categoryLabel: 'Katana Blueprint',
    subtitle: 'Four-view sukashi handguard orthographic diagram',
    selectedSize: 'A3',
    withFrame: false,
  },
  {
    id: 'kitsune-maple',
    title: 'Kitsune & Autumn Maple',
    category: 'samurai',
    categoryLabel: 'Samurai Art',
    subtitle: 'Woodblock-inspired fox mask with vermilion momiji leaves',
    selectedSize: 'A3',
    withFrame: true,
  },
  {
    id: 'crimson-fuji-wave',
    title: 'Crimson Fuji Wave',
    category: 'samurai',
    categoryLabel: 'Samurai Art',
    subtitle: 'Indigo cresting wave, rising sun & Mount Fuji silhouette',
    selectedSize: 'A3',
    withFrame: false,
  },
  {
    id: 'bushido-crest',
    title: 'Bushido Crest Study',
    category: 'samurai',
    categoryLabel: 'Samurai Art',
    subtitle: 'Minimalist sumi ink kabuto helm & geometric crest',
    selectedSize: 'A3',
    withFrame: false,
  },
];

export const FILAMENT_COLORS: FilamentColor[] = [
  { name: 'Matte Black', hex: '#18181B' },
  { name: 'Studio White', hex: '#F4F4F5' },
  { name: 'Signal Red', hex: '#C83E2B' },
  { name: 'Warm Grey', hex: '#71717A' },
  { name: 'Olive Green', hex: '#3F6212' },
];

export const MATERIAL_SPECS: Record<MaterialKey, MaterialSpec> = {
  pla: { key: 'pla', label: 'PLA', fullName: 'Numakers PLA', density: 1.24, ratePerKg: 700, timeMult: 1.0 },
  petg: { key: 'petg', label: 'PETG', fullName: 'Numakers PETG', density: 1.27, ratePerKg: 850, timeMult: 1.12 },
  abs: { key: 'abs', label: 'ABS', fullName: 'Engineering ABS', density: 1.05, ratePerKg: 900, timeMult: 1.18 },
  tpu: { key: 'tpu', label: 'TPU', fullName: 'Flexible TPU', density: 1.21, ratePerKg: 1250, timeMult: 1.35 },
};

export const MATERIAL_GUIDE_SPECS: Record<
  MaterialKey,
  { heatTemp: string; finish: string; strengthRating: string; bestFor: string }
> = {
  pla: {
    heatTemp: '55–60°C',
    finish: 'Sharp matte satin',
    strengthRating: 'High stiffness',
    bestFor: 'Enclosures, stands, display models',
  },
  petg: {
    heatTemp: '75–80°C',
    finish: 'Semi-gloss tough',
    strengthRating: 'Impact & UV resistant',
    bestFor: 'Drone frames, outdoor brackets',
  },
  abs: {
    heatTemp: '95–100°C',
    finish: 'Semi-matte engineering',
    strengthRating: 'Thermal & mechanical',
    bestFor: 'Motor mounts, hot-cabin parts',
  },
  tpu: {
    heatTemp: '80°C',
    finish: 'Rubberized Shore 95A',
    strengthRating: 'Flexible & shockproof',
    bestFor: 'FPV bumpers, gaskets, dampeners',
  },
};

export const PRESET_MODELS: Record<PresetModelKey, PresetModelSpec> = {
  tsuba: {
    key: 'tsuba',
    label: 'Katana Tsuba',
    fileName: 'Katana_Tsuba_Guard.stl',
    dimsObj: { x: 84.0, y: 84.0, z: 9.5 },
    triangleCount: 3120,
    baseVolumeCm3: 34.5,
    baseAreaCm2: 132.0,
  },
  drone: {
    key: 'drone',
    label: 'FPV Drone',
    fileName: 'FPV_Drone_Frame.3mf',
    dimsObj: { x: 175.0, y: 175.0, z: 12.0 },
    triangleCount: 5480,
    baseVolumeCm3: 58.0,
    baseAreaCm2: 265.0,
  },
  enclosure: {
    key: 'enclosure',
    label: 'Sensor Box',
    fileName: 'Custom_Sensor_Box.obj',
    dimsObj: { x: 112.0, y: 74.0, z: 36.0 },
    triangleCount: 2840,
    baseVolumeCm3: 76.0,
    baseAreaCm2: 310.0,
  },
  organizer: {
    key: 'organizer',
    label: 'Cable Dock',
    fileName: 'Desk_Cable_Organizer.stl',
    dimsObj: { x: 130.0, y: 48.0, z: 28.0 },
    triangleCount: 1960,
    baseVolumeCm3: 44.0,
    baseAreaCm2: 198.0,
  },
  stand: {
    key: 'stand',
    label: 'Katana Stand',
    fileName: 'Katana_Display_Stand.stl',
    dimsObj: { x: 160.0, y: 70.0, z: 95.0 },
    triangleCount: 4120,
    baseVolumeCm3: 68.0,
    baseAreaCm2: 286.0,
  },
};

export const STUDIO_SHOWCASE_ITEMS: StudioShowcaseItem[] = [
  {
    id: 'sc-tsuba',
    kind: '3d',
    modelKey: 'tsuba',
    title: 'Mokko-Gata Katana Tsuba',
    tag: 'PLA Matte Black · 84 × 84 mm',
    formatBadge: '.STL',
    priceHint: 'From ₹299',
  },
  {
    id: 'sc-drone',
    kind: '3d',
    modelKey: 'drone',
    title: '5-Inch FPV Drone Frame',
    tag: 'PETG Tough · 175 × 175 mm',
    formatBadge: '.3MF',
    priceHint: 'From ₹389',
  },
  {
    id: 'sc-poster-1',
    kind: 'poster',
    posterId: 'honjo-masamune',
    title: 'Honjo Masamune Blueprint',
    tag: '300 GSM Matte · Framed A3',
    formatBadge: 'PRINT',
    priceHint: '₹699',
  },
  {
    id: 'sc-enclosure',
    kind: '3d',
    modelKey: 'enclosure',
    title: 'Chamfered Sensor Enclosure',
    tag: 'Engineering ABS · 112 × 74 mm',
    formatBadge: '.OBJ',
    priceHint: 'From ₹445',
  },
  {
    id: 'sc-organizer',
    kind: '3d',
    modelKey: 'organizer',
    title: 'Modular Desk Cable Dock',
    tag: 'PLA Signal Red · 130 × 48 mm',
    formatBadge: '.STL',
    priceHint: 'From ₹315',
  },
  {
    id: 'sc-poster-2',
    kind: 'poster',
    posterId: 'kitsune-maple',
    title: 'Kitsune & Autumn Maple',
    tag: '300 GSM Woodblock · Framed A3',
    formatBadge: 'PRINT',
    priceHint: '₹1,099',
  },
  {
    id: 'sc-stand',
    kind: '3d',
    modelKey: 'stand',
    title: 'Katana Display Stand Pair',
    tag: 'PLA Matte Black · 160 × 70 mm',
    formatBadge: '.STL',
    priceHint: 'From ₹349',
  },
  {
    id: 'sc-poster-3',
    kind: 'poster',
    posterId: 'crimson-fuji-wave',
    title: 'Crimson Fuji Wave Edition',
    tag: '300 GSM Matte · A4 / A3 / A2',
    formatBadge: 'PRINT',
    priceHint: '₹699',
  },
];

export const POLICIES_CONTENT: Record<PolicyKey, { title: string; paragraphs: string[] }> = {
  returns: {
    title: 'Returns & 7-Day Replacement Policy',
    paragraphs: [
      'Every poster and frame is inspected by hand at our Thatipur, Gwalior studio before packing.',
      'If your print or frame arrives bent, scratched, or damaged in transit, send us a message within 7 days of delivery with a clear photo of the package and item. We will ship a free replacement immediately at zero cost.',
      'Because prints are produced to order in your chosen size and framing finish, we cannot accept returns for change of mind once dispatched.',
    ],
  },
  custom3d: {
    title: 'Custom 3D Printing Terms',
    paragraphs: [
      'The minimum order value for custom 3D printing is ₹299. You can combine multiple copies of a small part in one order to meet the ₹299 minimum.',
      'Orders under ₹1,000 require full payment via Razorpay (UPI/Card) prior to slicing and printing. Orders of ₹1,000 or above can be started with a 50% advance and the remaining 50% before courier dispatch.',
      'Uploaded CAD files are used strictly to slice and manufacture your order and are not shared or resold.',
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Slabs',
    paragraphs: [
      'Madhya Pradesh (Gwalior, Indore, Bhopal, Jabalpur & all MP PIN codes): Flat ₹49 shipping with 24-hour dispatch for posters.',
      'Rest of India: Flat ₹99 shipping via tracked courier (3–5 working days).',
      'Free Shipping: Automatically applied across India on all orders totaling ₹999 or more.',
    ],
  },
};

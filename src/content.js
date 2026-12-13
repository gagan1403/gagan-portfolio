// All words on the site come from Gagan's resume. Change them here only.
export const content = {
  name: 'Gagan',
  fullName: 'Gagan Satsangi',
  title: 'Graphic Designer',
  motto: 'Brands, taken from offline to online.',
  about: [
    'I’m a Graphic Designer helping businesses build and strengthen their visual identity through effective design and creative communication.',
    'With a background in Animation, Visual Effects & Gaming and training from Arena Animation, I bring a keen eye for detail and a practical approach to design.',
    'I help brands transition from offline to online through impactful visuals and consistent branding.',
  ],
  education: [
    { when: '08 / 2022 – 05 / 2025', what: 'Chandigarh University', sub: 'Bachelor of Science in Animation, VFX, and Gaming.' },
    { when: '01 / 2020 – 01 / 2022', what: 'Arena Animation', sub: 'Diploma in Broadcast Design.' },
  ],
  skills: ['Social Media Posts', 'Branding', 'Product Design', 'Video Editing', 'Poster Design'],
  tools: ['Illustrator', 'Photoshop', 'After Effects', 'Blender', 'ChatGPT', 'Claude'],
  work: [
    { when: '10 / 2026 – Present', what: 'Graphic Designer', sub: 'Digikit' },
    { when: '12 / 2025 – 01 / 2026', what: 'Motion Graphics Intern', sub: 'Circus Brand Communications' },
    { when: '09 / 2024 – 10 / 2024', what: 'Graphic Design Intern', sub: 'TPM Creates' },
  ],
  portfolioUrl: 'https://www.behance.net/gagansatsangi',
  portfolioLabel: 'See my portfolio',
  contact: {
    email: 'tgagansatsangi@gmail.com',
    phone: '+91 9675890266',
    behance: 'https://www.behance.net/gagansatsangi',
    linkedin: 'https://www.linkedin.com/in/gagan-satsangi-t-3b54aa204/',
  },
};

// Camera beats: one per section. yaw 0 = front, positive yaw = camera moves to the character's left (+X).
// t* = point the camera looks at (head units: Y 0 = eye line, head top ~ +0.52, chin ~ -0.46).
// sx = screen shift: positive pushes the head to the right of the frame (away from left-side copy).
export const beats = [
  { id: 'hero',    bg: '#f4c9a8', ink: '#1b1a17', yaw: 0.0,   pitch: 0.02,  dist: 3.9,  tx: 0, ty: -0.2,  tz: 0,    sx: 0,     fov: 28 },
  { id: 'about',   bg: '#f7dca8', ink: '#1b1a17', yaw: -0.26, pitch: 0.05,  dist: 2.9,  tx: 0, ty: -0.08, tz: 0,    sx: -0.42, fov: 28 },
  { id: 'edu',     bg: '#b9d3e6', ink: '#14202b', yaw: -0.22, pitch: -0.04, dist: 1.8,  tx: 0, ty: -0.14, tz: 0.12, sx: -0.38, fov: 28 },
  { id: 'skills',  bg: '#cfe0b0', ink: '#1d2412', yaw: 0.28,  pitch: 0.1,   dist: 1.85, tx: 0, ty: 0.12,  tz: 0.12, sx: 0.36,  fov: 28 },
  { id: 'tools',   bg: '#e3d4f0', ink: '#1e1626', yaw: 0.2,   pitch: 0.12,  dist: 1.7,  tx: 0, ty: 0.14,  tz: 0.12, sx: 0.34,  fov: 28 },
  { id: 'work',    bg: '#1f4a4a', ink: '#fffaf0', yaw: 1.57,  pitch: 0.0,   dist: 2.7,  tx: 0, ty: -0.06, tz: 0.06, sx: 0.3,   fov: 28, mDist: 1.55, mTy: -0.42 },
  { id: 'contact', bg: '#ffd81a', ink: '#111111', yaw: 0.06,  pitch: 0.0,   dist: 3.6,  tx: 0, ty: -0.3,  tz: 0,    sx: -0.55, fov: 28 },
];

// Stickers stuck to the head. view: 'front' rays along -Z at (a=X, b=Y); 'right' rays from +X at (a=Z, b=Y).
// on: [from, to] = the beat window in which the sticker is on the face. Outside it, it peels off.
// Hero, About and Contact deliberately carry no stickers. w = width in head units. roll in degrees.
const EDU = [1.55, 2.5], SKL = [2.55, 3.5], TLS = [3.55, 4.45], WRK = [4.55, 5.5];
export const stickers = [
  // education: the two institutes, together on the right cheek
  { id: 'cu',    view: 'front', a: -0.2,  b: -0.1,  w: 0.2,  roll: -6, on: EDU },
  { id: 'arena', view: 'front', a: -0.2,  b: -0.235, w: 0.18, roll: 4,  on: EDU },
  // skills: one cluster on the forehead
  { id: 'skill-social',  view: 'front', a: -0.03, b: 0.33, w: 0.2,  roll: -4, on: SKL },
  { id: 'skill-brand',   view: 'front', a:  0.16, b: 0.32, w: 0.15, roll: 5,  on: SKL },
  { id: 'skill-product', view: 'front', a:  0.0,  b: 0.25, w: 0.19, roll: 3,  on: SKL },
  { id: 'skill-video',   view: 'front', a:  0.19, b: 0.24, w: 0.17, roll: -5, on: SKL },
  { id: 'skill-poster',  view: 'front', a:  0.09, b: 0.17, w: 0.18, roll: -2, on: SKL },
  // tools: same forehead, swapped for the tool marks
  { id: 'tool-ai',      view: 'front', a: -0.03, b: 0.31, w: 0.085, roll: -6, on: TLS },
  { id: 'tool-ps',      view: 'front', a:  0.07, b: 0.32, w: 0.085, roll: 4,  on: TLS },
  { id: 'tool-ae',      view: 'front', a:  0.17, b: 0.3,  w: 0.085, roll: -3, on: TLS },
  { id: 'tool-blender', view: 'front', a: -0.0,  b: 0.21, w: 0.085, roll: 5,  on: TLS },
  { id: 'tool-chatgpt', view: 'front', a:  0.1,  b: 0.22, w: 0.085, roll: -4, on: TLS },
  { id: 'tool-claude',  view: 'front', a:  0.2,  b: 0.2,  w: 0.085, roll: 6,  on: TLS },
  // work: the three studios, clustered on the cheek in profile
  { id: 'circus',  view: 'right', a: 0.16, b: -0.06, w: 0.19, roll: -4, on: WRK },
  { id: 'digikit', view: 'right', a: 0.23, b: -0.2,  w: 0.11, roll: 6,  on: WRK },
  { id: 'tpm',     view: 'right', a: 0.1,  b: -0.2,  w: 0.11, roll: -5, on: WRK },
];

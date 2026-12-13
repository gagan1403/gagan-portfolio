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
    { when: '01 / 2020 – 01 / 2022', what: 'Arena Animation', sub: 'Diploma in Graphics Design.' },
  ],
  skills: ['Social Media Posts', 'Branding', 'Product Design', 'Video Editing', 'Poster Design'],
  tools: ['Illustrator', 'Photoshop', 'After Effects', 'Media Encoder', 'Gemini', 'ChatGPT', 'Claude'],
  work: [
    { when: '10 / 2026 – Present', what: 'Graphic Designer', sub: 'Digikit' },
    { when: '12 / 2025 – 01 / 2026', what: 'Motion Graphics Intern', sub: 'Circus Brand Communications' },
    { when: '09 / 2024 – 10 / 2024', what: 'Graphic Design Intern', sub: 'TPM Creates' },
  ],
  // The Work button. Swap this one line for the Behance profile link when it is ready.
  portfolioUrl: 'https://www.linkedin.com/in/gagan-satsangi-t-3b54aa204/',
  portfolioLabel: 'See my portfolio',
  contact: {
    email: 'tgagansatsangi@gmail.com',
    phone: '+91 9675890266',
    linkedin: 'https://www.linkedin.com/in/gagan-satsangi-t-3b54aa204/',
  },
};

// Camera beats: one per section. yaw 0 = front, positive yaw = camera moves to the character's left (+X).
// t* = point the camera looks at (head units: Y 0 = eye line, head top ~ +0.52, chin ~ -0.46).
export const beats = [
  { id: 'hero',    bg: '#f4c9a8', ink: '#1b1a17', yaw: 0.0,   pitch: 0.02,  dist: 3.9, tx: 0, ty: -0.2,  tz: 0,    sx: 0,     fov: 28 },
  { id: 'about',   bg: '#f7dca8', ink: '#1b1a17', yaw: -0.38, pitch: 0.05,  dist: 2.9, tx: 0, ty: -0.08, tz: 0,    sx: -0.42, fov: 28 },
  { id: 'edu',     bg: '#b9d3e6', ink: '#14202b', yaw: -0.5,  pitch: -0.04, dist: 1.8, tx: 0, ty: -0.14, tz: 0.12, sx: -0.38,  fov: 28 },
  { id: 'skills',  bg: '#cfe0b0', ink: '#1d2412', yaw: 0.5,   pitch: 0.06,  dist: 1.95, tx: 0, ty: -0.02, tz: 0.12, sx: 0.38,  fov: 28 },
  { id: 'work',    bg: '#1f4a4a', ink: '#fffaf0', yaw: 1.5,   pitch: 0.0,   dist: 2.9, tx: 0, ty: -0.08, tz: 0.55, sx: 0,     fov: 28 },
  { id: 'contact', bg: '#ffd81a', ink: '#111111', yaw: 0.22,  pitch: 0.0,   dist: 3.6, tx: 0, ty: -0.3,  tz: 0,    sx: -0.55,  fov: 28 },
];

// Stickers stuck to the head. view: 'front' rays along -Z at (a=X, b=Y); 'right' rays from +X at (a=Z, b=Y); 'left' from -X.
// at: first beat index at which the sticker pops on. w = width in head units. roll in degrees.
export const stickers = [
  // hero + about: small personality stickers
  { id: 'hi',        view: 'front', a:  0.19, b:  0.2,   w: 0.2,  roll: -8,  at: -1 },
  { id: 'star',      view: 'front', a: -0.27, b:  0.2,    w: 0.1,  roll: 12,  at: -1 },
  { id: 'smile',     view: 'front', a:  0.31, b: -0.04,  w: 0.1,  roll: -6,  at: 0 },
  { id: 'spark',     view: 'front', a:  0.17, b: -0.31,  w: 0.1,  roll: 10,  at: 0 },
  { id: 'freelance', view: 'front', a:  0.0,  b: -0.55,  w: 0.3,  roll: -3,  at: 0.6 },
  // education: character's right cheek (screen left)
  { id: 'cu',        view: 'front', a: -0.2,  b: -0.17,  w: 0.2,  roll: -10, at: 1.3 },
  { id: 'arena',     view: 'front', a: -0.18, b: -0.33,  w: 0.24, roll: 7,   at: 1.5 },
  // skills: forehead + character's left cheek
  { id: 'skill-social',  view: 'front', a:  0.12, b: 0.27,  w: 0.24, roll: -5, at: 2.3 },
  { id: 'skill-brand',   view: 'front', a:  0.24, b: -0.12, w: 0.18, roll: 9,  at: 2.4 },
  { id: 'skill-product', view: 'front', a:  0.2,  b: -0.27, w: 0.22, roll: -6, at: 2.5 },
  { id: 'skill-video',   view: 'front', a: -0.1,  b: 0.3,   w: 0.2,  roll: 6,  at: 2.6 },
  { id: 'skill-poster',  view: 'front', a:  0.04, b: -0.46, w: 0.22, roll: -4, at: 2.7 },
  { id: 'tool-ai',   view: 'front', a:  0.3,  b:  0.1,   w: 0.1,  roll: 8,   at: 2.5 },
  { id: 'tool-ps',   view: 'front', a: -0.3,  b: -0.05,  w: 0.1,  roll: -9,  at: 2.55 },
  { id: 'tool-ae',   view: 'front', a: -0.31, b:  0.07,  w: 0.1,  roll: 7,   at: 2.6 },
  { id: 'tool-me',   view: 'front', a:  0.31, b: -0.1,   w: 0.1,  roll: -7,  at: 2.65 },
  { id: 'ai-tools',  view: 'front', a:  0.0,  b: 0.16,   w: 0.3,  roll: 3,   at: 2.7 },
  // work: the character's left side seen in profile
  { id: 'digikit',   view: 'right', a:  0.24, b: -0.24,  w: 0.2,  roll: -4,  at: 3.4 },
  { id: 'circus',    view: 'right', a:  0.0,  b: -0.55,  w: 0.18, roll: 8,   at: 3.5 },
  { id: 'tpm',       view: 'right', a:  0.18, b: -0.07,  w: 0.2,  roll: 5,   at: 3.6 },
  { id: 'ultra',     view: 'right', a: -0.12, b: -0.28,  w: 0.3,  roll: -6,  at: 3.7 },
  // contact
  { id: 'offline',   view: 'front', a: -0.05, b: -0.62,  w: 0.3,  roll: -4,  at: 4.7 },
  { id: 'detail',    view: 'front', a:  0.2,  b: -0.22,  w: 0.12, roll: 14,  at: 4.8 },
  { id: 'avg',       view: 'front', a:  0.15, b: -0.7,   w: 0.3,  roll: 5,   at: 4.9 },
];


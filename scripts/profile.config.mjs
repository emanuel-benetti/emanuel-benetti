// Everything personal shown on the profile lives here. Edit this file, then run
// `npm run render` (offline) or `npm run generate` (fresh data) to rebuild the SVGs.
//
// Rule of thumb: only list what is true today. Mark things you are still
// learning as `learning: true` — they render with a dashed outline.

export const profile = {
  name: 'Emanuel Benetti',
  handle: 'emanuel-benetti', // shown as emanuel-benetti@github in the terminal card

  // GitHub.* lines in the terminal card: 'auto' shows them only once the
  // account has contributions in the last 12 months; 'always' / 'never'.
  githubStats: 'auto',
  tagline: 'Learning how things are built, and how they break.',

  // Art on the left of the terminal card: a rotating ASCII Earth rendered from
  // data/world-mask.txt (derived from NASA's public-domain Blue Marble).
  art: 'globe',

  // Neofetch-style card. Values may be strings or arrays (joined with ", ").
  info: [
    ['Role', 'student · aspiring developer'],
    ['Focus', 'web development & cybersecurity'],
    ['Stack.Frontend', 'html, css, javascript · typescript (learning)'],
    ['Stack.Backend', 'node.js (learning)'],
    ['Stack.Scripting', 'javascript, powershell · learning bash'],
    ['Stack.Security', ['linux basics', 'networking fundamentals', 'basic osint', 'labs']],
    ['Environment', ['windows 11', 'vs code', 'git & github', 'node.js', 'claude code']],
    ['Lab', 'kali linux (live usb) · study labs & authorized testing'],
    ['Interests', ['cybersecurity', 'web development', 'linux', 'networking', 'osint', 'software engineering', 'ai tools', 'building projects']],
  ],

  // Typing animation at the bottom of the card (cycles in order).
  phrases: [
    'Learning how things are built, and how they break.',
    'Exploring web development and cybersecurity.',
    'Building projects. Breaking things. Learning why.',
    'Understanding systems, one layer at a time.',
    'Currently learning. Always building.',
  ],

  // Stack tiles, in display order. `icon` is a Simple Icons key or a built-in glyph.
  stack: [
    { label: 'HTML', icon: 'html5', color: '#E34F26' },
    { label: 'CSS', icon: 'css3', color: '#2a8ae0' },
    { label: 'JavaScript', icon: 'javascript', color: '#F7DF1E' },
    { label: 'TypeScript', icon: 'typescript', color: '#3178C6', learning: true },
    { label: 'Node.js', icon: 'nodedotjs', color: '#5FA04E', learning: true },
    { label: 'Bash', icon: 'gnubash', color: '#4EAA25', learning: true },
    { label: 'PowerShell', icon: 'prompt', color: '#5391FE' },
    { label: 'Linux', icon: 'linux', color: '#FCC624' },
    { label: 'Kali Linux', icon: 'kalilinux', color: '#3b8be6' },
    { label: 'Windows 11', icon: 'windows', color: '#4c9aff' },
    { label: 'VS Code', icon: 'editor', color: '#3ea6f0' },
    { label: 'Git', icon: 'git', color: '#F05032' },
    { label: 'GitHub', icon: 'github', color: '#e3e5e8' },
  ],

  socials: {
    github: 'https://github.com/emanuel-benetti',
    instagram: 'https://www.instagram.com/emanuelzinnx_/',
    discord: 'https://discord.com/users/1120799417625235487',
  },
};

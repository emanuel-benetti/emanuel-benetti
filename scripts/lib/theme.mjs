// Single source of truth for the profile's visual identity.
// Inspired by browser DevTools (Inspect Element): charcoal panels,
// hairline borders, interface blue, syntax-coloured monospace details.

export const color = {
  bg: '#16171a', // card background (charcoal)
  panel: '#1c1e22', // inner panes
  toolbar: '#212327', // DevTools tab strip
  border: '#2d3036', // hairlines
  borderSoft: '#25282d',
  text: '#e3e5e8',
  muted: '#9aa0aa',
  dim: '#5f6570',
  accent: '#4c9aff', // interface blue
  accentSoft: 'rgba(76,154,255,0.16)',
  // DevTools dark syntax colours, used sparingly
  tag: '#5db0d7',
  attr: '#9bbbdc',
  value: '#f29766',
  string: '#b6d08c',
  comment: '#6a737d',
  // Inspect overlay colours (content / padding / margin)
  hlContent: 'rgba(111,168,220,0.30)',
  hlPadding: 'rgba(147,196,125,0.22)',
  hlMargin: 'rgba(246,178,107,0.16)',
};

// Contribution levels 0..4 in an interface-blue ramp.
export const levels = ['#222529', '#163a66', '#1d5aa3', '#3282e0', '#74b6ff'];

export const pacman = {
  body: '#ffd34e',
  ghosts: ['#ff6b6b', '#f59ccf', '#5ed4e6', '#f7a659'],
  frightened: '#2a52c9',
  eye: '#f4f6fb',
  pupil: '#1b2550',
};

// SVGs rendered through <img> cannot load web fonts, so rely on system stacks.
export const font = {
  sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif",
  mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
};

// NanoAnalyzer Design Tokens — Exact match to assets/css/style.css & rendered website
export const COLORS = {
  background: '#090d16',                 // --bg-dark
  sidebarBg: '#0b0f19',                  // rgba(11, 15, 25, 0.95)
  surface: '#0f172a',                    // rgba(15, 23, 42, 0.75) glass-panel base
  surfaceCard: 'rgba(30, 41, 59, 0.45)', // .glass-card
  inputBg: '#111a2e',                    // .form-control rgba(15, 23, 42, 0.8) on #0f172a
  surfaceLight: 'rgba(30, 41, 59, 0.45)',
  surfaceBorder: 'rgba(255, 255, 255, 0.08)', // --border-color
  borderHighlight: 'rgba(99, 102, 241, 0.3)', // --border-highlight

  primary: '#6366f1',                    // --primary
  primaryDark: '#4f46e5',
  primaryGlow: 'rgba(99, 102, 241, 0.35)',

  cyan: '#06b6d4',                       // --cyan
  cyanDark: '#0891b2',
  cyanGlow: 'rgba(6, 182, 212, 0.35)',

  success: '#10b981',                    // --emerald
  emeraldGlow: 'rgba(16, 185, 129, 0.35)',
  warning: '#f59e0b',                    // --amber
  danger: '#f43f5e',                     // --rose
  info: '#38bdf8',                       // table th cyan

  text: '#f8fafc',                       // --text-main
  textSecondary: '#cbd5e1',              // --text-muted (slate-300)
  textMuted: '#94a3b8',                  // placeholder color
  labelBlue: '#93c5fd',                  // .nav-heading / .parameter-label
};

export const CHART_PALETTE = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

export const MATERIALS = [
  { id: 'Gold (Au)', name: 'Gold (Au)', mod: 1.05, category: 'Inorganic', color: '#6366f1' },
  { id: 'Liposome', name: 'Liposome', mod: 1.10, category: 'Lipid-based', color: '#06b6d4' },
  { id: 'PLGA Polymer', name: 'PLGA Polymer', mod: 1.02, category: 'Polymeric', color: '#10b981' },
  { id: 'Silica (SiO2)', name: 'Silica (SiO2)', mod: 0.95, category: 'Inorganic', color: '#f59e0b' },
  { id: 'Iron Oxide (Fe3O4)', name: 'Iron Oxide (Fe3O4)', mod: 0.92, category: 'Metal Oxide', color: '#f43f5e' },
  { id: 'Carbon Nanotube', name: 'Carbon Nanotube', mod: 0.88, category: 'Carbon-based', color: '#8b5cf6' },
  { id: 'Quantum Dot', name: 'Quantum Dot', mod: 0.85, category: 'Inorganic', color: '#ec4899' },
];

export const NP_TYPES = ['Polymeric', 'Lipid-based', 'Inorganic', 'Metal Oxide', 'Carbon-based'];

export const CELL_TYPES = [
  { id: 'HeLa', name: 'HeLa (Cervical Cancer)', mod: 1.12 },
  { id: 'Cancer MDA-MB-231', name: 'MDA-MB-231 (Breast Cancer)', mod: 1.15 },
  { id: 'Macrophage', name: 'Macrophage (Immune Cell)', mod: 1.08 },
  { id: 'HEK293', name: 'HEK293 (Kidney Epithelial)', mod: 0.94 },
  { id: 'Endothelial', name: 'Endothelial (Vascular)', mod: 0.90 },
];

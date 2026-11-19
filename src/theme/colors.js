export const COLORS = {
  // Core Design System Palette
  primary: '#287A50',       // Forest green buttons, active borders, headers
  secondary: '#DFF0E3',     // Soft mint cards, secondary buttons, badges
  coral: '#F47C5B',         // Pass Turn / Pause confirmation buttons & accents
  golden: '#F4C95D',        // Highlighted tiles ('M', 'A'), Highest Word card, trophy
  background: '#FFFDF7',    // Warm cream screen background
  wood: '#E9D5B3',          // Banner card, empty board cells, tile rack base
  tile: '#F7E9CF',          // Standard letter tile surface
  border: '#E9E6DE',        // Card borders, dividers, disabled states

  // Bonus Squares
  dl: '#BFE3F4',            // Double Letter
  tl: '#72B9DE',            // Triple Letter
  dw: '#F5B8B0',            // Double Word
  tw: '#EA746C',            // Triple Word

  // Neutrals & Text
  white: '#FFFFFF',
  textPrimary: '#1E2421',
  textSecondary: '#5F6B64',
  textMuted: '#8B9690',
  danger: '#B83A2D',        // End Game / Clear Games destructive button
  overlay: 'rgba(26, 28, 27, 0.72)',

  // Player Avatar Pastel Backgrounds (P1 - P4)
  playerAvatars: [
    { bg: '#DFF0E3', text: '#1E2421' }, // P1 - Mint
    { bg: '#FADBD8', text: '#1E2421' }, // P2 - Blush Pink
    { bg: '#F9E79F', text: '#1E2421' }, // P3 - Soft Yellow
    { bg: '#D6EAF8', text: '#1E2421' }, // P4 - Sky Blue
  ],
};
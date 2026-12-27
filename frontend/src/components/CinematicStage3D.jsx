import { useTheme } from '../context/ThemeContext'

/**
 * Completely static Forest Gold Luxury + Elegant Sculptural background.
 * Deep forest green & emerald dominant base with prominent champagne/antique gold
 * sculptural bevels, metallic seam accents, and refined shadow depth.
 * Zero animations, particles, bubbles, arcs, circles, or parallax.
 */
export default function CinematicStage3D() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background: isDark
          ? 'linear-gradient(155deg, #0B211B 0%, #102F27 36%, #1B4338 74%, #091B16 100%)'
          : 'linear-gradient(155deg, #F4ECDD 0%, #EFE5CE 52%, #E5D7B8 100%)',
      }}
    >
      {/* Primary architectural sculptural plane */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: 'polygon(0 0, 62% 0, 40% 100%, 0 100%)',
          background: isDark
            ? 'linear-gradient(135deg, rgba(27, 67, 56, 0.82) 0%, rgba(16, 47, 39, 0.42) 100%)'
            : 'linear-gradient(135deg, rgba(62, 105, 91, 0.1) 0%, rgba(244, 236, 221, 0.02) 100%)',
          boxShadow: isDark
            ? 'inset -2px 0 0 rgba(217, 182, 100, 0.42), 28px 0 70px rgba(4, 14, 11, 0.68)'
            : 'inset -2px 0 0 rgba(200, 162, 74, 0.42)',
        }}
      />

      {/* Secondary overlapping sculptural fold */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 28% 100%)',
          background: isDark
            ? 'linear-gradient(215deg, rgba(62, 105, 91, 0.28) 0%, rgba(27, 67, 56, 0.62) 52%, rgba(11, 33, 27, 0.9) 100%)'
            : 'linear-gradient(215deg, rgba(200, 162, 74, 0.14) 0%, rgba(62, 105, 91, 0.07) 100%)',
          boxShadow: isDark
            ? 'inset 2px 0 0 rgba(200, 162, 74, 0.45), -24px 0 64px rgba(4, 14, 11, 0.6)'
            : 'inset 2px 0 0 rgba(200, 162, 74, 0.38)',
        }}
      />

      {/* Prominent champagne / antique gold architectural bevel seam */}
      <div
        className="absolute inset-y-0 left-[46%] w-[3px] -skew-x-[14deg]"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, transparent 5%, rgba(200, 162, 74, 0.45) 22%, #D9B664 50%, rgba(200, 162, 74, 0.45) 78%, transparent 95%)'
            : 'linear-gradient(180deg, transparent 5%, rgba(200, 162, 74, 0.55) 35%, #C8A24A 55%, transparent 95%)',
          boxShadow: isDark ? '0 0 22px rgba(217, 182, 100, 0.38)' : '0 0 16px rgba(200, 162, 74, 0.28)',
        }}
      />

      {/* Secondary fine gold inlay */}
      <div
        className="absolute inset-y-0 left-[54%] w-px -skew-x-[14deg]"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, transparent 14%, rgba(217, 182, 100, 0.38) 48%, transparent 86%)'
            : 'linear-gradient(180deg, transparent 14%, rgba(200, 162, 74, 0.36) 48%, transparent 86%)',
        }}
      />

      {/* Subtle gold sculptural upper-right & lower-left depth wash */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 68% 48% at 80% 16%, rgba(217, 182, 100, 0.2) 0%, rgba(200, 162, 74, 0.06) 42%, transparent 72%), radial-gradient(ellipse 62% 45% at 14% 88%, rgba(200, 162, 74, 0.14) 0%, rgba(62, 105, 91, 0.18) 48%, transparent 76%)'
            : 'radial-gradient(ellipse 68% 48% at 80% 16%, rgba(200, 162, 74, 0.22) 0%, transparent 68%)',
        }}
      />
    </div>
  )
}

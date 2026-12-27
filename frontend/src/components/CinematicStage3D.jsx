import { useTheme } from '../context/ThemeContext'

/**
 * Completely static Forest Gold Luxury + Elegant Sculptural background.
 * Deep forest green & emerald base with muted champagne/antique gold sculptural
 * layers, refined shadows, and zero animations, particles, arcs, or parallax.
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
          ? 'linear-gradient(155deg, #0D261F 0%, #102F27 38%, #1B4338 72%, #0B211B 100%)'
          : 'linear-gradient(155deg, #F4ECDD 0%, #EFE5CE 52%, #E6D9BD 100%)',
      }}
    >
      {/* Primary architectural sculptural plane */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: 'polygon(0 0, 64% 0, 42% 100%, 0 100%)',
          background: isDark
            ? 'linear-gradient(135deg, rgba(27, 67, 56, 0.72) 0%, rgba(16, 47, 39, 0.35) 100%)'
            : 'linear-gradient(135deg, rgba(62, 105, 91, 0.09) 0%, rgba(244, 236, 221, 0.02) 100%)',
          boxShadow: isDark
            ? 'inset -1px 0 0 rgba(200, 162, 74, 0.14), 24px 0 60px rgba(6, 18, 14, 0.55)'
            : 'inset -1px 0 0 rgba(200, 162, 74, 0.22)',
        }}
      />

      {/* Secondary overlapping sculptural fold */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: 'polygon(54% 0, 100% 0, 100% 100%, 30% 100%)',
          background: isDark
            ? 'linear-gradient(215deg, rgba(62, 105, 91, 0.26) 0%, rgba(27, 67, 56, 0.58) 55%, rgba(13, 38, 31, 0.85) 100%)'
            : 'linear-gradient(215deg, rgba(200, 162, 74, 0.08) 0%, rgba(62, 105, 91, 0.06) 100%)',
          boxShadow: isDark
            ? 'inset 1px 0 0 rgba(200, 162, 74, 0.18), -20px 0 56px rgba(6, 18, 14, 0.5)'
            : 'inset 1px 0 0 rgba(200, 162, 74, 0.2)',
        }}
      />

      {/* Muted antique gold architectural seam highlight */}
      <div
        className="absolute inset-y-0 left-[46%] w-px -skew-x-[14deg]"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, transparent 8%, rgba(200, 162, 74, 0.28) 38%, rgba(200, 162, 74, 0.16) 72%, transparent 94%)'
            : 'linear-gradient(180deg, transparent 8%, rgba(200, 162, 74, 0.32) 42%, transparent 92%)',
        }}
      />

      {/* Subtle static champagne-gold ambient depth wash */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 70% 50% at 78% 20%, rgba(200, 162, 74, 0.09) 0%, transparent 65%), radial-gradient(ellipse 80% 60% at 15% 85%, rgba(62, 105, 91, 0.18) 0%, transparent 70%)'
            : 'radial-gradient(ellipse 70% 50% at 78% 20%, rgba(200, 162, 74, 0.12) 0%, transparent 65%)',
        }}
      />
    </div>
  )
}

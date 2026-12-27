import { useTheme } from '../context/ThemeContext'

/**
 * Clean, uninterrupted deep forest-green background stage.
 * No bubble arcs, circles, floating shapes, or decorative clutter.
 */
export default function CinematicStage3D() {
  const { theme } = useTheme()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 transition-colors duration-700"
      style={{
        background:
          theme === 'dark'
            ? 'radial-gradient(ellipse at 50% 18%, rgba(62, 105, 91, 0.28) 0%, #1B4338 48%, #102F27 100%)'
            : 'radial-gradient(ellipse at 50% 18%, rgba(62, 105, 91, 0.12) 0%, #EFE5CE 55%, #F4ECDD 100%)',
      }}
    />
  )
}

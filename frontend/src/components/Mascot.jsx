import Kyra3D from './Kyra3D'

/**
 * Unified Kyra wrapper: renders the exact 3D Kyra across every page,
 * header, popup, and assistant interface (no 2D/duplicate replacements).
 */
export default function Mascot({
  state = 'idle',
  size = 120,
  className = '',
  trackCursor = true,
  message = '',
}) {
  return (
    <Kyra3D
      state={state}
      size={size}
      trackCursor={trackCursor}
      interactive360={size >= 60}
      className={className}
      message={message}
    />
  )
}

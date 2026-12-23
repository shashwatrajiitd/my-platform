import { useCallback, useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'

export function Hold({ approve, progress }: { approve: () => void; progress: (n: number) => void }) {
  const frame = useRef(0),
    button = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  const callback = useRef(approve)
  callback.current = approve
  const output = useRef(progress)
  output.current = progress
  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    output.current(0)
    button.current?.style.setProperty('--held', '0%')
  }, [])
  function begin() {
    if (frame.current) return
    const start = performance.now()
    function step(now: number) {
      const value = Math.min(1, Math.max(0, (now - start) / 760))
      button.current?.style.setProperty('--held', value * 100 + '%')
      progress(value)
      if (value < 1) frame.current = requestAnimationFrame(step)
      else {
        cancel()
        callback.current()
      }
    }
    frame.current = requestAnimationFrame(step)
  }
  useEffect(() => {
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('blur', cancel)
      cancel()
    }
  }, [cancel])
  return (
    <button
      className="pill solid atl-hold"
      ref={button}
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId)
          begin()
        }
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onPointerUp={cancel}
      onBlur={cancel}
      onKeyDown={(e) => {
        if ([' ', 'Enter'].includes(e.key)) {
          e.preventDefault()
          if (!e.repeat) begin()
        }
      }}
      onKeyUp={(e) => {
        if ([' ', 'Enter'].includes(e.key)) {
          e.preventDefault()
          cancel()
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) {
          if (ready) callback.current()
          else setReady(true)
        }
      }}
    >
      {ready ? 'Confirm approval' : 'Hold to approve'} <Check size={16} />
    </button>
  )
}

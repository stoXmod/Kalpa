import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'

export function ImageLightbox({
  images,
  index,
  alt,
  onClose,
  onIndexChange,
}: {
  images: string[]
  index: number
  alt: string
  onClose: () => void
  onIndexChange: (i: number) => void
}) {
  const [scale, setScale] = useState(1)
  const [tx, setTx] = useState(0)
  const [ty, setTy] = useState(0)
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null)

  const reset = () => {
    setScale(1)
    setTx(0)
    setTy(0)
  }

  useEffect(() => {
    reset()
  }, [index])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndexChange((index + 1) % images.length)
      if (e.key === 'ArrowLeft') onIndexChange((index - 1 + images.length) % images.length)
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(5, s + 0.5))
      if (e.key === '-') setScale((s) => Math.max(1, s - 0.5))
      if (e.key === '0') reset()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, images.length, onClose, onIndexChange])

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    setScale((s) => Math.min(5, Math.max(1, s + (e.deltaY < 0 ? 0.2 : -0.2))))
  }

  const onDoubleClick = () => {
    if (scale === 1) setScale(2)
    else reset()
  }

  const dist = (a: React.Touch, b: React.Touch) =>
    Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = { dist: dist(e.touches[0], e.touches[1]), scale }
    } else if (e.touches.length === 1 && scale > 1) {
      dragRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx, ty }
    }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const d = dist(e.touches[0], e.touches[1])
      const next = Math.min(5, Math.max(1, pinchRef.current.scale * (d / pinchRef.current.dist)))
      setScale(next)
      if (next === 1) {
        setTx(0)
        setTy(0)
      }
    } else if (e.touches.length === 1 && dragRef.current) {
      setTx(dragRef.current.tx + (e.touches[0].clientX - dragRef.current.x))
      setTy(dragRef.current.ty + (e.touches[0].clientY - dragRef.current.y))
    }
  }
  const onTouchEnd = () => {
    pinchRef.current = null
    dragRef.current = null
  }

  const onMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return
    dragRef.current = { x: e.clientX, y: e.clientY, tx, ty }
  }
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return
    setTx(dragRef.current.tx + (e.clientX - dragRef.current.x))
    setTy(dragRef.current.ty + (e.clientY - dragRef.current.y))
  }
  const onMouseUp = () => {
    dragRef.current = null
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center select-none"
      style={{ background: 'rgba(0,0,0,0.92)' }}
    >
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-3 right-3 h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center z-10"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="absolute top-3 left-3 flex gap-2 z-10">
        <button
          onClick={() => setScale((s) => Math.min(5, s + 0.5))}
          aria-label="Zoom in"
          className="h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
        >
          <ZoomIn className="h-5 w-5" />
        </button>
        <button
          onClick={() => {
            const n = Math.max(1, scale - 0.5)
            setScale(n)
            if (n === 1) {
              setTx(0)
              setTy(0)
            }
          }}
          aria-label="Zoom out"
          className="h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
        >
          <ZoomOut className="h-5 w-5" />
        </button>
        <span className="h-10 px-3 rounded-full bg-white/15 text-white text-[12px] inline-flex items-center">
          {Math.round(scale * 100)}%
        </span>
      </div>

      {images.length > 1 && (
        <>
          <button
            onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
            aria-label="Previous"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center z-10"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            onClick={() => onIndexChange((index + 1) % images.length)}
            aria-label="Next"
            className="absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center z-10"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        className="w-full h-full flex items-center justify-center overflow-hidden touch-none"
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <img
          src={images[index]}
          alt={alt}
          draggable={false}
          onDoubleClick={onDoubleClick}
          style={{
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            // eslint-disable-next-line react-hooks/refs
            transition: dragRef.current || pinchRef.current ? 'none' : 'transform 0.15s ease-out',
            cursor: scale > 1 ? 'grab' : 'zoom-in',
            maxWidth: '92vw',
            maxHeight: '88vh',
          }}
          className="object-contain"
        />
      </div>
    </div>,
    document.body,
  )
}

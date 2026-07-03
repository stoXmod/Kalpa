import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export function CopyButton({
  text,
  tooltip = 'Copy',
  size = 12,
}: {
  text: string
  tooltip?: string
  size?: number
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative group inline-flex items-center">
      <button
        onClick={handleCopy}
        className="p-1 rounded hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600"
        title={tooltip}
      >
        {copied ? <Check size={size} /> : <Copy size={size} />}
      </button>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
        {copied ? 'Copied!' : tooltip}
      </div>
    </div>
  )
}

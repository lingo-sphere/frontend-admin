// Trình phát audio hỗ trợ hiển thị tổng thời lượng và tua (seek) chính xác cho file WebM ghi âm từ trình duyệt.
import { useEffect, useRef, useState } from 'react'

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels || 1)
  const sampleRate = buffer.sampleRate
  const length = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = length * blockAlign
  const arrayBuffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(arrayBuffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c))
  }

  let offset = 44
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export function SeekableAudioPlayer({
  src,
  className = 'w-full h-10',
  onError,
}: {
  src: string
  className?: string
  onError?: () => void
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [resolvedSrc, setResolvedSrc] = useState(src)

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null
    setResolvedSrc(src)

    if (!src) return

    const convertToSeekableWav = async () => {
      try {
        const response = await fetch(src)
        if (!response.ok) return
        const arrayBuffer = await response.arrayBuffer()
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return
        const ctx = new AudioCtx()
        try {
          const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
          const wavBlob = encodeWavFromAudioBuffer(decoded)
          objectUrl = URL.createObjectURL(wavBlob)
          if (active) {
            setResolvedSrc(objectUrl)
          } else {
            URL.revokeObjectURL(objectUrl)
          }
        } finally {
          await ctx.close().catch(() => undefined)
        }
      } catch {
        // Fallback giữ nguyên src gốc nếu không decode được (ví dụ CORS)
      }
    }

    void convertToSeekableWav()

    return () => {
      active = false
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [src])

  const handleLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.duration === Infinity || Number.isNaN(audio.duration)) {
      const fixDuration = () => {
        audio.ontimeupdate = null
        audio.currentTime = 0
      }
      audio.ontimeupdate = fixDuration
      audio.currentTime = 1e101
    }
  }

  return (
    <audio
      ref={audioRef}
      key={resolvedSrc}
      controls
      preload="metadata"
      src={resolvedSrc}
      onLoadedMetadata={handleLoadedMetadata}
      onError={onError}
      className={className}
    />
  )
}

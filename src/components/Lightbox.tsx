import { X } from 'lucide-react'
import { imageUrl } from '../data/shop'

type LightboxProps = { imageId: string; onClose: () => void }

export function Lightbox({ imageId, onClose }: LightboxProps) {
  return <div className="lightbox" onClick={onClose}>
    <button aria-label="Close image" onClick={onClose}><X /></button>
    <img src={imageUrl(imageId, 1600)} alt="Expanded barbershop gallery" />
  </div>
}

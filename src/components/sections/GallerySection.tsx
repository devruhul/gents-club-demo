import { Image as ImageIcon } from 'lucide-react'
import { galleryImages, imageUrl } from '../../data/shop'

type GallerySectionProps = { onOpenImage: (imageId: string) => void }

export function GallerySection({ onOpenImage }: GallerySectionProps) {
  return <section className="section gallery-section" id="gallery">
    <div className="section-kicker">03 / THE WORK</div>
    <div className="section-heading"><h2>Fresh from<br /><em>the chair.</em></h2><p>A look at the craft, the details and the atmosphere. Your next cut starts here.</p></div>
    <div className="gallery-grid">
      {galleryImages.map((imageId, index) => <button className={`gallery-item gallery-${index + 1}`} key={imageId} onClick={() => onOpenImage(imageId)} aria-label="View gallery image">
        <img src={imageUrl(imageId, 1000)} alt={`Barbershop portfolio example ${index + 1}`} />
        <span><ImageIcon size={17} /> View image</span>
      </button>)}
    </div>
  </section>
}

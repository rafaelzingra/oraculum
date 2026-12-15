import { useEffect, useRef, useState } from 'react'
import { Button, Message } from './Visual'
import { categoryEmoji, type Product } from '../types/product'
import { PhotoCredit } from './ProductThumb'
import { choosePhoto, loadPhotoOptions, removePhoto, type PhotoOption } from '../services/productPhoto'

type ProductPhotoDialogProps = {
  product: Product
  onChange: (product: Product) => void
  onClose: () => void
}

/** Diálogo "Photo" do catálogo (Feature 041, US2): escolher outra foto, usar o ícone ou remover a foto. */
export function ProductPhotoDialog({ product, onChange, onClose }: ProductPhotoDialogProps) {
  const [options, setOptions] = useState<PhotoOption[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const active = useRef(true)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    active.current = true
    heading.current?.focus()
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    void loadPhotoOptions(product.id).then((result) => {
      if (!active.current) return
      if (result.ok) {
        setOptions(result.options)
        setError(null)
      } else {
        setOptions([])
        setError('Could not load photos. Try again.')
      }
    })
  }, [product.id, attempt])

  async function choose(option: PhotoOption) {
    setWorking(true)
    const result = await choosePhoto(product.id, option)
    if (!active.current) return
    setWorking(false)
    if (!result.ok) {
      setError('Could not save the photo. Try again.')
      return
    }
    onChange({ ...product, photoUrl: result.photoUrl, photoPending: false,
      photographer: result.photographer, photographerUrl: result.photographerUrl })
    onClose()
  }

  async function switchToIcon() {
    setWorking(true)
    const removed = await removePhoto(product.id)
    if (!active.current) return
    setWorking(false)
    if (!removed) {
      setError('Could not remove the photo. Try again.')
      return
    }
    onChange({ ...product, photoUrl: null, photoPending: false, photographer: null, photographerUrl: null })
    onClose()
  }

  return (
    <div className="photo-dialog" role="dialog" aria-label={`Photo for ${product.name}`}>
      <h3 ref={heading} tabIndex={-1}>Photo for {product.name}</h3>
      {options === null && <Message>Loading photos...</Message>}
      {error && <Message tone="error">{error}</Message>}
      {options !== null && (
        <ul className="photo-options">
          {options.map((option) => (
            <li key={option.sourceId}>
              <button type="button" className="photo-option" disabled={working}
                aria-label={`Use photo by ${option.photographer}`} onClick={() => void choose(option)}>
                <img src={option.url} alt="" width={64} height={64} loading="lazy" referrerPolicy="no-referrer" />
                <span>{option.photographer}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="photo-option" disabled={working} onClick={() => void switchToIcon()}>
              <span className="product-thumb product-thumb--icon" aria-hidden="true">{categoryEmoji(product.category)}</span>
              <span>Use icon</span>
            </button>
          </li>
        </ul>
      )}
      <PhotoCredit visible={Boolean(options && options.length > 0)} />
      <div className="item-actions">
        {error && <Button type="button" variant="secondary" disabled={working} onClick={() => { setOptions(null); setError(null); setAttempt((n) => n + 1) }}>Try again</Button>}
        {product.photoUrl && <Button type="button" variant="danger" disabled={working} onClick={() => void switchToIcon()}>Remove photo</Button>}
        <Button type="button" variant="secondary" disabled={working} onClick={onClose}>Close photos</Button>
      </div>
    </div>
  )
}

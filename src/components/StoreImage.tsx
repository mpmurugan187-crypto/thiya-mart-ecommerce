import { useState, type ImgHTMLAttributes } from 'react'
import { imageSrc } from '@/data/products'

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  path: string
  width: number
  height?: number
}

export function StoreImage({ path, width, height, alt, srcSet, ...props }: Props) {
  const [fallback, setFallback] = useState<string>()
  const [failed, setFailed] = useState<string>()
  const useOriginal = fallback === path
  if (failed === path) return null

  return (
    <img
      {...props}
      src={useOriginal ? path : imageSrc(path, width, height)}
      srcSet={useOriginal ? undefined : srcSet}
      alt={alt}
      onError={() => {
        if (path.startsWith('/img/') && !useOriginal) {
          setFallback(path)
        } else {
          setFailed(path)
        }
      }}
    />
  )
}

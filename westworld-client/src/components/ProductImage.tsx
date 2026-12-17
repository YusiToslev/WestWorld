import { useEffect, useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  category?: string;
}

export default function ProductImage({ src, alt }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gray-100 text-xs font-medium text-gray-400">
        No Image
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}
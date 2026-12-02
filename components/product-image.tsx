import Image from "next/image";

export function ProductImage({
  src,
  alt,
  priority = false,
  sizes = "(min-width: 1024px) 40vw, 100vw",
}: {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  if (!src.startsWith("/")) {
    return <img src={src} alt={alt} className="h-full w-full object-cover" />;
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className="object-cover" />;
}

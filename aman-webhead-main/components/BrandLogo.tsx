import Image from "next/image";

type BrandLogoProps = {
  alt?: string;
  priority?: boolean;
  className?: string;
};

/** Shared primary AmanWebHead wordmark. Parent containers control its rendered width. */
export default function BrandLogo({
  alt = "AmanWebHead",
  priority = false,
  className,
}: BrandLogoProps) {
  return (
    <Image
      src="/assets/amanwebhead-primary-logo.webp"
      alt={alt}
      width={888}
      height={276}
      sizes="(max-width: 767px) 48vw, (max-width: 1023px) 160px, 190px"
      priority={priority}
      className={className}
      draggable={false}
    />
  );
}

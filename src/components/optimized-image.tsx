import Image, { type ImageProps } from "next/image";
import { canOptimizeImageSource } from "@/lib/optimized-image-hosts";

export function OptimizedImage(props: ImageProps) {
  const { alt, ...imageProps } = props;
  const isRemote = typeof imageProps.src === "string" && /^https?:\/\//i.test(imageProps.src);
  const canOptimize =
    !isRemote &&
    (typeof imageProps.src !== "string" || canOptimizeImageSource(imageProps.src));

  return (
    <Image
      {...imageProps}
      alt={alt}
      unoptimized={imageProps.unoptimized ?? !canOptimize}
    />
  );
}

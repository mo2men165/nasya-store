export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("https://images.unsplash.com/")) {
    return `${src.split("?")[0]}?auto=format&fit=max&w=${width}&q=${quality ?? 70}`;
  }
  return src;
}

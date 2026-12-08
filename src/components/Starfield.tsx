import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import "./Starfield.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
const motionPreference = "portfolio:animate-stars";

const layers = [
  { count: 54, drift: 8, parallax: 0.18, size: 5, opacity: 0.4, glint: false },
  { count: 27, drift: 17, parallax: 0.43, size: 8, opacity: 0.62, glint: false },
  { count: 9, drift: 31, parallax: 0.72, size: 22, opacity: 0.89, glint: true },
  { count: 6, drift: 42, parallax: 0.86, size: 24, opacity: 0.96, glint: true },
];

const sample = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 78.233 + salt) * 43758.5453;
  return value - Math.floor(value);
};

const makeSprite = (color: string, glint: boolean) => {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  ctx.translate(48, 48);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
  halo.addColorStop(0, "rgba(255,255,255,0.98)");
  halo.addColorStop(glint ? 0.09 : 0.28, `rgba(${color},0.75)`);
  halo.addColorStop(glint ? 0.23 : 0.55, `rgba(${color},0.18)`);
  halo.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(-48, -48, 96, 96);

  if (glint) {
    const rays = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
    rays.addColorStop(0, "#fffefb");
    rays.addColorStop(0.12, "rgba(242,249,255,0.97)");
    rays.addColorStop(0.42, `rgba(${color},0.62)`);
    rays.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = rays;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.quadraticCurveTo(1, -2, 35, 0);
    ctx.quadraticCurveTo(1, 2, 0, 40);
    ctx.quadraticCurveTo(-1, 2, -35, 0);
    ctx.quadraticCurveTo(-1, -2, 0, -40);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return sprite;
};

const Starfield = () => {
  const fieldRef = useRef<HTMLDivElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia(motionQuery).matches,
  );
  const [animateStars, setAnimateStars] = useState(() => {
    try {
      return window.sessionStorage.getItem(motionPreference) === "true";
    } catch {
      return false;
    }
  });
  const reduceMotion = prefersReducedMotion && !animateStars;

  useEffect(() => {
    const motion = window.matchMedia(motionQuery);
    const onChange = () => setPrefersReducedMotion(motion.matches);
    motion.addEventListener("change", onChange);
    return () => motion.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const planes = Array.from(field.querySelectorAll<HTMLElement>(".starfield-plane"));
    const tracks = Array.from(field.querySelectorAll<HTMLElement>(".starfield-track"));
    const dot = makeSprite("174, 200, 242", false);
    const coolGlint = makeSprite("151, 209, 255", true);
    const warmGlint = makeSprite("255, 213, 157", true);
    let tileWidth = 0;
    let tileHeight = 0;
    let pixelRatio = 0;
    let target = reduceMotion ? 0 : window.scrollY;
    let camera = target;
    let velocity = 0;
    let previousTime = 0;
    let frame = 0;

    const paintScroll = () => {
      if (!tileHeight) return;
      planes.forEach((plane, index) => {
        const { parallax } = layers[index];
        const pixels = (camera * parallax) % tileHeight;
        const y = pixels < 0 ? -tileHeight - pixels : -pixels;
        plane.style.transform = `translate3d(${-velocity * parallax * 14}px, ${y}px, 0)`;
      });
    };

    const tick = (time: number) => {
      const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16.7;
      previousTime = time;
      const movement = (target - camera) * (1 - Math.exp(-elapsed / 80));
      camera += movement;
      const speed = Math.max(-1, Math.min(1, movement / (Math.max(1, elapsed) * 1.6)));
      velocity += (speed - velocity) * (1 - Math.exp(-elapsed / 100));

      if (Math.abs(target - camera) < 0.1 && Math.abs(velocity) < 0.005) {
        camera = target;
        velocity = previousTime = frame = 0;
        paintScroll();
        return;
      }

      paintScroll();
      frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      target = window.scrollY;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const width = tracks[0].clientWidth;
      const height = field.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (!width || !height || (width === tileWidth && height === tileHeight && ratio === pixelRatio)) return;
      tileWidth = width;
      tileHeight = height;
      pixelRatio = ratio;
      const density = Math.min(1, Math.max(0.58, field.clientWidth / 1200));
      const tile = document.createElement("canvas");
      tile.width = Math.round(width * ratio);
      tile.height = Math.round(tileHeight * ratio);
      const ctx = tile.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      tracks.forEach((track, depth) => {
        const layer = layers[depth];
        const count = Math.round(layer.count * density);
        ctx.clearRect(0, 0, width, tileHeight);
        for (let index = 0; index < count; index++) {
          const seed = index + depth * 100;
          const position = sample(seed, 7);
          const side = (index + depth) % 2;
          const x = (layer.glint ? side * 0.64 + position * 0.32 + 0.02 : position) * width;
          const y = (index + sample(seed, 19)) / count * tileHeight;
          const size = layer.size * (0.65 + sample(seed, 31) * 0.55);
          const radius = size / 2;
          const center = (x - width / 2) / (width * 0.23);
          ctx.globalAlpha = layer.opacity * (0.61 + sample(seed, 43) * 0.39) *
            (1 - 0.53 * Math.exp(-(center ** 2)));

          const sprite = layer.glint ? (index % 4 === 0 ? warmGlint : coolGlint) : dot;
          ctx.drawImage(sprite, x - radius, y - radius, size, size);
          // Preserve any glow that crosses the seam of the repeating texture.
          if (y < radius) ctx.drawImage(sprite, x - radius, y - radius + tileHeight, size, size);
          if (y + radius > tileHeight) ctx.drawImage(sprite, x - radius, y - radius - tileHeight, size, size);
        }

        track.style.backgroundImage = `url(${tile.toDataURL()})`;
        track.style.setProperty("--star-tile-height", `${tileHeight}px`);
        track.style.setProperty("--star-drift-duration", `${tileHeight / layer.drift}s`);
        track.style.setProperty("--star-sway-duration", `${12 - depth * 2}s`);
        track.style.setProperty("--star-pulse-duration", `${2.8 + depth * 0.45}s`);
      });

      paintScroll();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(field);
    if (!reduceMotion) window.addEventListener("scroll", onScroll, { passive: true });
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduceMotion]);

  const toggleMotion = () => {
    const next = !animateStars;
    setAnimateStars(next);
    try {
      window.sessionStorage.setItem(motionPreference, String(next));
    } catch {
      // The toggle still works for the current page when storage is unavailable.
    }
  };

  return (
    <>
      <div ref={fieldRef} data-motion={reduceMotion ? "off" : "on"} aria-hidden="true" className="starfield pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {layers.map((layer) => (
          <div className="starfield-plane" key={layer.drift}>
            <div className="starfield-track" />
          </div>
        ))}
      </div>
      {prefersReducedMotion && (
        <button
          type="button"
          aria-pressed={animateStars}
          onClick={toggleMotion}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/80 px-3 py-2 text-xs text-neutral-200 backdrop-blur-md transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-sky-200/40 aria-pressed:text-sky-100"
        >
          <Sparkles aria-hidden="true" className="size-3.5" />
          Animate stars
        </button>
      )}
    </>
  );
};

export default Starfield;

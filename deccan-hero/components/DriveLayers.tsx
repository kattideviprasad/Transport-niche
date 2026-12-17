/*
 * DOM for the driving illusion. Everything sits inside an "image space": a box
 * the size of the source plates (3061x1312) scaled exactly like object-fit:
 * cover, so children can be placed in the plate's own pixel coordinates and stay
 * glued to the photo at any viewport size.
 */

import Image from "next/image";
import { MOTION, LANE_POOLS, STUD_POOLS } from "@/lib/drive";
import { cappedSizes } from "@/lib/sizes";

export function ImageSpace({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`image-space ${className}`}>{children}</div>;
}

type PlateKey = keyof typeof MOTION.plates;

/**
 * A transparent plate cropped to its content, put back at its original
 * plate-pixel position (use inside <ImageSpace>). Same pixels as the full plate,
 * a fraction of the GPU blending.
 */
export function Cut({
  k,
  className = "",
  imgClassName = "",
  alt = "",
  day = false,
  style,
}: {
  k: PlateKey;
  className?: string;
  imgClassName?: string;
  alt?: string;
  /** Day plates gate the intro and load first. */
  day?: boolean;
  style?: React.CSSProperties;
}) {
  const c = MOTION.plates[k];
  // Rough on-screen width: the plate is drawn ~110% of the viewport wide or more.
  const vw = Math.max(20, Math.ceil((c.w / MOTION.image.w) * 115));
  return (
    <div className={`plate-cut ${className}`} style={{ left: c.x, top: c.y, width: c.w, height: c.h, ...style }}>
      <Image
        src={`/hero/crop/${k}.png`}
        alt={alt}
        fill
        sizes={cappedSizes(vw)}
        quality={82}
        draggable={false}
        className={imgClassName}
        loading="eager"
        data-scene
        {...(day ? { preload: true, fetchPriority: "high" as const, "data-day": "" } : {})}
      />
    </div>
  );
}

/** Moving lane dashes and road studs (positions are written by lib/drive.ts). */
export function RoadMarks() {
  return (
    <ImageSpace className="road-marks">
      {LANE_POOLS.map((n, li) =>
        Array.from({ length: n }, (_, j) => <span key={`d${li}-${j}`} data-dash={li} className="dash" />),
      )}
      {STUD_POOLS.map((n, si) =>
        Array.from({ length: n }, (_, j) => <span key={`s${si}-${j}`} data-stud={si} className="stud" />),
      )}
    </ImageSpace>
  );
}

const TEX = MOTION.wheel.tex;

/** Spinning wheels, laid exactly over the photo's own wheels (use inside <ImageSpace>). */
export function Wheels() {
  return (
    <>
      {MOTION.wheels.map((w) => (
        <div key={w.id} className="wheel" style={{ left: w.cx, top: w.cy }}>
          {/* Squash the circle into the wheel's ellipse (3/4 view). */}
          <div
            className="wheel-ellipse"
            style={{
              width: TEX,
              height: TEX,
              marginLeft: -TEX / 2,
              marginTop: -TEX / 2,
              transform: `rotate(${w.tilt}deg) scale(${(2 * w.rx) / TEX}, ${(2 * w.ry) / TEX})`,
            }}
          >
            <div className="wheel-spin">
              {/* eslint-disable @next/next/no-img-element -- tiny pre-sized textures, no optimisation needed */}
              <div className="wheel-day">
                <img src={`/hero/motion/wheel-${w.id}.png`} alt="" draggable={false} />
                <img src={`/hero/motion/wheel-${w.id}-blur.png`} alt="" draggable={false} className="wheel-blur" />
              </div>
              <div className="wheel-night scene-night">
                <img src={`/hero/motion/wheel-${w.id}-night.png`} alt="" draggable={false} />
                <img src={`/hero/motion/wheel-${w.id}-night-blur.png`} alt="" draggable={false} className="wheel-blur" />
              </div>
            </div>
            {/* Lighting stays fixed while the wheel turns under it. */}
            <img src={`/hero/motion/wheel-${w.id}-shade.png`} alt="" draggable={false} className="wheel-shade" />
            {/* eslint-enable @next/next/no-img-element */}
          </div>
        </div>
      ))}
    </>
  );
}

/** Distance haze over the truck's silhouette; its opacity is driven by depth (use inside <ImageSpace>). */
export function TruckFog() {
  const t = MOTION.plates["04-truck"];
  return <div className="truck-fog" style={{ left: t.x, top: t.y, width: t.w, height: t.h }} />;
}

/** Warm band that sweeps across the truck, masked to the truck's silhouette (use inside <ImageSpace>). */
export function StreetlightSweep() {
  const t = MOTION.plates["04-truck"];
  return (
    <div className="sweep-strength" style={{ left: t.x, top: t.y, width: t.w, height: t.h }}>
      <div className="sweep-mask">
        <div className="sweep-band" />
      </div>
    </div>
  );
}

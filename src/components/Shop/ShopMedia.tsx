"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ShopColor } from "@/lib/shop-colors";
import styles from "./ShopMedia.module.css";

const bluePhotos = Array.from({ length: 8 }, (_, index) => `/shop/2%20ball%20blue/${index + 1}.JPG`);
const blueVideo = "/shop/2%20ball%20blue/video%20rotation.MOV";

export function ShopMedia({ color }: { color: ShopColor }) {
  const photos = color.name === "Blue"
    ? [
        ...bluePhotos.map((src, index) => ({
          src,
          alt: `${color.displayName} TrueRack product view ${index + 1}`,
          type: "image" as const,
        })),
        {
          src: blueVideo,
          alt: `${color.displayName} TrueRack rotation video`,
          type: "video" as const,
        },
      ]
    : color.photos.map((id, index) => ({
        src: `/shop/rack-${id}.webp`,
        alt: `${color.hasColorPhoto ? color.displayName + " TrueRack" : "TrueRack product reference"} product view ${index + 1}`,
        type: "image" as const,
      }));
  const [selected, setSelected] = useState(0);
  const [videoError, setVideoError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const photo = photos[selected];

  function selectPhoto(index: number) {
    setSelected(index);
    setVideoError("");

    if (photos[index].type === "video") {
      const playback = videoRef.current?.play();
      if (playback) {
        void playback.catch(() => setVideoError("The video could not be played in this browser."));
      }
    } else {
      videoRef.current?.pause();
    }
  }

  return (
    <div className={styles.media}>
      <div className={styles.thumbnails} role="group" aria-label="Product views">
        {photos.map((item, index) => <button key={item.src} type="button" onClick={() => selectPhoto(index)} aria-label={`Show product view: ${item.alt}`} aria-pressed={selected === index} className={styles.thumbnail}>
          {item.type === "video" ? (
            <div className={styles.videoThumbnail}>
              <Image src={bluePhotos[0]} alt="" fill sizes="80px" className={styles.thumbImage} />
            </div>
          ) : (
            <Image src={item.src} alt="" fill sizes="80px" className={styles.thumbImage} />
          )}
        </button>)}
      </div>
      <div id="shop-product-view" className={styles.viewer} role="region" aria-label="Selected product view">
        {photo.type === "image" && (
          <Image src={photo.src} alt={photo.alt} width={2000} height={1334} sizes="(min-width: 1280px) 480px, (min-width: 768px) 40vw, 100vw" className={styles.photo} />
        )}
        {color.name === "Blue" && (
          <video
            ref={videoRef}
            src={blueVideo}
            aria-label={`${color.displayName} TrueRack rotation video`}
            playsInline
            preload="metadata"
            poster={bluePhotos[0]}
            className={styles.photo}
            hidden={photo.type !== "video"}
          />
        )}
      </div>
      {videoError && photo.type === "video" && <p role="status">{videoError}</p>}
    </div>
  );
}

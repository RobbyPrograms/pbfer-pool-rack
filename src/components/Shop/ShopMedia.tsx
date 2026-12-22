"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ShopColor } from "@/lib/shop-colors";
import styles from "./ShopMedia.module.css";

const bluePhotos = Array.from({ length: 8 }, (_, index) => `/shop/2%20ball%20blue%20upgrade/${index + 1}.JPG`);

export function ShopMedia({ color }: { color: ShopColor }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photos = color.name === "Blue"
    ? bluePhotos.map((src, index) => ({
        src,
        alt: `${color.displayName} TrueRack product view ${index + 1}`,
      }))
    : color.photos.map((id, index) => ({
        src: `/shop/rack-${id}.webp`,
        alt: `${color.hasColorPhoto ? color.displayName + " TrueRack" : "TrueRack product reference"} product view ${index + 1}`,
      }));
  const [selected, setSelected] = useState(0);
  const photo = photos[selected];

  return (
    <div className={styles.media}>
      <div className={styles.thumbnails} role="group" aria-label="Product views">
        {photos.map((item, index) => <button key={item.src} type="button" onClick={() => setSelected(index)} aria-label={`Show product view: ${item.alt}`} aria-pressed={selected === index} className={styles.thumbnail}>
          <Image src={item.src} alt="" fill sizes="80px" className={styles.thumbImage} />
        </button>)}
      </div>
      <div id="shop-product-view" className={styles.viewer} role="region" aria-label="Selected product view">
        <button
          type="button"
          className={styles.viewerButton}
          onClick={() => dialog.current?.showModal()}
          aria-label={`View full-size image: ${photo.alt}`}
          aria-haspopup="dialog"
        >
          <Image src={photo.src} alt={photo.alt} width={2000} height={1334} sizes="(min-width: 1280px) 480px, (min-width: 768px) 40vw, 100vw" className={styles.photo} />
          <span className={styles.zoomHint} aria-hidden="true">View full size ⤢</span>
        </button>
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={`Full-size product image: ${photo.alt}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.dialogContent}>
          <button
            type="button"
            className={styles.close}
            onClick={() => dialog.current?.close()}
            aria-label="Close full-size image"
            autoFocus
          >
            Close ×
          </button>
          <Image
            src={photo.src}
            alt={photo.alt}
            width={6000}
            height={4000}
            sizes="95vw"
            className={styles.enlarged}
          />
        </div>
      </dialog>
    </div>
  );
}

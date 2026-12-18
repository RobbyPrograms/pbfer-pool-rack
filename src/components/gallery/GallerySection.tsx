"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./GallerySection.module.css";

const photos = [
  { image: "/shop/2%20ball%20blue%20upgrade/1.JPG", label: "2-Ball Blue TrueRack", alt: "Close-up product photo of the blue 2-Ball TrueRack on an off-white background" },
  { image: "/shop/2%20ball%20blue%20upgrade/4.JPG", label: "Blue TrueRack Detail", alt: "Detail photo of the blue 2-Ball TrueRack on an off-white background" },
  { image: "/shop/2%20ball%20blue%20upgrade/7.JPG", label: "2-Ball Blue Close-Up", alt: "Close-up photo of the blue 2-Ball TrueRack on an off-white background" },
];

export function GallerySection() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);

  function openPhoto(index: number) {
    setSelected(index);
    dialog.current?.showModal();
  }

  return (
    <section id="gallery" aria-labelledby="gallery-title" className={styles.section}>
      <div className={styles.content}>
        <header className={styles.heading}>
          <p className="kicker">The Built True Gallery</p>
          <h2 id="gallery-title" className="display">Built To Stand <span className={styles.accent}>Out.</span></h2>
          <p className={styles.subtitle}>A closer look at our 2-Ball Blue TrueRack.</p>
        </header>

        <div className={styles.grid}>
          {photos.map((photo, index) => (
            <button key={photo.label} type="button" onClick={() => openPhoto(index)} className={`${styles.card} ${index === 0 ? styles.featured : ""}`} aria-label={`Enlarge photo: ${photo.label}`} aria-haspopup="dialog">
              <div className={styles.imageFrame}>
                <Image src={photo.image} alt={photo.alt} fill sizes={index === 0 ? "(min-width: 1280px) 720px, (min-width: 768px) 57vw, 100vw" : "(min-width: 1280px) 480px, (min-width: 768px) 38vw, 100vw"} className={styles.image} />
              </div>
              <span className={styles.caption}>{photo.label}<span className={styles.arrow} aria-hidden="true">↗</span></span>
            </button>
          ))}
        </div>

        <div className={styles.productCta}>
          <h3>2-Ball Blue <span className={styles.accent}>TrueRack</span></h3>
          <p>Our currently available TrueRack.</p>
          <Link href="/#shop" className={styles.cta}>Shop the 2-Ball Blue</Link>
        </div>
      </div>

      <dialog ref={dialog} className={styles.dialog} aria-label={photos[selected].label} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className={styles.dialogContent}>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close enlarged photo" autoFocus>Close ×</button>
          <Image src={photos[selected].image} alt={photos[selected].alt} width={6000} height={4000} sizes="90vw" className={styles.enlarged} />
          <p>{photos[selected].label}</p>
        </div>
      </dialog>
    </section>
  );
}


"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BRAND } from "@/lib/brand";
import { SHOP_COLORS, shopColorSlug } from "@/lib/shop-colors";
import styles from "./ShopCatalog.module.css";

export function ShopCatalog() {
  const [category, setCategory] = useState<"truerack" | "themed">("truerack");

  return (
    <section id="shop" className={styles.section}>
      <div className={styles.content}>
        <header className={styles.heading}>
          <p className="kicker">Built True Shop</p>
          <h2 className="display">
            Find Your <span className={styles.brandTrue}>True</span>
            <span className="text-ember">Rack.</span>
          </h2>
        </header>

        <div className={styles.catalog}>
          <nav className={styles.categories} aria-label="Product types">
            <p className={styles.categoryTitle}>Shop by type</p>

            <button
              type="button"
              aria-pressed={category === "truerack"}
              onClick={() => setCategory("truerack")}
            >
              <span className={styles.brandTrue}>True</span>
              <span className="text-ember">Rack</span>
            </button>

            <button
              type="button"
              aria-pressed={category === "themed"}
              onClick={() => setCategory("themed")}
            >
              <span className={styles.brandTrue}>True</span>
              <span className="text-ember">Rack</span> Themed
            </button>
          </nav>

          <div className={styles.products} aria-live="polite">
            <div className={styles.productsHeading}>
              <h3>
                {category === "truerack" ? (
                  <>
                    <span className={styles.brandTrue}>True</span>
                    <span className="text-ember">Rack</span>
                  </>
                ) : (
                  "TrueRack Themed"
                )}
              </h3>

              {category === "truerack" && (
                <p>{SHOP_COLORS.length} colors</p>
              )}
            </div>

            {category === "truerack" ? (
              <div className={styles.grid}>
                {SHOP_COLORS.map((color) => {
                  const slug = shopColorSlug(color.name);
                  const available = slug === "blue";

                  const imageSrc = available
                    ? "/shop/2%20ball%20blue%20upgrade/1.JPG"
                    : `/shop/rack-${color.photos[0]}.webp`;

                  const productImage = (
                    <div className={`${styles.image} ${available ? styles.fullImage : ""}`}>
                      <Image
                        src={imageSrc}
                        alt={
                          available || color.hasColorPhoto
                            ? `${color.displayName} TrueRack`
                            : "TrueRack product photo"
                        }
                        fill
                        sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 100vw"
                        className={available ? styles.containedImage : ""}
                      />

                      {!available && (
                        <div className={styles.comingSoonOverlay}>
                          <span className={styles.comingSoonBadge}>
                            Coming Soon
                          </span>
                        </div>
                      )}
                    </div>
                  );

                  return (
                    <article key={color.name} className={styles.card}>
                      {available ? (
                        <Link
                          href={`/shop/truerack/${slug}`}
                          className={styles.imageLink}
                          aria-label={`View ${color.name} TrueRack`}
                        >
                          {productImage}
                        </Link>
                      ) : (
                        <div className={styles.imageLink}>
                          {productImage}
                        </div>
                      )}

                      <div className={styles.details}>
                        <h4>&quot;{color.displayName}&quot;</h4>

                        <p className={styles.productName}>
                          <span className={styles.brandTrue}>True</span>
                          <span className="text-ember">Rack</span>
                        </p>

                        <p className={styles.price}>
                          {BRAND.priceLabel}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className={styles.comingSoon}>
                <p className="kicker">Coming Soon</p>
                <h4>Themed TrueRacks are on the way.</h4>
                <p>
                  Check back for limited designs and special editions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}


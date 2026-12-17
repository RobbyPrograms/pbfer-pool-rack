"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useEasterEgg } from "@/components/easter-egg/ShopTalk";
import { useCart } from "@/components/cart/CartProvider";

const TABS = [
  { href: "/#home", label: "Home" },
  { href: "/#why", label: "Why" },
  { href: "/#features", label: "Features" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#about", label: "About" },
  { href: "/#support", label: "Support" },
] as const;

export function SiteHeader() {
  const { bumpLogo } = useEasterEgg();
  const { totalQuantity } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-ink-line/80 bg-ink pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto flex max-w-site items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5 md:px-8">
        <Link
          href="/#home"
          onClick={() => {
            bumpLogo();
            setOpen(false);
          }}
          className="flex shrink-0 items-center"
          aria-label="Built True home"
        >
          <Image
            src="/brand/built-tree.png"
            alt="Built True"
            width={300}
            height={66}
            className="h-5 w-auto max-w-[46vw] sm:h-7 sm:max-w-none"
            priority
          />
        </Link>
        <nav className="hidden min-w-0 flex-1 items-center justify-evenly text-xs font-bold uppercase tracking-[0.12em] text-paper lg:flex xl:text-sm xl:tracking-[0.14em]">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="shrink-0 whitespace-nowrap hover:text-paper"
            >
              {tab.href === "/#why" ? (
                <span>
                  WHY <span className="text-paper">TRUE</span>
                  <span className="font-bold text-ember">RACK</span>
                  <span className="text-ember">?</span>
                </span>
              ) : (
                tab.label
              )}
            </Link>
          ))}
          <Link
            href="/cart"
            className="relative grid h-10 w-10 shrink-0 place-items-center text-paper transition-colors hover:text-ember"
            aria-label={`Cart, ${totalQuantity} ${totalQuantity === 1 ? "rack" : "racks"}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 3.5h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L21.5 8H5.2" />
              <circle cx="9.5" cy="19.5" r="1" />
              <circle cx="17.5" cy="19.5" r="1" />
            </svg>
            <span aria-hidden="true" className="absolute right-0 top-0 grid min-h-5 min-w-5 place-items-center rounded-full bg-ember px-1 text-[0.65rem] font-bold leading-none text-ink">
              {totalQuantity}
            </span>
          </Link>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <Link
            href="/cart"
            className="relative grid h-10 w-10 shrink-0 place-items-center text-paper transition-colors hover:text-ember lg:hidden"
            aria-label={`Cart, ${totalQuantity} ${totalQuantity === 1 ? "rack" : "racks"}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 3.5h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L21.5 8H5.2" />
              <circle cx="9.5" cy="19.5" r="1" />
              <circle cx="17.5" cy="19.5" r="1" />
            </svg>
            <span aria-hidden="true" className="absolute right-0 top-0 grid min-h-5 min-w-5 place-items-center rounded-full bg-ember px-1 text-[0.65rem] font-bold leading-none text-ink">
              {totalQuantity}
            </span>
          </Link>
          <button
            type="button"
            className="font-display text-[0.68rem] uppercase tracking-[0.16em] text-paper-mute hover:text-paper lg:hidden"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
          <Link
            href="/#shop"
            onClick={() => setOpen(false)}
            className="ember-btn relative shrink-0 whitespace-nowrap !gap-1 !px-4 !py-2 text-[0.65rem] font-bold normal-case sm:!px-6 sm:!py-2.5 sm:text-[0.78rem]"
          >
            <span aria-hidden="true" className="invisible flex items-center gap-1"><span>Shop</span><span className="leading-none">TrueRack</span></span>
            <span className="absolute inset-y-0 left-[5%] flex w-[90%] items-center justify-center gap-1 text-[0.9rem] font-black leading-none tracking-normal sm:text-[1.05rem]">
              <span className="text-paper">Shop</span>
              <span><span className="text-ink">True</span><span className="text-paper">Rack</span></span>
            </span>
          </Link>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-ink-line/80 px-5 py-4 lg:hidden">
          <div className="mx-auto flex max-w-site flex-col gap-4 text-sm font-bold uppercase tracking-[0.16em] text-paper">
            {TABS.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className="hover:text-paper"
                onClick={() => setOpen(false)}
              >
                {tab.href === "/#why" ? (
                  <span>
                    WHY <span className="text-paper">TRUE</span>
                    <span className="font-bold text-ember">RACK</span>
                    <span className="text-ember">?</span>
                  </span>
                ) : (
                  tab.label
                )}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

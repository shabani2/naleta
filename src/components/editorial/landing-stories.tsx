"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./landing.module.css";

export type LandingStory = { href: string; image: string | null; title: string; theme: string };

export function LandingStories({ items, labels }: {
  items: LandingStory[];
  labels: { previous: string; next: string; show: string };
}) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  function choose(index: number) {
    const selected = (index + items.length) % items.length;
    setActive(selected);
    const list = track.current;
    const card = list?.children.item(selected);
    if (!list || !card || list.scrollWidth <= list.clientWidth + 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({
      left: list.scrollLeft + card.getBoundingClientRect().left - list.getBoundingClientRect().left,
      behavior: reduced ? "instant" : "smooth",
    });
  }

  return (
    <>
      <ul className={styles.storyTrack} ref={track} onScroll={(event) => {
        const list = event.currentTarget;
        if (list.scrollWidth <= list.clientWidth + 2) return;
        const left = list.getBoundingClientRect().left;
        const nearest = Array.from(list.children).reduce((best, card, index) =>
          Math.abs(card.getBoundingClientRect().left - left) < Math.abs(list.children[best].getBoundingClientRect().left - left) ? index : best, 0);
        setActive(nearest);
      }}>
        {items.map((item, index) => (
          <li className={styles.storyTile} key={item.href} data-active={active === index}>
            <Link href={item.href} className={styles.storyLink}>
              {item.image && (
                // L’actif publié est servi par l’API médias de Naleta.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" loading="lazy" />
              )}
              <div className={styles.storyText}>
                <p>{item.theme}</p>
                <h3>{item.title}</h3>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className={styles.storyControls}>
          <button type="button" aria-label={labels.previous} onClick={() => choose(active - 1)}><ChevronLeft aria-hidden="true" /></button>
          {items.map((item, index) => (
            <button type="button" key={item.href}
              aria-label={`${labels.show} ${index + 1} : ${item.title}`} aria-pressed={active === index}
              onClick={() => choose(index)}><span className={styles.dot} aria-hidden="true" /></button>
          ))}
          <button type="button" aria-label={labels.next} onClick={() => choose(active + 1)}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
    </>
  );
}

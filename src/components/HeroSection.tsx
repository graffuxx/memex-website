'use client';

import { useEffect, useRef } from 'react';
import { DISCORD_INVITE } from '@/lib/discord';
import { TUTORIAL_PATH } from '@/lib/seo';
import styles from './HeroSection.module.css';

export default function HeroSection() {
  const arena = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = arena.current;
    if (!video) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      if (motion.matches) video.pause();
      else void video.play().catch(() => {});
    };

    syncMotion();
    motion.addEventListener('change', syncMotion);
    return () => motion.removeEventListener('change', syncMotion);
  }, []);

  return (
    <section className={styles.home}>
      <video
        ref={arena}
        className={styles.arenaVideo}
        muted
        loop
        playsInline
        preload="metadata"
        poster="/home/arena-poster.jpg"
        aria-hidden="true"
      >
        <source src="/memex-hero.mp4" type="video/mp4" />
      </video>
      <div className={styles.sceneLighting} aria-hidden="true" />

      <div className={styles.hero}>
        <h1><img src="/home/memex-logo.webp" alt="MemeX Duelverse" /></h1>
        <p className={styles.heroDescription}>A free tactical browser card game. Win the touching edge. Flip the card.</p>
        <div className={styles.heroActions}>
          <a className={styles.play} href="/play">
            <span className={styles.playIcon} aria-hidden="true" />
            Play Alpha
          </a>
          <a className={styles.tutorial} href={TUTORIAL_PATH}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.5 20 7v10l-8 4.5-8-4.5V7z" /><path d="M8.5 10v1.5m7-1.5v1.5M9 15q3 2 6 0" />
            </svg>
            Play Tutorial
          </a>
        </div>
        <div className={styles.freeToPlay}>
          <p className={styles.freeToPlayTitle}>Free to play. <strong>Always.</strong></p>
          <a className={styles.discord} href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">
            Join Discord <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <a className={styles.supportInfo} href="/support">
        <img src="/game/assets/portraits/supporters/cash-cow.webp" alt="" width={64} height={64} />
        <span>
          <strong>Support the Duelverse</strong>
          <small>Four one-time packs · €5–€100</small>
        </span>
        <b aria-hidden="true">→</b>
      </a>

      <a className={styles.headline} href="/news#shop-cosmetics" aria-labelledby="home-news-title">
        <img className={styles.spotlightCard} src="/game/assets/portraits/shop-v1/void-pepe-animated.webp" alt="" width={220} height={220} />
        <span className={styles.newsTag}><i aria-hidden="true" />Shop drop</span>
        <h2 id="home-news-title">New stickers.<br /> New faces.</h2>
        <p>Meet Loot Goblin, Panic Button and the animated portraits.</p>
        <span className={styles.newsLink}>See what&apos;s new <span aria-hidden="true">→</span></span>
      </a>

      <footer className={styles.legal}><a href="/impressum">Impressum</a></footer>
    </section>
  );
}

// Scroll storytelling for the home page only. Loaded lazily, skipped entirely
// when the visitor prefers less motion or is saving data.
export async function initScenes(root) {
  const [{ gsap }, { ScrollTrigger }, { MotionPathPlugin }, { default: Lenis }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/MotionPathPlugin'),
    import('lenis'),
  ]);
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

  const lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const ctx = gsap.context(() => {
    const chain = root.querySelector('[data-scene="chain"]');
    if (chain) {
      const egg = chain.querySelector('[data-egg]');
      const bypass = chain.querySelector('[data-bypass]');
      const strike = chain.querySelector('[data-strike]');
      const stations = chain.querySelectorAll('[data-station]');
      const prices = chain.querySelectorAll('[data-price]');
      const outro = chain.querySelector('[data-outro]');
      const len = bypass.getTotalLength();

      gsap.set(bypass, { strokeDasharray: len, strokeDashoffset: len });
      gsap.set(strike, { scaleX: 0, transformOrigin: 'left center' });
      gsap.set(prices, { autoAlpha: 0, y: 16 });
      gsap.set(outro, { autoAlpha: 0, y: 16 });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: chain, start: 'top 70%', end: 'center 35%', scrub: 0.8 },
      });
      tl.to(prices[0], { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0)
        .to(stations[0], { scale: 1.08, duration: 0.06, yoyo: true, repeat: 1 }, 0)
        .to(prices[1], { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.18)
        .to(bypass, { strokeDashoffset: 0, duration: 0.6 }, 0.25)
        .to(egg, { motionPath: { path: bypass, align: bypass, alignOrigin: [0.5, 0.9] }, duration: 0.6 }, 0.25)
        .to(strike, { scaleX: 1, duration: 0.12, ease: 'power2.out' }, 0.45)
        .to(stations[1], { opacity: 0.45, duration: 0.12 }, 0.5)
        .to(prices[2], { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.8)
        .to(stations[2], { scale: 1.1, duration: 0.06, yoyo: true, repeat: 1 }, 0.84)
        .to(outro, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.9);
    }
  }, root);

  return () => {
    ctx.revert();
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

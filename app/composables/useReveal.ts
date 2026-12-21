import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Reusable GSAP + ScrollTrigger reveal helper with:
 * - Strict `prefers-reduced-motion` guard via `gsap.matchMedia()`
 * - Compositor-only `transform` (y) + `opacity` animations
 * - Scoped `gsap.context()` cleanup on unmount
 */
export function useReveal(rootRef: Ref<HTMLElement | null>) {
  let ctx: gsap.Context | null = null

  onMounted(() => {
    const root = rootRef.value
    if (!root) return

    gsap.registerPlugin(ScrollTrigger)

    ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Above-the-fold hero stagger
        const heroItems = root.querySelectorAll('[data-reveal-hero]')
        if (heroItems.length) {
          gsap.from(heroItems, {
            y: 22,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          })
        }

        // Scroll-triggered section reveals
        root.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
          const children = group.querySelectorAll('[data-reveal-item]')
          if (!children.length) return
          gsap.from(children, {
            y: 24,
            opacity: 0,
            duration: 0.65,
            stagger: 0.07,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: group,
              start: 'top 84%',
              once: true
            }
          })
        })
      })
    }, root)
  })

  onBeforeUnmount(() => {
    ctx?.revert()
  })
}

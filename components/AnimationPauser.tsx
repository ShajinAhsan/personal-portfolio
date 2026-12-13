"use client";

import { useEffect } from "react";

/**
 * One observer for every element marked with data-pause.
 * Freezes CSS and SMIL animations while the element is offscreen or the tab is hidden.
 */
export default function AnimationPauser() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    type TrackedState = {
      visible: boolean;
      paused: boolean | null;
      smilSvgs: SVGSVGElement[];
    };

    const elements = new Map<HTMLElement, TrackedState>();

    const collectSmilSvgs = (el: HTMLElement): SVGSVGElement[] => {
      if (el.childElementCount === 0) return [];
      const svgs = el.querySelectorAll("svg");
      if (svgs.length === 0) return [];
      const result: SVGSVGElement[] = [];
      for (let i = 0; i < svgs.length; i++) {
        const svg = svgs[i];
        if (svg.querySelector("animate, animateTransform, animateMotion")) {
          result.push(svg);
        }
      }
      return result;
    };

    const apply = (el: HTMLElement, state: TrackedState) => {
      const paused = !state.visible || document.hidden;
      if (state.paused === paused) return;
      state.paused = paused;
      el.dataset.paused = paused ? "true" : "false";

      const svgs = state.smilSvgs;
      for (let i = 0; i < svgs.length; i++) {
        if (paused) svgs[i].pauseAnimations();
        else svgs[i].unpauseAnimations();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const el = entry.target as HTMLElement;
          const state = elements.get(el);
          if (!state) continue;
          state.visible = entry.isIntersecting;
          apply(el, state);
        }
      },
      { threshold: 0.05 },
    );

    const register = (el: Element) => {
      if (!(el instanceof HTMLElement) || elements.has(el)) return;
      const state: TrackedState = {
        visible: false,
        paused: null,
        smilSvgs: collectSmilSvgs(el),
      };
      elements.set(el, state);
      apply(el, state);
      observer.observe(el);
    };

    const unregister = (el: Element) => {
      if (!(el instanceof HTMLElement) || el.isConnected || !elements.has(el)) {
        return;
      }
      observer.unobserve(el);
      elements.delete(el);
    };

    const scan = (root: ParentNode, fn: (el: Element) => void) => {
      if (root instanceof Element) {
        if (root.hasAttribute("data-pause")) fn(root);
        if (root.childElementCount === 0) return;
      }
      const matches = root.querySelectorAll("[data-pause]");
      for (let i = 0; i < matches.length; i++) {
        fn(matches[i]);
      }
    };

    scan(document, register);

    const mutations = new MutationObserver((records) => {
      for (let r = 0; r < records.length; r++) {
        const record = records[r];
        if (elements.size > 0) {
          const removed = record.removedNodes;
          for (let i = 0; i < removed.length; i++) {
            const node = removed[i];
            if (node instanceof Element) scan(node, unregister);
          }
        }
        const added = record.addedNodes;
        for (let i = 0; i < added.length; i++) {
          const node = added[i];
          if (node instanceof Element) scan(node, register);
        }
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    const onVisibilityChange = () => {
      for (const [el, state] of elements) {
        apply(el, state);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      elements.clear();
    };
  }, []);

  return null;
}

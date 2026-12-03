import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };

// One set of timings for every animation; CSS transitions mirror these in app.css.
export const duration = { hover: 0.6, page: 1.2 };
export const ease = "expo.out";
// Scroll-linked effects catch up over this many seconds instead of moving rigidly.
export const scrub = 0.4;

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Registering starts a timer, which Cloudflare Workers forbid while a module loads.
if (typeof window !== "undefined") {
	gsap.registerPlugin(ScrollTrigger, useGSAP);
}
// For what answers the pointer. Timelines that follow the scroll set their own.
gsap.defaults({ ease: "power3.out" });

export { gsap, ScrollTrigger, useGSAP };

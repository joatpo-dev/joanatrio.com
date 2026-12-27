import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, useGSAP);
// For what answers the pointer. Timelines that follow the scroll set their own.
gsap.defaults({ ease: "power3.out" });

export { gsap, ScrollTrigger, useGSAP };

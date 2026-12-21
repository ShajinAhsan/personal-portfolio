"use client";

import { useEffect } from "react";

let logged = false;

export default function ConsoleEasterEgg() {
  useEffect(() => {
    if (logged) return;
    logged = true;
    console.log(
      "%c POST-CREDITS %c Tony Stark will return in Secret Wars yay",
      "background:#EC1D24;color:#FFFFFF;font-weight:900;padding:3px 7px;border-radius:3px;letter-spacing:0.12em;",
      "color:#16C784;font-weight:600;padding:3px 4px;font-size:12px;",
    );
  }, []);

  return null;
}

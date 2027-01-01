import React from "react";

/** Cincin instrumen yang berputar pelan di belakang logo 3D. */
export const Hud: React.FC = () => (
  <svg viewBox="0 0 400 400" className="hud" aria-hidden="true" fill="none" stroke="currentColor">
    <g className="hud-spin">
      <circle cx="200" cy="200" r="194" strokeWidth="6" strokeDasharray="1 11.7" opacity="0.5" />
      <path d="M200 2v14M200 384v14M2 200h14M384 200h14" strokeWidth="2" />
    </g>
    <g className="hud-spin hud-back">
      <circle cx="200" cy="200" r="182" strokeWidth="1" strokeDasharray="210 76" opacity="0.5" />
      <circle cx="200" cy="18" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="43" cy="291" r="2.5" fill="currentColor" stroke="none" />
    </g>
    <g className="hud-spin hud-fast">
      <path d="M200 30a170 170 0 0 1 147 85" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M200 370a170 170 0 0 1-120-50" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
    </g>
  </svg>
);

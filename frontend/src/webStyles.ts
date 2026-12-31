/**
 * Web-only global CSS. React Native Web lays out individual components in JS,
 * while this stylesheet handles page chrome, typography, focus states and the
 * responsive outer container with real CSS media queries.
 */
export const WEB_GLOBAL_CSS = `
:root {
  --bh-app-bg: #fbf6ee;
  --bh-ink: #2b1d16;
  --bh-primary: #b45309;
}
html[data-theme="dark"] {
  --bh-app-bg: #17110e;
  --bh-ink: #fbf1e6;
  --bh-primary: #fbbf24;
  color-scheme: dark;
}
html, body, #root {
  background: var(--bh-app-bg);
}
body {
  margin: 0;
  color: var(--bh-ink);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
* { box-sizing: border-box; }
::selection { background: rgba(180, 83, 9, 0.18); }
:focus-visible {
  outline: 2px solid var(--bh-primary);
  outline-offset: 2px;
}
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: rgba(138, 106, 85, 0.28);
  border: 2px solid transparent;
  border-radius: 999px;
  background-clip: content-box;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(138, 106, 85, 0.46);
  border: 2px solid transparent;
  background-clip: content-box;
}
@media (max-width: 767px) {
  html, body { overscroll-behavior-y: none; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
}
@media (min-width: 768px) {
  html, body { min-height: 100vh; }
}
@media (min-width: 1200px) {
  :root { --bh-app-bg: #f7f0e6; }
  html[data-theme="dark"] { --bh-app-bg: #100b08; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

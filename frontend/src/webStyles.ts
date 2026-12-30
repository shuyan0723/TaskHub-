/**
 * Web-only global CSS. React Native Web lays out individual components in JS,
 * while this stylesheet handles page chrome, typography, focus states and the
 * responsive outer container with real CSS media queries.
 */
export const WEB_GLOBAL_CSS = `
:root {
  --bh-app-bg: #f3f6fb;
  --bh-ink: #0f172a;
  --bh-primary: #2563eb;
}
html[data-theme="dark"] {
  --bh-app-bg: #0b1120;
  --bh-ink: #f8fafc;
  --bh-primary: #60a5fa;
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
::selection { background: rgba(37, 99, 235, 0.18); }
:focus-visible {
  outline: 2px solid var(--bh-primary);
  outline-offset: 2px;
}
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.25);
  border: 2px solid transparent;
  border-radius: 999px;
  background-clip: content-box;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.42);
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
  :root { --bh-app-bg: #eef2f8; }
  html[data-theme="dark"] { --bh-app-bg: #080d18; }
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

import { useWindowDimensions } from 'react-native';

/**
 * Web / tablet / mobile breakpoints.
 *
 * Mobile  : < 768  — bottom tab bar, two-column masonry
 * Tablet  : 768+   — compact icon rail, three-column masonry
 * Desktop : 1200+  — full sidebar, four-column masonry
 * Wide    : 1440+  — full sidebar, five-column masonry
 */
export const BREAKPOINTS = {
  tablet: 768,
  desktop: 1200,
  wide: 1440,
} as const;

export interface ResponsiveLayout {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWide: boolean;
  showSidebar: boolean;
  sidebarWidth: number;
  pageGutter: number;
  contentMaxWidth: number;
  bookColumns: number;
}

export function useResponsive(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isMobile = width < BREAKPOINTS.tablet;
  const isTablet = width >= BREAKPOINTS.tablet;
  const isDesktop = width >= BREAKPOINTS.desktop;
  const isWide = width >= BREAKPOINTS.wide;

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    showSidebar: isTablet,
    sidebarWidth: isWide ? 244 : isDesktop ? 232 : 88,
    pageGutter: isWide ? 36 : isDesktop ? 30 : isTablet ? 22 : 16,
    contentMaxWidth: 1400,
    bookColumns: width >= 1280 ? 5 : width >= 1024 ? 4 : width >= 700 ? 3 : 2,
  };
}

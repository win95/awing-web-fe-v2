/**
 * Official AWING Design System 1.3 Brand Asset Manifest
 * Maps semantic identifiers to verified static assets under /assets/brand/
 */

export const BRAND_ASSETS = {
  wordmark: {
    color: "/assets/brand/wordmark-color.png",
    white: "/assets/brand/wordmark-white.png",
    ratio: 1291 / 280,
    flatBelow: 120,
    flat: {
      color: "/assets/brand/wordmark-flat-color.svg",
      white: "/assets/brand/wordmark-flat-white.svg",
      black: "/assets/brand/wordmark-flat-black.svg",
    },
  },
  symbol: {
    color: "/assets/brand/symbol-color.png",
    white: "/assets/brand/symbol-white.png",
    ratio: 261 / 273,
    flatBelow: 32,
    flat: {
      color: "/assets/brand/symbol-flat-color.svg",
      white: "/assets/brand/symbol-flat-white.svg",
      black: "/assets/brand/symbol-flat-black.svg",
    },
  },
  appIcon: {
    32: "/assets/brand/app-icon-32.png",
    180: "/assets/brand/app-icon-180.png",
    512: "/assets/brand/app-icon-512.png",
  },
  contact: {
    position: "/assets/brand/contact-position.png",
    phone: "/assets/brand/contact-phone.png",
    email: "/assets/brand/contact-email.png",
    website: "/assets/brand/contact-website.png",
    address: "/assets/brand/contact-address.png",
  },
  platform: {
    network: {
      src: "/assets/brand/platform-network.png",
      title: "AWING NETWORK",
      subtitle: "Physical Infrastructure & Partner",
    },
    lba: {
      src: "/assets/brand/platform-lba.png",
      title: "LOCATION-BASED ADVERTISING",
      subtitle: "Right Place, Right Time",
    },
    retail: {
      src: "/assets/brand/platform-retail.png",
      title: "AWING RETAIL MEDIA & ACTIVATION",
      subtitle: "Retail Activation & Commerce",
    },
    ads: {
      src: "/assets/brand/platform-ads.png",
      title: "AWING ADS MANAGER",
      subtitle: "Self-serve Campaign Platform",
    },
    measurement: {
      src: "/assets/brand/platform-measurement.png",
      title: "AWING MEASUREMENT",
      subtitle: "Real-world Measurement",
    },
    insights: {
      src: "/assets/brand/platform-insights.png",
      title: "AWING INSIGHTS",
      subtitle: "Consumer & Market Insights",
    },
  },
  logo: {
    aMark: "/assets/brand/logo-a-mark.png",
    dark: "/assets/brand/logo-dark.png",
    light: "/assets/brand/logo-light.png",
  },
  footer: {
    mark: "/assets/brand/footer-mark.svg",
    logoWhite: "/assets/brand/logo-white-awing.svg",
  },
  bannerPattern: "/assets/brand/a-pattern.svg",
  pattern: {
    triangle: "/assets/brand/pattern-triangle.png",
    circle: "/assets/brand/pattern-circle.png",
    square: "/assets/brand/pattern-square.png",
  },
} as const;

export type PlatformIconKey = keyof typeof BRAND_ASSETS.platform;
export type ContactIconKey = keyof typeof BRAND_ASSETS.contact;
export type PatternShape = keyof typeof BRAND_ASSETS.pattern;

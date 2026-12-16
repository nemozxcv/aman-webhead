export const PROJECTS = [
  {
    id: "blisseallure",
    title: "BlisseAllure",
    subtitle: "Premium jewellery e-commerce",
    description:
      "A premium jewellery e-commerce storefront developed on Shopify with a custom Liquid theme. The implementation was built without relying on a third-party page builder, keeping the storefront experience native to Shopify.",
    proofPoints: [
      "Custom Shopify Liquid theme development",
      "Built without a third-party page builder",
      "E-commerce storefront implementation",
    ],
    tech: "Shopify, Shopify Liquid, Custom Theme Development, E-commerce",
    tags: ["Shopify", "Liquid", "E-commerce"],
    github: "https://blisseallure.in/",
    links: [
      { label: "Visit Website", href: "https://blisseallure.in/", demo: true },
    ],
    images: ["/assets/project-covers/blisseallure.svg"],
    imageAlts: ["Editorial project cover artwork for the BlisseAllure Shopify storefront"],
    metric: "Custom Shopify Liquid theme · no third-party page builder",
    pipeline: ["BRAND", "THEME", "STOREFRONT", "COMMERCE"],
  },
  {
    id: "fort-rampura",
    title: "Fort Rampura",
    subtitle: "Heritage hospitality experience",
    description:
      "A heritage tourism website built with WordPress and Elementor, enriched with scroll-triggered GSAP animations, interactive flipbooks and positional audio effects to support a more immersive digital presentation.",
    proofPoints: [
      "WordPress and Elementor implementation",
      "Scroll-triggered GSAP animations",
      "Interactive flipbooks and positional audio effects",
    ],
    tech: "WordPress, Elementor, GSAP, ScrollTrigger, Interactive Media",
    tags: ["WordPress", "Elementor", "GSAP"],
    github: "https://fortrampura.com/",
    links: [
      { label: "Visit Website", href: "https://fortrampura.com/", demo: true },
    ],
    images: ["/assets/project-covers/fort-rampura.svg"],
    imageAlts: ["Editorial project cover artwork for the Fort Rampura heritage tourism website"],
    metric: "Immersive WordPress experience · GSAP motion and interactive media",
    pipeline: ["STORY", "LAYOUT", "MOTION", "EXPERIENCE"],
  },
  {
    id: "four-sigmatic",
    title: "Four Sigmatic US",
    subtitle: "Figma-to-Shopify storefront",
    description:
      "A Shopify storefront implementation for the US market, translating supplied Figma designs into a live e-commerce experience for the Four Sigmatic brand.",
    proofPoints: [
      "Figma design-to-code implementation",
      "Shopify storefront development",
      "US market brand experience",
    ],
    tech: "Shopify, Figma, Frontend Development, E-commerce",
    tags: ["Shopify", "Figma to Code", "E-commerce"],
    github: "https://us.foursigmatic.com/",
    links: [
      { label: "Visit Website", href: "https://us.foursigmatic.com/", demo: true },
    ],
    images: ["/assets/project-covers/four-sigmatic.svg"],
    imageAlts: ["Editorial project cover artwork for the Four Sigmatic US Shopify storefront"],
    metric: "Figma-to-code implementation · Shopify storefront",
    pipeline: ["FIGMA", "COMPONENTS", "SHOPIFY", "STOREFRONT"],
  },
  {
    id: "ricky-tasha",
    title: "Ricky Tasha",
    subtitle: "Premium fashion e-commerce",
    description:
      "A premium fashion Shopify storefront featuring product filtering, responsive layouts and checkout customisation, with the experience tailored to the brand's apparel catalogue.",
    proofPoints: [
      "Product filtering implementation",
      "Responsive storefront layouts",
      "Checkout customisation",
    ],
    tech: "Shopify, Shopify Liquid, Product Filtering, Checkout Customisation",
    tags: ["Shopify", "Liquid", "Fashion"],
    github: "https://rickytasha.in/",
    links: [
      { label: "Visit Website", href: "https://rickytasha.in/", demo: true },
    ],
    images: ["/assets/project-covers/ricky-tasha.svg"],
    imageAlts: ["Editorial project cover artwork for the Ricky Tasha fashion storefront"],
    metric: "Product discovery · responsive layouts · checkout customisation",
    pipeline: ["CATALOGUE", "FILTERS", "LAYOUT", "CHECKOUT"],
  },
  {
    id: "luxelume-india",
    title: "LuxeLume India",
    subtitle: "Solar and renewable-energy website",
    description:
      "A WordPress website for a solar and renewable-energy business, combining service pages with a product catalogue and GSAP-enhanced motion.",
    proofPoints: [
      "WordPress website development",
      "Service-page and product-catalogue structure",
      "GSAP animation integration",
    ],
    tech: "WordPress, GSAP, Frontend Development, Product Catalogue",
    tags: ["WordPress", "GSAP", "Renewable Energy"],
    github: "https://luxelumeindia.com/",
    links: [
      { label: "Visit Website", href: "https://luxelumeindia.com/", demo: true },
    ],
    images: ["/assets/project-covers/luxelume-india.svg"],
    imageAlts: ["Editorial project cover artwork for the LuxeLume India renewable-energy website"],
    metric: "Service-led website · product catalogue · GSAP motion",
    pipeline: ["SERVICES", "CATALOGUE", "MOTION", "PUBLISH"],
  },
  {
    id: "pams-bakery",
    title: "Pams Bakery",
    subtitle: "Bakery e-commerce storefront",
    description:
      "A Shopify storefront project for Pams Bakery. The work is included among the Shopify storefronts listed in my professional portfolio.",
    proofPoints: [
      "Shopify storefront development",
      "Bakery and food-commerce category",
    ],
    tech: "Shopify, E-commerce",
    tags: ["Shopify", "E-commerce", "Food & Beverage"],
    github: "https://cakesbypams.com/",
    links: [
      { label: "Visit Website", href: "https://cakesbypams.com/", demo: true },
    ],
    images: ["/assets/project-covers/pams-bakery.svg"],
    imageAlts: ["Editorial project cover artwork for the Pams Bakery storefront"],
    metric: "Shopify storefront · bakery and food commerce",
    pipeline: ["PRODUCTS", "STOREFRONT", "ORDERS", "SERVICE"],
  },
  {
    id: "ijs-coding",
    title: "IJS Coding",
    subtitle: "WordPress website",
    description:
      "A WordPress website project included in my professional work across corporate, agency and education-focused websites.",
    proofPoints: [
      "WordPress website development",
      "Responsive website implementation",
    ],
    tech: "WordPress, PHP, HTML, CSS, JavaScript",
    tags: ["WordPress", "PHP", "Frontend"],
    github: "https://ijscoding.com/",
    links: [
      { label: "Visit Website", href: "https://ijscoding.com/", demo: true },
    ],
    images: ["/assets/project-covers/ijs-coding.svg"],
    imageAlts: ["Editorial project cover artwork for the IJS Coding website"],
    metric: "WordPress website · corporate and education category",
    pipeline: ["CONTENT", "STRUCTURE", "BUILD", "RESPONSIVE"],
  },
] as const;

export const FEATURED_PROJECTS = PROJECTS.slice(0, 3);
export const SECONDARY_PROJECTS = PROJECTS.slice(3);

export const BUILDING = [
  {
    id: "capability-wordpress",
    status: "CORE SPECIALTY",
    title: "WordPress & WooCommerce",
    description:
      "Custom themes and plugins, Elementor, WPBakery, Divi, ACF, custom post types, WooCommerce functionality, REST endpoints and database troubleshooting.",
    tags: ["WordPress", "PHP", "WooCommerce", "ACF"],
    steps: ["DISCOVER", "STRUCTURE", "DEVELOP", "INTEGRATE", "OPTIMISE"],
  },
  {
    id: "capability-shopify",
    status: "CORE SPECIALTY",
    title: "Shopify & Headless Commerce",
    description:
      "Shopify Liquid themes, sections and blocks, metafields, metaobjects, product filtering, AJAX cart experiences, variants, discounts, bundles and app/API integrations. Headless approaches are explored with React and Next.js.",
    tags: ["Shopify", "Liquid", "React", "Next.js"],
    steps: ["STORE", "THEME", "CUSTOMISE", "CONNECT", "GROW"],
  },
] as const;

export type BuildingItem = (typeof BUILDING)[number];

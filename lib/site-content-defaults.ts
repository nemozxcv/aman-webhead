import type { SiteContent } from "./site-content-types";

export const DEFAULT_SITE_CONTENT: SiteContent = {
  profile: {
    fullName: "Aman Kumar",
    role: "Senior WordPress & Shopify Developer",
    experienceLabel: "6+ years of experience",
    location: "New Delhi, India",
    bioParagraphs: [
      "I'm a Senior WordPress & Shopify Developer with 6+ years of professional experience building, customising and optimising websites and e-commerce solutions for businesses.",
      "My professional work spans custom WordPress themes and plugins, Elementor, WooCommerce, Shopify Liquid storefronts, PHP and REST APIs. Alongside client delivery, I build independent frontend projects with React, Next.js and TypeScript. I also take care of the details behind a successful launch: performance, technical SEO, analytics and website infrastructure.",
      "B.Tech in Computer Science & Technology from KCC Institute of Technology & Management, Greater Noida (AKTU) · 2019 · New Delhi, India.",
      "Selected outcomes include reducing a WooCommerce storefront load time from 12 seconds to 2.7 seconds, improving average page-load times by 50%+ across a client portfolio, reducing repeat landing-page build time by 30%, and contributing to a 25% improvement in average organic search visibility.",
    ],
  },
  experience: [
    {
      id: "kaccha-mango",
      role: "Senior Full Stack Website Developer",
      company: "Kaccha Mango Pvt Ltd.",
      period: "May 2025 – Present",
      highlights: [
        "Lead end-to-end website and e-commerce delivery across WordPress, Shopify and custom PHP, from requirements and design handoff through development, deployment and post-launch support.",
        "Develop custom WordPress plugins and PHP theme customisations to automate client-specific workflows and extend website functionality.",
        "Translate Figma website and landing-page designs into responsive, production-ready experiences using Elementor and Shopify Liquid.",
        "Manage DNS, hosting, SSL, Cloudflare security rules and SMTP, alongside website performance, troubleshooting and technical SEO improvements.",
      ],
    },
    {
      id: "get-digital",
      role: "Senior Website Developer",
      company: "Get Digital Pvt Ltd.",
      period: "February 2020 – April 2025",
      highlights: [
        "Developed and maintained WordPress, Shopify and PHP websites for e-commerce and service-based businesses.",
        "Built a reusable landing-page component library that reduced campaign build time by 30%.",
        "Implemented technical SEO improvements, including structured data, canonical URLs and Core Web Vitals fixes.",
        "Configured GA4 events and Google Tag Manager and managed hosting, DNS, server provisioning and SMTP.",
      ],
    },
  ],
  education: [
    {
      id: "btech",
      qualification: "B.Tech – Computer Science & Technology",
      institution: "KCC Institute of Technology & Management, Greater Noida",
      affiliation: "Dr. A.P.J. Abdul Kalam Technical University",
      period: "August 2015 – May 2019",
      result: "72%",
    },
    {
      id: "intermediate",
      qualification: "Intermediate",
      institution: "Bihar School Examination Board (BSEB)",
      affiliation: "",
      period: "",
      result: "76%",
    },
    {
      id: "matriculation",
      qualification: "Matriculation",
      institution: "Central Board of Secondary Education (CBSE)",
      affiliation: "",
      period: "",
      result: "CGPA: 9.4",
    },
  ],
  skills: [
    "WordPress", "Shopify", "WooCommerce", "Elementor Pro", "Shopify Liquid",
    "PHP", "JavaScript ES6+", "TypeScript", "React.js", "Next.js", "Tailwind CSS",
    "HTML5", "CSS3", "GSAP", "ScrollTrigger", "Laravel", "MySQL", "REST APIs",
    "Webhooks", "ACF", "Custom Themes", "Custom Plugins", "Headless WordPress",
    "Headless Shopify", "Git", "GitHub", "Technical SEO", "Core Web Vitals", "GA4",
    "Google Tag Manager", "Google Search Console", "Meta Pixel", "Cloudflare",
    "DNS & Hosting", "SMTP", "Figma to Code",
  ],
  disciplines: [
    {
      id: "capability-wordpress",
      status: "CORE SPECIALTY",
      title: "WordPress & WooCommerce",
      description: "Custom themes and plugins, Elementor, WPBakery, Divi, ACF, custom post types, WooCommerce functionality, REST endpoints and database troubleshooting.",
      tags: ["WordPress", "PHP", "WooCommerce", "ACF"],
      steps: ["DISCOVER", "STRUCTURE", "DEVELOP", "INTEGRATE", "OPTIMISE"],
    },
    {
      id: "capability-shopify",
      status: "CORE SPECIALTY",
      title: "Shopify & Headless Commerce",
      description: "Shopify Liquid themes, sections and blocks, metafields, metaobjects, product filtering, AJAX cart experiences, variants, discounts, bundles and app/API integrations. Headless approaches are explored with React and Next.js.",
      tags: ["Shopify", "Liquid", "React", "Next.js"],
      steps: ["STORE", "THEME", "CUSTOMISE", "CONNECT", "GROW"],
    },
  ],
  services: [
  {
    "id": "wordpress-development",
    "slug": "wordpress-development",
    "title": "WordPress Development",
    "eyebrow": "CONTENT-DRIVEN WEBSITES",
    "summary": "Custom WordPress websites shaped around your content, workflows and business requirements.",
    "intro": "Build a WordPress website that is tailored to the way your business works—not constrained by a one-size-fits-all theme.",
    "overview": "WordPress development across custom theme work, Elementor Pro, WPBakery, Divi, Advanced Custom Fields, custom post types and taxonomies, plugin development, REST endpoints and ongoing site improvements.",
    "audience": [
      "Businesses that need a flexible marketing or corporate website",
      "Teams managing structured content and repeatable page layouts",
      "Businesses extending an existing WordPress installation"
    ],
    "deliverables": [
      "Responsive WordPress pages and templates",
      "Custom theme and plugin functionality",
      "Elementor, WPBakery or Divi implementation",
      "ACF fields, custom post types and taxonomies",
      "REST API integrations, migrations and troubleshooting"
    ],
    "processSteps": [
      {
        "title": "Understand",
        "description": "Review goals, content structure, workflows and the current website environment."
      },
      {
        "title": "Plan",
        "description": "Define templates, reusable components, data structures and required integrations."
      },
      {
        "title": "Build",
        "description": "Develop responsive pages, theme customisations and custom WordPress functionality."
      },
      {
        "title": "Launch & support",
        "description": "Validate the implementation, prepare deployment and support post-launch improvements."
      }
    ],
    "technologies": [
      "WordPress",
      "PHP",
      "Elementor Pro",
      "WPBakery",
      "Divi",
      "ACF",
      "Custom Post Types",
      "REST API"
    ],
    "outcomes": [
      "A maintainable site structure aligned to real content needs",
      "Reusable page components for more consistent updates",
      "Custom functionality without forcing every requirement into a plugin"
    ],
    "faqs": [
      {
        "question": "Can you customise an existing WordPress theme?",
        "answer": "Yes. Work can include theme customisation, child-theme development, custom templates, hooks and filters, and purpose-built plugin functionality."
      },
      {
        "question": "Can you build with Elementor?",
        "answer": "Yes. Elementor Pro is part of the WordPress toolkit, alongside WPBakery, Divi and custom theme development."
      },
      {
        "question": "Can you connect WordPress to external services?",
        "answer": "Yes. Depending on the service, integrations can use REST APIs, webhooks and custom PHP."
      }
    ],
    "metaTitle": "WordPress Development Services | AmanWebHead",
    "metaDescription": "Custom WordPress websites, theme and plugin development, Elementor, WooCommerce, ACF and API integrations.",
    "published": true
  },
  {
    "id": "shopify-development",
    "slug": "shopify-development",
    "title": "Shopify Development",
    "eyebrow": "CUSTOM SHOPIFY STOREFRONTS",
    "summary": "Shopify storefronts customised around your catalogue, merchandising and commerce workflows.",
    "intro": "Create a Shopify storefront that feels like your brand and supports the shopping experience your customers need.",
    "overview": "Shopify work includes Liquid theme customisation, custom sections and blocks, metafields and metaobjects, product and collection filtering, AJAX cart and cart drawer experiences, variants, dynamic pricing, discounts, bundles and third-party app or API integrations.",
    "audience": [
      "Brands launching or improving a Shopify storefront",
      "Stores that need theme sections or custom shopping interactions",
      "Commerce teams integrating apps, services or merchandising rules"
    ],
    "deliverables": [
      "Custom Shopify Liquid theme sections and blocks",
      "Responsive templates for products, collections and content",
      "Metafields and metaobjects setup",
      "Product filtering, variants and cart drawer customisation",
      "Discount, bundle, payment, shipping and app integrations"
    ],
    "processSteps": [
      {
        "title": "Map the storefront",
        "description": "Review the catalogue, theme, customer journey and current app ecosystem."
      },
      {
        "title": "Design the structure",
        "description": "Translate approved designs and requirements into Shopify templates and reusable sections."
      },
      {
        "title": "Implement",
        "description": "Build Liquid, JavaScript and theme functionality, then connect required apps and APIs."
      },
      {
        "title": "Refine",
        "description": "Validate key storefront flows, responsive behaviour and launch requirements."
      }
    ],
    "technologies": [
      "Shopify",
      "Shopify Liquid",
      "JavaScript",
      "Metafields",
      "Metaobjects",
      "AJAX Cart",
      "REST APIs",
      "Webhooks"
    ],
    "outcomes": [
      "A storefront aligned to the brand's visual system",
      "Reusable theme sections for easier merchandising",
      "Commerce interactions tailored to catalogue and checkout requirements"
    ],
    "faqs": [
      {
        "question": "Do you work with Shopify Liquid themes?",
        "answer": "Yes. Shopify Liquid theme development, sections, blocks, metafields, metaobjects and storefront customisation are core capabilities."
      },
      {
        "question": "Can you customise the cart and product experience?",
        "answer": "Yes. Work can include variants, product filtering, AJAX cart behaviour, cart drawers, dynamic pricing and bundle logic."
      },
      {
        "question": "Can you integrate Shopify apps and external APIs?",
        "answer": "Yes. App and API integrations can be scoped around the store's existing platform and requirements."
      }
    ],
    "metaTitle": "Shopify Development Services | AmanWebHead",
    "metaDescription": "Custom Shopify Liquid themes, storefront sections, cart experiences, metafields, bundles and app integrations.",
    "published": true
  },
  {
    "id": "woocommerce-development",
    "slug": "woocommerce-development",
    "title": "WooCommerce Development",
    "eyebrow": "WORDPRESS E-COMMERCE",
    "summary": "WooCommerce stores with tailored catalogue, cart, checkout and payment functionality.",
    "intro": "Make WooCommerce fit your product catalogue and operations with carefully scoped storefront and store-management improvements.",
    "overview": "WooCommerce development can include custom store functionality, catalogue structures, cart customisation, checkout integrations, payment gateways, shipping integrations, product presentation and performance-focused improvements.",
    "audience": [
      "Businesses selling products through WordPress",
      "Stores that need custom cart or checkout behaviour",
      "Existing WooCommerce stores requiring performance or integration work"
    ],
    "deliverables": [
      "WooCommerce storefront and product-page customisation",
      "Product catalogue and category structures",
      "Cart and checkout improvements",
      "Payment and shipping gateway integrations",
      "Store performance and troubleshooting work"
    ],
    "processSteps": [
      {
        "title": "Audit",
        "description": "Review the store setup, catalogue, plugins, checkout flow and current performance."
      },
      {
        "title": "Scope",
        "description": "Prioritise required functionality and identify platform or integration constraints."
      },
      {
        "title": "Develop",
        "description": "Implement storefront, cart, checkout and integration changes."
      },
      {
        "title": "Validate",
        "description": "Check key purchase journeys, responsive behaviour and operational handover."
      }
    ],
    "technologies": [
      "WooCommerce",
      "WordPress",
      "PHP",
      "MySQL",
      "JavaScript",
      "Payment Gateways",
      "REST API"
    ],
    "outcomes": [
      "A store experience aligned to the product catalogue",
      "Clearer cart and checkout journeys",
      "Integrations that support the store's operating requirements"
    ],
    "faqs": [
      {
        "question": "Can you customise WooCommerce checkout?",
        "answer": "Checkout integrations and customisations can be scoped to the available WooCommerce hooks, payment gateway and store requirements."
      },
      {
        "question": "Can you improve a slow WooCommerce store?",
        "answer": "Yes. Work can include performance audits, caching, CDN configuration, Core Web Vitals improvements and code or plugin review."
      },
      {
        "question": "Can you integrate payment gateways?",
        "answer": "Payment gateway integration is part of the e-commerce delivery experience. Exact availability depends on the provider and store requirements."
      }
    ],
    "metaTitle": "WooCommerce Development Services | AmanWebHead",
    "metaDescription": "WooCommerce store development, cart and checkout customisation, payment integrations and performance optimisation.",
    "published": true
  },
  {
    "id": "custom-php-api-development",
    "slug": "custom-php-api-development",
    "title": "Custom PHP & API Development",
    "eyebrow": "BACKEND FUNCTIONALITY",
    "summary": "Purpose-built PHP functionality, REST APIs and integrations for workflows beyond off-the-shelf plugins.",
    "intro": "When a website needs to do more than its theme or plugins allow, custom backend development can connect the pieces cleanly.",
    "overview": "Custom backend work spans object-oriented PHP, Laravel, MySQL, database design, REST API development, webhooks and third-party API integrations. WordPress-specific development can also use hooks, filters and custom endpoints.",
    "audience": [
      "Businesses with a workflow that does not fit an off-the-shelf plugin",
      "Teams connecting websites to external platforms",
      "Existing applications needing API or database improvements"
    ],
    "deliverables": [
      "Custom PHP modules and application logic",
      "WordPress hooks, filters and plugin functionality",
      "REST API endpoints and webhook handling",
      "MySQL schema and database troubleshooting",
      "Third-party service integrations"
    ],
    "processSteps": [
      {
        "title": "Map the workflow",
        "description": "Understand the users, systems, data and business rules involved."
      },
      {
        "title": "Design the interface",
        "description": "Define API contracts, data structures, permissions and failure handling."
      },
      {
        "title": "Build the backend",
        "description": "Implement PHP or Laravel functionality and connect the required services."
      },
      {
        "title": "Validate integrations",
        "description": "Test expected responses, edge cases and operational behaviour before release."
      }
    ],
    "technologies": [
      "PHP",
      "Object-Oriented PHP",
      "Laravel",
      "MySQL",
      "REST APIs",
      "Webhooks",
      "WordPress Hooks"
    ],
    "outcomes": [
      "Custom workflows integrated into existing websites",
      "Reduced reliance on generic plugins for specific requirements",
      "Clearer connections between website data and external services"
    ],
    "faqs": [
      {
        "question": "Do you build custom WordPress plugins?",
        "answer": "Yes. Custom plugins and PHP theme customisations have been part of professional website delivery."
      },
      {
        "question": "Can you create REST APIs and webhooks?",
        "answer": "Yes. REST API endpoints, webhook handling and third-party API integrations are included in the backend toolkit."
      },
      {
        "question": "Do you work with Laravel?",
        "answer": "Laravel is included in the backend skill set and can be used where it fits the project's architecture and scope."
      }
    ],
    "metaTitle": "Custom PHP & API Development | AmanWebHead",
    "metaDescription": "Custom PHP development, WordPress plugins, Laravel, MySQL, REST APIs, webhooks and third-party integrations.",
    "published": true
  },
  {
    "id": "headless-commerce-development",
    "slug": "headless-commerce-development",
    "title": "Headless Commerce Development",
    "eyebrow": "API-DRIVEN FRONTENDS",
    "summary": "Modern frontend experiences connected to commerce and content platforms through APIs.",
    "intro": "Separate the presentation layer from the commerce backend when the project needs a more tailored frontend experience.",
    "overview": "Headless and API-driven development explores frontend/backend separation with Headless WordPress and Headless Shopify concepts, React, Next.js, TypeScript and Tailwind CSS. This capability is developed through independent and experimental projects, alongside professional platform delivery experience.",
    "audience": [
      "Brands exploring custom storefront experiences",
      "Teams wanting more control over frontend architecture",
      "Projects combining content and commerce APIs"
    ],
    "deliverables": [
      "Frontend architecture planning for API-driven websites",
      "React and Next.js page and component implementation",
      "Headless WordPress or Shopify integration planning",
      "API data fetching and frontend state handling",
      "Responsive UI and performance considerations"
    ],
    "processSteps": [
      {
        "title": "Assess fit",
        "description": "Compare the benefits and operational trade-offs against a conventional theme build."
      },
      {
        "title": "Map data",
        "description": "Identify content models, commerce endpoints and the frontend requirements."
      },
      {
        "title": "Build the experience",
        "description": "Develop reusable React or Next.js components and connect APIs."
      },
      {
        "title": "Review",
        "description": "Validate user journeys, content workflows, performance and maintainability."
      }
    ],
    "technologies": [
      "React.js",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Headless WordPress",
      "Headless Shopify",
      "REST APIs"
    ],
    "outcomes": [
      "Greater control over the frontend presentation layer",
      "Reusable component-based frontend architecture",
      "A clearer separation between content or commerce data and UI"
    ],
    "faqs": [
      {
        "question": "Is headless always better than a traditional theme?",
        "answer": "No. Headless adds architectural flexibility but also introduces more moving parts. The right approach depends on the experience, team and operational requirements."
      },
      {
        "question": "Which platforms can be used headlessly?",
        "answer": "The current focus includes Headless WordPress and Headless Shopify concepts with React and Next.js frontends."
      },
      {
        "question": "Is all headless work based on production client projects?",
        "answer": "The resume distinguishes headless development as personal and experimental development, so it is presented here as an explored capability rather than a claim of extensive client delivery."
      }
    ],
    "metaTitle": "Headless Commerce Development | AmanWebHead",
    "metaDescription": "API-driven commerce and content experiences using React, Next.js, TypeScript, Headless WordPress and Shopify concepts.",
    "published": true
  },
  {
    "id": "website-performance-technical-seo",
    "slug": "website-performance-technical-seo",
    "title": "Website Performance & Technical SEO",
    "eyebrow": "SPEED / SEARCH / MEASUREMENT",
    "summary": "Performance improvements, technical SEO foundations and analytics configuration for better site operations.",
    "intro": "A website should load reliably, expose its content clearly to search engines and make important user actions measurable.",
    "overview": "Performance and technical SEO work includes Core Web Vitals audits, caching and CDN configuration, schema markup, canonical URLs, technical and on-page SEO, GA4, Google Tag Manager, Search Console, Meta Pixel, DNS, SSL and infrastructure troubleshooting.",
    "audience": [
      "Existing websites with slow or inconsistent loading behaviour",
      "Businesses improving technical SEO foundations",
      "Teams needing analytics and conversion event measurement"
    ],
    "deliverables": [
      "Performance and Core Web Vitals review",
      "Caching, CDN and asset-delivery improvements",
      "Schema markup and canonical URL implementation",
      "GA4 and Google Tag Manager configuration",
      "Google Search Console and Meta Pixel setup or audit"
    ],
    "processSteps": [
      {
        "title": "Measure",
        "description": "Review page performance, indexing signals, analytics and current infrastructure."
      },
      {
        "title": "Prioritise",
        "description": "Separate high-impact technical issues from lower-priority improvements."
      },
      {
        "title": "Implement",
        "description": "Apply performance, SEO, tracking and infrastructure changes."
      },
      {
        "title": "Verify",
        "description": "Recheck key metrics, page behaviour and event collection after implementation."
      }
    ],
    "technologies": [
      "Core Web Vitals",
      "Technical SEO",
      "Schema Markup",
      "GA4",
      "Google Tag Manager",
      "Search Console",
      "Meta Pixel",
      "Cloudflare"
    ],
    "outcomes": [
      "A WooCommerce storefront load-time reduction from 12 seconds to 2.7 seconds was reported in selected work",
      "Average page-load times were reduced by 50%+ across a client portfolio, as reported in the resume",
      "Technical SEO work contributed to a 25% improvement in average organic search visibility, as reported in the resume"
    ],
    "faqs": [
      {
        "question": "Can you audit an existing website?",
        "answer": "Yes. Audits can cover performance, technical SEO, analytics, tracking and infrastructure depending on the project scope."
      },
      {
        "question": "Do you configure GA4 and Google Tag Manager?",
        "answer": "Yes. GA4 event configuration and Google Tag Manager implementation have been part of professional delivery."
      },
      {
        "question": "Are performance improvements guaranteed?",
        "answer": "No fixed improvement is guaranteed. Results depend on the website, hosting, code, third-party scripts and the scope of changes. Reported historical results are not a promise of future outcomes."
      }
    ],
    "metaTitle": "Website Performance & Technical SEO | AmanWebHead",
    "metaDescription": "Website speed optimisation, Core Web Vitals, technical SEO, schema markup, GA4, Google Tag Manager and Search Console.",
    "published": true
  }
],
  contact: {
    heading: "Get In Touch",
    message: "Have a website, e-commerce project or custom integration in mind? Share a little about what you are building and let's talk about how I can help bring it to life.",
    email: "amanaaryan47@gmail.com",
    phone: "+91 79922 98913",
    github: "https://github.com/nemozxcv?tab=repositories",
    linkedin: "https://www.linkedin.com/in/aman-kumar-254a22215/",
    resumePath: "/assets/Aman_Kumar_Resume.pdf",
    emailLabel: "Let's Work Together",
    phoneLabel: "Call +91 79922 98913",
    githubLabel: "View Projects",
    linkedinLabel: "Connect on LinkedIn",
    resumeLabel: "View Resume ↗",
  },
  pageBuilder: {
    copy: {
      hero: {
        brandHeading: "AMAN WEBHEAD",
        taglineLead: "I build",
        taglineHighlightOne: "high-performing websites",
        taglineHighlightTwo: "e-commerce experiences",
        taglineHighlightThree: "custom web solutions",
        taglineTail: "from design handoff to launch",
        primaryCta: "Explore selected work",
        linkedinCta: "Connect on LinkedIn",
        resumeCta: "View resume",
      },
      projects: { eyebrow: "Projects", headingLead: "Selected", headingAccent: "Work" },
      disciplines: { eyebrow: "02 / Core Disciplines", meta: "end-to-end web delivery", headingLead: "What I", headingAccent: "build" },
      skills: {
        eyebrow: "03 / Skills", meta: "drag to interact", headingLead: "The", headingAccent: "stack",
        description: "The tools and platforms I use to design, build, optimise and support production websites and e-commerce experiences.",
      },
      about: { eyebrow: "04 / Profile", headingLead: "About", headingAccent: "me" },
      footer: { stackLine: "WordPress · Shopify · React · GSAP" },
    },
    styles: {},
  },
};

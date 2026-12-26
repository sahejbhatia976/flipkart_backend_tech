export const FAQ_ITEMS = [
  {
    q: 'How do I track or cancel my order?',
    a: 'Sign in and click Orders in the top navigation bar. Each order displays a live status timeline and payment method badge. Orders that have not yet shipped can be cancelled directly with one click.',
    topic: 'Orders',
  },
  {
    q: 'Which payment methods are supported at checkout?',
    a: 'Checkout supports UPI (instant verification), Credit/Debit Cards, Net Banking, and Cash on Delivery (COD). All order totals and seasonal sale discounts are verified server-side before saving.',
    topic: 'Payments',
  },
  {
    q: 'How does Real-Time Group Shopping work?',
    a: 'Open Group Shopping from the top menu to create a room and share the invite code or link (GRP-XXXXXX). Everyone sees live cart updates over WebSockets while the room host controls Add, Remove, and Delete permissions.',
    topic: 'Features',
  },
  {
    q: 'What is the Profile Fit Matcher?',
    a: 'Visit Fit Matcher to save your measurements once in metric or imperial units. Compatible product cards across the storefront then show personalized fit badges to help you choose with confidence.',
    topic: 'Features',
  },
  {
    q: 'How do dynamic festival & flash sale prices work?',
    a: 'Prices automatically reflect active seasonal events from the Indian & Holiday Festival Calendar alongside rotating 4-hour flash drops. Your cart and checkout always stay synced with the backend pricing engine.',
    topic: 'Pricing',
  },
  {
    q: 'What is your return & replacement policy?',
    a: 'Eligible items come with a 7-day replacement window from delivery. Contact our 24/7 Customer Support desk with your order ID for fast pick-up scheduling and refund tracking.',
    topic: 'Returns',
  },
  {
    q: 'How can I start selling products on Flipkart Reinvented?',
    a: 'Head over to the Become a Seller page (/sell) and submit the onboarding form with your store name, category, and contact details. You will receive a reference ID (SLR-XXXXXX) immediately.',
    topic: 'Sellers',
  },
  {
    q: 'How is my account and data protected?',
    a: 'Passwords are hashed using Argon2id, sessions support HttpOnly secure cookies, security headers are enforced via Helmet, all write/auth endpoints are rate-limited, and untrusted input is sanitized against injection.',
    topic: 'Security',
  },
];

export const INFO_NAV_GROUPS = [
  {
    heading: 'ABOUT',
    items: [
      { slug: 'contact-us', label: 'Contact Us', to: '/info/contact-us' },
      { slug: 'about-us', label: 'About Us', to: '/info/about-us' },
      { slug: 'careers', label: 'Careers', to: '/info/careers' },
      { slug: 'stories', label: 'Flipkart Stories', to: '/info/stories' },
      { slug: 'corporate', label: 'Corporate Information', to: '/info/corporate' },
    ],
  },
  {
    heading: 'GROUP COMPANIES',
    items: [
      { slug: 'myntra', label: 'Myntra', to: '/info/myntra' },
      { slug: 'cleartrip', label: 'Cleartrip', to: '/info/cleartrip' },
      { slug: 'shopsy', label: 'Shopsy', to: '/info/shopsy' },
    ],
  },
  {
    heading: 'HELP & SUPPORT',
    items: [
      { slug: 'support', label: '24/7 Help Center', to: '/support' },
      { slug: 'payments', label: 'Payments', to: '/info/payments' },
      { slug: 'shipping', label: 'Express Shipping', to: '/info/shipping' },
      { slug: 'returns', label: 'Cancellation & Returns', to: '/info/returns' },
      { slug: 'faq', label: 'FAQ', to: '/info/faq' },
    ],
  },
  {
    heading: 'CONSUMER POLICY',
    items: [
      { slug: 'terms', label: 'Terms Of Use', to: '/info/terms' },
      { slug: 'security', label: 'Security', to: '/info/security' },
      { slug: 'privacy', label: 'Privacy', to: '/info/privacy' },
      { slug: 'sitemap', label: 'Sitemap', to: '/info/sitemap' },
      { slug: 'grievance', label: 'Grievance Redressal', to: '/info/grievance' },
      { slug: 'epr', label: 'EPR Compliance', to: '/info/epr' },
    ],
  },
  {
    heading: 'PARTNERS & MORE',
    items: [
      { slug: 'sell', label: 'Become a Seller', to: '/sell' },
      { slug: 'advertise', label: 'Advertise', to: '/info/advertise' },
      { slug: 'gift-cards', label: 'Gift Cards', to: '/info/gift-cards' },
    ],
  },
];

export const INFO_PAGES = {
  'contact-us': {
    group: 'ABOUT',
    title: 'Contact Us',
    subtitle: 'Reach our 24/7 concierge team for orders, refunds, partnerships, or platform help.',
    updated: 'Updated December 2026',
    highlights: [
      { label: 'Help Desk', value: '24/7 Online' },
      { label: 'Phone', value: '044-45614700' },
      { label: 'Response Target', value: '< 2 Hours' },
    ],
    sections: [
      {
        heading: 'Direct Support Channels',
        bullets: [
          'Customer Care Email: support@flipkart.com (include your Order ID for faster resolution).',
          'Telephone Desk: 044-45614700 (standard domestic charges apply).',
          'Registered Campus: Buildings Alyssa, Begonia & Clove Embassy Tech Village, Outer Ring Road, Bengaluru, 560103.',
        ],
      },
      {
        heading: 'Send Us a Message',
        body: 'Use the form below to submit a real support inquiry saved directly with a reference Ticket ID.',
      },
    ],
    embedSupportForm: true,
    cta: { label: 'Open Full 24/7 Help Center', to: '/support' },
  },
  'about-us': {
    group: 'ABOUT',
    title: 'About Flipkart Reinvented',
    subtitle: 'A modern full-stack e-commerce showcase bringing festive theming, real-time social carts, and smarter buying tools together.',
    updated: 'Edition 2026',
    highlights: [
      { label: 'Categories', value: '5 Core Departments' },
      { label: 'Themes', value: 'Festival Calendar Engine' },
      { label: 'Unique Tools', value: 'Group · Fit · Compare' },
    ],
    sections: [
      {
        heading: 'Our Vision',
        body: 'Online shopping should feel personal, lively, and collaborative instead of cluttered. Flipkart Reinvented pairs familiar marketplace speed with seasonal Indian & holiday themes, automatic INR/multi-currency localization, and tools that solve real shopper hesitation.',
      },
      {
        heading: 'Built Around Three Original Experiences',
        bullets: [
          'Real-Time Group Shopping: Shop together in a synced cart via invite link with host-managed permissions.',
          'Profile Fit Matcher: Save body/ergonomic metrics once and see personalized fit percentages across compatible items.',
          'Product Comparison Studio: Compare up to four items side by side with shareable links and a Differences-Only toggle.',
        ],
      },
    ],
    cta: { label: 'Explore All Products', to: '/category/all' },
  },
  careers: {
    group: 'ABOUT',
    title: 'Careers',
    subtitle: 'Build fast, accessible, real-time commerce experiences used by millions of shoppers.',
    updated: 'Open Roles Snapshot',
    highlights: [
      { label: 'Work Model', value: 'Hybrid & Remote' },
      { label: 'Locations', value: 'Bengaluru · Gurugram' },
      { label: 'Teams', value: 'Web · AI · Systems' },
    ],
    sections: [
      {
        heading: 'Representative Open Tracks',
        bullets: [
          'Full-Stack Engineer (MERN / WebSockets) — Build real-time collaborative carts and high-throughput APIs.',
          'Frontend UI/UX Engineer (React & Motion) — Craft responsive, festive-aware, zero-CLS storefronts.',
          'Trust, Security & Platform Engineer — Harden auth, rate limits, observability, and cloud reliability.',
          'Product & Growth Analyst — Turn conversion, comparison, and pricing signals into sharper customer flows.',
        ],
      },
      {
        heading: 'How We Hire',
        body: 'Every process centers on practical problem solving: a short intro call, a real-world engineering or product discussion, and a team pairing session—with transparent feedback at every step.',
      },
    ],
    cta: { label: 'Contact Recruiting Team', to: '/info/contact-us' },
  },
  stories: {
    group: 'ABOUT',
    title: 'Flipkart Stories',
    subtitle: 'Spotlights on makers, independent sellers, festive launches, and engineering milestones.',
    updated: 'Latest Highlights',
    highlights: [
      { label: 'Sellers Empowered', value: 'Pan-India' },
      { label: 'Festival Drops', value: 'Year-Round' },
      { label: 'Customer First', value: 'Verified Reviews' },
    ],
    sections: [
      {
        heading: 'Making Festival Shopping Come Alive',
        body: 'From Diwali Big Billion Lights to Christmas snowfall and Holi color splashes, the storefront adapts automatically to the calendar—turning everyday browsing into a seasonal celebration without sacrificing speed.',
      },
      {
        heading: 'Helping Friends Decide Together',
        body: 'Big purchases rarely happen alone. Real-Time Group Shopping brings friends and families into a single live cart where everyone can react in real time while the host keeps checkout organized.',
      },
    ],
    cta: { label: 'Become a Seller & Share Your Story', to: '/sell' },
  },
  corporate: {
    group: 'ABOUT',
    title: 'Corporate Information',
    subtitle: 'Registered entity details, legal identifiers, and official office addresses.',
    updated: 'Statutory Filing Info',
    highlights: [
      { label: 'CIN', value: 'U51109KA2012PTC066107' },
      { label: 'Headquarters', value: 'Bengaluru, India' },
      { label: 'Desk', value: '044-45614700' },
    ],
    sections: [
      {
        heading: 'Legal Entity',
        body: 'Flipkart Internet Private Limited — a technology-led e-commerce marketplace demo modeled on India’s flagship retail ecosystem.',
      },
      {
        heading: 'Registered Office Address',
        bullets: [
          'Buildings Alyssa, Begonia & Clove Embassy Tech Village',
          'Outer Ring Road, Devarabeesanahalli Village',
          'Bengaluru – 560103, Karnataka, India',
          'Telephone: 044-45614700',
        ],
      },
    ],
    cta: { label: 'View Grievance Redressal', to: '/info/grievance' },
  },
  myntra: {
    group: 'GROUP COMPANIES',
    title: 'Myntra',
    subtitle: 'Fashion, footwear, and lifestyle destination within the Flipkart Group ecosystem.',
    highlights: [
      { label: 'Focus', value: 'Fashion & Beauty' },
      { label: 'Ecosystem', value: 'Flipkart Group' },
      { label: 'Experience', value: 'Curated Trends' },
    ],
    sections: [
      {
        heading: 'Style Meets Everyday Discovery',
        body: 'Myntra complements our marketplace with seasonal apparel, designer labels, footwear, and beauty edits tailored to modern Indian wardrobes.',
      },
    ],
    externalLink: { label: 'Visit Official Myntra Website', href: 'https://www.myntra.com' },
    cta: { label: 'Shop Beauty & Fragrances Here', to: '/category/beauty' },
  },
  cleartrip: {
    group: 'GROUP COMPANIES',
    title: 'Cleartrip',
    subtitle: 'Simple, transparent flights, hotels, and holiday bookings by Flipkart Group.',
    highlights: [
      { label: 'Focus', value: 'Travel & Stays' },
      { label: 'Ecosystem', value: 'Flipkart Group' },
      { label: 'Promise', value: 'Clear Pricing' },
    ],
    sections: [
      {
        heading: 'Travel Planning Made Effortless',
        body: 'Cleartrip brings straightforward airfare discovery, curated hotel stays, and flexible rescheduling under the broader Flipkart Group umbrella.',
      },
    ],
    externalLink: { label: 'Visit Official Cleartrip Website', href: 'https://www.cleartrip.com' },
    cta: { label: 'Back to Marketplace Deals', to: '/category/deals' },
  },
  shopsy: {
    group: 'GROUP COMPANIES',
    title: 'Shopsy',
    subtitle: 'Value-first social commerce built for budget-savvy shoppers and micro-entrepreneurs.',
    highlights: [
      { label: 'Focus', value: 'Value Commerce' },
      { label: 'Ecosystem', value: 'Flipkart Group' },
      { label: 'Reach', value: 'Tier 2 & 3 India' },
    ],
    sections: [
      {
        heading: 'Affordable Shopping for Every Household',
        body: 'Shopsy connects everyday Indian consumers and resellers with high-value essentials across home, fashion, kitchenware, and accessories.',
      },
    ],
    externalLink: { label: 'Visit Official Shopsy Website', href: 'https://www.shopsy.in' },
    cta: { label: 'Try Smart Budget Deals', to: '/category/deals' },
  },
  payments: {
    group: 'HELP & SUPPORT',
    title: 'Payments',
    subtitle: 'Fast, verified, multi-option checkout built for convenience and safety.',
    highlights: [
      { label: 'UPI', value: 'Instant' },
      { label: 'Cards', value: 'Visa · MC · RuPay' },
      { label: 'COD', value: 'Pay on Delivery' },
    ],
    sections: [
      {
        heading: 'Supported Payment Options',
        bullets: [
          'UPI: Instant checkout using any UPI handle (GPay, PhonePe, Paytm, BHIM).',
          'Credit & Debit Cards: Major networks with masked last-4 storage only—full card numbers are never persisted.',
          'Net Banking: Support for major Indian banks via unified checkout flow.',
          'Cash on Delivery (COD): Pay directly when your package arrives at your doorstep.',
        ],
      },
      {
        heading: 'Server-Authoritative Pricing',
        body: 'Order totals and festival/flash discounts are always recalculated and verified by the backend API before creating any order record.',
      },
    ],
    cta: { label: 'Need Payment Help?', to: '/support' },
  },
  shipping: {
    group: 'HELP & SUPPORT',
    title: 'Express Shipping',
    subtitle: 'Predictable doorstep delivery timelines with live status tracking inside Orders.',
    highlights: [
      { label: 'Standard', value: '2–5 Business Days' },
      { label: 'Express Slots', value: 'Metro Priority' },
      { label: 'Tracking', value: 'Live Timeline' },
    ],
    sections: [
      {
        heading: 'Delivery Stages',
        bullets: [
          'Placed — Order confirmed and queued for fulfillment.',
          'Packed — Quality-checked and sealed in protective packaging.',
          'Shipped — Dispatched with regional courier hub tracking.',
          'Out for Delivery & Delivered — Doorstep handover with invoice summary.',
        ],
      },
    ],
    cta: { label: 'Explore Top-Rated Products', to: '/category/top-rated' },
  },
  returns: {
    group: 'HELP & SUPPORT',
    title: 'Cancellation & Returns',
    subtitle: 'Hassle-free order cancellations and clear 7-day replacement guidelines.',
    highlights: [
      { label: 'Return Window', value: '7 Days' },
      { label: 'Cancel Pre-Ship', value: 'One Click' },
      { label: 'Refund Speed', value: '3–5 Business Days' },
    ],
    sections: [
      {
        heading: 'Cancelling an Order',
        body: 'Open Orders from the top bar while signed in. Any order still in Placed status can be cancelled immediately with zero penalty.',
      },
      {
        heading: 'Return & Replacement Eligibility',
        bullets: [
          'Items must be returned in original condition with tags, manuals, and accessories.',
          'Damaged or mismatched shipments qualify for priority replacement.',
          'Refunds are credited back to the original payment method once inspected.',
        ],
      },
    ],
    cta: { label: 'Raise a Return Ticket', to: '/support' },
  },
  faq: {
    group: 'HELP & SUPPORT',
    title: 'Frequently Asked Questions',
    subtitle: 'Quick answers on orders, payments, shipping, group carts, Fit Matcher, and security.',
    highlights: [
      { label: 'Topics', value: `${FAQ_ITEMS.length} Guides` },
      { label: 'Searchable', value: 'Instant Filter' },
      { label: 'Live Help', value: '24/7 Tickets' },
    ],
    sections: [],
    embedFaq: true,
    cta: { label: 'Still Stuck? Contact 24/7 Support', to: '/support' },
  },
  terms: {
    group: 'CONSUMER POLICY',
    title: 'Terms Of Use',
    subtitle: 'Clear ground rules for browsing, purchasing, reviewing, and collaborating on the platform.',
    updated: 'Effective December 2026',
    highlights: [
      { label: 'Account Age', value: '18+ / Guardian' },
      { label: 'Reviews', value: 'Honest & Respectful' },
      { label: 'Pricing', value: 'Dynamic Sale Rules' },
    ],
    sections: [
      {
        heading: 'Platform Usage',
        body: 'This storefront is an educational full-stack MERN e-commerce showcase. Users agree not to abuse rate limits, attempt unauthorized access, or inject malicious payloads.',
      },
      {
        heading: 'Pricing & Orders',
        body: 'Displayed prices reflect active seasonal calendar events and rotating flash drops in your selected currency. Final checkout totals are verified server-side.',
      },
      {
        heading: 'User-Generated Content',
        body: 'Customer reviews and ratings should reflect genuine product feedback. Abusive or spam entries may be removed by platform moderators.',
      },
    ],
  },
  security: {
    group: 'CONSUMER POLICY',
    title: 'Security',
    subtitle: 'Production-grade protections defending accounts, API traffic, and stored data.',
    updated: 'Active Controls',
    highlights: [
      { label: 'Password Hash', value: 'Argon2id' },
      { label: 'Sessions', value: 'HttpOnly Cookie + JWT' },
      { label: 'Edge Defense', value: 'Helmet + Rate Limits' },
    ],
    sections: [
      {
        heading: 'Controls Active in This Application',
        bullets: [
          'Argon2id password hashing (19 MiB) with seamless auto-upgrade for legacy bcrypt hashes.',
          'HttpOnly, SameSite (Secure in production) session cookies with Bearer token compatibility.',
          'Strict server-side RBAC on accounts, orders, reviews, and Real-Time Group Shopping rooms.',
          'Express 5-safe NoSQL injection sanitization stripping unsafe keys and blocking operator query strings.',
          'Helmet security headers and multi-tier rate limiting (stricter limits on login & signup).',
          'Brotli/gzip transport compression and zero secrets committed to version control.',
        ],
      },
    ],
    cta: { label: 'Report a Security Issue', to: '/support' },
  },
  privacy: {
    group: 'CONSUMER POLICY',
    title: 'Privacy Policy',
    subtitle: 'How account, cart, order, and Fit Profile information is handled and minimized.',
    updated: 'Effective December 2026',
    highlights: [
      { label: 'Card Storage', value: 'Last 4 Only' },
      { label: 'Fit Profile', value: 'User-Controlled' },
      { label: 'Third-Party Sale', value: 'Never' },
    ],
    sections: [
      {
        heading: 'Data We Store',
        bullets: [
          'Account basics: name, email, role, and Argon2id-hashed password.',
          'Shopping data: cart items, order summaries (masked card last-4 only), and saved reviews.',
          'Optional Profile Fit Matcher metrics—editable or deletable anytime from /fit-matcher.',
          'Seller applications and support tickets submitted voluntarily through /sell or /support.',
        ],
      },
      {
        heading: 'Your Control',
        body: 'You can sign out at any time to clear session cookies, delete your own reviews, cancel eligible orders, or remove your saved Fit Profile with one click.',
      },
    ],
  },
  sitemap: {
    group: 'CONSUMER POLICY',
    title: 'Sitemap',
    subtitle: 'Complete directory of every page, department, signature tool, and policy link.',
    highlights: [
      { label: 'Architecture', value: 'Multi-Page SPA' },
      { label: 'Live Links', value: '100% Active' },
      { label: 'Dead Links', value: 'Zero' },
    ],
    sections: [],
    embedSitemap: true,
  },
  grievance: {
    group: 'CONSUMER POLICY',
    title: 'Grievance Redressal',
    subtitle: 'Dedicated escalation channel for unresolved consumer complaints and policy inquiries.',
    highlights: [
      { label: 'Telephone', value: '044-45614700' },
      { label: 'Acknowledgement', value: 'Within 48 Hours' },
      { label: 'Escalation', value: 'Formal Ticket ID' },
    ],
    sections: [
      {
        heading: 'Grievance Officer Details',
        bullets: [
          'Office: Flipkart Internet Private Limited, Embassy Tech Village, Outer Ring Road, Bengaluru 560103.',
          'Working Hours: Monday to Friday, 9:00 AM – 6:00 PM IST.',
          'Phone: 044-45614700 · Support Email: grievance@flipkart.com.',
        ],
      },
      {
        heading: 'Escalation Process',
        body: 'First submit a ticket via our 24/7 Customer Support desk to obtain a SUP-XXXXXX reference ID. If an issue remains unresolved beyond 48 hours, share that ticket ID with the grievance office for priority review.',
      },
    ],
    cta: { label: 'Submit a Ticket Now', to: '/support' },
  },
  epr: {
    group: 'CONSUMER POLICY',
    title: 'EPR Compliance',
    subtitle: 'Extended Producer Responsibility commitments for responsible e-waste and packaging recycling.',
    highlights: [
      { label: 'E-Waste', value: 'Certified Recyclers' },
      { label: 'Packaging', value: 'Reduced Plastics' },
      { label: 'Take-Back', value: 'Authorized Hubs' },
    ],
    sections: [
      {
        heading: 'Sustainable Packaging & Electronics Disposal',
        bullets: [
          'Prioritizing recyclable corrugated mailers and minimizing single-use plastic fillers.',
          'Encouraging safe disposal of end-of-life smartphones, chargers, and batteries via authorized e-waste partners.',
          'Periodic compliance audits aligned with national environmental stewardship guidelines.',
        ],
      },
    ],
    cta: { label: 'Contact Compliance Desk', to: '/info/contact-us' },
  },
  advertise: {
    group: 'PARTNERS & MORE',
    title: 'Advertise With Us',
    subtitle: 'Showcase your brand in hero carousels, festive spotlights, and curated department rails.',
    highlights: [
      { label: 'Placements', value: 'Hero · Bento · Search' },
      { label: 'Targeting', value: 'Category Intent' },
      { label: 'Reporting', value: 'Real-Time Insights' },
    ],
    sections: [
      {
        heading: 'Available Campaign Formats',
        bullets: [
          'Festival Hero Banners — High-visibility auto-playing carousel placements tailored to seasonal themes.',
          'Smart Category Spotlights — Feature top-rated SKUs inside department pages and search suggestions.',
          'Flash Drop Partnerships — Co-branded 4-hour deal windows highlighting limited-time savings.',
        ],
      },
    ],
    cta: { label: 'Register as a Brand Seller', to: '/sell' },
  },
  'gift-cards': {
    group: 'PARTNERS & MORE',
    title: 'Gift Cards',
    subtitle: 'Share instant festive joy with digital vouchers across smartphones, beauty, home & groceries.',
    highlights: [
      { label: 'Validity', value: '12 Months' },
      { label: 'Occasions', value: 'Diwali · Xmas · Birthdays' },
      { label: 'Delivery', value: 'Instant Email' },
    ],
    sections: [
      {
        heading: 'How Gift Cards Work',
        bullets: [
          'Choose a seasonal design (Diwali Lights, Christmas Cheer, Birthday Bash, or Classic Blue).',
          'Pick a denomination in ₹ INR (or your preferred storefront currency).',
          'Recipients redeem balances seamlessly across eligible marketplace items.',
        ],
      },
      {
        heading: 'Corporate & Bulk Gifting',
        body: 'Planning team rewards or festive client hampers? Reach out through our 24/7 Support page to request custom bulk voucher orders.',
      },
    ],
    cta: { label: 'Request Bulk Gift Cards', to: '/support' },
  },
};

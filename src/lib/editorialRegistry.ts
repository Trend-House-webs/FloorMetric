export interface GuideSection {
  heading: string;
  paragraphs: string[];
  table?: { headers: string[]; rows: string[][] };
  callout?: string;
}

export interface GuideArticle {
  slug: string;
  path: string;
  title: string;
  htmlTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  summary: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  diagramType: 'measure-room' | 'waste-allowance' | 'tile-cuts' | 'multi-room' | 'stair-runner';
  sections: GuideSection[];
  relatedTools: { slug: string; label: string; reason: string }[];
}

export interface TrustPageMeta {
  path:
    | '/contact/'
    | '/privacy-policy/'
    | '/terms-of-use/'
    | '/disclaimer/'
    | '/calculation-methodology/'
    | '/editorial-policy/';
  title: string;
  htmlTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  ogSlug: string;
}

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    slug: 'how-to-measure-a-room-for-flooring',
    path: '/guides/how-to-measure-a-room-for-flooring/',
    title: 'How to Measure a Room for Flooring',
    htmlTitle: 'How to Measure a Room for Flooring & Calculate Area | FloorMetric',
    metaDescription:
      'Step-by-step instructions to measure rectangular and L-shaped rooms, subtract islands, leave perimeter expansion gaps, and round flooring boxes accurately.',
    primaryKeyword: 'how to measure a room for flooring',
    summary:
      'Measure finished wall-to-wall dimensions, break L-shaped spaces into rectangles, and calculate net area before adding waste.',
    category: 'Measuring',
    readTime: '5 min read',
    publishedAt: '2026-02-14',
    updatedAt: '2026-04-10',
    diagramType: 'measure-room',
    sections: [
      {
        heading: '1. Measure wall-to-wall at multiple points',
        paragraphs: [
          'Always measure between finished drywall or plaster surfaces rather than baseboard to baseboard, because baseboards are either removed or undercut before new flooring goes down. Older framing often tapers by 1/4 to 1/2 in (6 to 13 mm) from one end of a room to the other, so check both ends and use the largest width and largest length.',
          'Add alcove depths, closet footprints, and doorway reveals if the same plank or carpet runs continuously through them without a transition molding.',
        ],
      },
      {
        heading: '2. Split L-shaped rooms into rectangles',
        paragraphs: [
          'Never multiply the outer bounding dimensions of an L-shaped room without subtracting the missing corner, or you will over-order by 20% to 40%. Instead, draw a quick floor sketch and divide the footprint into two clean rectangles.',
        ],
        table: {
          headers: ['Zone', 'Dimensions', 'Area', 'Notes'],
          rows: [
            ['Main living bay', '16 ft × 6 ft', '96 sq ft', 'Full width upper section'],
            ['Lower dining leg', '10 ft × 6 ft', '60 sq ft', 'Runs beside 6 × 6 ft cutout'],
            ['Combined net floor', 'Two clean rectangles', '156 sq ft', '16×12 (192) minus 6×6 (36)'],
          ],
        },
        callout:
          'Check: subtracting the 6 × 6 ft missing bay from the 16 × 12 ft outer bounding box gives 192 − 36 = 156 sq ft, matching the two-rectangle sum exactly.',
      },
      {
        heading: '3. Subtract fixed cabinetry, keep small thresholds',
        paragraphs: [
          'Floating click-lock laminate and LVP must not be pinned beneath heavy kitchen cabinets or permanent islands. Measure fixed cabinet runs and subtract their square footage from gross floor area. Leave doorways and narrow hall nooks included—each doorway cut generates extra trim waste.',
        ],
      },
    ],
    relatedTools: [
      { slug: 'flooring-calculator', label: 'Flooring Calculator', reason: 'Convert room dimensions and exclusions into rounded cartons.' },
      { slug: 'flooring-layout-planner', label: 'Flooring Layout Planner', reason: 'Visualize plank direction, L-cutouts, and expansion gaps.' },
      { slug: 'multi-room-flooring-planner', label: 'Multi-Room Flooring Planner', reason: 'Pool shared SKU cartons across connected rooms.' },
    ],
  },
  {
    slug: 'flooring-waste-allowance',
    path: '/guides/flooring-waste-allowance/',
    title: 'How Much Extra Flooring to Order for Waste',
    htmlTitle: 'Flooring Waste Allowance Guide: Straight, Diagonal & Herringbone | FloorMetric',
    metaDescription:
      'Choose the right flooring waste percentage for straight planks, diagonal cuts, closets, and herringbone tile, then verify carton rounding rules.',
    primaryKeyword: 'flooring waste allowance percentage',
    summary:
      'Compare 5%, 10%, 15%, and 20% waste allowances by layout geometry, plank length, and room shape before placing a single-batch order.',
    category: 'Estimating',
    readTime: '6 min read',
    publishedAt: '2026-02-20',
    updatedAt: '2026-04-10',
    diagramType: 'waste-allowance',
    sections: [
      {
        heading: '1. Why square footage alone always falls short',
        paragraphs: [
          'Net room square footage measures installed floor surface, not the material consumed by end trims, narrow starter rows, staggered seam restrictions, and occasional damaged tongue-and-groove edges. Ordering exact net square footage forces installers to splice tiny offcuts at visible doorways.',
          'Always apply your waste factor first and round up to whole cartons second—not the reverse.',
        ],
      },
      {
        heading: '2. Practical waste benchmarks by pattern',
        paragraphs: [
          'Match the waste allowance to your room geometry and pattern rather than guessing a single flat rule across every job:',
        ],
        table: {
          headers: ['Installation style', 'Typical waste %', 'Worked impact on 120 sq ft'],
          rows: [
            ['Straight plank, simple rectangle', '7% – 10%', '128.4 – 132.0 sq ft target'],
            ['L-shaped room, closets, or stair landings', '10% – 12%', '132.0 – 134.4 sq ft target'],
            ['Diagonal 45° plank or square tile', '12% – 15%', '134.4 – 138.0 sq ft target'],
            ['Herringbone or chevron parquet', '15% – 20%', '138.0 – 144.0 sq ft target'],
          ],
        },
      },
      {
        heading: '3. How carton rounding changes real waste',
        paragraphs: [
          'Suppose a 12 × 10 ft (120 sq ft) bedroom uses 10% allowance for 132 sq ft target coverage, and the planks ship at 22 sq ft per box. Dividing 132 by 22 equals exactly 6.00 boxes—giving you 12 sq ft of extra stock for cuts and future repairs.',
          'If the box instead held 20 sq ft, 132 ÷ 20 = 6.60 boxes, which rounds up to 7 boxes (140 sq ft purchased, or 16.7% over net floor). Checking exact box coverage stops unnecessary seventh-box surprises or lets you swap to a closer box size.',
        ],
      },
    ],
    relatedTools: [
      { slug: 'flooring-calculator', label: 'Flooring Calculator', reason: 'Test exact carton coverage and waste percentages side by side.' },
      { slug: 'flooring-waste-optimizer', label: 'Flooring Waste Optimizer', reason: 'Allocate required cuts across existing plank offcuts.' },
      { slug: 'herringbone-tile-planner', label: 'Herringbone Tile Planner', reason: 'Measure 45° corner tip waste on angled herringbone grids.' },
    ],
  },
  {
    slug: 'avoid-small-tile-cuts',
    path: '/guides/avoid-small-tile-cuts/',
    title: 'How to Avoid Narrow Sliver Tile Cuts',
    htmlTitle: 'How to Center Tile Layouts & Avoid Small Sliver Edge Cuts | FloorMetric',
    metaDescription:
      'Compare wall-start vs centered-tile and centered-grout baselines so your tiled floor or shower wall finishes with balanced border cuts.',
    primaryKeyword: 'avoid small tile cuts layout',
    summary:
      'Test centered-tile and centered-grout baselines before snapping chalk lines so narrow edge slivers never ruin a wall or doorway.',
    category: 'Tile Layout',
    readTime: '5 min read',
    publishedAt: '2026-03-02',
    updatedAt: '2026-04-12',
    diagramType: 'tile-cuts',
    sections: [
      {
        heading: '1. Why starting with a full tile against one wall backfires',
        paragraphs: [
          'Working across a 310 cm wall with 30 cm tiles from the left wall yields ten full tiles (300 cm) and leaves a 10 cm strip on the right. On a narrower 304 cm wall, ten tiles leave just a 4 cm sliver—hard to snap cleanly with a rail cutter and visually obvious against a vanity or shower corner.',
        ],
      },
      {
        heading: '2. Test centered-tile vs centered-grout lines',
        paragraphs: [
          'Snapping a chalk line down the middle of the wall offers two symmetric options. Putting a grout joint on the center line places 5 full tiles on each side plus two equal edge cuts; straddling the center line with a tile center shifts every joint by half a tile width.',
        ],
        table: {
          headers: ['Baseline strategy (310 cm wall, 30 cm tile)', 'Left edge cut', 'Right edge cut', 'Verdict'],
          rows: [
            ['Flush wall-start', '30 cm (full)', '10 cm cut', 'Asymmetric'],
            ['Centered grout joint', '5 cm sliver', '5 cm sliver', 'Too narrow (< 7 cm)'],
            ['Centered tile straddling axis', '20 cm cut', '20 cm cut', 'Balanced wide borders'],
          ],
        },
        callout:
          'When centered-grout yields narrow borders (< 1/3 tile width), shifting by half a tile so a full tile straddles the center line flips both edges from 5 cm to 20 cm immediately.',
      },
      {
        heading: '3. Check both axes before setting the first tile',
        paragraphs: [
          'A balanced X-axis mean nothing if the top row of a shower wall ends in a 15 mm sliver against an unlevel ceiling. Always calculate both horizontal and vertical offsets—including grout joint thickness and perimeter silicone movement gaps—before mixing thinset.',
        ],
      },
    ],
    relatedTools: [
      { slug: 'tile-layout-planner', label: 'Tile Layout Planner', reason: 'Compare wall-start, centered-tile, and centered-joint cuts instantly.' },
      { slug: 'subway-tile-planner', label: 'Subway Tile Planner', reason: 'Inspect 1/2 and 1/3 running bond edge pieces.' },
      { slug: 'grout-calculator', label: 'Grout Calculator', reason: 'Size grout bags from tile dimensions and joint width.' },
    ],
  },
  {
    slug: 'multi-room-flooring-boxes',
    path: '/guides/multi-room-flooring-boxes/',
    title: 'Multi-Room Flooring Box Pooling Explained',
    htmlTitle: 'How to Calculate Flooring Boxes Across Multiple Rooms | FloorMetric',
    metaDescription:
      'Learn when pooling shared SKU and dye-lot cartons across multiple rooms saves money and when rooms must be rounded separately.',
    primaryKeyword: 'multi room flooring boxes calculator',
    summary:
      'See when leftover half-cartons from one bedroom finish the hallway and why different dye lots must stay separate.',
    category: 'Purchasing',
    readTime: '4 min read',
    publishedAt: '2026-03-11',
    updatedAt: '2026-04-12',
    diagramType: 'multi-room',
    sections: [
      {
        heading: '1. Individual room rounding hides spare planks',
        paragraphs: [
          'Suppose a study requires 81 sq ft and a hallway requires 79 sq ft using identical 20 sq ft boxes. Rounding each space separately demands 5 boxes (100 sq ft) for the study and 4 boxes (80 sq ft) for the hallway—9 boxes total—leaving nearly an entire unopened box behind.',
        ],
      },
      {
        heading: '2. When pooling cuts your order without cutting coverage',
        paragraphs: [
          'Because both rooms share 81 + 79 = 160 sq ft of the same product SKU and manufacturing lot, 160 ÷ 20 = 8 boxes covers both spaces cleanly, saving 1 full box ($50 at $50/box) while keeping installer workflow continuous.',
        ],
        table: {
          headers: ['Room group', 'Target area', 'Separate boxes', 'Pooled boxes'],
          rows: [
            ['Study (OAK-01, Lot A)', '81 sq ft', '5 boxes (100 sq ft)', '—'],
            ['Hallway (OAK-01, Lot A)', '79 sq ft', '4 boxes (80 sq ft)', '—'],
            ['Combined SKU + batch', '160 sq ft', '9 boxes ($450)', '8 boxes ($400)'],
          ],
        },
      },
      {
        heading: '3. Never pool across different SKUs or dye lots',
        paragraphs: [
          'Click profiles and stain tones vary between factory batches. Only pool areas that share the exact same SKU and batch number, and keep at least one spare partial box for future board replacements.',
        ],
      },
    ],
    relatedTools: [
      { slug: 'multi-room-flooring-planner', label: 'Multi-Room Flooring Planner', reason: 'Group rooms by SKU & batch and compare pooled vs separate box totals.' },
      { slug: 'flooring-cost-calculator', label: 'Flooring Cost Calculator', reason: 'Add installation labor, prep, and delivery charges.' },
    ],
  },
  {
    slug: 'measure-carpet-for-stairs',
    path: '/guides/measure-carpet-for-stairs/',
    title: 'How to Measure Carpet for Stairs & Runners',
    htmlTitle: 'How to Measure Stairs for a Carpet Runner | FloorMetric',
    metaDescription:
      'Measure stair treads, risers, bullnose wraps, and intermediate landings accurately so your carpet runner order fits without mid-flight seams.',
    primaryKeyword: 'how to measure carpet for stairs',
    summary:
      'Count risers vs treads separately, add bullnose return allowances per step, and include landing depth before ordering roll length.',
    category: 'Carpet & Stairs',
    readTime: '4 min read',
    publishedAt: '2026-03-19',
    updatedAt: '2026-04-12',
    diagramType: 'stair-runner',
    sections: [
      {
        heading: '1. Count treads and risers separately (never assume equal counts)',
        paragraphs: [
          'A standard straight flight running between two floor levels almost always has one more riser than tread—typically 12 treads and 13 risers—because the top landing serves as the final step surface while still needing a vertical riser below it.',
        ],
      },
      {
        heading: '2. Measure along the contour, including bullnose wrap',
        paragraphs: [
          'Pull a flexible fabric or steel tape tightly over the nosing from the top of the riser, down the riser face, across the tread depth, and under any waterfall or Hollywood wrap return. Adding 1/2 to 1 in (12 to 25 mm) per step for nosing radius prevents coming up short at the bottom step.',
        ],
        table: {
          headers: ['Flight component', 'Example count', 'Unit measurement', 'Subtotal length'],
          rows: [
            ['Treads', '12', '0.25 m depth', '3.00 m'],
            ['Risers', '13', '0.18 m height', '2.34 m'],
            ['Top landing turn', '1', '1.00 m depth', '1.00 m'],
            ['Trim & seam reserve', '1 flight', '0.16 m extra', '0.16 m'],
            ['Total runner length', '—', '—', '6.50 m'],
          ],
        },
      },
      {
        heading: '3. Check pile direction down the waterfall',
        paragraphs: [
          'Cut broadloom stair pieces so the carpet nap runs downward over every tread nosing. Bending pile backwards over bullnose edges spreads the backing and reveals seams prematurely.',
        ],
      },
    ],
    relatedTools: [
      { slug: 'stair-carpet-calculator', label: 'Stair Carpet Calculator', reason: 'Sum two flights, bullnose wraps, and landing lengths.' },
      { slug: 'carpet-calculator', label: 'Carpet Calculator', reason: 'Align stair runners with main room broadloom drops.' },
    ],
  },
];

export function getGuideByPath(pathname: string): GuideArticle | undefined {
  return GUIDE_ARTICLES.find((g) => g.path === pathname);
}

export const TRUST_LEGAL_PAGES: Record<TrustPageMeta['path'], TrustPageMeta> = {
  '/contact/': {
    path: '/contact/',
    title: 'Contact FloorMetric',
    htmlTitle: 'Contact & Issue Reporting | FloorMetric',
    metaDescription:
      'How FloorMetric handles calculation bug checks, formula questions, and site transparency without user accounts or server tracking.',
    h1: 'Contact & Issue Reporting',
    intro:
      'Review how to verify a calculation, report a layout discrepancy, and see which project details are published on FloorMetric.',
    ogSlug: 'contact',
  },
  '/privacy-policy/': {
    path: '/privacy-policy/',
    title: 'Privacy Policy',
    htmlTitle: 'Privacy Policy | FloorMetric',
    metaDescription:
      'How FloorMetric handles your measurements in the browser with optional device-only localStorage saves and zero user accounts or tracking cookies.',
    h1: 'Privacy Policy',
    intro:
      'FloorMetric calculators run inside your browser without user accounts, server databases, or measurement uploads.',
    ogSlug: 'privacy-policy',
  },
  '/terms-of-use/': {
    path: '/terms-of-use/',
    title: 'Terms of Use',
    htmlTitle: 'Terms of Use | FloorMetric',
    metaDescription:
      'Terms governing the use of FloorMetric browser-based flooring, tile, grout, carpet, and trim calculators and estimating guides.',
    h1: 'Terms of Use',
    intro:
      'Clear rules for using FloorMetric calculators, printable PDFs, CSV cut schedules, and estimating guides.',
    ogSlug: 'terms-of-use',
  },
  '/disclaimer/': {
    path: '/disclaimer/',
    title: 'Estimating Disclaimer',
    htmlTitle: 'Estimating & Material Ordering Disclaimer | FloorMetric',
    metaDescription:
      'Important planning-aid limitations: always check manufacturer datasheets, dye-lot batches, trowel notch specs, and site tolerances before ordering.',
    h1: 'Estimating Disclaimer',
    intro:
      'FloorMetric tools provide geometric and packaging estimates to support planning; verify manufacturer specifications prior to purchase or installation.',
    ogSlug: 'disclaimer',
  },
  '/calculation-methodology/': {
    path: '/calculation-methodology/',
    title: 'Calculation Methodology',
    htmlTitle: 'Calculation Methodology, Unit Standards & Precision | FloorMetric',
    metaDescription:
      'Inspect exact SI unit constants, decimal-safe carton rounding, tile layout edge balancing, grout mass equations, and stair runner formulas.',
    h1: 'Calculation Methodology',
    intro:
      'Every formula, conversion constant, and rounding guard built into FloorMetric calculators is documented here.',
    ogSlug: 'calculation-methodology',
  },
  '/editorial-policy/': {
    path: '/editorial-policy/',
    title: 'Editorial Policy',
    htmlTitle: 'Editorial & Calculation Verification Policy | FloorMetric',
    metaDescription:
      'How FloorMetric writes, checks, and updates estimating guides and calculator worked examples with unit-tested mathematics.',
    h1: 'Editorial Policy',
    intro:
      'How FloorMetric maintains accurate worked examples, real unit-tested formulas, and transparent update dates.',
    ogSlug: 'editorial-policy',
  },
};

export function getTrustPageByPath(pathname: string): TrustPageMeta | undefined {
  return TRUST_LEGAL_PAGES[pathname as TrustPageMeta['path']];
}

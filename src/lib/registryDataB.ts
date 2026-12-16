import { ToolDefinition } from './types';

export const TOOLS_PART_B: ToolDefinition[] = [
  {
    id: '13',
    slug: 'laminate-flooring-calculator',
    path: '/laminate-flooring-calculator/',
    shortName: 'Laminate Flooring Calculator',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Laminate Flooring Calculator with Underlay Rolls | FloorMetric',
    metaDescription:
      'Count laminate packs and separate underlay rolls together. Compare the cost when boards include an attached pad or need a separate layer.',
    h1: 'Laminate Flooring Calculator',
    intro: 'Match the laminate box count to your underlay order.',
    workspaceHeading: 'Laminate Flooring Calculator workspace',
    actionLabel: 'Calculate laminate',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the laminate flooring calculator',
    steps: [
      {
        title: 'Check laminate coverage',
        description:
          'Enter room area (or dimensions), printed pack coverage, waste reserve percentage, and price per laminate pack.',
      },
      {
        title: 'Specify underlay needs',
        description:
          'Indicate whether the boards have an attached pad or require a separate underlayment layer, and enter roll coverage, independent underlay allowance, and roll price.',
      },
      {
        title: 'Compare packs and rolls',
        description:
          'Review laminate packs, underlay rolls, covered areas, and the combined material budget.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Laminate and underlay for 24 m²',
      intro: '24 m² floor with 8% laminate reserve at 2.2 m²/pack ($30/pack) plus separate underlay at 10 m²/roll with 0% extra ($15/roll).',
      inputs: [
        { label: 'Floor area', value: '24.00 m²' },
        { label: 'Laminate reserve / pack', value: '8% / 2.2 m²/pack' },
        { label: 'Laminate pack price', value: '$30 / pack' },
        { label: 'Separate underlay', value: 'Enabled (0% extra)' },
        { label: 'Underlay roll / price', value: '10 m²/roll / $15' },
      ],
      outputs: [
        { label: 'Laminate target', value: '25.92 m²' },
        { label: 'Laminate packs', value: '12 packs ($360)' },
        { label: 'Underlay rolls', value: '3 rolls ($45)' },
        { label: 'Combined total', value: '$405' },
      ],
      walkthrough: [
        '1. Laminate target area = 24 m² × 1.08 = 25.92 m².',
        '2. Laminate packs = ceil(25.92 ÷ 2.2) = ceil(11.78) = 12 packs (26.40 m² purchased). Cost = 12 × $30 = $360.',
        '3. Separate underlay target (0% extra) = 24.00 m². Rolls = ceil(24 ÷ 10) = 3 rolls (30.00 m² purchased). Cost = 3 × $15 = $45.',
        '4. Combined order total = $360 + $45 = $405.',
      ],
    },
    methodHeading: 'Rounding flooring and underlay separately',
    formulaHeading: 'How the laminate flooring calculator works',
    formulaBody: [
      'Laminate packs = ceil((area × (1 + laminate_reserve / 100)) / pack_coverage). Underlay rolls are calculated independently using their own allowance: rolls = ceil((area × (1 + underlay_reserve / 100)) / roll_coverage).',
      'When "Attached pad (no separate underlay)" is selected, underlay rolls, cost, and fields are omitted from the bill and exports.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Never double-layer separate foam underlay beneath a laminate plank that already includes an attached pad unless your manufacturer explicitly approves it—excess cushion flexes locking joints. Check vapor-barrier rules over concrete slabs separately.',
    ],
    faqHeading: 'Frequently asked questions about laminate flooring estimates',
    faqs: [
      {
        question: 'Does an attached pad need another layer?',
        answer:
          'Usually no for acoustic foam, though a thin 6-mil polyethylene vapor barrier may still be required over concrete subfloors. Switch the Underlay setting to "Attached pad" to omit separate underlay rolls.',
      },
      {
        question: 'Is underlay coverage the same as laminate coverage?',
        answer:
          'Rarely. Underlay typically rolls out in continuous 10 m² or 100 sq ft strips with very little cutting waste compared to staggered planks, so it uses an independent allowance.',
      },
      {
        question: 'How do I compare two pack sizes?',
        answer:
          'Update Pack coverage and Pack price and press Calculate laminate to see how purchased surplus and total bill change between cartons.',
      },
    ],
    related: [
      { slug: 'flooring-layout-planner', reason: 'Map each laminate plank row and check short end cuts.' },
      { slug: 'flooring-calculator', reason: 'Calculate cartons for a single flooring material quickly.' },
      { slug: 'flooring-cost-calculator', reason: 'Add removal, leveling prep, and labor charges to your project.' },
    ],
    status: 'released',
  },
  {
    id: '14',
    slug: 'vinyl-flooring-calculator',
    path: '/vinyl-flooring-calculator/',
    shortName: 'Vinyl Flooring Calculator',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Vinyl Flooring Calculator for Planks & Sheet Costs | FloorMetric',
    metaDescription:
      'Compare boxed vinyl planks with sheet vinyl for the same floor. See purchased coverage, roll length and the difference in material price.',
    h1: 'Vinyl Flooring Calculator',
    intro: 'Compare two vinyl formats using the same room measurements.',
    workspaceHeading: 'Vinyl Flooring Calculator workspace',
    actionLabel: 'Compare vinyl formats',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the vinyl flooring calculator',
    steps: [
      {
        title: 'Measure the space',
        description:
          'Enter room width and length once so both LVP plank cartons and sheet vinyl roll calculations share the exact same footprint.',
      },
      {
        title: 'Enter both product formats',
        description:
          'Input LVP pack coverage, reserve, and pack price alongside sheet vinyl roll width, run direction, seam preference, and linear price.',
      },
      {
        title: 'Compare the purchase totals',
        description:
          'Review side-by-side diagrams, unused offcut areas, and the price difference between plank boxes and rolled sheet vinyl.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A 4 by 5 m vinyl comparison',
      intro: 'A 4 × 5 m room (20 m²) with zero reserve: 2.5 m² plank packs at $40 versus a 4 m sheet roll at $55 per linear meter.',
      inputs: [
        { label: 'Room (W × L)', value: '4.0 m × 5.0 m (20 m²)' },
        { label: 'Plank pack / price', value: '2.5 m² / $40 (0% reserve)' },
        { label: 'Sheet roll width', value: '4.0 m' },
        { label: 'Roll price', value: '$55 / linear m' },
        { label: 'Seam-free rule', value: 'Enabled (fits 4 m span)' },
      ],
      outputs: [
        { label: 'Plank packs', value: '8 packs ($320)' },
        { label: 'Sheet roll length', value: '5.0 linear m ($275)' },
        { label: 'Purchased areas', value: '20 m² vs 20 m²' },
        { label: 'Material difference', value: '$45 (sheet lower)' },
      ],
      walkthrough: [
        '1. Plank packs = ceil(20 m² ÷ 2.5 m²) = 8 packs. Plank bill = 8 × $40 = $320.',
        '2. A 4 m wide sheet roll covers the 4 m span in a single seamless drop running 5 linear m.',
        '3. Sheet vinyl bill = 5 linear m × $55/m = $275 (20 m² total sheet area).',
        '4. Material price difference before installation = $320 − $275 = $45.',
      ],
    },
    methodHeading: 'Why linear prices and area prices differ',
    formulaHeading: 'How the vinyl flooring calculator works',
    formulaBody: [
      'Boxed LVP multiplies room area by (1 + plank_reserve / 100) and rounds up to whole packs. Sheet vinyl calculates full-width drops across the span: drops = ceil(span / roll_width), summing drop lengths (plus any sheet trim) to compute linear meters and billed area = linear length × roll width.',
      'When "Require seam-free sheet" is enabled and neither room dimension fits within the selected roll width, the sheet comparison flags that a single-piece seam-free sheet is not possible.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Material bills exclude adhesive, seam sealer, transition strips, and subfloor skim-coating. For complex multi-drop seam positioning and directional pattern repeats, open the Sheet Vinyl Planner.',
    ],
    faqHeading: 'Frequently asked questions about vinyl flooring estimates',
    faqs: [
      {
        question: 'How do I compare a roll with a box?',
        answer:
          'Convert roll linear cost to your exact room drops rather than comparing $/m² alone, because a wide roll cut across a narrow room can carry extra billed offcut width.',
      },
      {
        question: 'Does sheet width change the total?',
        answer:
          'Yes. If a 3.5 m wide room uses a 4 m roll, you pay for 0.5 m of trimmed width along the entire length; switching to a 3 m roll forces two drops and a seam.',
      },
      {
        question: 'Are installation charges included?',
        answer:
          'No—this comparison isolates material cost before installation, because glued sheet vinyl and floating click-lock planks often carry different labor rates.',
      },
    ],
    related: [
      { slug: 'sheet-vinyl-planner', reason: 'Position sheet vinyl seams and align directional pattern repeats.' },
      { slug: 'flooring-layout-planner', reason: 'Map individual vinyl planks row by row across the room.' },
      { slug: 'flooring-cost-calculator', reason: 'Include installation labor, adhesive, and removal fees.' },
    ],
    status: 'released',
  },
  {
    id: '15',
    slug: 'hardwood-flooring-calculator',
    path: '/hardwood-flooring-calculator/',
    shortName: 'Hardwood Flooring Calculator',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Hardwood Flooring Calculator for Mixed Board Widths | FloorMetric',
    metaDescription:
      'Plan a repeating mix of hardwood board widths. Estimate rows, linear footage by width and bundles from supplier coverage.',
    h1: 'Hardwood Flooring Calculator',
    intro: 'Break down a hardwood order by the face width of each board.',
    workspaceHeading: 'Hardwood Flooring Calculator workspace',
    actionLabel: 'Calculate hardwood',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the hardwood flooring calculator',
    steps: [
      {
        title: 'Set face widths',
        description:
          'Enter room width across boards and run length along boards, minus expansion gaps, and define up to three exposed face widths.',
      },
      {
        title: 'Build a repeating course',
        description:
          'Order the repeating sequence (for example 3, 4, and 5 in) and enter supplier bundle coverage and extra allowance per width.',
      },
      {
        title: 'Review the bundle list',
        description:
          'Inspect exact row counts, linear feet or meters per width, purchased face area, and whole bundles for every board size.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A 3, 4 and 5 inch repeating sequence',
      intro: '10 ft across × 12 ft run with zero gaps, repeating 3 in, 4 in, and 5 in face widths, and zero reserve.',
      inputs: [
        { label: 'Width across × run', value: '10 ft (120 in) × 12 ft' },
        { label: 'Width sequence', value: '3 in, 4 in, 5 in' },
        { label: 'Cycle span', value: '12 in (3 + 4 + 5)' },
        { label: 'Gap / reserve', value: '0 in / 0%' },
        { label: 'Bundle rate', value: '20 sq ft / bundle' },
      ],
      outputs: [
        { label: 'Total courses', value: '30 rows (10 cycles)' },
        { label: 'Linear ft per width', value: '120 lin ft each' },
        { label: 'Area (3 / 4 / 5 in)', value: '30 / 40 / 50 sq ft' },
        { label: 'Total face area', value: '120 sq ft (6 bundles)' },
      ],
      walkthrough: [
        '1. One repeating cycle of 3 + 4 + 5 in spans exactly 12 in (1 ft).',
        '2. Across 10 ft (120 in), there are 120 ÷ 12 = 10 full cycles = 30 rows (10 rows of each width).',
        '3. Each width runs 10 rows × 12 ft = 120 linear ft.',
        '4. Face area = 120 ft × (3/12) = 30 sq ft (3 in), 120 × (4/12) = 40 sq ft (4 in), and 120 × (5/12) = 50 sq ft (5 in), totaling 120 sq ft.',
      ],
    },
    methodHeading: 'Converting courses to linear feet',
    formulaHeading: 'How the hardwood flooring calculator works',
    formulaBody: [
      'Courses step sequentially through the repeating face-width pattern until accumulated width equals or exceeds the usable room width. The final course—even if ripped lengthwise to fit—still bills the full board face width.',
      'For each distinct face width w, linear_length = rows_of_w × usable_run, and face_area = linear_length × w. Independent end-cut allowance and bundle coverage convert each width into whole supplier bundles without using structural lumber board-foot units.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'If the final row requires a rip cut, you still buy a full-width board for that course. Random-length hardwood bundles also carry end-trim and defect-culling loss—enter an independent allowance percentage per width to cover random-length short ends.',
    ],
    faqHeading: 'Frequently asked questions about hardwood flooring estimates',
    faqs: [
      {
        question: 'What is exposed face width?',
        answer:
          'Exposed face width is the visible top width of the milled board when installed (not including the tongue). Always enter face width rather than overall tongue-to-edge width.',
      },
      {
        question: 'How do I price mixed-width bundles?',
        answer:
          'Enter the bundle coverage printed for each width separately, or set identical bundle coverages if your mill sells mixed-width bundles and compare individual width areas.',
      },
      {
        question: 'Can I use random-length boards?',
        answer:
          'Yes—total linear footage remains accurate for random-length packs, provided you include a 5–10% end-cut and defect allowance in the Extra % fields.',
      },
    ],
    related: [
      { slug: 'flooring-layout-planner', reason: 'Visualize staggered fixed-length planks across your room.' },
      { slug: 'flooring-calculator', reason: 'Quickly convert single-width floor area into cartons.' },
      { slug: 'flooring-waste-optimizer', reason: 'Allocate specific required cuts to reusable board offcuts.' },
    ],
    status: 'released',
  },
  {
    id: '16',
    slug: 'flooring-cost-calculator',
    path: '/flooring-cost-calculator/',
    shortName: 'Flooring Cost Calculator',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Flooring Cost Calculator for Labor & Materials | FloorMetric',
    metaDescription:
      'Price removal, preparation, flooring packs and installation separately. Compare two quotes on the same floor area with editable local rates.',
    h1: 'Flooring Cost Calculator',
    intro: 'Build an itemized budget and compare two flooring quotes.',
    workspaceHeading: 'Flooring Cost Calculator workspace',
    actionLabel: 'Calculate project cost',
    hasSpatialDiagram: false,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the flooring cost calculator',
    steps: [
      {
        title: 'Enter purchased materials',
        description:
          'Enter installed net floor area, purchased material quantity (after waste and carton rounding), and material unit price for Quote A (and optional Quote B).',
      },
      {
        title: 'Separate labor from extras',
        description:
          'Input installation labor rate (billed on net installed area), old floor removal, subfloor prep, delivery, fixed charges, discounts, and optional tax rate.',
      },
      {
        title: 'Compare quote totals',
        description:
          'Inspect the stacked budget chart, accessible comparison table, and effective cost per net installed square foot or meter.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Comparing costs on a 200 sq ft job',
      intro: '200 sq ft installed area using 220 purchased sq ft at $3/sq ft, $2/sq ft labor, $100 removal, and $40 delivery.',
      inputs: [
        { label: 'Net installed area', value: '200 sq ft' },
        { label: 'Purchased material', value: '220 sq ft × $3' },
        { label: 'Installation labor', value: '200 sq ft × $2' },
        { label: 'Removal / delivery', value: '$100 / $40' },
        { label: 'Prep / discount / tax', value: '$0 / $0 / 0%' },
      ],
      outputs: [
        { label: 'Material subtotal', value: '$660' },
        { label: 'Labor + extras', value: '$540' },
        { label: 'Total project bill', value: '$1,200' },
        { label: 'Cost per net sq ft', value: '$6.00 / sq ft' },
      ],
      walkthrough: [
        '1. Material cost applies to purchased quantity = 220 sq ft × $3 = $660.',
        '2. Installation labor applies to net installed area = 200 sq ft × $2 = $400.',
        '3. Additions = $100 removal + $40 delivery = $140.',
        '4. Total project cost = $660 + $400 + $140 = $1,200, or $1,200 ÷ 200 = $6.00 per net installed sq ft.',
      ],
    },
    methodHeading: 'What belongs in a comparable quote',
    formulaHeading: 'How the flooring cost calculator works',
    formulaBody: [
      'Materials are billed on purchased quantity (accounting for carton rounding and waste), while labor is billed on net installed area. Subtotal = material + labor + removal + prep + delivery + fixed_fees − discount.',
      'Optional user-defined tax applies either to materials only or to the full taxable subtotal depending on your local rules. Effective unit cost divides final total by net installed area.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Verify whether a contractor’s per-square-foot quote already includes floor removal, baseboards, or transitions so you never double-bill those items. Zero prices are preserved cleanly; zero net area is rejected.',
    ],
    faqHeading: 'Frequently asked questions about flooring cost estimates',
    faqs: [
      {
        question: 'Do I pay labor on spare material?',
        answer:
          'Normally no—most installers charge labor per net installed square foot or meter, while material covers the full purchased cartons including waste. Check your written contract if an installer quotes on gross cartons.',
      },
      {
        question: 'How do I include removal fees?',
        answer:
          'Enter old-floor demolition and disposal either as a lump sum in the Removal field or compute area × rate from your contractor’s bid.',
      },
      {
        question: 'Can I compare quotes with different units?',
        answer:
          'Toggle Quote B comparison in the form and enter both bids against the same net installed area so you see true total cost and cost per net unit side by side.',
      },
    ],
    related: [
      { slug: 'flooring-calculator', reason: 'Find exact purchased carton area from your room measurements.' },
      { slug: 'tile-cost-calculator', reason: 'Itemize tile boxes, grout, adhesive, trim, and tiling labor.' },
      { slug: 'multi-room-flooring-planner', reason: 'Aggregate cartons across multiple rooms before pricing.' },
    ],
    status: 'released',
  },
  {
    id: '17',
    slug: 'tile-cost-calculator',
    path: '/tile-cost-calculator/',
    shortName: 'Tile Cost Calculator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Tile Cost Calculator for Boxes, Grout & Labor | FloorMetric',
    metaDescription:
      'Build a tile project budget with separately rounded boxes, adhesive bags, grout packs, trim and installation charges.',
    h1: 'Tile Cost Calculator',
    intro: 'Add tile supplies and fitting charges into one project total.',
    workspaceHeading: 'Tile Cost Calculator workspace',
    actionLabel: 'Calculate tile budget',
    hasSpatialDiagram: false,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the tile cost calculator',
    steps: [
      {
        title: 'Enter tile boxes',
        description:
          'Input your tiled area, integer whole tile boxes (or import locally saved quantities from the Tile Calculator), and price per box.',
      },
      {
        title: 'Add setting materials',
        description:
          'Enter whole grout packs, adhesive bags, linear trim/edging length, and any waterproofing membrane or spacer costs.',
      },
      {
        title: 'Review the installation total',
        description:
          'Add installation labor rate per area, inspect the itemized shopping list chart, and check cost per installed unit.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A 100 sq ft tile installation budget',
      intro: '100 sq ft surface with 11 boxes at $25, 2 grout packs at $14, 3 adhesive bags at $19, $40 trim, and $5/sq ft labor.',
      inputs: [
        { label: 'Tiled area', value: '100 sq ft' },
        { label: 'Tile boxes', value: '11 boxes × $25' },
        { label: 'Grout packs', value: '2 packs × $14' },
        { label: 'Adhesive bags', value: '3 bags × $19' },
        { label: 'Trim / labor', value: '$40 / $5 per sq ft' },
      ],
      outputs: [
        { label: 'Material subtotal', value: '$400' },
        { label: 'Installation labor', value: '$500' },
        { label: 'Total budget', value: '$900' },
        { label: 'Cost per net sq ft', value: '$9.00 / sq ft' },
      ],
      walkthrough: [
        '1. Tile boxes = 11 × $25 = $275.',
        '2. Grout = 2 × $14 = $28. Adhesive = 3 × $19 = $57. Trim = $40.',
        '3. Material subtotal = $275 + $28 + $57 + $40 = $400.',
        '4. Labor = 100 sq ft × $5 = $500. Total = $400 + $500 = $900, or $9.00 per installed sq ft.',
      ],
    },
    methodHeading: 'Separate package rounding from installation rates',
    formulaHeading: 'How the tile cost calculator works',
    formulaBody: [
      'Each supply category (tile boxes, grout packs, adhesive bags) uses whole-package integer quantities because suppliers do not split sealed bags or cartons. Material subtotal = (boxes × box_price) + (grout_packs × grout_price) + (adhesive_bags × adhesive_price) + trim + extras.',
      'Installation labor multiplies net surface area by the labor rate. If you previously saved counts on this device from the Tile, Grout, or Adhesive calculators, you can import them locally with a freshness check.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'If your imported box, grout, or adhesive quantities already include reserve waste, do not apply additional waste here. Any item left with $0 price is clearly flagged as unpriced in the breakdown table.',
    ],
    faqHeading: 'Frequently asked questions about tile cost estimates',
    faqs: [
      {
        question: 'Can I include edge trim?',
        answer:
          'Yes. Enter your total trim charge directly or enter linear trim length and unit price so metal or Schluter profiles appear in the material shopping list.',
      },
      {
        question: 'Why did adhesive round up separately?',
        answer:
          'Tile cartons, adhesive bags, and grout packs come in different package sizes and coverages, so each product must round up independently to whole unopened packages.',
      },
      {
        question: 'What if my installer supplies grout?',
        answer:
          'Set the Grout pack count or price to 0 when setting materials are included in your contractor’s labor rate so you do not pay twice.',
      },
    ],
    related: [
      { slug: 'tile-calculator', reason: 'Compute whole tile boxes from wall or floor dimensions.' },
      { slug: 'grout-calculator', reason: 'Estimate grout weight and whole packs from joint dimensions.' },
      { slug: 'tile-adhesive-calculator', reason: 'Convert adhesive spread rates into whole bags.' },
    ],
    status: 'released',
  },
  {
    id: '18',
    slug: 'floor-leveling-calculator',
    path: '/floor-leveling-calculator/',
    shortName: 'Floor Leveling Calculator',
    cluster: 'finishing',
    categoryLabel: 'Subfloor & Finishing',
    htmlTitle: 'Floor Leveling Calculator for Compound Coverage | FloorMetric',
    metaDescription:
      'Estimate leveling compound from measured depth zones and the yield on your product sheet. Convert the total into whole bags.',
    h1: 'Floor Leveling Calculator',
    intro: 'Use several measured depths to estimate compound volume and bags.',
    workspaceHeading: 'Floor Leveling Calculator workspace',
    actionLabel: 'Calculate compound',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the floor leveling calculator',
    steps: [
      {
        title: 'Measure depth zones',
        description:
          'Divide the floor into zones with similar average fill depth (for example shallow 3 mm regions and deeper 6 mm dips).',
      },
      {
        title: 'Enter the product yield',
        description:
          'Select either Volume yield (liters per bag) or Powder rate (kg/m²/mm with bag weight) from your manufacturer’s data sheet.',
      },
      {
        title: 'Round the combined volume',
        description:
          'Review total mixed liters, area-weighted mean depth, whole bags needed, and material cost.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Combining two uneven floor zones',
      intro: 'Zone 1: 8 m² at 3 mm average depth; Zone 2: 4 m² at 6 mm average depth; yield 12 L/bag, zero reserve.',
      inputs: [
        { label: 'Zone 1', value: '8 m² × 3 mm' },
        { label: 'Zone 2', value: '4 m² × 6 mm' },
        { label: 'Product yield', value: '12 L / bag' },
        { label: 'Spare allowance', value: '0%' },
      ],
      outputs: [
        { label: 'Total area', value: '12.00 m²' },
        { label: 'Weighted mean depth', value: '4.00 mm' },
        { label: 'Compound volume', value: '48.00 L' },
        { label: 'Bags needed', value: '4 bags' },
      ],
      walkthrough: [
        '1. Because 1 m² × 1 mm = 1 liter, Zone 1 volume = 8 × 3 = 24 L, and Zone 2 volume = 4 × 6 = 24 L.',
        '2. Combined volume = 24 + 24 = 48 L across 12 m².',
        '3. Area-weighted mean depth = 48 L ÷ 12 m² = 4.00 mm.',
        '4. Whole bags at 12 L/bag = ceil(48 ÷ 12) = 4 bags.',
      ],
    },
    methodHeading: 'How depth changes total volume',
    formulaHeading: 'How the floor leveling calculator works',
    formulaBody: [
      'Volume in liters equals the sum over all zones of (zone_area_m² × average_depth_mm), multiplied by (1 + reserve / 100). Weighted mean depth = total_base_liters / total_area_m².',
      'In L/bag mode, bags = ceil(target_liters / liters_per_bag). In Powder mode (kg/m²/mm), required mass = target_liters × kg_per_m2_mm, and bags = ceil(required_mass / bag_kg).',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'A zero-depth zone contributes zero liters while still counting toward total floor area if included. Never enter negative depths or omit product yield—always verify minimum/maximum pour thickness and primer requirements on your compound’s manufacturer sheet.',
    ],
    faqHeading: 'Frequently asked questions about floor leveling estimates',
    faqs: [
      {
        question: 'Why use several depth zones?',
        answer:
          'Subfloors rarely dip uniformly. Guessing one high depth across the whole room over-orders bags, while averaging by eye often leaves you short mid-pour.',
      },
      {
        question: 'Is bag weight the same as mixed volume?',
        answer:
          'No. A 20 kg powder bag typically mixes with water to yield around 11 to 13 liters of wet compound depending on density and water ratio. Check the mixed yield in liters on the technical sheet.',
      },
      {
        question: 'What if my data sheet quotes kg per mm?',
        answer:
          'Switch Yield mode to "Powder rate (kg/m²/mm)" and enter both the kg/m² per mm rate and your bag weight in kg.',
      },
    ],
    related: [
      { slug: 'flooring-cost-calculator', reason: 'Include floor preparation and leveling in your total project quote.' },
      { slug: 'flooring-calculator', reason: 'Calculate flooring cartons to install over the leveled subfloor.' },
      { slug: 'tile-adhesive-calculator', reason: 'Estimate tile adhesive bags once the substrate is flat.' },
    ],
    status: 'released',
  },
  {
    id: '19',
    slug: 'skirting-board-calculator',
    path: '/skirting-board-calculator/',
    shortName: 'Skirting Board Calculator',
    cluster: 'finishing',
    categoryLabel: 'Subfloor & Finishing',
    htmlTitle: 'Skirting Board Calculator for Baseboard Cut Lengths | FloorMetric',
    metaDescription:
      'Subtract doorways, enter stock lengths and see which baseboard sections can share a board. Print a wall-by-wall cut schedule.',
    h1: 'Skirting Board Calculator',
    intro: 'Estimate skirting lengths and see how door positions affect cuts.',
    workspaceHeading: 'Skirting Board Calculator workspace',
    actionLabel: 'Optimize cut schedule',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the skirting board calculator',
    steps: [
      {
        title: 'List wall runs',
        description:
          'Enter each wall length and the supplier stock board length (for example 2.4 m, 3.0 m, 8 ft, or 12 ft).',
      },
      {
        title: 'Mark the doorways',
        description:
          'Enter doorway deductions per wall (with positions so intermediate doors split a wall into two separate skirting sections).',
      },
      {
        title: 'Inspect stock cuts',
        description:
          'Set saw kerf, miter/end allowance, and joint policy (no mid-wall joins vs allow scarf joins) to view the bin-packed cutting map.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Four skirting runs from 3 m stock',
      intro: 'Four finished runs measuring 2.4 m, 2.4 m, 0.6 m, and 0.6 m cut from 3.0 m stock boards with zero kerf and zero end allowance.',
      inputs: [
        { label: 'Finished runs', value: '2.4, 2.4, 0.6, 0.6 m' },
        { label: 'Stock length', value: '3.0 m' },
        { label: 'Saw kerf / allowance', value: '0 mm / 0 mm' },
        { label: 'Joint policy', value: 'No mid-wall joints' },
      ],
      outputs: [
        { label: 'Net finished length', value: '6.00 m' },
        { label: 'Stock boards', value: '2 boards' },
        { label: 'Packing pairs', value: '2.4 + 0.6 m × 2' },
        { label: 'Leftover offcut', value: '0.00 m' },
      ],
      walkthrough: [
        '1. Net finished length = 2.4 + 2.4 + 0.6 + 0.6 = 6.00 m.',
        '2. Using Best-Fit Decreasing with 3.0 m stock and zero kerf: Board 1 takes 2.4 m + 0.6 m = 3.00 m; Board 2 takes 2.4 m + 0.6 m = 3.00 m.',
        '3. Total boards = 2 boards with 0 m waste.',
        '4. Note the sensitivity: with a 3 mm saw kerf and no joints, 2.4 m + 0.003 m + 0.6 m = 3.003 m exceeds 3.0 m, requiring 3 stock boards.',
      ],
    },
    methodHeading: 'Why perimeter alone can undercount boards',
    formulaHeading: 'How the skirting board calculator works',
    formulaBody: [
      'Each doorway splits its wall run into separate uninterrupted segments (minus casing/door width), then adds any user-entered miter/end allowance per segment. Required pieces are sorted descending and packed into stock boards using Best-Fit Decreasing while accounting for blade kerf between cuts on the same board.',
      'When "No mid-wall joints" is selected, any single uninterrupted run longer than the stock length is flagged as impossible without allowing joints.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Positive saw kerf can push tight pairs over stock length—for example, 2.4 m + 0.6 m with a 3 mm kerf needs 3.003 m and forces a third 3 m board when joints are disallowed. Outside miter corners also require extra board length beyond inside wall measurements.',
    ],
    faqHeading: 'Frequently asked questions about skirting board estimates',
    faqs: [
      {
        question: 'Do I subtract door openings?',
        answer:
          'Yes—enter the clear door width including architrave/casing width. An opening inside a wall splits that wall into two shorter baseboard pieces.',
      },
      {
        question: 'Can I join short leftovers?',
        answer:
          'If you allow scarf joints in long straight runs, change Joint policy to "Allow scarf joints" so runs longer than stock length or leftover offcuts can be spliced.',
      },
      {
        question: 'Why do I need more than the perimeter divided by stock length?',
        answer:
          'Unless you splice every remnant, leftover 0.4 m or 0.7 m offcuts cannot be combined seamlessly into a 1.8 m wall without visible joints, increasing the whole stock boards required.',
      },
    ],
    related: [
      { slug: 'flooring-waste-optimizer', reason: 'Optimize linear plank cuts against an existing offcut inventory.' },
      { slug: 'flooring-cost-calculator', reason: 'Combine baseboard costs with your main flooring budget.' },
      { slug: 'multi-room-flooring-planner', reason: 'Organize flooring boxes across all rooms in your project.' },
    ],
    status: 'released',
  },
  {
    id: '20',
    slug: 'carpet-roll-calculator',
    path: '/carpet-roll-calculator/',
    shortName: 'Carpet Roll Calculator',
    cluster: 'carpet-rolls',
    categoryLabel: 'Carpet & Rolls',
    htmlTitle: 'Carpet Roll Calculator for Remaining Length | FloorMetric',
    metaDescription:
      'Estimate carpet left on a roll from its outside diameter, core and compressed thickness. Convert the remaining length to usable area.',
    h1: 'Carpet Roll Calculator',
    intro: 'Estimate rolled stock without unrolling the entire carpet.',
    workspaceHeading: 'Carpet Roll Calculator workspace',
    actionLabel: 'Estimate roll stock',
    hasSpatialDiagram: true,
    hasCsvExport: false,
    hasSvgExport: true,
    stepsHeading: 'How to use the carpet roll calculator',
    steps: [
      {
        title: 'Measure the roll',
        description:
          'Measure the outside diameter D of the wound carpet and the outside diameter d of the inner cardboard core.',
      },
      {
        title: 'Estimate compressed thickness',
        description:
          'Measure or enter the effective wound carpet thickness t while compressed on the roll (often slightly thinner than uncompressed pile height).',
      },
      {
        title: 'Deduct damaged ends',
        description:
          'Enter roll width and any soiled or crushed outer end length to deduct, then review gross length, net usable length, area, and ±10% thickness sensitivity.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A roll with a 500 mm outside diameter',
      intro: 'Outer diameter D = 500 mm, core outside diameter d = 100 mm, compressed thickness t = 10 mm, 4 m roll width, zero damage.',
      inputs: [
        { label: 'Outer diameter (D)', value: '500 mm' },
        { label: 'Core outer diameter (d)', value: '100 mm' },
        { label: 'Wound thickness (t)', value: '10 mm' },
        { label: 'Roll width', value: '4.00 m' },
        { label: 'Damaged end', value: '0 m' },
      ],
      outputs: [
        { label: 'Gross length', value: '18.85 m (6,000π mm)' },
        { label: 'Net usable length', value: '18.85 m' },
        { label: 'Usable area', value: '75.40 m²' },
        { label: 'Sensitivity (±10% t)', value: '17.14 – 20.94 m' },
      ],
      walkthrough: [
        '1. Same-unit annular length formula: L = π × (D² − d²) / (4 × t).',
        '2. Substitute mm values: L = π × (500² − 100²) / (4 × 10) = π × (250,000 − 10,000) / 40 = 6,000π mm ≈ 18,849.56 mm.',
        '3. Convert to meters: 18,849.56 ÷ 1000 = 18.85 m.',
        '4. At 4 m roll width and 0 m damage, usable area = 18.85 × 4 = 75.40 m².',
      ],
    },
    methodHeading: 'How compressed thickness affects the estimate',
    formulaHeading: 'How the carpet roll calculator works',
    formulaBody: [
      'Equating the cross-sectional area of a wound annulus π(D² − d²)/4 to a flat strip L × t yields L = π(D² − d²) / (4t) when D, d, and t share the same unit.',
      'The calculator converts L to meters, subtracts any damaged outer end length, multiplies by roll width for usable area, and computes a ±10% sensitivity band on wound thickness t.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'This formula assumes uniform winding tension and constant compressed thickness t. If D equals d, length is 0; D smaller than d or t ≤ 0 is invalid. Always unroll and verify critical cuts when the margin is tight.',
    ],
    faqHeading: 'Frequently asked questions about carpet roll estimates',
    faqs: [
      {
        question: 'Do I measure the inside of the tube?',
        answer:
          'No—measure the outside diameter d of the cardboard core where the first wrap of carpet backing begins, not the hollow inside hole.',
      },
      {
        question: 'Why can actual roll length differ?',
        answer:
          'Loose outer wraps, oval roll deformation from storage, and compressed pile thickness under heavy inner tension can shift actual length by 5–15%. Use the sensitivity range as your safety check.',
      },
      {
        question: 'How do I convert length into carpet area?',
        answer:
          'Multiply net usable length in meters by roll width in meters (or feet × feet) to get m² or sq ft.',
      },
    ],
    related: [
      { slug: 'carpet-calculator', reason: 'Plan room drops and seams using your verified roll width and length.' },
      { slug: 'stair-carpet-calculator', reason: 'Check whether remaining roll length covers a staircase runner.' },
      { slug: 'sheet-vinyl-planner', reason: 'Plan drop cuts and seams for rolled sheet vinyl stock.' },
    ],
    status: 'released',
  },
  {
    id: '21',
    slug: 'flooring-waste-optimizer',
    path: '/flooring-waste-optimizer/',
    shortName: 'Flooring Waste Optimizer',
    cluster: 'plank-layouts',
    categoryLabel: 'Plank Layouts',
    htmlTitle: 'Flooring Waste Optimizer for Reusable Offcuts | FloorMetric',
    metaDescription:
      'Match flooring cuts to usable leftover planks and compare the new stock required with and without reuse. Export a labelled cut list.',
    h1: 'Flooring Waste Optimizer',
    intro: 'See which leftover pieces can replace a new plank.',
    workspaceHeading: 'Flooring Waste Optimizer workspace',
    actionLabel: 'Optimize cuts',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the flooring waste optimizer',
    steps: [
      {
        title: 'List required cuts',
        description:
          'Enter each required cut length, quantity, compatible edge label (if directional), stock plank length, saw kerf, and minimum usable remnant.',
      },
      {
        title: 'Add compatible remnants',
        description:
          'List leftover planks currently in your offcut inventory along with their matching edge label.',
      },
      {
        title: 'Review the allocation',
        description:
          'Compare new stock planks required with your offcut inventory against a zero-inventory baseline using the exact same packing heuristic.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Reusing two 400 mm offcuts',
      intro: 'Required cuts: 800, 800, 400, 400 mm from 1200 mm stock with zero kerf and two existing 400 mm offcuts in inventory.',
      inputs: [
        { label: 'Required cuts', value: '800, 800, 400, 400 mm' },
        { label: 'Stock plank length', value: '1,200 mm' },
        { label: 'Existing offcuts', value: 'Two 400 mm pieces' },
        { label: 'Kerf / edge match', value: '0 mm / matching' },
      ],
      outputs: [
        { label: 'Baseline (no inventory)', value: '2 new planks' },
        { label: 'With offcut inventory', value: '2 new planks (0 saved)' },
        { label: 'New remnants created', value: 'Two 400 mm pieces' },
        { label: 'Alt: only two 400 mm cuts', value: '0 new (1 plank saved)' },
      ],
      walkthrough: [
        '1. Without inventory, two 1200 mm new planks hold (800 + 400) and (800 + 400) = 2 new planks, leaving 0 waste.',
        '2. With two 400 mm offcuts in inventory, the two 400 mm cuts use the offcuts, leaving both 800 mm cuts still needing 2 new 1200 mm planks—saving 0 new planks, though leaving two 400 mm remnants behind.',
        '3. By contrast, if only the two 400 mm cuts were needed, the inventory supplies both and saves 1 full 1200 mm plank.',
      ],
    },
    methodHeading: 'When offcuts actually reduce purchases',
    formulaHeading: 'How the flooring waste optimizer works',
    formulaBody: [
      'Cuts are sorted descending by length and allocated via a documented Best-Fit Decreasing heuristic: first scanning compatible inventory remnants (matching edge labels when directional), then open partial new planks, and finally opening fresh stock planks.',
      'Each cut deducts requested length plus saw kerf from the remaining plank span (the final cut on a piece need not deduct trailing kerf beyond the piece length unless another cut follows). A baseline pass with empty inventory quantifies true net stock saved.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'This best-fit heuristic is a fast practical estimate rather than a guaranteed global combinatorial optimum. If kerf causes a pair of cuts to exceed stock length, the optimizer opens another piece—never silently trimming a requested cut. Any single cut longer than stock length is flagged as oversized.',
    ],
    faqHeading: 'Frequently asked questions about flooring waste optimizer',
    faqs: [
      {
        question: 'Can a leftover be used at either end?',
        answer:
          'Only if your flooring has symmetric edges or plain square ends. Click-lock planks typically retain a tongue on one end and a groove on the other, so mark edge labels (e.g. Starter vs End) when cuts are directional.',
      },
      {
        question: 'What does kerf mean here?',
        answer:
          'Kerf is the material turned into sawdust by your saw blade on each cut (commonly 2–3 mm or 1/8 in). Every cut sharing a board consumes its cut length plus kerf.',
      },
      {
        question: 'Why did reuse save zero boards?',
        answer:
          'When each large cut (like 800 mm out of 1200 mm) still leaves enough space on the same new plank to fit a small cut (400 mm), using an old offcut for the 400 mm piece does not eliminate the new plank needed for the 800 mm piece.',
      },
    ],
    related: [
      { slug: 'flooring-layout-planner', reason: 'Generate row-by-row starter and end cuts directly from room dimensions.' },
      { slug: 'skirting-board-calculator', reason: 'Bin-pack baseboard cuts around door openings.' },
      { slug: 'hardwood-flooring-calculator', reason: 'Calculate linear footage across mixed hardwood board widths.' },
    ],
    status: 'released',
  },
  {
    id: '22',
    slug: 'sheet-vinyl-planner',
    path: '/sheet-vinyl-planner/',
    shortName: 'Sheet Vinyl Planner',
    cluster: 'carpet-rolls',
    categoryLabel: 'Carpet & Rolls',
    htmlTitle: 'Sheet Vinyl Planner for Seam Placement & Roll Cuts | FloorMetric',
    metaDescription:
      'Position sheet vinyl seams, align directional repeats and calculate the linear roll length for each cut in a printable layout.',
    h1: 'Sheet Vinyl Planner',
    intro: 'Arrange full-width drops and see where seams cross the room.',
    workspaceHeading: 'Sheet Vinyl Planner workspace',
    actionLabel: 'Plan sheet seams',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the sheet vinyl planner',
    steps: [
      {
        title: 'Pick the roll direction',
        description:
          'Enter room span and run, roll width, side trim, seam overlap, and any doorway or high-traffic forbidden seam zone.',
      },
      {
        title: 'Align pattern repeats',
        description:
          'Input end trim, straight-match pattern repeat, and supplier selling increment so every drop aligns cleanly.',
      },
      {
        title: 'Check seam locations',
        description:
          'Inspect exact seam coordinates on the scaled strip drawing, verify forbidden-zone warnings, and review billed linear length and area.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Two drops with a 0.5 m repeat',
      intro: 'A 5.8 m span × 4.1 m run room using a 3.0 m wide sheet roll, 0.1 m seam overlap, zero trim, and 0.5 m straight-match repeat.',
      inputs: [
        { label: 'Room (span × run)', value: '5.8 m × 4.1 m' },
        { label: 'Roll width', value: '3.0 m' },
        { label: 'Seam overlap', value: '0.1 m' },
        { label: 'Side / end trim', value: '0 m / 0 m' },
        { label: 'Pattern repeat', value: '0.5 m (straight match)' },
      ],
      outputs: [
        { label: 'Sheets needed', value: '2 drops (1 seam)' },
        { label: 'Effective width', value: '5.9 m (3.0 + 2.9 m)' },
        { label: 'Drop length (rounded)', value: '4.5 m each' },
        { label: 'Purchase total', value: '9.0 lin m (27.0 m²)' },
      ],
      walkthrough: [
        '1. First sheet covers full usable width W = 3.0 m. Each additional sheet adds W − overlap = 3.0 − 0.1 = 2.9 m. Two sheets span 3.0 + 2.9 = 5.9 m ≥ 5.8 m.',
        '2. Seam overlap band sits near 2.9–3.0 m across the span.',
        '3. Each 4.1 m drop rounds up separately to a 0.5 m pattern repeat: ceil(4.1 ÷ 0.5) × 0.5 = 9 × 0.5 = 4.5 m.',
        '4. Total purchase = 2 × 4.5 m = 9.0 linear m, or 9.0 × 3.0 = 27.0 m².',
      ],
    },
    methodHeading: 'How overlap reduces effective sheet width',
    formulaHeading: 'How the sheet vinyl planner works',
    formulaBody: [
      'Usable first-sheet width equals roll_width − side_trim. Every subsequent sheet overlaps the previous sheet for double-cutting a tight seam, adding only (roll_width − side_trim − seam_overlap) of net span.',
      'Each drop’s cut length (run + end_trim) rounds up independently to the pattern repeat multiple assuming straight-match alignment, then the sum of drops rounds up to the supplier’s selling increment.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'A room span equal to the usable sheet width uses exactly one seamless sheet with zero overlap loss. Overlap equal to or exceeding usable sheet width is rejected. Half-drop or offset-match vinyl patterns require verifying stagger notes on your manufacturer’s roll tag.',
    ],
    faqHeading: 'Frequently asked questions about sheet vinyl planner',
    faqs: [
      {
        question: 'Does overlap apply to the first sheet?',
        answer:
          'No. The first drop spans the full usable roll width against the wall; seam overlap only reduces the net advance of the second and subsequent drops.',
      },
      {
        question: 'Why round each drop separately?',
        answer:
          'Because parallel drops must match pattern lines across the seam, each cut strip needs its own whole-repeat multiple rather than rounding only the combined length.',
      },
      {
        question: 'Can I keep a seam away from a doorway?',
        answer:
          'Yes. Enter a Forbidden seam zone interval in the form; if any computed seam lands inside that band, the planner highlights the seam in amber and warns you to rotate or choose a wider roll.',
      },
    ],
    related: [
      { slug: 'vinyl-flooring-calculator', reason: 'Compare sheet vinyl cost against boxed vinyl planks.' },
      { slug: 'carpet-calculator', reason: 'Plan broadloom carpet drops and pile direction across a room.' },
      { slug: 'carpet-roll-calculator', reason: 'Measure remaining length on an existing vinyl or carpet roll.' },
    ],
    status: 'released',
  },
  {
    id: '23',
    slug: 'tile-pattern-generator',
    path: '/tile-pattern-generator/',
    shortName: 'Tile Pattern Generator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Tile Pattern Generator for Color & Repeat Designs | FloorMetric',
    metaDescription:
      'Create a repeating tile motif, rotate or mirror its colors and download a labeled SVG with counts for each tile color.',
    h1: 'Tile Pattern Generator',
    intro: 'Design a repeatable tile motif and count the colors in your grid.',
    workspaceHeading: 'Tile Pattern Generator workspace',
    actionLabel: 'Update pattern counts',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the tile pattern generator',
    steps: [
      {
        title: 'Paint a repeat',
        description:
          'Click or use keyboard arrow keys on the motif cells to assign named colors, edit palette labels, or rotate/mirror the repeat.',
      },
      {
        title: 'Extend the grid',
        description:
          'Set the full field columns and rows, tile dimension, and optional price per color to repeat and crop partial repeats automatically.',
      },
      {
        title: 'Count colors and export',
        description:
          'Review exact cell counts per color ID, material inventory total, and download a labelled SVG, PDF, CSV, or local JSON project file.',
      },
    ],
    workedExample: {
      heading: 'Worked example — An odd-sized checkerboard',
      intro: 'A 2 × 2 alternating motif (top-left Teal, top-right Ivory, bottom-left Ivory, bottom-right Teal) tiled across 7 columns × 5 rows.',
      inputs: [
        { label: 'Repeat motif', value: '2 × 2 checkerboard' },
        { label: 'Top-left color', value: 'Teal' },
        { label: 'Field grid', value: '7 cols × 5 rows' },
        { label: 'Transform', value: 'None (0°)' },
      ],
      outputs: [
        { label: 'Total grid cells', value: '35 cells' },
        { label: 'Teal tiles', value: '18 cells' },
        { label: 'Ivory tiles', value: '17 cells' },
        { label: 'Unique colors', value: '2 colors' },
      ],
      walkthrough: [
        '1. Total cells = 7 columns × 5 rows = 35 cells.',
        '2. The 2 × 2 checkerboard repeats 3 full times horizontally (6 cols) plus 1 partial column, and 2 full times vertically (4 rows) plus 1 partial row.',
        '3. Because row 1 starts on Teal and 35 is odd, Teal occupies 18 cells and Ivory occupies 17 cells (18 + 17 = 35).',
        '4. Swapping the first color reverses the counts to 17 Teal and 18 Ivory.',
      ],
    },
    methodHeading: 'Counting partial pattern repeats',
    formulaHeading: 'How the tile pattern generator works',
    formulaBody: [
      'Each field cell (r, c) samples the transformed repeat motif at (r mod motif_rows, c mod motif_cols) after applying motif rotation (0°, 90°, 180°, 270°) or horizontal/vertical mirroring.',
      'Color counts sum every cell in the cropped field grid so total counted tiles always equal rows × columns exactly. Palette names are escaped in SVG, CSV, and JSON exports.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'This tool produces a color design inventory in whole grid cells—it does not optimize physical perimeter edge cuts or deduct window openings. Add extra reserve boxes per color for breakage and wall cuts.',
    ],
    faqHeading: 'Frequently asked questions about tile pattern generator',
    faqs: [
      {
        question: 'Can I rotate just one motif?',
        answer:
          'Use the Motif rotation control to rotate the repeat tile by 90°, 180°, or 270°, or use Mirror X / Mirror Y to flip the repeat before it tiles across the grid.',
      },
      {
        question: 'What happens at an incomplete repeat?',
        answer:
          'When field columns or rows are not an exact multiple of the motif size (such as 7 × 5 with a 2 × 2 motif), the motif crops cleanly at the grid edge and counts every remaining cell individually.',
      },
      {
        question: 'Will my SVG include a color legend?',
        answer:
          'Yes. The live SVG diagram and Download SVG file include the full tiled grid plus a labelled legend showing color swatches, names, and exact counts.',
      },
    ],
    related: [
      { slug: 'tile-layout-planner', reason: 'Position the grid on your wall or floor to inspect narrow edge cuts.' },
      { slug: 'hexagon-tile-planner', reason: 'Plan honeycomb layouts with flat-top or point-top hexagons.' },
      { slug: 'subway-tile-planner', reason: 'Preview running bond half-offset and third-offset wall rows.' },
    ],
    status: 'released',
  },
  {
    id: '24',
    slug: 'multi-room-flooring-planner',
    path: '/multi-room-flooring-planner/',
    shortName: 'Multi-Room Flooring Planner',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Multi-Room Flooring Planner & Combined Box List | FloorMetric',
    metaDescription:
      'Organize floor areas by room and product. Compare separate orders with shared cartons and download one shopping list for the whole project.',
    h1: 'Multi-Room Flooring Planner',
    intro: 'Group rooms that use the same flooring to avoid unnecessary boxes.',
    workspaceHeading: 'Multi-Room Flooring Planner workspace',
    actionLabel: 'Group room orders',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the multi-room flooring planner',
    steps: [
      {
        title: 'Create a room list',
        description:
          'Add each room with its dimensions or area, exclusions, and room-specific waste reserve percentage.',
      },
      {
        title: 'Group compatible products',
        description:
          'Assign a product SKU, batch/dye-lot ID, carton coverage, and carton price to each room. Matching SKUs and batches can pool cartons.',
      },
      {
        title: 'Compare ordering methods',
        description:
          'See separate per-room box totals versus pooled SKU/batch box totals, dollar savings, and download room and product CSV schedules.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Combining two rooms into one order',
      intro: 'Two rooms measuring 81 sq ft and 79 sq ft using the same SKU and batch, zero reserve, 20 sq ft/box, and $50/box.',
      inputs: [
        { label: 'Room 1 (Study)', value: '81 sq ft (0% reserve)' },
        { label: 'Room 2 (Hallway)', value: '79 sq ft (0% reserve)' },
        { label: 'Product SKU / Batch', value: 'OAK-01 / Lot A (shared)' },
        { label: 'Box coverage / price', value: '20 sq ft / $50' },
        { label: 'Pooling', value: 'Enabled' },
      ],
      outputs: [
        { label: 'Total target area', value: '160 sq ft' },
        { label: 'Separate rounding', value: '9 boxes (5 + 4 = $450)' },
        { label: 'Combined pooling', value: '8 boxes ($400)' },
        { label: 'Savings', value: '1 box ($50)' },
      ],
      walkthrough: [
        '1. Room 1 alone: ceil(81 ÷ 20) = 5 boxes. Room 2 alone: ceil(79 ÷ 20) = 4 boxes. Ordering separately = 5 + 4 = 9 boxes ($450).',
        '2. Combined target area (same SKU and same batch) = 81 + 79 = 160 sq ft.',
        '3. Combined boxes = ceil(160 ÷ 20) = 8 boxes ($400).',
        '4. Pooling partial box needs across compatible rooms saves 1 box ($50).',
      ],
    },
    methodHeading: 'When you can combine partial box requirements',
    formulaHeading: 'How the multi-room flooring planner works',
    formulaBody: [
      'Each room calculates its own net area and applies its own reserve percentage first: room_target = (room_area − exclusions) × (1 + room_reserve / 100).',
      'When pooling is enabled, rooms sharing an identical SKU AND identical batch ID sum their target areas before rounding up once per SKU+batch group: group_boxes = ceil(sum_target / box_coverage). Separate mode rounds each room up individually.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Different SKUs or different dye-lot batches remain separate even at identical prices. The planner also rejects conflicting carton coverages entered under the same SKU, and never assumes cut plank remnants transfer cleanly between rooms.',
    ],
    faqHeading: 'Frequently asked questions about multi-room flooring planner',
    faqs: [
      {
        question: 'Can I share cartons between rooms?',
        answer:
          'Yes, as long as both rooms use the exact same product SKU and dye-lot batch. Whole leftover planks from an open carton in Room 1 can start Room 2.',
      },
      {
        question: 'What happens with different batches?',
        answer:
          'Different batch IDs (for example Lot A and Lot B) are automatically separated into distinct billing groups because color and gloss can vary slightly between manufacturing runs.',
      },
      {
        question: 'Can one room use a higher reserve?',
        answer:
          'Yes. Each room row has its own Reserve % input—for example 15% for an angled hallway and 8% for a square bedroom—which is applied before grouping.',
      },
    ],
    related: [
      { slug: 'flooring-calculator', reason: 'Calculate boxes and spare area quickly for a single room.' },
      { slug: 'flooring-cost-calculator', reason: 'Add labor, removal, and delivery across the whole multi-room project.' },
      { slug: 'flooring-layout-planner', reason: 'Check row-by-row stagger and cut lengths inside an individual room.' },
    ],
    status: 'released',
  },
];

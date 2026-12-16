import { ToolDefinition } from './types';

export const TOOLS_PART_A: ToolDefinition[] = [
  {
    id: '01',
    slug: 'flooring-layout-planner',
    path: '/flooring-layout-planner/',
    shortName: 'Flooring Layout Planner',
    cluster: 'plank-layouts',
    categoryLabel: 'Plank Layouts',
    htmlTitle: 'Flooring Layout Planner for Vinyl & Laminate | FloorMetric',
    metaDescription:
      'Map each plank row, compare laying directions and see where short end cuts will land before you order flooring.',
    h1: 'Flooring Layout Planner',
    intro: 'Draw your room and compare plank directions to find awkward end cuts.',
    workspaceHeading: 'Flooring Layout Planner workspace',
    actionLabel: 'Generate layout',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the flooring layout planner',
    steps: [
      {
        title: 'Set the usable footprint',
        description:
          'Enter room length, width, optional L-shaped corner cutout, and the perimeter expansion gap. Editing any wall dimension recalculates the usable installable span.',
      },
      {
        title: 'Choose direction and stagger',
        description:
          'Pick plank length and width, run direction (along length or width), stagger cycle, kerf, and offcut reuse policy. Switching direction immediately compares the alternate plank count.',
      },
      {
        title: 'Inspect starter and end pieces',
        description:
          'Review every row’s starter length, finish cut, source plank ID, and flags for short end pieces or repeated joints, then export the row schedule CSV or PDF.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A 12 by 10 ft room with 48 by 6 in planks',
      intro:
        'An ideal geometry benchmark in a 12 × 10 ft room with 48 × 6 in planks, 1/3 stagger, compatible offcut reuse, and zero gap or kerf.',
      inputs: [
        { label: 'Room length × width', value: '12 ft × 10 ft' },
        { label: 'Plank size', value: '48 × 6 in' },
        { label: 'Run direction', value: 'Along 12 ft length' },
        { label: 'Stagger cycle', value: '1/3 (16 in step)' },
        { label: 'Gap / kerf / reserve', value: '0 in / 0 in / 0%' },
        { label: 'Offcut reuse / pack', value: 'Compatible / 10 per box' },
      ],
      outputs: [
        { label: 'Installed area', value: '120 sq ft' },
        { label: 'Row count', value: '20 rows' },
        { label: 'Stock planks', value: '60 planks' },
        { label: 'Boxes / unused', value: '6 boxes / 0 sq ft' },
      ],
      walkthrough: [
        '1. Room width 10 ft = 120 in ÷ 6 in plank width = exactly 20 full-width rows.',
        '2. Room length 12 ft = 144 in ÷ 48 in plank length = 3.00 plank equivalents per row.',
        '3. With 1/3 stagger, starter lengths cycle 48 in, 16 in, and 32 in. Row 2 starts with 16 in (from a 16 in end cut or fresh plank), uses two 48 in planks, and finishes with 32 in—leaving a 16 in remnant that fits row 3 or 4.',
        '4. Over 20 rows with zero kerf and complementary offcut reuse, total stock consumed = 60 full 48 × 6 in planks = 6 boxes of 10, with 0 sq ft unused.',
      ],
      disclaimer:
        'Note: This zero-gap, zero-kerf fixture isolates geometry only and is not an installation recommendation.',
    },
    methodHeading: 'How stagger and reusable ends affect plank count',
    formulaHeading: 'How the flooring layout planner works',
    formulaBody: [
      'First, the planner subtracts twice the perimeter expansion gap from both room length and width (and clips any L-shaped cutout) to establish the net installable footprint.',
      'Rows are laid across the perpendicular span by dividing usable width by plank width (rounding up to include the final ripped course). For each row, the starter length is determined by the stagger pattern, followed by full-length planks, and terminated with a clipped finish piece.',
      'When compatible offcut reuse is enabled, every end drop exceeding the minimum reusable length (minus saw kerf) is logged in a remnant pool with its matching edge side and consumed before opening a new stock plank. Boxes equal ceil((stock planks × (1 + reserve)) / planks per box) when reserve applies.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'A room just slightly longer than one plank creates a cut piece on the same row—never an extra full row across the width. Always check each row’s usable run against plank length.',
      'Real click-lock and tongue-and-groove planks have directional locking profiles: an offcut from the right end of a row keeps the groove or tongue needed to start a new row, whereas a starter cut piece often cannot finish a row unless bidirectional. Check the product installation sheet for minimum starter length and joint stagger distance.',
    ],
    faqHeading: 'Frequently asked questions about flooring layout planner',
    faqs: [
      {
        question: 'Can I reuse the end of the previous row?',
        answer:
          'Yes, when the remaining offcut meets or exceeds the Minimum reusable length field (commonly 8–12 in or 200–300 mm) and has a compatible locking edge. In the 12 × 10 ft example with 1/3 stagger, a 32 in cut off a 48 in plank leaves a 16 in offcut that can start the next row.',
      },
      {
        question: 'Why does rotating planks change the cuts?',
        answer:
          'Rotating 90 degrees swaps which wall determines row count and which determines plank cuts per row. For example, running 48 × 6 in planks along a 12 ft wall takes 20 rows of 3 planks, whereas running along the 10 ft wall takes 24 rows of 2.5 planks—changing end-cut lengths and minimum joint offsets.',
      },
      {
        question: 'Where do I enter the required expansion gap?',
        answer:
          'Enter it in the Perimeter expansion gap input (typically 1/4 in to 3/8 in, or 6–10 mm, per the manufacturer sheet). The planner deducts twice that gap from both length and width before slicing rows.',
      },
    ],
    related: [
      { slug: 'flooring-calculator', reason: 'Convert room square footage directly into cartons and total cost.' },
      { slug: 'flooring-waste-optimizer', reason: 'Match specific required cut lengths against existing offcut stock.' },
      { slug: 'multi-room-flooring-planner', reason: 'Combine cartons across multiple rooms sharing the same SKU.' },
    ],
    status: 'released',
  },
  {
    id: '02',
    slug: 'flooring-calculator',
    path: '/flooring-calculator/',
    shortName: 'Flooring Calculator',
    cluster: 'flooring-orders',
    categoryLabel: 'Flooring Orders',
    htmlTitle: 'Flooring Calculator for Boxes, Coverage & Cost | FloorMetric',
    metaDescription:
      'Convert room measurements into complete flooring boxes. Check extra coverage and your material bill using the coverage printed on the carton.',
    h1: 'Flooring Calculator',
    intro: 'Enter your floor area and the coverage on one box to plan your order.',
    workspaceHeading: 'Flooring Calculator workspace',
    actionLabel: 'Calculate boxes',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the flooring calculator',
    steps: [
      {
        title: 'Measure the floor',
        description:
          'Enter one or more rectangular floor zones or a known net area, then subtract built-in islands or closets that will not receive flooring.',
      },
      {
        title: 'Copy the carton coverage',
        description:
          'Read the exact coverage printed on your flooring carton (in sq ft or m²), set your cutting allowance percentage, and enter either price per carton or price per area.',
      },
      {
        title: 'Review the rounded order',
        description:
          'Check the target area, rounded-up whole cartons, purchased coverage, spare leftover area, and estimated material bill before checkout.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Ordering cartons for a 180 sq ft room',
      intro: 'A 15 × 12 ft living room with 10% allowance, 22 sq ft per carton, and $48 per carton.',
      inputs: [
        { label: 'Room dimensions', value: '15 ft × 12 ft' },
        { label: 'Exclusions', value: '0 sq ft' },
        { label: 'Waste allowance', value: '10%' },
        { label: 'Carton coverage', value: '22 sq ft / box' },
        { label: 'Price per carton', value: '$48' },
      ],
      outputs: [
        { label: 'Net area', value: '180 sq ft' },
        { label: 'Target area (+10%)', value: '198 sq ft' },
        { label: 'Cartons to order', value: '9 cartons' },
        { label: 'Material bill', value: '$432' },
      ],
      walkthrough: [
        '1. Net floor area = 15 ft × 12 ft = 180 sq ft.',
        '2. Target area with 10% allowance = 180 × 1.10 = 198 sq ft.',
        '3. Required cartons = ceil(198 ÷ 22) = ceil(9.00) = exactly 9 cartons (198 sq ft purchased, 0 sq ft remaining beyond target).',
        '4. Material cost = 9 cartons × $48 = $432.',
      ],
    },
    methodHeading: 'Why carton coverage determines the order',
    formulaHeading: 'How the flooring calculator works',
    formulaBody: [
      'Net area equals the sum of rectangular zones (or the entered known area) minus any non-overlapping exclusions. Target area multiplies net area by (1 + allowance / 100).',
      'Cartons needed = ceil(target area / carton coverage), rounded up once to whole cartons at the final ordering step. Purchased area = cartons × carton coverage, and spare coverage beyond the net floor equals purchased area minus net area.',
      'When sold by carton, total cost = cartons × price per carton. When quoted per area, cost = purchased area × price per area so you budget for full boxes billed at checkout.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Never round the target area up before dividing by carton coverage. For example, a 198.01 sq ft target at 22 sq ft per box requires 10 cartons (220 sq ft), whereas 198.00 sq ft exactly fits in 9 cartons.',
      'This area calculator does not model plank stagger rules or narrow hallway rip cuts; use the Flooring Layout Planner for piece-by-piece row mapping.',
    ],
    faqHeading: 'Frequently asked questions about flooring estimates',
    faqs: [
      {
        question: 'What if my box lists square meters?',
        answer:
          'Switch the unit toggle at the top of the form to Metric to enter box coverage directly in m² (for example, 2.22 m² per carton). Existing room dimensions convert automatically without losing precision.',
      },
      {
        question: 'Can I subtract a built-in cabinet?',
        answer:
          'Yes. Enter the footprint of permanent islands, fireplaces, or built-in cabinets in the Exclusion area field. Do not subtract appliances you plan to floor underneath.',
      },
      {
        question: 'Why does my order exceed the measured area?',
        answer:
          'Two factors increase purchased coverage above net floor area: your cutting/reserve allowance (10% turns 180 sq ft into 198 sq ft) and rounding up to whole sealed cartons.',
      },
    ],
    related: [
      { slug: 'flooring-layout-planner', reason: 'Visualize plank rows, stagger seams, and short end cuts.' },
      { slug: 'flooring-cost-calculator', reason: 'Add removal, prep, delivery, and installation labor to the material bill.' },
      { slug: 'multi-room-flooring-planner', reason: 'Pool partial carton needs across multiple rooms using the same SKU.' },
    ],
    status: 'released',
  },
  {
    id: '03',
    slug: 'tile-calculator',
    path: '/tile-calculator/',
    shortName: 'Tile Calculator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Tile Calculator for Floors, Walls & Whole Boxes | FloorMetric',
    metaDescription:
      'Estimate tiles for a wall or floor, account for openings and extra stock, and see how many complete boxes to buy at your supplier’s price.',
    h1: 'Tile Calculator',
    intro: 'Find the number of tiles and boxes needed for one surface.',
    workspaceHeading: 'Tile Calculator workspace',
    actionLabel: 'Calculate tiles',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the tile calculator',
    steps: [
      {
        title: 'Choose wall or floor',
        description:
          'Select surface type and enter overall length and width (or height for a wall) in feet/inches or metric units.',
      },
      {
        title: 'Deduct untiled areas',
        description:
          'Add non-overlapping window, door, or vanity openings so untiled cutouts are subtracted from the gross surface area.',
      },
      {
        title: 'Round up to boxes',
        description:
          'Enter actual tile dimensions, grout joint width, reserve percentage, tiles per box, and unit price to get whole boxes and cost.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Buying square tiles for a 120 sq ft floor',
      intro: 'A 12 × 10 ft floor with 12 × 12 in tiles, zero grout joint, 10% reserve, 10 tiles per box, and $3 per tile.',
      inputs: [
        { label: 'Floor dimensions', value: '12 ft × 10 ft' },
        { label: 'Openings deducted', value: '0 sq ft' },
        { label: 'Tile size', value: '12 × 12 in' },
        { label: 'Grout joint', value: '0 in' },
        { label: 'Reserve / pack size', value: '10% / 10 per box' },
        { label: 'Price per tile', value: '$3.00' },
      ],
      outputs: [
        { label: 'Net tiled area', value: '120 sq ft' },
        { label: 'Base tiles', value: '120 tiles' },
        { label: 'Target (+10%)', value: '132 tiles' },
        { label: 'Order (14 boxes)', value: '140 tiles ($420)' },
      ],
      walkthrough: [
        '1. Net floor area = 12 ft × 10 ft = 120 sq ft.',
        '2. Single tile face area = 12 in × 12 in = 144 sq in = 1.00 sq ft.',
        '3. Base tile equivalents = 120 ÷ 1 = 120 tiles. Target with 10% extra = 120 × 1.10 = 132 tiles.',
        '4. Whole boxes = ceil(132 ÷ 10) = 14 boxes = 140 purchased tiles. Cost = 140 × $3 = $420.',
      ],
    },
    methodHeading: 'Area estimates and full-box rounding',
    formulaHeading: 'How the tile calculator works',
    formulaBody: [
      'When grout joint width is zero, base tiles equal net surface area divided by single tile face area. When grout joint width is nonzero, the calculator also reports a straight-grid estimate using pitch (tile + joint) across each axis with internal joints only, and states whether area takeoff or grid count drives the box calculation.',
      'Target tile count applies your reserve percentage before rounding up once to full boxes: boxes = ceil(target tiles / tiles per box). Purchased tiles = boxes × tiles per box.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Never subtract overlapping openings twice, and ensure total cutouts do not exceed the surface area. Edge cuts along walls often consume one full tile per cut even when less than half a tile is used—use the Tile Layout Planner when edge losses matter.',
    ],
    faqHeading: 'Frequently asked questions about tile estimates',
    faqs: [
      {
        question: 'Does tile size include the joint?',
        answer:
          'No—enter the actual measured face dimensions of the tile (for example, 11.75 × 11.75 in for a nominal 12 in rectified tile) and enter the grout spacer width separately in the Grout joint field.',
      },
      {
        question: 'How do I calculate tiles around a window?',
        answer:
          'Add the window dimensions in the Openings field. The calculator deducts the window area from the gross wall area, while your reserve percentage covers cutting waste around the window frame.',
      },
      {
        question: 'Why am I buying 140 when I need 132?',
        answer:
          'Tiles are sold in sealed cartons of 10 in this example. Dividing 132 target tiles by 10 equals 13.2 boxes, which rounds up to 14 complete boxes (140 tiles), leaving 8 spare tiles for cuts or future repairs.',
      },
    ],
    related: [
      { slug: 'grout-calculator', reason: 'Estimate grout kilograms and bags for these tile and joint dimensions.' },
      { slug: 'tile-layout-planner', reason: 'Preview edge cut widths on all four walls before setting tile.' },
      { slug: 'tile-cost-calculator', reason: 'Combine tile boxes, grout, adhesive, trim, and labor into one budget.' },
    ],
    status: 'released',
  },
  {
    id: '04',
    slug: 'grout-calculator',
    path: '/grout-calculator/',
    shortName: 'Grout Calculator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Grout Calculator for Joint Width, Depth & Bag Count | FloorMetric',
    metaDescription:
      'Estimate grout in kilograms or pounds from tile size and joint dimensions. Use your grout product’s consumption factor to calculate bags and cost.',
    h1: 'Grout Calculator',
    intro: 'See how tile size and joint depth affect grout use.',
    workspaceHeading: 'Grout Calculator workspace',
    actionLabel: 'Calculate grout',
    hasSpatialDiagram: true,
    hasCsvExport: false,
    hasSvgExport: true,
    stepsHeading: 'How to use the grout calculator',
    steps: [
      {
        title: 'Measure the joints',
        description:
          'Enter the tiled area, tile length A and width B, joint depth D, and joint width W. Smaller tiles and wider joints sharply increase joint length per square meter.',
      },
      {
        title: 'Check the product factor',
        description:
          'Select Formula mode with your manufacturer’s consumption factor F (such as 1.6 for an illustrative cementitious/epoxy grout example) or switch to Direct product coverage mode.',
      },
      {
        title: 'Convert weight to bags',
        description:
          'Set your reserve percentage, bag weight, and bag price to calculate total grout mass, whole bags to buy, and total grout cost.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Grout for 10 m² of 300 mm square tiles',
      intro: '10 m² tiled with 300 × 300 mm tiles, 8 mm joint depth, 3 mm joint width, illustrative consumption factor F = 1.6, 0% extra, and 2 kg packs.',
      inputs: [
        { label: 'Tiled area', value: '10 m²' },
        { label: 'Tile sides (A × B)', value: '300 × 300 mm' },
        { label: 'Joint depth (D) × width (W)', value: '8 mm × 3 mm' },
        { label: 'Consumption factor (F)', value: '1.6 (example)' },
        { label: 'Extra allowance', value: '0%' },
        { label: 'Pack weight', value: '2 kg' },
      ],
      outputs: [
        { label: 'Consumption rate', value: '0.256 kg/m²' },
        { label: 'Total grout needed', value: '2.56 kg' },
        { label: 'Packs to buy', value: '2 packs' },
        { label: 'Purchased weight', value: '4.00 kg' },
      ],
      walkthrough: [
        '1. Perimeter factor (A + B) / (A × B) = (300 + 300) / (300 × 300) = 600 / 90,000 = 0.006667 mm⁻¹.',
        '2. Rate in kg/m² = [(A + B) / (A × B)] × D × W × F = (600 / 90,000) × 8 × 3 × 1.6 = 0.256 kg/m².',
        '3. Total grout mass = 10 m² × 0.256 kg/m² = 2.56 kg.',
        '4. Whole 2 kg packs = ceil(2.56 ÷ 2) = 2 packs (4.00 kg total).',
      ],
      disclaimer:
        'Note: F = 1.6 is an illustrative product constant (see manufacturer data sheets such as MAPEI product calculators). Always verify F on your chosen bag.',
    },
    methodHeading: 'How tile perimeter changes consumption',
    formulaHeading: 'How the grout calculator works',
    formulaBody: [
      'In Formula mode, consumption follows the standard empirical tile-grout approximation in millimeters: rate (kg/m²) = [(A + B) / (A × B)] × D × W × F, where A and B are tile dimensions in mm, D is joint depth in mm, W is joint width in mm, and F is the manufacturer’s product density/consumption factor.',
      'This formula differs from pure geometric joint volume because F incorporates product specific gravity and typical application loss. In Direct product coverage mode, total mass equals (area / coverage per bag) × bag weight × (1 + reserve).',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'There is no universal default grout density: cementitious, sanded, unsanded, and epoxy grouts have different F values. A missing factor requires consulting the product sheet or switching to Direct coverage mode.',
      'Setting joint width W = 0 produces 0 kg modeled grout and displays a suitability warning, since rigid tiles generally require manufacturer-specified movement joints.',
    ],
    faqHeading: 'Frequently asked questions about grout estimates',
    faqs: [
      {
        question: 'Is joint depth always tile thickness?',
        answer:
          'Often yes for full-depth joints, though beveled edges, textured tiles, or adhesive ridges squeezing partway into the joint can reduce effective depth D. Measure actual open joint depth after setting tiles.',
      },
      {
        question: 'Why do mosaics use more grout?',
        answer:
          'The ratio (A + B) / (A × B) doubles every time tile dimensions halve. A 50 × 50 mm mosaic has 6 times more joint length per square meter than a 300 × 300 mm tile, multiplying grout consumption by 6 at the same joint width and depth.',
      },
      {
        question: 'Can I use a product coverage table instead?',
        answer:
          'Yes. Switch the Calculation mode selector to Direct coverage (m² per bag or sq ft per bag) to enter the exact table value printed on your grout packaging.',
      },
    ],
    related: [
      { slug: 'tile-calculator', reason: 'Calculate total tile boxes needed for the same surface.' },
      { slug: 'tile-layout-planner', reason: 'Check cut pieces and joint alignment across your walls or floor.' },
      { slug: 'tile-adhesive-calculator', reason: 'Estimate thinset or adhesive bags from the spread rate on your bag.' },
    ],
    status: 'released',
  },
  {
    id: '05',
    slug: 'tile-layout-planner',
    path: '/tile-layout-planner/',
    shortName: 'Tile Layout Planner',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Tile Layout Planner with Edge Cuts & Grid Preview | FloorMetric',
    metaDescription:
      'Compare centered tile and centered joint layouts. Preview cut widths on all four walls and print a labelled tile plan for your measurements.',
    h1: 'Tile Layout Planner',
    intro: 'Move the starting grid to see how it changes edge tiles.',
    workspaceHeading: 'Tile Layout Planner workspace',
    actionLabel: 'Compare layouts',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the tile layout planner',
    steps: [
      {
        title: 'Set the tiled boundary',
        description:
          'Enter surface width and height, optional rectangular openings, tile width and height, grout joint, and perimeter clearance.',
      },
      {
        title: 'Compare grid origins',
        description:
          'Switch between Centered tile, Centered joint, Wall start, or Custom offset to compare how the grid meets all four borders.',
      },
      {
        title: 'Check the narrowest edge',
        description:
          'Inspect the ranked comparison table (largest minimum nonzero edge width first, then fewest total cut pieces) and check highlighted slivers.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Centering a 30 cm grid on a 310 cm wall',
      intro: 'A 310 × 240 cm surface with 30 × 30 cm tiles, zero grout gap, and zero perimeter clearance.',
      inputs: [
        { label: 'Surface (W × H)', value: '310 cm × 240 cm' },
        { label: 'Tile size', value: '30 cm × 30 cm' },
        { label: 'Grout / clearance', value: '0 cm / 0 cm' },
        { label: 'Grid origin', value: 'Centered tile' },
        { label: 'Minimum edge cut', value: '5 cm' },
      ],
      outputs: [
        { label: 'Full tiles', value: '72 full' },
        { label: 'Cut edge pieces', value: '16 cuts' },
        { label: 'Left / right edges', value: '20 cm / 20 cm' },
        { label: 'Stock (no reuse)', value: '88 tiles' },
      ],
      walkthrough: [
        '1. Height 240 cm ÷ 30 cm = exactly 8 full rows (zero top/bottom cuts).',
        '2. Wall start along 310 cm gives 10 full columns (300 cm) plus one 10 cm edge column (8 cuts).',
        '3. Centering one tile puts 9 full columns across the middle (270 cm), leaving 40 cm split equally as 20 cm on both left and right edges.',
        '4. Result for Centered tile: 9 × 8 = 72 full tiles + 2 × 8 = 16 cut edge pieces = 88 stock tiles assuming no cut reuse.',
      ],
    },
    methodHeading: 'How the grid origin changes edge widths',
    formulaHeading: 'How the tile layout planner works',
    formulaBody: [
      'Each axis uses tile pitch P = tile size + grout joint. Usable span removes twice the perimeter clearance. Under Wall start, tiles step from x = 0 across the span. Under Centered tile, one tile center sits at span / 2; under Centered joint, a grout line sits at span / 2.',
      'Every tile cell is clipped against the surface rectangle and outside any subtracted rectangular openings. Cells whose clipped width and height match full tile dimensions (within floating-point tolerance) count as full tiles; smaller nonzero clipped cells count as cut pieces.',
      'Layouts are ranked automatically by largest minimum nonzero edge width first, then fewest cut pieces. Stock count assumes one whole tile per cut piece (explicit no-reuse baseline).',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'An exact fit (such as 240 cm divided by 30 cm = 8 rows) has zero remainder and must never be flagged as a zero-width sliver. Rectangular openings are clipped out before counting full and cut pieces.',
    ],
    faqHeading: 'Frequently asked questions about tile layout planner',
    faqs: [
      {
        question: 'Should I center a tile or a joint?',
        answer:
          'Compare both in the ranking table. On a 310 cm wall with 30 cm tiles, centering a tile yields 20 cm edges on both sides, whereas centering a joint yields 5 cm slivers (10 full columns = 300 cm + 5 cm each side). Centered tile is clearly stronger here.',
      },
      {
        question: 'How are narrow cuts highlighted?',
        answer:
          'Any border piece narrower than your Minimum edge cut threshold is shaded amber in the SVG diagram and flagged with an explicit text warning below the KPI cards.',
      },
      {
        question: 'Do two cut pieces always need two tiles?',
        answer:
          'The planner reports stock count under an explicit no-reuse rule (1 cut piece = 1 whole tile) because directional glaze, beveled edges, or cut breakage often prevent reusing the second half. If your tile is uniform and cut cleanly, you may save some pieces.',
      },
    ],
    related: [
      { slug: 'tile-calculator', reason: 'Quickly estimate whole tile boxes from net area and pack count.' },
      { slug: 'backsplash-calculator', reason: 'Add multiple kitchen wall runs with windows and outlet markers.' },
      { slug: 'tile-pattern-generator', reason: 'Design custom multi-color repeating tile motifs and color counts.' },
    ],
    status: 'released',
  },
  {
    id: '06',
    slug: 'carpet-calculator',
    path: '/carpet-calculator/',
    shortName: 'Carpet Calculator',
    cluster: 'carpet-rolls',
    categoryLabel: 'Carpet & Rolls',
    htmlTitle: 'Carpet Calculator for Roll Widths, Seams & Cost | FloorMetric',
    metaDescription:
      'Compare carpet roll widths and seam positions. Estimate the linear length to order and what you will pay for the full roll width.',
    h1: 'Carpet Calculator',
    intro: 'Check how much broadloom carpet to buy for a room.',
    workspaceHeading: 'Carpet Calculator workspace',
    actionLabel: 'Calculate carpet roll',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the carpet calculator',
    steps: [
      {
        title: 'Choose a roll width',
        description:
          'Enter room dimensions and your supplier’s roll width (common broadloom widths are 3 m, 4 m, 12 ft, or 15 ft).',
      },
      {
        title: 'Align the pile',
        description:
          'Select run direction and whether pile/nap rules permit rotating drops. Directional pile carpet must keep all drops facing the same way.',
      },
      {
        title: 'Compare seam positions',
        description:
          'Enter trim allowance per drop, pattern repeat, selling increment, and price per area to see drops, seam lines, linear length, and billed area.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Covering a 5 by 4 m room from a 3 m roll',
      intro: 'A 5 × 4 m room covered by a 3 m wide roll running along the 4 m dimension, with zero trim, zero repeat, and $15/m².',
      inputs: [
        { label: 'Room (span × run)', value: '5 m × 4 m' },
        { label: 'Roll width', value: '3 m' },
        { label: 'Run direction', value: 'Along 4 m' },
        { label: 'Trim / pattern repeat', value: '0 m / 0 m' },
        { label: 'Price per area', value: '$15 / m²' },
      ],
      outputs: [
        { label: 'Drops needed', value: '2 drops (1 seam)' },
        { label: 'Linear roll length', value: '8.00 m' },
        { label: 'Billed carpet area', value: '24.00 m²' },
        { label: 'Material cost', value: '$360' },
      ],
      walkthrough: [
        '1. Room floor area = 5 m × 4 m = 20 m².',
        '2. Across the 5 m span, a 3 m wide roll requires ceil(5 ÷ 3) = 2 parallel drops (3 m + 2 m used), placing 1 seam at 3.0 m.',
        '3. Each drop runs 4 m, so total linear roll length = 2 × 4 m = 8 linear meters.',
        '4. Because broadloom is billed across the full 3 m roll width, billed area = 8 m × 3 m = 24 m². At $15/m², cost = 24 × $15 = $360.',
      ],
    },
    methodHeading: 'Linear roll length versus floor area',
    formulaHeading: 'How the carpet calculator works',
    formulaBody: [
      'Drops = ceil(room span / roll width). Each drop length starts as room run + trim allowance. When pattern repeat is greater than zero, each trimmed drop rounds up individually to the next multiple of the repeat: drop = ceil((run + trim) / repeat) × repeat.',
      'Total linear length sums all drops and rounds up to the supplier’s selling increment. Billed area = linear length × roll width, which always exceeds or equals net room area unless room span is an exact multiple of roll width.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'At zero pattern repeat, repeat rounding is bypassed. Narrow remnants trimmed from the final drop are not automatically pieced together across extra cross-seams unless your installer confirms pattern/pile compatibility.',
    ],
    faqHeading: 'Frequently asked questions about carpet estimates',
    faqs: [
      {
        question: 'Why is billed area larger than my room?',
        answer:
          'Carpet is cut straight off a fixed-width roll (such as 3 m or 12 ft). If your room is 5 m wide on a 3 m roll, you must purchase two 3 m wide strips (6 m total width), paying for the 1 m offcut strip as part of the billed area.',
      },
      {
        question: 'Can I rotate one drop?',
        answer:
          'Usually no. Most tufted and patterned carpets have a directional pile nap that reflects light differently if rotated 90 or 180 degrees, making the seam look like two mismatched shades.',
      },
      {
        question: 'How does pattern repeat change the order?',
        answer:
          'When pattern repeat is nonzero (e.g. 0.5 m), every drop after the first must align with the pattern on the adjacent strip, rounding each trimmed drop up to a whole repeat multiple.',
      },
    ],
    related: [
      { slug: 'stair-carpet-calculator', reason: 'Measure treads, risers, and landings for a matching stair runner.' },
      { slug: 'carpet-roll-calculator', reason: 'Check how much length remains on a partially used roll by its diameter.' },
      { slug: 'sheet-vinyl-planner', reason: 'Plan seam overlap and pattern repeats for sheet vinyl rolls.' },
    ],
    status: 'released',
  },
  {
    id: '07',
    slug: 'stair-carpet-calculator',
    path: '/stair-carpet-calculator/',
    shortName: 'Stair Carpet Calculator',
    cluster: 'carpet-rolls',
    categoryLabel: 'Carpet & Rolls',
    htmlTitle: 'Stair Carpet Calculator for Treads, Risers & Landings | FloorMetric',
    metaDescription:
      'Add tread depths, riser heights and landing lengths to estimate a carpet runner. Include separate fitting allowances and check the cut schedule.',
    h1: 'Stair Carpet Calculator',
    intro: 'Measure each stair section and total the runner length.',
    workspaceHeading: 'Stair Carpet Calculator workspace',
    actionLabel: 'Calculate runner',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the stair carpet calculator',
    steps: [
      {
        title: 'Count treads and risers',
        description:
          'Enter tread count and riser count independently—most straight flights have one more riser than tread—along with average tread depth and riser height.',
      },
      {
        title: 'Add landings and returns',
        description:
          'Enter any intermediate landing length, per-step nosing/crotch fitting return, extra fitting length, and runner width.',
      },
      {
        title: 'Check the runner length',
        description:
          'Review the itemized cut schedule, side elevation diagram, total linear runner length, and total carpet area.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A straight flight with one landing',
      intro: '12 treads at 0.25 m, 13 risers at 0.18 m, 1.00 m landing, 0.16 m total extra fitting allowance, and 0.80 m runner width.',
      inputs: [
        { label: 'Treads', value: '12 × 0.25 m' },
        { label: 'Risers', value: '13 × 0.18 m' },
        { label: 'Landing run', value: '1.00 m' },
        { label: 'Extra allowance', value: '0.16 m total' },
        { label: 'Runner width', value: '0.80 m' },
      ],
      outputs: [
        { label: 'Stair run (treads+risers)', value: '5.34 m' },
        { label: 'Landing + extra', value: '1.16 m' },
        { label: 'Total runner length', value: '6.50 m' },
        { label: 'Runner area', value: '5.20 m²' },
      ],
      walkthrough: [
        '1. Tread length = 12 × 0.25 m = 3.00 m.',
        '2. Riser length = 13 × 0.18 m = 2.34 m.',
        '3. Combined stair run = 3.00 + 2.34 = 5.34 m.',
        '4. Add 1.00 m landing + 0.16 m extra = 6.50 m total runner length. At 0.80 m width, carpet area = 6.50 × 0.80 = 5.20 m².',
      ],
    },
    methodHeading: 'Why tread and riser counts can differ',
    formulaHeading: 'How the stair carpet calculator works',
    formulaBody: [
      'Total runner length sums each flight independently: L = (treads × tread_depth) + (risers × riser_height) + (treads × per_step_return) + landing_run + extra_length. Runner area = L × runner_width.',
      'Optional second flights are summed identically so multi-flight staircases keep separate counts cleanly.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Because the top landing often serves as the final step surface while still needing a top riser, tread and riser counts frequently differ by one. Curved or kite winder steps are excluded from this linear formula and require physical paper templates for each step.',
    ],
    faqHeading: 'Frequently asked questions about stair carpet estimates',
    faqs: [
      {
        question: 'Do I count the top landing as a tread?',
        answer:
          'No—enter the top or intermediate landing length in the Landing run field instead of inflating the tread count, so each step’s nosing return is not applied to the flat landing.',
      },
      {
        question: 'How do I include a nosing return?',
        answer:
          'Add the extra wrap needed around each bullnose and tucked into the tread/riser crease in the Per-step return field (often 0.02–0.04 m or 1–1.5 in per step), or add one lump sum in Extra length.',
      },
      {
        question: 'Can I combine two flights?',
        answer:
          'Yes. Enable the Second flight section in the form to enter separate tread, riser, and landing measurements for an upper flight and sum them into one runner schedule.',
      },
    ],
    related: [
      { slug: 'carpet-calculator', reason: 'Calculate broadloom carpet for bedrooms and hallways connected to the stairs.' },
      { slug: 'carpet-roll-calculator', reason: 'Check remaining length on a roll in stock before cutting a runner.' },
      { slug: 'flooring-cost-calculator', reason: 'Build an itemized budget with underlay, grippers, and fitting labor.' },
    ],
    status: 'released',
  },
  {
    id: '08',
    slug: 'backsplash-calculator',
    path: '/backsplash-calculator/',
    shortName: 'Backsplash Calculator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Backsplash Calculator for Kitchen Tiles & Cutouts | FloorMetric',
    metaDescription:
      'Measure several kitchen wall runs, deduct windows and compare tile or sheet quantities with a clear allowance for outlet cuts.',
    h1: 'Backsplash Calculator',
    intro: 'Add wall sections to estimate the tiles behind your countertop.',
    workspaceHeading: 'Backsplash Calculator workspace',
    actionLabel: 'Calculate backsplash',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the backsplash calculator',
    steps: [
      {
        title: 'Add wall runs',
        description:
          'Enter each countertop wall section (width × height), such as the sink run, range wall, or peninsula return.',
      },
      {
        title: 'Mark windows and outlets',
        description:
          'Add rectangular window cutouts attached to a specific wall run and record electrical outlet count for cutting complexity.',
      },
      {
        title: 'Choose sheet coverage',
        description:
          'Enter the area covered by one mosaic sheet or tile, your reserve allowance, pack size, and unit price.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Two backsplash runs with a window',
      intro: 'An 8 × 2 ft main wall plus a 4 × 2 ft return wall, minus a 2 × 2 ft window cutout, 10% allowance, 1 sq ft per sheet, and 10 sheets per pack.',
      inputs: [
        { label: 'Wall run 1', value: '8 ft × 2 ft' },
        { label: 'Wall run 2', value: '4 ft × 2 ft' },
        { label: 'Window cutout (on Run 1)', value: '2 ft × 2 ft' },
        { label: 'Outlets marked', value: '3 (no area deduction)' },
        { label: 'Sheet coverage / extra', value: '1 sq ft / 10%' },
        { label: 'Sheets per pack', value: '10 per pack' },
      ],
      outputs: [
        { label: 'Gross wall area', value: '24 sq ft' },
        { label: 'Net tiled area', value: '20 sq ft' },
        { label: 'Sheets needed (+10%)', value: '22 sheets' },
        { label: 'Packs to buy', value: '3 packs (30 sheets)' },
      ],
      walkthrough: [
        '1. Gross area = (8 × 2) + (4 × 2) = 16 + 8 = 24 sq ft.',
        '2. Window cutout = 2 × 2 = 4 sq ft. Net tiled area = 24 − 4 = 20 sq ft.',
        '3. Target area with 10% extra = 20 × 1.10 = 22 sq ft. At 1 sq ft/sheet = 22 sheets.',
        '4. Whole packs = ceil(22 ÷ 10) = 3 packs (30 sheets purchased). Outlets stay marked as cutting work without subtracting tile area.',
      ],
    },
    methodHeading: 'Which openings reduce material quantity',
    formulaHeading: 'How the backsplash calculator works',
    formulaBody: [
      'Each wall run is modeled as a bounded 2D rectangle. Window cutouts on a wall are clipped to the wall bounds and merged using a 2D rectangle union before subtracting from gross area, preventing overlapping windows from double-deducting.',
      'Outlet markers remain visible on the wall elevation as cutting-work indicators without reducing area, because tiles are notched around electrical boxes rather than omitted.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Two overlapping windows on the same wall are unioned so their intersection is deducted only once. Mosaic sheets with interlocking finger edges can require slightly more waste around outlets and inside corners—adjust the allowance upward for glass or stone sheets.',
    ],
    faqHeading: 'Frequently asked questions about backsplash estimates',
    faqs: [
      {
        question: 'Should I subtract every outlet?',
        answer:
          'No. Standard single-gang or double-gang electrical outlets sit inside a tile cut rather than saving whole sheets, so subtracting them underestimates your order.',
      },
      {
        question: 'How do I measure behind the range?',
        answer:
          'Add a dedicated wall run (e.g. 2.5 ft wide × 4.5 ft high up to the range hood) if tile extends higher behind your stove than the standard 18–24 in countertop backsplash.',
      },
      {
        question: 'How much area does one mosaic sheet cover?',
        answer:
          'Check the carton label—many nominal 12 × 12 in mosaic sheets actually cover 0.96 to 1.00 sq ft because of interlocking mesh tabs.',
      },
    ],
    related: [
      { slug: 'tile-calculator', reason: 'Calculate single-surface floor or shower wall tile boxes.' },
      { slug: 'subway-tile-planner', reason: 'Map half-offset or third-offset rows across your backsplash wall.' },
      { slug: 'tile-cost-calculator', reason: 'Add tile, adhesive, grout, trim, and installation labor into one quote.' },
    ],
    status: 'released',
  },
  {
    id: '09',
    slug: 'tile-adhesive-calculator',
    path: '/tile-adhesive-calculator/',
    shortName: 'Tile Adhesive Calculator',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Tile Adhesive Calculator for Coverage & Bag Cost | FloorMetric',
    metaDescription:
      'Use the spread rate on your adhesive bag to estimate kilograms, whole bags and purchase cost for the area you plan to tile.',
    h1: 'Tile Adhesive Calculator',
    intro: 'Turn the manufacturer’s coverage rate into a bag count.',
    workspaceHeading: 'Tile Adhesive Calculator workspace',
    actionLabel: 'Calculate adhesive',
    hasSpatialDiagram: false,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the tile adhesive calculator',
    steps: [
      {
        title: 'Read the product label',
        description:
          'Check the technical data sheet or bag back for the manufacturer’s declared spread rate for your tile size and trowel.',
      },
      {
        title: 'Choose a rate unit',
        description:
          'Select either kg/m² (spread rate by mass) or m²/bag (area covered per bag)—never infer coverage solely from trowel notch size.',
      },
      {
        title: 'Check unopened bag quantities',
        description:
          'Add any reserve percentage, bag weight, and price per bag to see total adhesive mass, whole bags to order, spare mass, and cost.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Adhesive for an 18 m² surface',
      intro: 'An 18 m² tiled surface at 4 kg/m², 5% allowance, 20 kg bags, and $21 per bag.',
      inputs: [
        { label: 'Tiled area', value: '18 m²' },
        { label: 'Coverage rate', value: '4 kg/m²' },
        { label: 'Allowance', value: '5%' },
        { label: 'Bag weight', value: '20 kg' },
        { label: 'Price per bag', value: '$21' },
      ],
      outputs: [
        { label: 'Required mass (+5%)', value: '75.60 kg' },
        { label: 'Bags to order', value: '4 bags' },
        { label: 'Nominal surplus', value: '4.40 kg' },
        { label: 'Adhesive cost', value: '$84' },
      ],
      walkthrough: [
        '1. Base adhesive mass = 18 m² × 4 kg/m² = 72.00 kg.',
        '2. With 5% allowance = 72.00 × 1.05 = 75.60 kg required.',
        '3. Whole 20 kg bags = ceil(75.60 ÷ 20) = 4 bags (80.00 kg purchased), leaving 4.40 kg nominal surplus.',
        '4. Total cost = 4 bags × $21 = $84.',
      ],
    },
    methodHeading: 'Two ways to express adhesive coverage',
    formulaHeading: 'How the tile adhesive calculator works',
    formulaBody: [
      'In Spread rate (kg/m²) mode, required mass = area × rate × (1 + allowance / 100), and bags = ceil(required mass / bag weight).',
      'In Area per bag (m²/bag) mode, the equivalent rate is bag weight / area_per_bag, and bags = ceil((area × (1 + allowance / 100)) / area_per_bag). For example, a 20 kg bag covering 5 m² equals exactly 4 kg/m².',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Back-buttering large-format tiles, uneven substrates, or switching to a deeper U-notch trowel changes actual consumption substantially. Never estimate consumption from notch size alone without consulting the adhesive manufacturer sheet.',
    ],
    faqHeading: 'Frequently asked questions about tile adhesive estimates',
    faqs: [
      {
        question: 'Where do I find the spread rate?',
        answer:
          'Look at the coverage chart printed on the adhesive bag or technical PDF. It is usually listed either as kg/m² at a given trowel notch or m² (or sq ft) per bag.',
      },
      {
        question: 'Does the trowel change consumption?',
        answer:
          'Yes. Moving from a 6 mm notch to a 10 mm notch or back-buttering tiles can increase adhesive consumption by 40% to 75%. Enter the adjusted manufacturer rate for the exact trowel you will use.',
      },
      {
        question: 'Can I enter square meters per bag?',
        answer:
          'Yes. Choose "Area per bag" in the Rate mode selector and enter the m² (or sq ft in imperial mode) listed for one full bag.',
      },
    ],
    related: [
      { slug: 'grout-calculator', reason: 'Estimate grout bags alongside your adhesive order.' },
      { slug: 'tile-cost-calculator', reason: 'Roll tile boxes, adhesive, grout, and labor into one total budget.' },
      { slug: 'floor-leveling-calculator', reason: 'Estimate self-leveling compound if your substrate needs flattening first.' },
    ],
    status: 'released',
  },
  {
    id: '10',
    slug: 'herringbone-tile-planner',
    path: '/herringbone-tile-planner/',
    shortName: 'Herringbone Tile Planner',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Herringbone Tile Planner for Angles & Border Cuts | FloorMetric',
    metaDescription:
      'Set a centerline, switch pattern direction and inspect clipped border pieces before committing to a herringbone tile layout.',
    h1: 'Herringbone Tile Planner',
    intro: 'See how a herringbone pattern meets the edges of your room.',
    workspaceHeading: 'Herringbone Tile Planner workspace',
    actionLabel: 'Generate herringbone',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the herringbone tile planner',
    steps: [
      {
        title: 'Match the tile module',
        description:
          'Enter a rectangular tile module whose length is an integer multiple of its width (such as 2:1, 3:1, or 4:1, e.g. 400 × 100 mm) so perpendicular interlocking joints stay true.',
      },
      {
        title: 'Set the centerline',
        description:
          'Choose 45° or 0°/90° pattern orientation and shift the centerline offset so balanced peaks or valleys align with your room center.',
      },
      {
        title: 'Compare perimeter cuts',
        description:
          'Inspect both the clipped geometric piece count (no-reuse baseline) and the separate area-only cross-check before ordering.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Checking the area of a 4 by 3 m herringbone field',
      intro: 'A 4 × 3 m room with 400 × 100 mm (4:1 module) tiles, zero grout gap, and 10% reserve for the area-only cross-check.',
      inputs: [
        { label: 'Room boundary', value: '4.0 m × 3.0 m' },
        { label: 'Tile module', value: '400 × 100 mm (4:1)' },
        { label: 'Grout joint', value: '0 mm' },
        { label: 'Orientation', value: '45° classic herringbone' },
        { label: 'Reserve (area check)', value: '10%' },
      ],
      outputs: [
        { label: 'Field area', value: '12.00 m²' },
        { label: 'Tile area / eqv', value: '0.04 m² / 300 eqv' },
        { label: 'Area budget (+10%)', value: '330 equivalents' },
        { label: 'Clipped tiles (no reuse)', value: 'Reported separately' },
      ],
      walkthrough: [
        '1. Room area = 4.0 m × 3.0 m = 12.00 m².',
        '2. Single tile area = 0.40 m × 0.10 m = 0.04 m². Area-only tile equivalents = 12.00 ÷ 0.04 = 300 tiles.',
        '3. Adding 10% area reserve gives an area budget of 330 equivalents—this is an area-only cross-check, NOT the final clipped border count.',
        '4. Separately, the herringbone tessellation clips every polygon against the 4 × 3 m rectangle (verifying the sum of clipped polygon areas equals 12.00 m²) and counts exact full tiles + perimeter cut pieces.',
      ],
    },
    methodHeading: 'Why area alone cannot predict angled cuts',
    formulaHeading: 'How the herringbone tile planner works',
    formulaBody: [
      'A true herringbone pattern interlocks perpendicular rectangles along stepped diagonals (never V-shaped mitered chevron tips). For clean interlocking rows without cumulative drift, effective tile length + joint must equal an integer multiple N × (tile width + joint), where N ≥ 2.',
      'The engine builds the interlocking herringbone lattice in pattern coordinates, rotates by 45° or 0°/90°, shifts by the centerline offset, and clips every tile polygon (Sutherland-Hodgman) against the room rectangle. The sum of all clipped areas equals the exact room area.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'Never assume an area-only 10% reserve equals the real geometric tile count—45° perimeter triangles can use more whole tiles if offcuts cannot be flipped or matched due to directional veining or glazed edges. Invalid non-modular ratios are flagged before generating.',
    ],
    faqHeading: 'Frequently asked questions about herringbone tile planner',
    faqs: [
      {
        question: 'Is herringbone the same as chevron?',
        answer:
          'No. Herringbone uses rectangular tiles laid at 90 degrees to each other so the end of one tile butts against the side of its neighbor. Chevron tiles have 45-degree mitered ends that meet tip-to-tip in a straight line.',
      },
      {
        question: 'Which point sets the pattern center?',
        answer:
          'The dashed centerline passes through the vertical spine of the V-peaks along the room midpoint (adjustable via Centerline offset) so left and right walls receive symmetrical border cuts.',
      },
      {
        question: 'Why are the border pieces different sizes?',
        answer:
          'Even when centered, a 45-degree herringbone alternates tile ends and sides along the top and bottom edges, producing alternating triangles and trapezoids whose widths depend on room length.',
      },
    ],
    related: [
      { slug: 'tile-layout-planner', reason: 'Compare a straight orthogonal grid against herringbone border cuts.' },
      { slug: 'tile-pattern-generator', reason: 'Design a custom multi-color square tile motif.' },
      { slug: 'tile-calculator', reason: 'Convert total tile count into boxes and supplier cost.' },
    ],
    status: 'released',
  },
  {
    id: '11',
    slug: 'hexagon-tile-planner',
    path: '/hexagon-tile-planner/',
    shortName: 'Hexagon Tile Planner',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Hexagon Tile Planner for Honeycomb Layouts | FloorMetric',
    metaDescription:
      'Convert side length or flat-to-flat size into a regular hexagon grid. Preview edge pieces and compare flat-top and point-top layouts.',
    h1: 'Hexagon Tile Planner',
    intro: 'Build a honeycomb grid using the dimension listed on your tile.',
    workspaceHeading: 'Hexagon Tile Planner workspace',
    actionLabel: 'Build hexagon grid',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the hexagon tile planner',
    steps: [
      {
        title: 'Identify the measured span',
        description:
          'Choose whether your tile box states Side length (s), Across flats (flat-to-flat), or Across points (corner-to-corner) and enter the measurement.',
      },
      {
        title: 'Choose orientation',
        description:
          'Toggle between Flat-top and Point-top orientation, set grout joint width, and optionally offset the grid.',
      },
      {
        title: 'Inspect perimeter pieces',
        description:
          'Check the derived hexagon geometry, area-only lower bound, whole hexagons, and clipped border pieces.',
      },
    ],
    workedExample: {
      heading: 'Worked example — Checking a hexagon with 100 mm sides',
      intro: 'A regular hexagon with 100 mm side length on a 1.0 × 1.0 m (1 m²) surface with zero grout joint.',
      inputs: [
        { label: 'Input dimension', value: 'Side s = 100 mm' },
        { label: 'Across points (2s)', value: '200.00 mm' },
        { label: 'Across flats (√3·s)', value: '173.205 mm' },
        { label: 'Surface', value: '1,000 × 1,000 mm (1 m²)' },
        { label: 'Grout joint', value: '0 mm' },
      ],
      outputs: [
        { label: 'Single hex area', value: '25,980.76 mm²' },
        { label: 'Area-only lower bound', value: '39 tiles (ceil 38.49)' },
        { label: 'Whole vs cut (flat-top)', value: 'Clipped grid count' },
        { label: 'Orientation match', value: 'Equal area' },
      ],
      walkthrough: [
        '1. Side s = 100 mm gives Across points = 2 × 100 = 200 mm, and Across flats = √3 × 100 ≈ 173.205 mm.',
        '2. Single hexagon area = (3√3 / 2) × 100² ≈ 25,980.76 mm² (0.025981 m²).',
        '3. On 1 m² (1,000,000 mm²) with zero joint, the area-only theoretical lower bound is ceil(1,000,000 ÷ 25,980.76) = ceil(38.49) = 39 tiles before perimeter cut losses.',
        '4. Separately, clipping the honeycomb polygons to 1,000 × 1,000 mm reports exact whole hexagons and partial border pieces.',
      ],
    },
    methodHeading: 'Converting flat spans into side length',
    formulaHeading: 'How the hexagon tile planner works',
    formulaBody: [
      'Every regular hexagon is solved identically in full floating-point precision before rounding for display: across_flats = √3 × s, across_points = 2 × s, and area = (3√3 / 2) × s². Reverse inputs divide by √3 or 2 respectively.',
      'Neighbors are spaced along their edge normals by (across_flats + joint). Every hexagon polygon is clipped to the surface rectangle so flat-top and point-top orientations always preserve exact tiled area.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'This planner models regular equilateral hexagons only—elongated or picket hexagons are excluded. Mosaic sheets of hexagons often include pre-spaced mesh gaps; enter the single-tile dimension and joint rather than the overall sheet width.',
    ],
    faqHeading: 'Frequently asked questions about hexagon tile planner',
    faqs: [
      {
        question: 'Which corners do I measure?',
        answer:
          'Measure between two opposite parallel flat edges for "Across flats" (most common on tile boxes, e.g. 8 in hex), or between two opposite pointed tips for "Across points" (2× side length).',
      },
      {
        question: 'Can I enter a sheet of hexagon mosaics?',
        answer:
          'Enter the individual hexagon tile size and the joint width between tiles rather than the sheet dimensions, so the honeycomb spacing and edge cut geometry remain accurate.',
      },
      {
        question: 'Does a wider joint change the grid spacing?',
        answer:
          'Yes. Neighbor center-to-center distance perpendicular to each shared edge equals across_flats + joint, shifting where outer rows meet your perimeter.',
      },
    ],
    related: [
      { slug: 'tile-layout-planner', reason: 'Compare square or rectangular tile edge cuts on the same surface.' },
      { slug: 'backsplash-calculator', reason: 'Measure multiple kitchen wall runs and deduct window cutouts.' },
      { slug: 'tile-pattern-generator', reason: 'Design repeating multi-color square tile patterns.' },
    ],
    status: 'released',
  },
  {
    id: '12',
    slug: 'subway-tile-planner',
    path: '/subway-tile-planner/',
    shortName: 'Subway Tile Planner',
    cluster: 'tiles',
    categoryLabel: 'Tile Calculators',
    htmlTitle: 'Subway Tile Planner for Brick Offsets & End Cuts | FloorMetric',
    metaDescription:
      'Preview running bond wall tiles with half or third offsets. Compare row starters and edge cuts around a kitchen or shower wall.',
    h1: 'Subway Tile Planner',
    intro: 'Check each row’s starter and finish pieces before setting wall tile.',
    workspaceHeading: 'Subway Tile Planner workspace',
    actionLabel: 'Plan subway rows',
    hasSpatialDiagram: true,
    hasCsvExport: true,
    hasSvgExport: true,
    stepsHeading: 'How to use the subway tile planner',
    steps: [
      {
        title: 'Enter wall dimensions',
        description:
          'Enter wall width and height, optional rectangular openings, tile length and height, and grout joint width.',
      },
      {
        title: 'Set the running bond',
        description:
          'Choose 1/2 (brick), 1/3, or 1/4 offset fraction, starting row alignment, and minimum acceptable end cut.',
      },
      {
        title: 'Inspect alternating rows',
        description:
          'Review row cycle, full tile count, end cut widths on every row, and stock count under an explicit no-reuse baseline.',
      },
    ],
    workedExample: {
      heading: 'Worked example — A half-offset 60 by 12 inch backsplash',
      intro: 'A 60 × 12 in wall with 6 × 3 in subway tiles, zero joints, 1/2 offset, and flush first row.',
      inputs: [
        { label: 'Wall (W × H)', value: '60 in × 12 in' },
        { label: 'Tile (L × H)', value: '6 in × 3 in' },
        { label: 'Grout joint', value: '0 in' },
        { label: 'Offset fraction', value: '1/2 (3 in shift)' },
        { label: 'First row start', value: 'Flush (0 in shift)' },
      ],
      outputs: [
        { label: 'Total rows', value: '4 rows' },
        { label: 'Full tiles', value: '38 full' },
        { label: 'Half cuts (3 in)', value: '4 cuts' },
        { label: 'Stock (no reuse)', value: '42 tiles' },
      ],
      walkthrough: [
        '1. Wall height 12 in ÷ 3 in tile height = 4 rows.',
        '2. Rows 1 and 3 start flush: 60 in ÷ 6 in = 10 full tiles each (20 full tiles total, 0 cuts).',
        '3. Rows 2 and 4 shift by 1/2 tile (3 in): each row has a 3 in starter, 9 full tiles (54 in), and a 3 in end piece (18 full + 4 half pieces across rows 2 and 4).',
        '4. Total = 38 full pieces + 4 half pieces = 42 stock tiles assuming no cut reuse (or 40 if each halved tile supplies both ends cleanly).',
      ],
    },
    methodHeading: 'How row offsets repeat',
    formulaHeading: 'How the subway tile planner works',
    formulaBody: [
      'Horizontal pitch = tile length + joint; vertical pitch = tile height + joint. Each row i shifts horizontally by ((i mod cycle) × offset_fraction × pitch + origin_offset) mod pitch.',
      'All tiles in each row are clipped to the wall boundary and around any subtracted openings. Full pieces and end/cut pieces are counted separately with a per-row schedule.',
    ],
    limitationHeading: 'What can change the estimate?',
    limitationBody: [
      'A 1/3 offset repeats every three rows rather than alternating every two. Many large-format rectangular tiles prohibit 50% (1/2) brick offset due to slight natural bow—check your manufacturer’s maximum offset rule before setting.',
    ],
    faqHeading: 'Frequently asked questions about subway tile planner',
    faqs: [
      {
        question: 'Why do rows start with half a tile?',
        answer:
          'In a 1/2 running bond across a wall that is an exact multiple of tile length (like 60 in for 6 in tiles), every odd row fits full tiles while every even row shifts half a tile, creating two 3 in edge cuts.',
      },
      {
        question: 'What changes with a one-third offset?',
        answer:
          'A 1/3 offset steps row starters across a 3-row cycle (0, 1/3, 2/3 of pitch), eliminating lippage on longer tiles while producing two different cut lengths across the cycle.',
      },
      {
        question: 'When can two halves share a tile?',
        answer:
          'With unglazed-edge or bullnose-free ceramic subway tile cut cleanly on a wet saw or snap cutter, two 3 in cuts from a 6 in tile can sometimes come from one tile—saving 2 tiles in the 60 × 12 in example—minus blade kerf.',
      },
    ],
    related: [
      { slug: 'backsplash-calculator', reason: 'Add multiple kitchen wall runs and deduct window areas.' },
      { slug: 'tile-layout-planner', reason: 'Compare centered tile and centered joint positions on all four walls.' },
      { slug: 'tile-calculator', reason: 'Round total tiles up to sealed supplier boxes and check cost.' },
    ],
    status: 'released',
  },
];

import React from 'react';
import { GuideArticle } from '../lib/editorialRegistry';

export const HeroLRoomDiagramSvg: React.FC = () => {
  // Exact 16 ft x 12 ft outer room with 6 ft x 6 ft bottom-right cutout -> 10 ft bottom width
  // Scale: 1 ft = 22 px inside viewBox 540 x 370
  const s = 22;
  const ox = 72;
  const oy = 46;
  const wTop = 16 * s; // 352
  const hLeft = 12 * s; // 264
  const wBot = 10 * s; // 220
  const hRight = 6 * s; // 132

  // Room outer polygon: (0,0) -> (16,0) -> (16,6) -> (10,6) -> (10,12) -> (0,12)
  const roomPath = `M ${ox} ${oy} H ${ox + wTop} V ${oy + hRight} H ${ox + wBot} V ${oy + hLeft} H ${ox} Z`;

  // Generate horizontal wood plank courses clipped to the L-room
  const rowH = 16;
  const rowCount = Math.ceil(hLeft / rowH);
  const plankRows: { y: number; seams: number[]; tone: string; cutRight?: boolean; cutLeft?: boolean }[] = [];
  const tones = ['#CFA573', '#C59763', '#D6B081', '#BE8F5B'];
  for (let r = 0; r < rowCount; r++) {
    const y = oy + r * rowH;
    const offset = ((r * 3) % 4) * 28 + 18;
    const maxW = y < oy + hRight ? wTop : wBot;
    const seams: number[] = [];
    for (let x = ox + offset; x < ox + maxW - 14; x += 88) {
      seams.push(x);
    }
    plankRows.push({
      y,
      seams,
      tone: tones[r % tones.length],
      cutRight: r % 3 === 1,
    });
  }

  return (
    <svg
      viewBox="0 0 540 370"
      className="w-full h-auto"
      role="img"
      aria-label="Scale plan of a 16 ft by 12 ft L-shaped room with a 6 ft by 6 ft corner cutout showing staggered oak planks and edge cuts"
    >
      <defs>
        <clipPath id="hero-l-room-clip">
          <path d={roomPath} />
        </clipPath>
        <marker id="dim-arrow-start" markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
          <path d="M7,0.5 L1,3.5 L7,6.5 Z" fill="#344054" />
        </marker>
        <marker id="dim-arrow-end" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0.5 L6,3.5 L0,6.5 Z" fill="#344054" />
        </marker>
      </defs>

      <rect width="540" height="370" rx="12" fill="#F8FAFC" />

      {/* Subtle architectural blueprint grid */}
      <g stroke="#E6ECF1" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <line key={`vg-${i}`} x1={40 + i * 46} y1="12" x2={40 + i * 46} y2="358" />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <line key={`hg-${i}`} x1="12" y1={24 + i * 46} x2="528" y2={24 + i * 46} />
        ))}
      </g>

      {/* Clipped plank fill */}
      <g clipPath="url(#hero-l-room-clip)">
        <rect x={ox} y={oy} width={wTop} height={hLeft} fill="#D5AD7C" />
        {plankRows.map((row, idx) => (
          <g key={idx}>
            <rect
              x={ox}
              y={row.y}
              width={wTop}
              height={rowH}
              fill={row.tone}
              stroke="#9D7243"
              strokeWidth="0.7"
            />
            {row.seams.map((sx, si) => (
              <line
                key={si}
                x1={sx}
                y1={row.y}
                x2={sx}
                y2={row.y + rowH}
                stroke="#855D33"
                strokeWidth="0.9"
              />
            ))}
          </g>
        ))}

        {/* Highlighted trimmed end cuts in FloorMetric teal */}
        <rect
          x={ox + wTop - 22}
          y={oy + 32}
          width="22"
          height={rowH * 3}
          fill="#087B72"
          fillOpacity="0.48"
          stroke="#06635C"
          strokeWidth="1.2"
        />
        <rect
          x={ox + wTop - 34}
          y={oy + hRight - rowH}
          width="34"
          height={rowH}
          fill="#087B72"
          fillOpacity="0.52"
          stroke="#06635C"
          strokeWidth="1.2"
        />
        <rect
          x={ox + wBot - 36}
          y={oy + hLeft - rowH * 2}
          width="36"
          height={rowH * 2}
          fill="#087B72"
          fillOpacity="0.48"
          stroke="#06635C"
          strokeWidth="1.2"
        />
      </g>

      {/* Perimeter structural wall outline */}
      <path d={roomPath} fill="none" stroke="#344054" strokeWidth="5" strokeLinejoin="miter" />
      <path d={roomPath} fill="none" stroke="#667085" strokeWidth="1.2" strokeLinejoin="miter" />
      {/* Window break on top wall */}
      <rect x={ox + 95} y={oy - 3} width="76" height="6" fill="#FFFFFF" stroke="#344054" strokeWidth="1.2" />

      {/* Top dimension: 16 ft */}
      <line x1={ox} y1={oy - 22} x2={ox} y2={oy - 6} stroke="#98A2B3" strokeWidth="1" />
      <line x1={ox + wTop} y1={oy - 22} x2={ox + wTop} y2={oy - 6} stroke="#98A2B3" strokeWidth="1" />
      <line
        x1={ox + 2}
        y1={oy - 15}
        x2={ox + wTop - 2}
        y2={oy - 15}
        stroke="#344054"
        strokeWidth="1.2"
        markerStart="url(#dim-arrow-start)"
        markerEnd="url(#dim-arrow-end)"
      />
      <rect x={ox + wTop / 2 - 22} y={oy - 25} width="44" height="18" rx="4" fill="#F8FAFC" />
      <text x={ox + wTop / 2} y={oy - 12} textAnchor="middle" fontSize="13" fontWeight="600" fill="#101828">
        16 ft
      </text>

      {/* Left dimension: 12 ft */}
      <line x1={ox - 24} y1={oy} x2={ox - 6} y2={oy} stroke="#98A2B3" strokeWidth="1" />
      <line x1={ox - 24} y1={oy + hLeft} x2={ox - 6} y2={oy + hLeft} stroke="#98A2B3" strokeWidth="1" />
      <line
        x1={ox - 16}
        y1={oy + 2}
        x2={ox - 16}
        y2={oy + hLeft - 2}
        stroke="#344054"
        strokeWidth="1.2"
        markerStart="url(#dim-arrow-start)"
        markerEnd="url(#dim-arrow-end)"
      />
      <rect x={ox - 58} y={oy + hLeft / 2 - 10} width="38" height="20" rx="4" fill="#F8FAFC" />
      <text x={ox - 39} y={oy + hLeft / 2 + 4} textAnchor="middle" fontSize="13" fontWeight="600" fill="#101828">
        12 ft
      </text>

      {/* Right upper step dimension: 6 ft */}
      <line x1={ox + wTop + 6} y1={oy} x2={ox + wTop + 26} y2={oy} stroke="#98A2B3" strokeWidth="1" />
      <line x1={ox + wTop + 6} y1={oy + hRight} x2={ox + wTop + 26} y2={oy + hRight} stroke="#98A2B3" strokeWidth="1" />
      <line
        x1={ox + wTop + 16}
        y1={oy + 2}
        x2={ox + wTop + 16}
        y2={oy + hRight - 2}
        stroke="#344054"
        strokeWidth="1.2"
        markerStart="url(#dim-arrow-start)"
        markerEnd="url(#dim-arrow-end)"
      />
      <text x={ox + wTop + 26} y={oy + hRight / 2 + 4} fontSize="13" fontWeight="600" fill="#101828">
        6 ft
      </text>

      {/* Cutout horizontal dimension: 6 ft */}
      <line x1={ox + wBot} y1={oy + hRight + 6} x2={ox + wBot} y2={oy + hRight + 24} stroke="#98A2B3" strokeWidth="1" />
      <line x1={ox + wTop} y1={oy + hRight + 6} x2={ox + wTop} y2={oy + hRight + 24} stroke="#98A2B3" strokeWidth="1" />
      <line
        x1={ox + wBot + 2}
        y1={oy + hRight + 16}
        x2={ox + wTop - 2}
        y2={oy + hRight + 16}
        stroke="#344054"
        strokeWidth="1.2"
        markerStart="url(#dim-arrow-start)"
        markerEnd="url(#dim-arrow-end)"
      />
      <text x={ox + wBot + (wTop - wBot) / 2} y={oy + hRight + 34} textAnchor="middle" fontSize="13" fontWeight="600" fill="#101828">
        6 ft
      </text>

      {/* Bottom width dimension: 10 ft */}
      <line x1={ox} y1={oy + hLeft + 6} x2={ox} y2={oy + hLeft + 24} stroke="#98A2B3" strokeWidth="1" />
      <line x1={ox + wBot} y1={oy + hLeft + 6} x2={ox + wBot} y2={oy + hLeft + 24} stroke="#98A2B3" strokeWidth="1" />
      <line
        x1={ox + 2}
        y1={oy + hLeft + 16}
        x2={ox + wBot - 2}
        y2={oy + hLeft + 16}
        stroke="#344054"
        strokeWidth="1.2"
        markerStart="url(#dim-arrow-start)"
        markerEnd="url(#dim-arrow-end)"
      />
      <text x={ox + wBot / 2} y={oy + hLeft + 35} textAnchor="middle" fontSize="13" fontWeight="600" fill="#101828">
        10 ft
      </text>

      {/* Material Sample Key (bottom right inside cutout bay) */}
      <g transform="translate(314, 240)">
        <rect x="0" y="0" width="206" height="92" rx="8" fill="#FFFFFF" stroke="#DCE3E8" strokeWidth="1.2" />
        {/* Oak plank swatch */}
        <rect x="12" y="13" width="56" height="26" rx="3" fill="#C99A64" stroke="#8C6239" strokeWidth="1" />
        <line x1="12" y1="22" x2="68" y2="22" stroke="#9E7142" strokeWidth="0.7" />
        <line x1="12" y1="31" x2="68" y2="31" stroke="#9E7142" strokeWidth="0.7" />
        <text x="78" y="24" fontSize="11.5" fontWeight="600" fill="#101828">Oak plank</text>
        <text x="78" y="37" fontSize="10.5" fill="#475467">6 in × 48 in</text>

        {/* Ceramic tile swatch */}
        <rect x="12" y="52" width="56" height="26" rx="3" fill="#ECEAE3" stroke="#98A2B3" strokeWidth="1" />
        <line x1="40" y1="52" x2="40" y2="78" stroke="#CBD5E1" strokeWidth="1" />
        <text x="78" y="63" fontSize="11.5" fontWeight="600" fill="#101828">Ceramic tile</text>
        <text x="78" y="76" fontSize="10.5" fill="#475467">12 in × 12 in</text>
      </g>
    </svg>
  );
};

export const TaskThumbnailSvg: React.FC<{ slug: string }> = ({ slug }) => {
  switch (slug) {
    case 'flooring-layout-planner':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#F3E5D0" />
          {[0, 1, 2, 3].map((r) => (
            <g key={r}>
              <rect
                x="0"
                y={r * 19}
                width="120"
                height="19"
                fill={r % 2 === 0 ? '#CE9E69' : '#C39059'}
                stroke="#8E6338"
                strokeWidth="0.9"
              />
              <line
                x1={32 + (r * 27) % 64}
                y1={r * 19}
                x2={32 + (r * 27) % 64}
                y2={(r + 1) * 19}
                stroke="#7A522B"
                strokeWidth="1"
              />
            </g>
          ))}
          <rect x="96" y="19" width="24" height="19" fill="#087B72" fillOpacity="0.45" />
        </svg>
      );
    case 'flooring-calculator':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#F8FAFC" />
          <polygon points="18,48 56,64 102,42 64,26" fill="#B8936A" stroke="#7A5B3A" strokeWidth="1.2" />
          <polygon points="18,48 56,64 56,70 18,54" fill="#9D7A53" stroke="#7A5B3A" strokeWidth="1.2" />
          <polygon points="56,64 102,42 102,48 56,70" fill="#8B6843" stroke="#7A5B3A" strokeWidth="1.2" />
          <polygon points="30,38 72,18 92,28 50,48" fill="#D5AD7C" stroke="#8C6239" strokeWidth="1" />
          <polygon points="36,30 78,10 96,19 54,39" fill="#DFBB8D" stroke="#8C6239" strokeWidth="1" />
        </svg>
      );
    case 'tile-calculator':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#CBD5E1" />
          <rect x="4" y="4" width="54" height="32" rx="2" fill="#EFECE4" />
          <rect x="62" y="4" width="54" height="32" rx="2" fill="#E8E4DA" />
          <rect x="4" y="40" width="54" height="32" rx="2" fill="#E8E4DA" />
          <rect x="62" y="40" width="54" height="32" rx="2" fill="#EFECE4" />
        </svg>
      );
    case 'tile-layout-planner':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#E2E8F0" />
          <rect x="4" y="4" width="44" height="32" rx="2" fill="#EFECE4" />
          <rect x="52" y="4" width="44" height="32" rx="2" fill="#E8E4DA" />
          <rect x="100" y="4" width="16" height="32" rx="2" fill="#9ED2C6" stroke="#087B72" strokeWidth="1" />
          <rect x="4" y="40" width="44" height="32" rx="2" fill="#E8E4DA" />
          <rect x="52" y="40" width="44" height="32" rx="2" fill="#EFECE4" />
          <rect x="100" y="40" width="16" height="32" rx="2" fill="#9ED2C6" stroke="#087B72" strokeWidth="1" />
          <line x1="98" y1="2" x2="98" y2="74" stroke="#087B72" strokeWidth="1.8" strokeDasharray="4 3" />
        </svg>
      );
    case 'grout-calculator':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#94A3B8" />
          <rect x="3" y="3" width="52" height="31" rx="2" fill="#F1EFE8" />
          <rect x="65" y="3" width="52" height="31" rx="2" fill="#EAE6DC" />
          <rect x="3" y="42" width="52" height="31" rx="2" fill="#EAE6DC" />
          <rect x="65" y="42" width="52" height="31" rx="2" fill="#F1EFE8" />
          <line x1="60" y1="2" x2="60" y2="74" stroke="#475467" strokeWidth="3.5" />
          <line x1="2" y1="38" x2="118" y2="38" stroke="#475467" strokeWidth="3.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" rx="6" fill="#F8FAFC" />
          <path d="M18 52 C18 28 38 14 64 14 H102 V52 Z" fill="#D5C8B5" stroke="#8C7B65" strokeWidth="1.2" />
          <ellipse cx="36" cy="38" rx="18" ry="20" fill="#E6DDD0" stroke="#8C7B65" strokeWidth="1.2" />
          <ellipse cx="36" cy="38" rx="11" ry="13" fill="none" stroke="#8C7B65" strokeWidth="1" />
          <circle cx="36" cy="38" r="5" fill="#9A8972" />
        </svg>
      );
  }
};

export const WorkedBoxExampleSvg: React.FC = () => {
  return (
    <svg
      viewBox="0 0 320 205"
      className="w-full max-w-[340px] h-auto"
      role="img"
      aria-label="12 ft by 10 ft room filled with oak planks representing 120 sq ft net area"
    >
      <rect width="320" height="205" rx="8" fill="#F8FAFC" />
      {/* 12 ft width arrow */}
      <line x1="56" y1="26" x2="274" y2="26" stroke="#344054" strokeWidth="1.2" />
      <polygon points="56,26 62,23 62,29" fill="#344054" />
      <polygon points="274,26 268,23 268,29" fill="#344054" />
      <text x="165" y="18" textAnchor="middle" fontSize="12" fontWeight="600" fill="#101828">
        12 ft
      </text>

      {/* 10 ft height arrow */}
      <line x1="36" y1="42" x2="36" y2="180" stroke="#344054" strokeWidth="1.2" />
      <polygon points="36,42 33,48 39,48" fill="#344054" />
      <polygon points="36,180 33,174 39,174" fill="#344054" />
      <text x="18" y="114" textAnchor="middle" fontSize="12" fontWeight="600" fill="#101828">
        10 ft
      </text>

      {/* Room rectangle with planks */}
      <rect x="56" y="42" width="218" height="138" fill="#CE9E69" stroke="#344054" strokeWidth="3.5" />
      {[0, 1, 2, 3, 4, 5, 6].map((r) => (
        <g key={r}>
          <rect
            x="58"
            y={44 + r * 19.2}
            width="214"
            height="19.2"
            fill={r % 2 === 0 ? '#D4A876' : '#C69560'}
            stroke="#94683D"
            strokeWidth="0.7"
          />
          <line
            x1={92 + ((r * 37) % 120)}
            y1={44 + r * 19.2}
            x2={92 + ((r * 37) % 120)}
            y2={44 + (r + 1) * 19.2}
            stroke="#7F5731"
            strokeWidth="0.8"
          />
        </g>
      ))}
      <rect x="115" y="96" width="100" height="30" rx="6" fill="#FFFFFF" fillOpacity="0.92" stroke="#DCE3E8" />
      <text x="165" y="116" textAnchor="middle" fontSize="13" fontWeight="700" fill="#101828">
        120 sq ft
      </text>
    </svg>
  );
};

export const GuideDiagramSvg: React.FC<{ type: GuideArticle['diagramType'] }> = ({ type }) => {
  switch (type) {
    case 'measure-room':
      return (
        <svg viewBox="0 0 280 140" className="w-full h-auto" aria-hidden="true">
          <rect width="280" height="140" rx="8" fill="#F8FAFC" />
          <path d="M40 24 H240 V78 H172 V116 H40 Z" fill="#E6F4F3" stroke="#087B72" strokeWidth="2" />
          <line x1="172" y1="24" x2="172" y2="78" stroke="#087B72" strokeDasharray="4 3" strokeWidth="1.5" />
          <text x="106" y="64" textAnchor="middle" fontSize="11" fontWeight="600" fill="#101828">Zone A</text>
          <text x="206" y="56" textAnchor="middle" fontSize="11" fontWeight="600" fill="#101828">Zone B</text>
          <text x="140" y="17" textAnchor="middle" fontSize="10" fill="#475467">16 ft total width</text>
        </svg>
      );
    case 'waste-allowance':
      return (
        <svg viewBox="0 0 280 140" className="w-full h-auto" aria-hidden="true">
          <rect width="280" height="140" rx="8" fill="#F8FAFC" />
          <rect x="28" y="34" width="170" height="22" rx="4" fill="#087B72" />
          <rect x="202" y="34" width="38" height="22" rx="4" fill="#D2A26E" />
          <text x="28" y="26" fontSize="10.5" fontWeight="600" fill="#101828">Straight (+10%)</text>
          <rect x="28" y="86" width="170" height="22" rx="4" fill="#087B72" />
          <rect x="202" y="86" width="54" height="22" rx="4" fill="#C97D45" />
          <text x="28" y="78" fontSize="10.5" fontWeight="600" fill="#101828">Herringbone (+18%)</text>
        </svg>
      );
    case 'tile-cuts':
      return (
        <svg viewBox="0 0 280 140" className="w-full h-auto" aria-hidden="true">
          <rect width="280" height="140" rx="8" fill="#F8FAFC" />
          <rect x="30" y="32" width="32" height="76" rx="2" fill="#9ED2C6" stroke="#087B72" />
          <rect x="66" y="32" width="70" height="76" rx="2" fill="#FFFFFF" stroke="#98A2B3" />
          <rect x="140" y="32" width="70" height="76" rx="2" fill="#FFFFFF" stroke="#98A2B3" />
          <rect x="214" y="32" width="32" height="76" rx="2" fill="#9ED2C6" stroke="#087B72" />
          <line x1="138" y1="20" x2="138" y2="120" stroke="#087B72" strokeDasharray="4 3" strokeWidth="1.5" />
          <text x="46" y="74" textAnchor="middle" fontSize="10" fontWeight="600" fill="#06635C">20 cm</text>
          <text x="230" y="74" textAnchor="middle" fontSize="10" fontWeight="600" fill="#06635C">20 cm</text>
        </svg>
      );
    case 'multi-room':
      return (
        <svg viewBox="0 0 280 140" className="w-full h-auto" aria-hidden="true">
          <rect width="280" height="140" rx="8" fill="#F8FAFC" />
          <rect x="28" y="28" width="96" height="84" rx="4" fill="#E6F4F3" stroke="#087B72" />
          <rect x="136" y="42" width="116" height="56" rx="4" fill="#E6F4F3" stroke="#087B72" />
          <text x="76" y="73" textAnchor="middle" fontSize="11" fontWeight="600" fill="#101828">Study 81</text>
          <text x="194" y="73" textAnchor="middle" fontSize="11" fontWeight="600" fill="#101828">Hall 79</text>
          <text x="140" y="128" textAnchor="middle" fontSize="10" fontWeight="600" fill="#087B72">Shared SKU + Batch = 8 boxes</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 280 140" className="w-full h-auto" aria-hidden="true">
          <rect width="280" height="140" rx="8" fill="#F8FAFC" />
          <polyline
            points="36,112 36,90 76,90 76,68 116,68 116,46 156,46 156,24 236,24"
            fill="none"
            stroke="#087B72"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <text x="180" y="114" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#101828">
            12 treads + 13 risers + landing
          </text>
        </svg>
      );
  }
};

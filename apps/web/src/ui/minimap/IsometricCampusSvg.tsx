import type { IsoPlaceId } from './campusMapData'
import { statusOfPlace } from './campusMapData'

const RINGS: readonly { id: IsoPlaceId; cx: number; cy: number; rx: number; ry: number }[] = [
  { id: 'gate', cx: 328.6, cy: 577.7, rx: 54.1, ry: 31.2 },
  { id: 'temple', cx: 249.8, cy: 429.5, rx: 124.2, ry: 71.7 },
  { id: 'reverse', cx: 520.0, cy: 269.6, rx: 117.8, ry: 68.0 },
  { id: 'labs', cx: 788.0, cy: 426.9, rx: 146.5, ry: 84.5 },
  { id: 'battle', cx: 634.9, cy: 559.5, rx: 105.1, ry: 60.7 },
  { id: 'astra', cx: 677.6, cy: 280.0, rx: 60.5, ry: 34.9 },
  { id: 'plaza', cx: 520.0, cy: 436.0, rx: 133.8, ry: 77.2 },
]

function segColor(index: number, completedStages: number): string {
  if (index === 5) return completedStages >= 4 ? '#F6AE3C' : '#CDB8AB'
  if (completedStages >= index) return '#F6AE3C'
  if (index === completedStages + 1) return '#C8303F'
  return '#CDB8AB'
}

export function IsometricCampusSvg({
  selectedId,
  hoveredId,
  completedStages,
}: {
  selectedId: IsoPlaceId
  hoveredId: IsoPlaceId | null
  completedStages: number
}) {
  const lift = (id: IsoPlaceId) => (hoveredId === id || selectedId === id ? -6 : 0)
  const opacityOf = (id: IsoPlaceId) => {
    if (id === 'plaza') return completedStages >= 4 ? 1 : 0.85
    const st = statusOfPlace(id, completedStages)
    return st === 'locked' ? 0.52 : 1
  }

  return (
    <svg
      viewBox="0 0 1040 780"
      width="100%"
      className="iso-map-svg"
      role="img"
      aria-label="Isometric map of the Codyssey 3D campus"
    >
      {/* Starlit night sky backdrop accents: twinkling stars & luminous full moon */}
      <g aria-hidden="true">
        <circle cx="888" cy="84" r="24" fill="#FFF7DE" opacity="0.95" />
        <circle cx="888" cy="84" r="36" fill="#9AC2FF" opacity="0.2" />
        <circle cx="880" cy="78" r="5" fill="#DFD5BA" opacity="0.45" />
        <circle cx="896" cy="91" r="6" fill="#D8CEB4" opacity="0.38" />
        {([
          [82, 64, 2.2], [148, 118, 1.8], [224, 52, 2.5], [312, 88, 1.6],
          [408, 46, 2.1], [486, 78, 1.5], [588, 56, 2.3], [662, 92, 1.8],
          [758, 48, 2.4], [818, 112, 1.7], [946, 152, 2.1], [96, 236, 1.8],
          [972, 286, 2.0], [64, 610, 1.8], [942, 624, 2.2], [164, 692, 1.9],
          [852, 698, 1.7],
        ] as const).map(([sx, sy, sr], idx) => (
          <circle key={`iso-star-${idx}`} cx={sx} cy={sy} r={sr} fill={idx % 3 === 0 ? '#FFE6A3' : '#FFFFFF'} opacity="0.88" />
        ))}
      </g>

      {/* Floating ground shadow & 3D beveled stone island slab with wood-slat perimeter */}
      <ellipse cx="520" cy="752" rx="430" ry="34" fill="#1d1412" opacity="0.12" />
      <polygon points="24.6,436.0 520.0,722.0 520.0,744.0 24.6,458.0" fill="#C4B09F" stroke="#1d1412" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="520.0,722.0 1015.4,436.0 1015.4,458.0 520.0,744.0" fill="#AD9686" stroke="#1d1412" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="520.0,150.0 1015.4,436.0 520.0,722.0 24.6,436.0" fill="#C8DFB3" stroke="#1d1412" strokeWidth="2.8" strokeLinejoin="round" />
      {/* Warm teak wood-slat & white-stucco perimeter boundary border */}
      <polygon points="520.0,162.0 994.0,436.0 520.0,710.0 46.0,436.0" fill="none" stroke="#B87027" strokeWidth="5" strokeLinejoin="round" opacity="0.88" />
      <polygon points="520.0,171.0 978.0,436.0 520.0,701.0 62.0,436.0" fill="none" stroke="#F4EFE8" strokeWidth="2.5" strokeLinejoin="round" />
      {/* White-stucco corner piers */}
      {([
        [520, 162],
        [994, 436],
        [520, 710],
        [46, 436],
      ] as const).map(([px, py], i) => (
        <rect key={`iso-pier-${i}`} x={px - 6} y={py - 6} width="12" height="12" rx="2" fill="#F8F4EE" stroke="#1d1412" strokeWidth="2" />
      ))}

      {/* Meadow lawn patches & sunlit lotus pond */}
      <ellipse cx="373.6" cy="312.5" rx="51.0" ry="29.4" fill="#B8D49E" />
      <ellipse cx="497.5" cy="527.0" rx="63.7" ry="36.8" fill="#B8D49E" />
      <ellipse cx="767.7" cy="514.0" rx="41.4" ry="23.9" fill="#B8D49E" />
      <ellipse cx="351.1" cy="507.5" rx="47.8" ry="27.6" fill="#B8D49E" />
      <ellipse cx="529.0" cy="644.0" rx="64.5" ry="37.4" fill="#D5CCC0" stroke="#1d1412" strokeWidth="2.4" />
      <ellipse cx="529.0" cy="644.0" rx="58.5" ry="33.5" fill="#4BA7CC" stroke="#1C4E68" strokeWidth="1.8" />
      <ellipse cx="529.0" cy="644.0" rx="38.2" ry="22.1" fill="none" stroke="#BDF2FF" strokeWidth="2" opacity="0.85" />
      {/* Miniature lily pads & lotus blooms */}
      <circle cx="496" cy="650" r="5.5" fill="#518A46" stroke="#1d1412" strokeWidth="1.2" />
      <circle cx="496" cy="650" r="2.1" fill="#F8C8D4" />
      <circle cx="560" cy="637" r="5.5" fill="#5E9751" stroke="#1d1412" strokeWidth="1.2" />
      <circle cx="560" cy="637" r="2.1" fill="#FFF7EF" />
      {/* Running two-tier sculpted water fountain in center of pond */}
      <ellipse cx="529.0" cy="644.0" rx="18" ry="10.5" fill="#ECE5DA" stroke="#1d1412" strokeWidth="1.8" />
      <ellipse cx="529.0" cy="642.5" rx="13" ry="7.4" fill="#8FE6FF" stroke="#1d1412" strokeWidth="1.2" />
      <ellipse cx="529.0" cy="634.5" rx="8.5" ry="5" fill="#F1EBE1" stroke="#1d1412" strokeWidth="1.5" />
      <path d="M529,634 Q529,614 529,614 M529,622 Q516,625 513,641 M529,622 Q542,625 545,641" fill="none" stroke="#E5FCFF" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="529.0" cy="614.0" r="3.4" fill="#FFFFFF" opacity="0.95" />

      {/* Wildflowers */}
      <circle cx="297.1" cy="346.3" r="3.2" fill="#E8636F" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="306.1" cy="361.9" r="3.2" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="294.8" cy="521.8" r="3.2" fill="#fff" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="484.0" cy="581.6" r="3.2" fill="#E8636F" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="490.7" cy="598.5" r="3.2" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="866.8" cy="480.2" r="3.2" fill="#fff" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="749.7" cy="350.2" r="3.2" fill="#E8636F" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="409.7" cy="359.3" r="3.2" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="637.1" cy="347.6" r="3.2" fill="#fff" stroke="#1d1412" strokeWidth="1.6" />
      <circle cx="553.8" cy="606.3" r="3.2" fill="#E8636F" stroke="#1d1412" strokeWidth="1.6" />

      {/* Radial Cream Avenues */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M328.6,577.7 L432.2,502.3 L520.0,436.0" stroke="#1d1412" strokeWidth="27" />
        <path d="M328.6,577.7 L432.2,502.3 L520.0,436.0" stroke="#FFFAF7" strokeWidth="21" />
        <path d="M316.2,467.8 L423.2,455.5 L520.0,436.0" stroke="#1d1412" strokeWidth="27" />
        <path d="M316.2,467.8 L423.2,455.5 L520.0,436.0" stroke="#FFFAF7" strokeWidth="21" />
        <path d="M589.8,309.9 L540.3,380.1 L520.0,436.0" stroke="#1d1412" strokeWidth="27" />
        <path d="M589.8,309.9 L540.3,380.1 L520.0,436.0" stroke="#FFFAF7" strokeWidth="21" />
        <path d="M722.7,464.6 L610.1,446.4 L520.0,436.0" stroke="#1d1412" strokeWidth="27" />
        <path d="M722.7,464.6 L610.1,446.4 L520.0,436.0" stroke="#FFFAF7" strokeWidth="21" />
        <path d="M578.6,521.8 L547.0,482.8 L520.0,436.0" stroke="#1d1412" strokeWidth="27" />
        <path d="M578.6,521.8 L547.0,482.8 L520.0,436.0" stroke="#FFFAF7" strokeWidth="21" />
      </g>

      {/* Central Knowledge Campus Marble Courtyard */}
      <ellipse cx="520.0" cy="436.0" rx="108.3" ry="62.5" fill="#FFFAF7" stroke="#1d1412" strokeWidth="3" />
      <ellipse cx="520.0" cy="436.0" rx="74.5" ry="43.0" fill="none" stroke="#E5B84B" strokeWidth="2.4" />
      <ellipse cx="520.0" cy="436.0" rx="27.1" ry="15.6" fill="#F3E3D8" stroke="#1d1412" strokeWidth="2.5" />

      {/* Marching Dotted Flight Path (Segments 1..5) */}
      {[
        { idx: 1, d: 'M328.6,577.7 L316.2,467.8' },
        { idx: 2, d: 'M316.2,467.8 L589.8,309.9' },
        { idx: 3, d: 'M589.8,309.9 L571.8,380.1 L722.7,464.6' },
        { idx: 4, d: 'M722.7,464.6 L578.6,521.8' },
        { idx: 5, d: 'M578.6,521.8 L524.5,449.0' },
      ].map(({ idx, d }) => (
        <g key={`seg-${idx}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke="#1d1412" strokeWidth="9" strokeDasharray="0.1 16" />
          <path className="iso-march" d={d} stroke={segColor(idx, completedStages)} strokeWidth="5" strokeDasharray="0.1 16" />
        </g>
      ))}

      {/* Active Building Selection Rings */}
      {RINGS.map((r) => (
        <ellipse
          key={`ring-${r.id}`}
          className="iso-ring iso-t-fade"
          cx={r.cx}
          cy={r.cy}
          rx={r.rx}
          ry={r.ry}
          fill="rgba(246,174,60,0.18)"
          stroke="#C8303F"
          strokeWidth="3"
          strokeDasharray="3 8"
          strokeLinecap="round"
          style={{ opacity: selectedId === r.id ? 1 : hoveredId === r.id ? 0.55 : 0 }}
        />
      ))}

      {/* Tree North-West */}
      <rect x="420.2" y="223.1" width="6.0" height="14.0" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="423.2" cy="211.1" r="15.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="419.2" cy="206.1" r="8.0" fill="#BCD3A8" />

      {/* Building 2: Reverse Classroom (Closed Modern Collegiate Studio — Soft Plaster, Deep Plum & Skylight) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('reverse')}px)`, opacity: opacityOf('reverse') }}>
        <polygon points="411.9,269.6 520.0,332.0 520.0,268.0 411.9,205.6" fill="#ECE6DC" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="628.1,269.6 520.0,332.0 520.0,268.0 628.1,205.6" fill="#5D4F76" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="520.0,143.2 628.1,205.6 520.0,268.0 411.9,205.6" fill="#F4EFE6" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Deep plum recessed cladding & reflective glass studio windows */}
        <polygon points="429.9,268.0 459.2,284.9 459.2,270.9 429.9,254.0" fill="#574A6E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="475.0,294.0 504.2,310.9 504.2,296.9 475.0,280.0" fill="#574A6E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="429.9,244.0 459.2,260.9 459.2,244.9 429.9,228.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="475.0,270.0 504.2,286.9 504.2,270.9 475.0,254.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="610.1,244.0 580.8,260.9 580.8,244.9 610.1,228.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="565.0,270.0 535.8,286.9 535.8,270.9 565.0,254.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="610.1,268.0 580.8,284.9 580.8,270.9 610.1,254.0" fill="#B57A44" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="565.0,294.0 535.8,310.9 535.8,296.9 565.0,280.0" fill="#B57A44" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Charcoal parapet roof with brushed-gold cornice trim & sunlit glass skylight monitor */}
        <polygon points="402.9,205.6 520.0,273.2 520.0,264.2 402.9,196.6" fill="#323840" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="637.1,205.6 520.0,273.2 520.0,264.2 637.1,196.6" fill="#23282E" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="520.0,130.0 637.1,196.6 520.0,264.2 402.9,196.6" fill="#464E58" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="456.9,197.6 520.0,234.0 520.0,224.0 456.9,187.6" fill="#3A444F" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="583.1,197.6 520.0,234.0 520.0,224.0 583.1,187.6" fill="#262E36" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="520.0,152.2 583.1,187.6 520.0,224.0 456.9,187.6" fill="#73A8C6" stroke="#CFA154" strokeWidth="2.5" strokeLinejoin="round" />
      </g>

      {/* Astra Observatory (Ribbed Slate-Plum Drum, Copper-Crimson Dome + Shutter Slit & Codyssey Emblem) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('astra')}px)`, opacity: opacityOf('astra') }}>
        <path d="M642.6,208.0L642.6,280.0A35.0,20.2 0 0 0 712.7,280.0L712.7,208.0A35.0,20.2 0 0 1 642.6,208.0Z" fill="#63567D" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="677.6" cy="208.0" rx="36.0" ry="21.0" fill="#2A3037" stroke="#CFA154" strokeWidth="2.2" />
        <path d="M642.6,208.0A35.0,33.3 0 0 1 712.7,208.0A35.0,20 0 0 1 642.6,208.0Z" fill="#B44852" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Recessed telescope shutter slit & brushed-gold observatory finial */}
        <path d="M679.6,174.8L687.6,220.0" stroke="#1d1412" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M679.6,174.8L687.6,220.0" stroke="#76B7D6" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="677.6" y1="175" x2="677.6" y2="164" stroke="#E5B84B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="677.6" cy="162" r="4" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.8" />
      </g>

      {/* Mid-ground trees & lamp */}
      <rect x="736.0" y="311.7" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="738.4" cy="302.1" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="735.2" cy="298.1" r="6.4" fill="#BCD3A8" />
      <rect x="276.3" y="315.5" width="5.4" height="12.6" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="279.0" cy="304.7" r="13.5" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="275.4" cy="300.2" r="7.2" fill="#BCD3A8" />
      <rect x="846.4" y="354.6" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="848.8" cy="345.0" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="845.6" cy="341.0" r="6.4" fill="#BCD3A8" />
      <path d="M587.6,365.8v-30" stroke="#1d1412" strokeWidth="3" strokeLinecap="round" />
      <circle cx="587.6" cy="331.8" r="6" fill="#FBC75B" stroke="#1d1412" strokeWidth="2.2" />

      {/* Building 3: Coding Labs (Modern Glass, Limestone & Anodized Cyan-Teal Engineering Lab) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('labs')}px)`, opacity: opacityOf('labs') }}>
        <polygon points="668.6,412.6 812.8,495.8 812.8,456.8 668.6,373.6" fill="#EFE9DF" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="907.3,441.2 812.8,495.8 812.8,456.8 907.3,402.2" fill="#2B5B63" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="763.2,319.0 907.3,402.2 812.8,456.8 668.6,373.6" fill="#F7F3EC" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Ribbon glass windows with cyan-teal architectural cladding */}
        <polygon points="684.6,408.0 798.3,473.8 798.3,454.8 684.6,389.0" fill="#2F5A69" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="824.8,476.0 896.3,434.8 896.3,416.8 824.8,458.0" fill="#3B6D7D" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        {/* Charcoal & brushed-brass parapet roof + glass skylight gallery */}
        <polygon points="659.6,376.6 812.8,465.0 812.8,456.0 659.6,367.6" fill="#2C333B" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="916.4,405.2 812.8,465.0 812.8,456.0 916.4,396.2" fill="#1E2329" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="763.2,308.8 916.4,396.2 812.8,456.0 659.6,367.6" fill="#46505A" stroke="#CFA154" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="766.0,342.0 842.0,386.0 798.0,411.5 722.0,367.5" fill="#6AA1B8" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
      </g>

      {/* West tree */}
      <rect x="89.4" y="418.2" width="5.4" height="12.6" fill="#7D5337" stroke="#1d1412" strokeWidth="2" />
      <circle cx="92.1" cy="407.4" r="13.5" fill="#63964E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="88.5" cy="402.9" r="7.2" fill="#85B668" />

      {/* Building 1: Temple Classroom (Closed Realistic Sanctuary Hall — Plaster, Muted Teal & Terracotta Roof) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('temple')}px)`, opacity: opacityOf('temple') }}>
        {/* Stepped limestone plinth */}
        <polygon points="134.9,429.5 249.8,495.8 249.8,487.8 134.9,421.5" fill="#DDD5C9" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="364.6,429.5 249.8,495.8 249.8,487.8 364.6,421.5" fill="#C9BEB0" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="249.8,355.2 364.6,421.5 249.8,487.8 134.9,421.5" fill="#F4EFE7" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Closed warm plaster main building walls */}
        <polygon points="145.5,421.5 249.8,481.5 249.8,434.5 145.5,374.5" fill="#F0ECE3" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="354.0,421.5 249.8,481.5 249.8,434.5 354.0,374.5" fill="#E1DAD0" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Muted-teal cornice & spandrel accent bands matching Temple interior */}
        <polygon points="145.5,382.5 249.8,442.5 249.8,434.5 145.5,374.5" fill="#3B6E72" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="354.0,382.5 249.8,442.5 249.8,434.5 354.0,374.5" fill="#284D50" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Tall warm-lit glass windows on SW facade & double oak doors + brass portico pillars on SE facade */}
        <polygon points="164.0,418.0 190.0,433.0 190.0,408.0 164.0,393.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="204.0,441.0 230.0,456.0 230.0,431.0 204.0,416.0" fill="#FFE09E" stroke="#1d1412" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="286.0,451.0 318.0,432.5 318.0,400.5 286.0,419.0" fill="#A8764C" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        {/* Brass portico columns framing East entrance */}
        <line x1="274" y1="459" x2="274" y2="419" stroke="#D9A84E" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="330" y1="427" x2="330" y2="387" stroke="#D9A84E" strokeWidth="4.5" strokeLinecap="round" />
        {/* Closed two-tier terracotta shingle roof + muted-teal clerestory lantern + gold finial */}
        <polygon points="125.9,383.5 249.8,455.0 249.8,446.0 125.9,374.5" fill="#C9605E" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="373.6,383.5 249.8,455.0 249.8,446.0 373.6,374.5" fill="#A64647" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="249.8,303.0 373.6,374.5 249.8,446.0 125.9,374.5" fill="#D57370" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="168.4,373.5 249.8,420.5 249.8,412.5 168.4,365.5" fill="#284D50" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="331.1,373.5 249.8,420.5 249.8,412.5 331.1,365.5" fill="#1F3B3D" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="249.8,317.4 331.1,365.5 249.8,412.5 168.4,365.5" fill="#C9605E" stroke="#1d1412" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="249.8" cy="358.0" r="5" fill="#E5B84B" stroke="#1d1412" strokeWidth="1.8" />
      </g>

      {/* Central Knowledge Campus Pedestal & Grand Indian National Flag (Tiranga) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('plaza')}px)`, opacity: opacityOf('plaza') }}>
        <path d="M500.9,420.0L500.9,436.0A19.1,11.0 0 0 0 539.1,436.0L539.1,420.0A19.1,11.0 0 0 1 500.9,420.0Z" fill="#F3E3D8" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="520.0" cy="420.0" rx="19.1" ry="11.0" fill="#FFFAF7" stroke="#1d1412" strokeWidth="2.5" />
        {/* Monumental Flagpole & Grand Indian National Flag (Tiranga) */}
        <path d="M520.0,420.0v-62" stroke="#1d1412" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="520.0" cy="356.5" r="3.4" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.6" />
        <g transform="translate(521.5 359.5)">
          <rect x="0" y="0" width="38" height="8.5" fill="#FF9933" />
          <rect x="0" y="8.5" width="38" height="8.5" fill="#FFFFFF" />
          <rect x="0" y="17" width="38" height="8.5" fill="#138808" />
          <circle cx="19" cy="12.75" r="3.1" fill="none" stroke="#000080" strokeWidth="1.4" />
          <rect x="0" y="0" width="38" height="25.5" fill="none" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>

      {/* East/West trees & lamps */}
      <rect x="938.1" y="431.1" width="6.0" height="14.0" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="941.1" cy="419.1" r="15.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="937.1" cy="414.1" r="8.0" fill="#BCD3A8" />
      <path d="M637.1,451.6v-30" stroke="#1d1412" strokeWidth="3" strokeLinecap="round" />
      <circle cx="637.1" cy="417.6" r="6" fill="#FBC75B" stroke="#1d1412" strokeWidth="2.2" />
      <rect x="125.8" y="448.2" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="128.2" cy="438.6" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="125.0" cy="434.6" r="6.4" fill="#BCD3A8" />

      {/* Coding Labs exterior limestone planters with lush shrubs */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('labs')}px)`, opacity: opacityOf('labs') }}>
        <polygon points="722.2,499.4 744.7,512.4 744.7,502.4 722.2,489.4" fill="#DCD4C8" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="767.2,499.4 744.7,512.4 744.7,502.4 767.2,489.4" fill="#C7BEB1" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="744.7,476.4 767.2,489.4 744.7,502.4 722.2,489.4" fill="#36757D" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="745" cy="485" r="10" fill="#528A44" stroke="#1d1412" strokeWidth="1.8" />
        <polygon points="749.2,515.0 771.7,528.0 771.7,518.0 749.2,505.0" fill="#DCD4C8" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="794.2,515.0 771.7,528.0 771.7,518.0 794.2,505.0" fill="#C7BEB1" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="771.7,492.0 794.2,505.0 771.7,518.0 749.2,505.0" fill="#CFA154" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="771" cy="500" r="8.5" fill="#68A14F" stroke="#1d1412" strokeWidth="1.8" />
      </g>

      {/* Southern trees & lamps */}
      <path d="M357.9,488.0v-30" stroke="#1d1412" strokeWidth="3" strokeLinecap="round" />
      <circle cx="357.9" cy="454.0" r="6" fill="#FBC75B" stroke="#1d1412" strokeWidth="2.2" />
      <rect x="161.8" y="479.4" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="164.2" cy="469.8" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="161.0" cy="465.8" r="6.4" fill="#BCD3A8" />
      <path d="M520.0,503.6v-30" stroke="#1d1412" strokeWidth="3" strokeLinecap="round" />
      <circle cx="520.0" cy="469.6" r="6" fill="#FBC75B" stroke="#1d1412" strokeWidth="2.2" />
      <rect x="841.6" y="496.2" width="5.4" height="12.6" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="844.3" cy="485.4" r="13.5" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="840.7" cy="480.9" r="7.2" fill="#BCD3A8" />
      <rect x="774.0" y="530.0" width="5.4" height="12.6" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="776.7" cy="519.2" r="13.5" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="773.1" cy="514.7" r="7.2" fill="#BCD3A8" />
      <rect x="262.5" y="529.9" width="6.0" height="14.0" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="265.5" cy="517.9" r="15.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="261.5" cy="512.9" r="8.0" fill="#BCD3A8" />
      <rect x="465.8" y="543.1" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="468.2" cy="533.5" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="465.0" cy="529.5" r="6.4" fill="#BCD3A8" />

      {/* Building 4: Coding Battle Arena (WrestleMania Coding Championship Stadium — Crimson, Charcoal & Gold) */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('battle')}px)`, opacity: opacityOf('battle') }}>
        <path d="M555.2,523.5L555.2,559.5A79.6,45.9 0 0 0 714.5,559.5L714.5,523.5A79.6,45.9 0 0 1 555.2,523.5Z" fill="#8C2323" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Brushed gold stadium band */}
        <path d="M555.2,539.5A79.6,45.9 0 0 0 714.5,539.5" fill="none" stroke="#E5B84B" strokeWidth="4" />
        {/* Charcoal & gold upper stadium crown */}
        <ellipse cx="634.9" cy="523.5" rx="79.6" ry="45.9" fill="#2A3037" stroke="#E5B84B" strokeWidth="2.5" />
        <ellipse cx="634.9" cy="523.5" rx="60.5" ry="34.9" fill="#5E1D24" stroke="#1d1412" strokeWidth="2.2" />
        {/* Octagonal championship ring floor & overhead truss jumbotron */}
        <ellipse cx="634.9" cy="526.5" rx="44.2" ry="25.5" fill="#262B30" stroke="#E5B84B" strokeWidth="2" />
        <ellipse cx="634.9" cy="526.5" rx="18.0" ry="10.4" fill="#E5B84B" stroke="#1d1412" strokeWidth="1.5" />
        {/* Overhead charcoal pergola truss & center jumbotron */}
        <line x1="572" y1="496" x2="698" y2="551" stroke="#1d1412" strokeWidth="3" />
        <line x1="698" y1="496" x2="572" y2="551" stroke="#1d1412" strokeWidth="3" />
        <rect x="622" y="514" width="26" height="15" rx="2.5" fill="#18141C" stroke="#E5B84B" strokeWidth="2" />
        {/* Illuminated stadium light slits (no pennant flag — only Indian Flag at Campus Gate) */}
        <rect x="675.3" y="551.8" width="9" height="4.5" fill="#FFF3C4" stroke="#1d1412" strokeWidth="1.4" />
        <rect x="615.5" y="558.5" width="9" height="4.5" fill="#FFF3C4" stroke="#1d1412" strokeWidth="1.4" />
        <rect x="565.0" y="538.9" width="9" height="4.5" fill="#FFF3C4" stroke="#1d1412" strokeWidth="1.4" />
      </g>

      {/* Campus Gate */}
      <g className="iso-t-lift" style={{ transform: `translateY(${lift('gate')}px)`, opacity: opacityOf('gate') }}>
        <polygon points="328.6,567.3 346.6,577.7 346.6,541.7 328.6,531.3" fill="#F3E3D8" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="364.6,567.3 346.6,577.7 346.6,541.7 364.6,531.3" fill="#E2CDBF" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="346.6,520.9 364.6,531.3 346.6,541.7 328.6,531.3" fill="#FFFAF7" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="292.5,588.1 310.6,598.5 310.6,562.5 292.5,552.1" fill="#F3E3D8" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="328.6,588.1 310.6,598.5 310.6,562.5 328.6,552.1" fill="#E2CDBF" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="310.6,541.7 328.6,552.1 310.6,562.5 292.5,552.1" fill="#FFFAF7" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="285.8,550.8 312.8,566.4 312.8,558.4 285.8,542.8" fill="#C58A4C" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="371.4,532.6 312.8,566.4 312.8,558.4 371.4,524.6" fill="#9E6932" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points="344.3,509.0 371.4,524.6 312.8,558.4 285.8,542.8" fill="#E5B84B" stroke="#1d1412" strokeWidth="2.5" strokeLinejoin="round" />
      </g>

      {/* Foreground southern trees */}
      <rect x="427.2" y="605.4" width="5.4" height="12.6" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="429.9" cy="594.6" r="13.5" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="426.3" cy="590.1" r="7.2" fill="#BCD3A8" />
      <rect x="616.4" y="615.8" width="5.4" height="12.6" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="619.1" cy="605.0" r="13.5" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="615.5" cy="600.5" r="7.2" fill="#BCD3A8" />
      <rect x="517.6" y="684.8" width="4.8" height="11.2" fill="#9A6B4F" stroke="#1d1412" strokeWidth="2" />
      <circle cx="520.0" cy="675.2" r="12.0" fill="#A3BE8E" stroke="#1d1412" strokeWidth="2.5" />
      <circle cx="516.8" cy="671.2" r="6.4" fill="#BCD3A8" />

      {/* Astra Socratic Hint Telemetry Arcs */}
      <g fill="none" stroke="#1d1412" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round">
        <path d="M677.6,170.0Q463.7,125.0 249.8,361.5" opacity={selectedId === 'astra' || selectedId === 'temple' ? 0.85 : 0.48} />
        <path d="M677.6,170.0Q598.8,125.0 520.0,179.6" opacity={selectedId === 'astra' || selectedId === 'reverse' ? 0.85 : 0.48} />
        <path d="M677.6,170.0Q732.8,125.0 788.0,386.9" opacity={selectedId === 'astra' || selectedId === 'labs' ? 0.85 : 0.48} />
        <path d="M677.6,170.0Q656.2,125.0 634.9,501.5" opacity={selectedId === 'astra' || selectedId === 'battle' ? 0.85 : 0.48} />
        <path d="M677.6,170.0Q598.8,125.0 520.0,376.0" opacity={selectedId === 'astra' || selectedId === 'plaza' ? 0.85 : 0.48} />
      </g>

      {/* Compass Rose */}
      <g transform="translate(980 70)">
        <circle r="30" fill="#fff" stroke="#1d1412" strokeWidth="2.5" />
        <path d="M0 -20L7 4 0 0 -7 4z" fill="#C8303F" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
        <text y="22" textAnchor="middle" fontFamily="'Bricolage Grotesque', 'Space Grotesk', sans-serif" fontWeight="700" fontSize="13" fill="#1d1412">
          N
        </text>
      </g>
    </svg>
  )
}

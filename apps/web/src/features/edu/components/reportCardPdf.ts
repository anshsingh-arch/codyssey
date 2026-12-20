import type { AchievementItem } from '../types/api'
import {
  formatMinutesOrHours,
  type ComparisonBenchmarkId,
  type StudentPerformanceSummary,
} from './performanceMetrics'

export type ReportScope = 'full' | 'weekly' | 'mastery'

const PAGE_W = 595.28
const PAGE_H = 841.89

function toPdfAscii(text: string): string {
  return text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00b7/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim()
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.trim()
  if (clean.length <= maxChars) return clean
  return `${clean.slice(0, Math.max(0, maxChars - 3)).trim()}...`
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  return [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ]
}

class PdfPageBuilder {
  private ops: string[] = []

  /** Convert top-down Y (from top edge of A4 page) to PDF bottom-up Y */
  private y(topY: number): number {
    return PAGE_H - topY
  }

  fillRect(x: number, topY: number, w: number, h: number, hex: string): void {
    const [r, g, b] = hexToRgb(hex)
    const by = this.y(topY + h)
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`)
    this.ops.push(`${x.toFixed(2)} ${by.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`)
  }

  strokeRect(
    x: number,
    topY: number,
    w: number,
    h: number,
    hex: string,
    lineWidth = 1,
    dashed = false,
  ): void {
    const [r, g, b] = hexToRgb(hex)
    const by = this.y(topY + h)
    this.ops.push('q')
    this.ops.push(`${lineWidth.toFixed(2)} w`)
    if (dashed) this.ops.push('[4 3] 0 d')
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`)
    this.ops.push(`${x.toFixed(2)} ${by.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`)
    this.ops.push('Q')
  }

  line(
    x1: number,
    topY1: number,
    x2: number,
    topY2: number,
    hex: string,
    lineWidth = 1,
    dashed = false,
  ): void {
    const [r, g, b] = hexToRgb(hex)
    this.ops.push('q')
    this.ops.push(`${lineWidth.toFixed(2)} w`)
    if (dashed) this.ops.push('[3 2] 0 d')
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`)
    this.ops.push(
      `${x1.toFixed(2)} ${this.y(topY1).toFixed(2)} m ${x2.toFixed(2)} ${this.y(topY2).toFixed(2)} l S`,
    )
    this.ops.push('Q')
  }

  /** Draw a circle using 4 cubic Bezier segments */
  circle(cx: number, topCy: number, radius: number, fillHex: string, strokeHex?: string): void {
    const cy = this.y(topCy)
    const k = 0.55228475 * radius
    const [r, g, b] = hexToRgb(fillHex)
    this.ops.push('q')
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`)
    if (strokeHex) {
      const [sr, sg, sb] = hexToRgb(strokeHex)
      this.ops.push(`1.4 w ${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG`)
    }
    this.ops.push(`${(cx + radius).toFixed(2)} ${cy.toFixed(2)} m`)
    this.ops.push(
      `${(cx + radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + radius).toFixed(2)} ${cx.toFixed(2)} ${(cy + radius).toFixed(2)} c`,
    )
    this.ops.push(
      `${(cx - k).toFixed(2)} ${(cy + radius).toFixed(2)} ${(cx - radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - radius).toFixed(2)} ${cy.toFixed(2)} c`,
    )
    this.ops.push(
      `${(cx - radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - radius).toFixed(2)} ${cx.toFixed(2)} ${(cy - radius).toFixed(2)} c`,
    )
    this.ops.push(
      `${(cx + k).toFixed(2)} ${(cy - radius).toFixed(2)} ${(cx + radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + radius).toFixed(2)} ${cy.toFixed(2)} c`,
    )
    this.ops.push(strokeHex ? 'B' : 'f')
    this.ops.push('Q')
  }

  text(
    str: string,
    x: number,
    topY: number,
    opts?: {
      font?: 'F1' | 'F2' | 'F3'
      size?: number
      color?: string
      align?: 'left' | 'right' | 'center'
    },
  ): void {
    const font = opts?.font ?? 'F1'
    const size = opts?.size ?? 10
    const color = opts?.color ?? '#111111'
    const align = opts?.align ?? 'left'
    const safe = toPdfAscii(str)
    const approxCharW = font === 'F3' ? size * 0.6 : size * 0.53
    const estWidth = safe.length * approxCharW
    const drawX =
      align === 'right' ? x - estWidth : align === 'center' ? x - estWidth * 0.5 : x

    const [r, g, b] = hexToRgb(color)
    this.ops.push('BT')
    this.ops.push(`/${font} ${size.toFixed(1)} Tf`)
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`)
    this.ops.push(`1 0 0 1 ${drawX.toFixed(2)} ${this.y(topY).toFixed(2)} Tm`)
    this.ops.push(`(${safe}) Tj`)
    this.ops.push('ET')
  }

  stream(): string {
    return this.ops.join('\n')
  }
}

function assemblePdfDocument(contentStream: string): Uint8Array {
  const encoder = new TextEncoder()
  const streamBytes = encoder.encode(contentStream)

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `7 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ]

  const header = '%PDF-1.4\n'
  const chunks: Uint8Array[] = [encoder.encode(header)]
  const offsets: number[] = [0]
  let byteCursor = chunks[0]!.length

  for (const obj of objects) {
    offsets.push(byteCursor)
    const bytes = encoder.encode(obj)
    chunks.push(bytes)
    byteCursor += bytes.length
  }

  const xrefOffset = byteCursor
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  chunks.push(encoder.encode(xref))

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0)
  const out = new Uint8Array(totalLen)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

export function buildCodysseyReportCardPdf(
  summary: StudentPerformanceSummary,
  achievements: AchievementItem[],
  options?: { scope?: ReportScope; benchmark?: ComparisonBenchmarkId },
): Uint8Array {
  const scope = options?.scope ?? 'full'
  const benchmark = options?.benchmark ?? 'cohort'
  const benchmarkTitle =
    benchmark === 'top3' ? 'Top 3 Avg' : benchmark === 'last_week' ? 'Last Week' : 'Cohort Avg'
  const scopeTitle =
    scope === 'weekly'
      ? 'WEEKLY PERFORMANCE DIGEST'
      : scope === 'mastery'
        ? 'MASTERY & RUBRIC TRANSCRIPT'
        : 'OFFICIAL STUDENT PERFORMANCE REPORT CARD'

  const p = new PdfPageBuilder()

  // 1. Warm Cream Page Canvas + Double Codyssey Framing Border
  p.fillRect(0, 0, PAGE_W, PAGE_H, '#fffaf4')
  p.strokeRect(20, 20, PAGE_W - 40, PAGE_H - 40, '#111111', 2.2)
  p.strokeRect(28, 28, PAGE_W - 56, PAGE_H - 56, '#d8b48a', 1.0, true)

  // 2. Top Brand Header Banner (Codyssey Warm Peach)
  p.fillRect(36, 36, PAGE_W - 72, 86, '#f7e2d4')
  p.strokeRect(36, 36, PAGE_W - 72, 86, '#111111', 1.6)

  // Codyssey Emblem (overlapping espresso + coral + gold circles)
  p.circle(64, 79, 14, '#111111')
  p.circle(77, 79, 14, '#ff675f', '#111111')
  p.circle(71, 79, 5, '#ffc96d')

  p.text('CODYSSEY', 102, 70, { font: 'F2', size: 20, color: '#111111' })
  p.text('3D KNOWLEDGE CAMPUS  |  EXPLORE. LEARN. BUILD. MASTER.', 102, 86, {
    font: 'F3',
    size: 7.5,
    color: '#5c473a',
  })
  p.text(scopeTitle, 102, 104, { font: 'F2', size: 9.5, color: '#b53830' })

  // Verified Status Pill & Verification ID
  p.fillRect(422, 50, 124, 24, '#d7f5e1')
  p.strokeRect(422, 50, 124, 24, '#111111', 1.2)
  p.text('SERVER VERIFIED', 484, 65, { font: 'F2', size: 8.5, color: '#1f633d', align: 'center' })
  p.text(`ID: ${summary.verificationId}`, 546, 92, {
    font: 'F3',
    size: 7.5,
    color: '#30251d',
    align: 'right',
  })
  p.text(`Issued: ${summary.issuedDate}`, 546, 106, {
    font: 'F1',
    size: 8,
    color: '#5c473a',
    align: 'right',
  })

  // 3. Learner Identity & Official Grade Block
  p.fillRect(36, 136, 364, 92, '#ffffff')
  p.strokeRect(36, 136, 364, 92, '#111111', 1.4)
  p.text('STUDENT PROFILE', 50, 154, { font: 'F3', size: 7.5, color: '#5c473a' })
  p.text(truncateText(summary.studentName, 32), 50, 178, { font: 'F2', size: 18, color: '#111111' })
  p.text(`@${summary.username}  |  ${summary.email}`, 50, 195, {
    font: 'F1',
    size: 9,
    color: '#5c473a',
  })
  p.text(
    `Level ${summary.level}  |  ${summary.xp.toLocaleString()} Total XP  |  ${summary.streakDays}-day active streak`,
    50,
    214,
    { font: 'F2', size: 9.5, color: '#30251d' },
  )

  // Overall Grade Seal Box
  p.fillRect(412, 136, 147, 92, '#fff4d6')
  p.strokeRect(412, 136, 147, 92, '#111111', 1.8)
  p.fillRect(412, 136, 147, 22, '#ffc96d')
  p.strokeRect(412, 136, 147, 22, '#111111', 1.4)
  p.text('OVERALL STANDING', 485.5, 151, { font: 'F2', size: 8, color: '#111111', align: 'center' })
  p.text(summary.letterGrade, 485.5, 192, { font: 'F2', size: 30, color: '#111111', align: 'center' })
  p.text(`${summary.overallScore}% Mastery`, 485.5, 210, {
    font: 'F3',
    size: 9,
    color: '#30251d',
    align: 'center',
  })
  p.text(`Rank #${summary.overallRank} of ${summary.totalLearners}`, 485.5, 222, {
    font: 'F1',
    size: 8,
    color: '#5c473a',
    align: 'center',
  })

  // 4. 4 Executive KPI Tiles
  const kpis = [
    {
      label: 'WEEKLY XP',
      value: `${summary.weeklyXp.toLocaleString()} XP`,
      meta: `Rank #${summary.weeklyRank} | ${summary.weeklyXpDelta >= 0 ? '+' : ''}${summary.weeklyXpDelta} vs last wk`,
      bg: '#fff0ee',
    },
    {
      label: 'PROBLEMS SOLVED',
      value: `${summary.problemsSolved} / ${summary.totalProblems}`,
      meta: `${summary.solveAccuracyPercent}% solve accuracy`,
      bg: '#fdf0e4',
    },
    {
      label: 'LABS & PROJECTS',
      value: `${summary.labCompletionPercent}%`,
      meta: `${summary.projectsCompleted}/${summary.totalProjects} projects | ${formatMinutesOrHours(summary.timeSpentSeconds)}`,
      bg: '#f4f7fb',
    },
    {
      label: 'TEACHING RUBRIC',
      value: `${summary.teachingAverageScore} / 100`,
      meta: `${summary.teachingSessions} Reverse sessions`,
      bg: '#e4f8eb',
    },
  ]
  const kpiW = 124
  const kpiGap = 9
  kpis.forEach((k, idx) => {
    const kx = 36 + idx * (kpiW + kpiGap)
    p.fillRect(kx, 240, kpiW, 62, k.bg)
    p.strokeRect(kx, 240, kpiW, 62, '#111111', 1.2)
    p.text(k.label, kx + 10, 256, { font: 'F3', size: 7.2, color: '#5c473a' })
    p.text(k.value, kx + 10, 276, { font: 'F2', size: 13.5, color: '#111111' })
    p.text(truncateText(k.meta, 24), kx + 10, 292, { font: 'F1', size: 7.4, color: '#5c473a' })
  })

  // 5. 5-Domain Competency & Benchmark Comparison Table with Vector Progress Bars
  let cursorY = 324
  p.text('COMPETENCY ASSESSMENT & BENCHMARK COMPARISON', 36, cursorY, {
    font: 'F2',
    size: 10.5,
    color: '#111111',
  })
  p.text(`Benchmark: ${benchmarkTitle} (${summary.benchmarkOverall[benchmark]}% avg)`, 559, cursorY, {
    font: 'F3',
    size: 8,
    color: '#5c473a',
    align: 'right',
  })
  p.line(36, cursorY + 6, 559, cursorY + 6, '#111111', 1.4)

  // Table header band
  cursorY += 14
  p.fillRect(36, cursorY, 523, 22, '#f3dfd0')
  p.strokeRect(36, cursorY, 523, 22, '#111111', 1.0)
  p.text('DOMAIN', 46, cursorY + 14, { font: 'F2', size: 8, color: '#30251d' })
  p.text('PROGRESS BAR (TICK = BENCHMARK)', 186, cursorY + 14, { font: 'F2', size: 8, color: '#30251d' })
  p.text('YOU', 418, cursorY + 14, { font: 'F2', size: 8, color: '#30251d', align: 'right' })
  p.text(benchmarkTitle.toUpperCase(), 484, cursorY + 14, {
    font: 'F2',
    size: 8,
    color: '#30251d',
    align: 'right',
  })
  p.text('DELTA', 549, cursorY + 14, { font: 'F2', size: 8, color: '#30251d', align: 'right' })

  cursorY += 22
  summary.domains.forEach((d, idx) => {
    const rowH = 30
    const benchVal = d.benchmarks[benchmark]
    const delta = d.score - benchVal
    p.fillRect(36, cursorY, 523, rowH, idx % 2 === 0 ? '#ffffff' : '#fffaf4')
    p.strokeRect(36, cursorY, 523, rowH, '#d9c5b4', 0.8)

    p.text(d.label, 46, cursorY + 13, { font: 'F2', size: 9, color: '#111111' })
    p.text(truncateText(d.detail, 28), 46, cursorY + 24, { font: 'F1', size: 7.3, color: '#5c473a' })

    // Vector bar + benchmark tick
    const barX = 186
    const barY = cursorY + 11
    const barW = 192
    const barH = 8
    p.fillRect(barX, barY, barW, barH, '#f3dfd0')
    p.fillRect(
      barX,
      barY,
      Math.max(4, (d.score / 100) * barW),
      barH,
      delta >= 0 ? '#3d8b5f' : '#ff675f',
    )
    p.strokeRect(barX, barY, barW, barH, '#30251d', 0.8)
    const tickX = barX + (benchVal / 100) * barW
    p.line(tickX, barY - 2.5, tickX, barY + barH + 2.5, '#111111', 1.6)

    p.text(`${d.score}%`, 418, cursorY + 18, { font: 'F3', size: 9, color: '#111111', align: 'right' })
    p.text(`${benchVal}%`, 484, cursorY + 18, { font: 'F3', size: 9, color: '#5c473a', align: 'right' })
    p.text(`${delta >= 0 ? '+' : ''}${delta}%`, 549, cursorY + 18, {
      font: 'F3',
      size: 9,
      color: delta >= 0 ? '#1f633d' : '#b53830',
      align: 'right',
    })
    cursorY += rowH
  })

  // 6. Leaderboard Standing & Top-3 Gap Band
  cursorY += 14
  p.fillRect(36, cursorY, 523, 52, '#fdf0e4')
  p.strokeRect(36, cursorY, 523, 52, '#111111', 1.2)
  p.text('LEADERBOARD STANDING & GAP TO TOP 3', 48, cursorY + 16, {
    font: 'F2',
    size: 8.5,
    color: '#30251d',
  })
  const weeklyGapText =
    summary.xpBehindTop3Weekly > 0
      ? `${summary.xpBehindTop3Weekly} XP behind #3`
      : 'Inside Top 3 podium'
  const overallGapText =
    summary.xpBehindTop3Overall > 0
      ? `${summary.xpBehindTop3Overall} XP behind #3`
      : 'Inside Top 3 podium'
  p.text(
    `This Week: Rank #${summary.weeklyRank} of ${summary.totalLearners} (${summary.weeklyXp} XP)  -  ${weeklyGapText}`,
    48,
    cursorY + 31,
    { font: 'F1', size: 8.8, color: '#111111' },
  )
  p.text(
    `All-Time:  Rank #${summary.overallRank} of ${summary.totalLearners} (${summary.xp.toLocaleString()} XP)  -  ${overallGapText}`,
    48,
    cursorY + 44,
    { font: 'F1', size: 8.8, color: '#111111' },
  )

  // 7. Two-Column Synthesis: Strengths + Priorities (Left) | Tracks + Achievements (Right)
  cursorY += 64
  const colLeftX = 36
  const colRightX = 304
  const colW = 255
  const boxH = 152

  // Left box: Strengths & Mentor Action Plan
  p.fillRect(colLeftX, cursorY, colW, boxH, '#ffffff')
  p.strokeRect(colLeftX, cursorY, colW, boxH, '#111111', 1.2)
  p.text('VERIFIED STRENGTHS', colLeftX + 12, cursorY + 16, {
    font: 'F2',
    size: 8.4,
    color: '#1f633d',
  })
  summary.strengths.slice(0, 3).forEach((s, i) => {
    p.text(`+ ${truncateText(s, 48)}`, colLeftX + 12, cursorY + 31 + i * 13, {
      font: 'F1',
      size: 7.8,
      color: '#111111',
    })
  })

  p.line(colLeftX + 12, cursorY + 74, colLeftX + colW - 12, cursorY + 74, '#e3d0be', 0.9)
  p.text('RECOMMENDED ACTION PLAN', colLeftX + 12, cursorY + 88, {
    font: 'F2',
    size: 8.4,
    color: '#b53830',
  })
  summary.recommendations.slice(0, 3).forEach((r, i) => {
    p.text(`> ${truncateText(r, 48)}`, colLeftX + 12, cursorY + 103 + i * 14, {
      font: 'F1',
      size: 7.7,
      color: '#30251d',
    })
  })

  // Right box: Track Completion & Unlocked Achievements
  p.fillRect(colRightX, cursorY, colW, boxH, '#ffffff')
  p.strokeRect(colRightX, cursorY, colW, boxH, '#111111', 1.2)
  p.text('ACTIVE LEARNING TRACKS', colRightX + 12, cursorY + 16, {
    font: 'F2',
    size: 8.4,
    color: '#30251d',
  })
  summary.tracks.slice(0, 4).forEach((t, i) => {
    const ty = cursorY + 31 + i * 14
    p.text(truncateText(t.name, 28), colRightX + 12, ty, { font: 'F1', size: 7.9, color: '#111111' })
    p.text(`${t.completed}/${t.total} (${t.percent}%)`, colRightX + colW - 12, ty, {
      font: 'F3',
      size: 7.8,
      color: '#5c473a',
      align: 'right',
    })
  })

  p.line(colRightX + 12, cursorY + 88, colRightX + colW - 12, cursorY + 88, '#e3d0be', 0.9)
  const unlocked = achievements.filter((a) => a.unlocked)
  p.text(
    `ACHIEVEMENTS UNLOCKED (${unlocked.length}/${Math.max(achievements.length, unlocked.length)})`,
    colRightX + 12,
    cursorY + 102,
    { font: 'F2', size: 8.1, color: '#9e6b12' },
  )
  const achNames =
    unlocked.length > 0
      ? unlocked.slice(0, 3).map((a) => `${a.title} (+${a.xp_bonus} XP)`)
      : ['Complete your first arena challenge to unlock verified badges.']
  achNames.forEach((line, i) => {
    p.text(`* ${truncateText(line, 44)}`, colRightX + 12, cursorY + 116 + i * 12, {
      font: 'F1',
      size: 7.8,
      color: '#30251d',
    })
  })

  // 8. Official Verification Footer (clean 20pt clearance below boxes & above border)
  const footerY = 776
  p.line(36, footerY - 12, 559, footerY - 12, '#111111', 1.2)
  p.text('ASTRA AI MENTOR  |  CODYSSEY 3D KNOWLEDGE CAMPUS', 36, footerY + 2, {
    font: 'F2',
    size: 8.5,
    color: '#111111',
  })
  p.text(
    'Scores reflect server-verified lab tests, Reverse Classroom rubrics, and Code Battle evaluations.',
    36,
    footerY + 16,
    { font: 'F1', size: 7.6, color: '#5c473a' },
  )
  p.text(`Verification: ${summary.verificationId}`, 559, footerY + 2, {
    font: 'F3',
    size: 8,
    color: '#30251d',
    align: 'right',
  })
  p.text(`Grade ${summary.letterGrade}  |  ${summary.issuedDate}`, 559, footerY + 16, {
    font: 'F3',
    size: 7.8,
    color: '#5c473a',
    align: 'right',
  })

  return assemblePdfDocument(p.stream())
}

export function downloadCodysseyReportCardPdf(
  summary: StudentPerformanceSummary,
  achievements: AchievementItem[],
  options?: { scope?: ReportScope; benchmark?: ComparisonBenchmarkId },
): string {
  const bytes = buildCodysseyReportCardPdf(summary, achievements, options)
  const cleanUser = (summary.username || 'student').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase()
  const isoDate = new Date().toISOString().slice(0, 10)
  const filename = `Codyssey-Report-Card-${cleanUser}-${isoDate}.pdf`

  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  return filename
}

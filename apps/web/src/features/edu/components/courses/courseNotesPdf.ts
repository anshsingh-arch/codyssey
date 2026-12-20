import type { CourseModule, CourseModuleNotes, CourseRecord } from '../../types/courses'

const PAGE_W = 595
const PAGE_H = 842

function asciiSafe(input: string): string {
  return input
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2022|\u00b7/g, ' - ')
    .replace(/\u2192/g, '->')
    .replace(/[^\x20-\x7e]/g, '')
}

function pdfEscape(text: string): string {
  return asciiSafe(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function rgb(hex: string): string {
  const clean = hex.replace('#', '')
  const r = (parseInt(clean.slice(0, 2), 16) / 255).toFixed(3)
  const g = (parseInt(clean.slice(2, 4), 16) / 255).toFixed(3)
  const b = (parseInt(clean.slice(4, 6), 16) / 255).toFixed(3)
  return `${r} ${g} ${b}`
}

function wrapText(text: string, maxChars: number): string[] {
  const words = asciiSafe(text).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w
    if (candidate.length <= maxChars) {
      line = candidate
    } else {
      if (line) lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  return lines
}

function py(topY: number): number {
  return PAGE_H - topY
}

export function buildCourseNotesPdfBytes(
  course: CourseRecord,
  mod: CourseModule,
  notes: CourseModuleNotes,
): Uint8Array {
  const ops: string[] = []
  const rect = (x: number, topY: number, w: number, h: number, fill?: string, stroke?: string, lw = 1) => {
    const y = PAGE_H - topY - h
    if (fill && stroke) {
      ops.push(`${rgb(fill)} rg ${rgb(stroke)} RG ${lw} w ${x} ${y} ${w} ${h} re B`)
    } else if (fill) {
      ops.push(`${rgb(fill)} rg ${x} ${y} ${w} ${h} re f`)
    } else if (stroke) {
      ops.push(`${rgb(stroke)} RG ${lw} w ${x} ${y} ${w} ${h} re S`)
    }
  }

  const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, lw = 0.8) => {
    ops.push(`${rgb(stroke)} RG ${lw} w ${x1} ${py(y1)} m ${x2} ${py(y2)} l S`)
  }

  const text = (x: number, topY: number, str: string, size = 10, font: 'F1' | 'F2' | 'F3' = 'F1', color = '#111111') => {
    ops.push(`BT /${font} ${size} Tf ${rgb(color)} rg ${x} ${py(topY)} Td (${pdfEscape(str)}) Tj ET`)
  }

  // Warm notebook paper backdrop + horizontal rule lines + coral margin rule
  rect(0, 0, PAGE_W, PAGE_H, '#fffaf4')
  rect(22, 22, PAGE_W - 44, PAGE_H - 44, '#fffdf9', '#111111', 1.6)
  for (let ry = 128; ry <= PAGE_H - 58; ry += 22) {
    line(26, ry, PAGE_W - 26, ry, '#f0e2d6', 0.5)
  }
  line(64, 24, 64, PAGE_H - 24, '#f4a59e', 1.1)

  // Header band
  rect(22, 22, PAGE_W - 44, 68, '#f7e2d4', '#111111', 1.6)
  text(36, 48, 'CODYSSEY STUDY NOTES', 9, 'F3', '#b53830')
  text(36, 68, notes.title, 17, 'F2', '#111111')
  text(36, 82, `${mod.title} · ${mod.video.channel} (${mod.video.language}) · Mode: ${notes.mode.toUpperCase()}`, 8.5, 'F1', '#5c473a')

  // Learning objective highlight box
  let cursorY = 106
  rect(74, cursorY, PAGE_W - 110, 42, '#fff1b8', '#111111', 1.2)
  text(84, cursorY + 16, 'Learning Objective:', 9.5, 'F2', '#111111')
  const objLines = wrapText(notes.learning_objective, 76).slice(0, 2)
  objLines.forEach((l, idx) => text(84, cursorY + 29 + idx * 11, l, 8.8, 'F1', '#30251d'))
  cursorY += 56

  // Note sections
  for (const sec of notes.sections) {
    if (cursorY > PAGE_H - 120) break
    const isHighlighted = notes.highlighted_ids.includes(sec.id)
    if (isHighlighted) {
      rect(72, cursorY - 12, PAGE_W - 106, 20, '#fff1b8')
    }
    text(76, cursorY, `${sec.heading}`, 11.5, 'F2', '#111111')
    text(PAGE_W - 96, cursorY, `[${sec.timestamp_label}]`, 8.5, 'F3', '#b53830')
    line(76, cursorY + 4, PAGE_W - 40, cursorY + 4, '#d9b59c', 0.8)
    cursorY += 18

    for (const l of wrapText(sec.body, 82).slice(0, 4)) {
      if (cursorY > PAGE_H - 72) break
      text(76, cursorY, l, 9.2, 'F1', '#30251d')
      cursorY += 13
    }

    for (const b of sec.bullets.slice(0, 4)) {
      for (const bl of wrapText(`- ${b}`, 78).slice(0, 2)) {
        if (cursorY > PAGE_H - 72) break
        text(82, cursorY, bl, 8.8, 'F1', '#5c473a')
        cursorY += 12
      }
    }

    if (sec.code_snippet && cursorY < PAGE_H - 130) {
      const codeLines = sec.code_snippet.split('\n').slice(0, 8)
      const boxH = codeLines.length * 10.5 + 14
      rect(76, cursorY - 2, PAGE_W - 114, boxH, '#fdf0e4', '#30251d', 0.9)
      codeLines.forEach((cl, i) => {
        text(84, cursorY + 10 + i * 10.5, cl.slice(0, 76), 7.8, 'F3', '#111111')
      })
      cursorY += boxH + 8
    }

    if (sec.callout && cursorY < PAGE_H - 80) {
      rect(76, cursorY - 4, PAGE_W - 114, 22, '#d7f5e1', '#1f633d', 0.8)
      text(84, cursorY + 10, sec.callout.slice(0, 82), 8.2, 'F2', '#1f633d')
      cursorY += 28
    } else {
      cursorY += 10
    }
  }

  if (notes.personal_notes.trim() && cursorY < PAGE_H - 96) {
    rect(74, cursorY, PAGE_W - 110, 46, '#ede0fc', '#111111', 1)
    text(84, cursorY + 14, 'My Margin Notes:', 9, 'F2', '#111111')
    wrapText(notes.personal_notes, 76)
      .slice(0, 2)
      .forEach((l, i) => text(84, cursorY + 27 + i * 11, l, 8.5, 'F1', '#30251d'))
  }

  // Footer
  line(34, PAGE_H - 46, PAGE_W - 34, PAGE_H - 46, '#30251d', 0.9)
  text(36, PAGE_H - 32, `Codyssey Knowledge Campus · Course: ${course.topic} · Language: ${course.preferred_language}`, 8, 'F3', '#5c473a')
  text(PAGE_W - 110, PAGE_H - 32, 'Page 1 of 1', 8, 'F3', '#5c473a')

  const stream = ops.join('\n')
  const objs = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >> endobj`,
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj',
    `7 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const o of objs) {
    offsets.push(pdf.length)
    pdf += `${o}\n`
  }
  const xrefPos = pdf.length
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}

export function downloadCourseNotesPdf(
  course: CourseRecord,
  mod: CourseModule,
  notes: CourseModuleNotes,
): string {
  const bytes = buildCourseNotesPdfBytes(course, mod, notes)
  const slug = `${course.topic}-${mod.title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  const filename = `Codyssey-Notes-${slug || 'lesson'}.pdf`
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}

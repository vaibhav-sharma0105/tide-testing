import {
  BookOpen, ClipboardCheck, FileText, Gamepad2, Headphones, Image, Layers, LayoutGrid, Lightbulb,
  Map, NotebookPen, Package, Puzzle, Shapes, Video,
} from 'lucide-react'
import { typeNameKey } from '../../config/abl'

// Icons cannot live in YAML or JSON. The four Pramaan types have fixed icons (by Sheet tab); any
// other type the Sheet adds gets one picked from words in its name (owner request 2026-12-13), the
// way the Publications pages do (config/publications.js TYPE_ICON_RULES): the first rule with a
// keyword found in the name wins, otherwise a neutral Shapes icon. Used by the type badge, the
// /pramaan type cards and the Resource Centre filter, so a type wears the same icon everywhere.
const TYPE_ICONS = { Worksheet: FileText, Games: Gamepad2, Kits: Package, Flashcards: Layers }

export const TYPE_ICON_KEYWORDS = [
  { icon: NotebookPen, keywords: ['lesson plan'] },
  { icon: ClipboardCheck, keywords: ['assessment', 'test', 'quiz', 'exam', 'evaluation', 'rubric'] },
  { icon: Video, keywords: ['video', 'film', 'animation'] },
  { icon: Headphones, keywords: ['audio', 'podcast', 'song', 'music'] },
  { icon: Map, keywords: ['curriculum', 'syllabus', 'framework'] },
  { icon: LayoutGrid, keywords: ['module'] },
  { icon: Lightbulb, keywords: ['project', 'idea', 'inquiry'] },
  { icon: NotebookPen, keywords: ['lesson', 'teacher guide', 'guide'] },
  { icon: Image, keywords: ['poster', 'chart', 'picture', 'image', 'photo'] },
  { icon: Puzzle, keywords: ['puzzle', 'activity'] },
  { icon: Gamepad2, keywords: ['game'] },
  { icon: Layers, keywords: ['card'] },
  { icon: Package, keywords: ['kit'] },
  { icon: FileText, keywords: ['worksheet', 'sheet'] },
  { icon: BookOpen, keywords: ['book', 'story', 'reader', 'textbook', 'workbook'] },
]

export function typeIconFor(type) {
  if (TYPE_ICONS[type]) return TYPE_ICONS[type]
  const name = typeNameKey(type)
  return TYPE_ICON_KEYWORDS.find((r) => r.keywords.some((k) => name.includes(k)))?.icon ?? Shapes
}

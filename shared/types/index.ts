export interface TeamMember {
  handle: string
  role: string
  status: 'Active' | 'Open' | string
  ctftime: boolean
  focus: string[]
  bio: string
}

export interface RotatingRole {
  title: string
  cycle: string
  summary: string
}

export interface TeamProfile {
  name: string
  alias: string
  domain: string
  country: string
  countryName: string
  timezone: string
  ctftimeId: number
  ctftimeUrl: string
  githubOrg: string
  roadmapRepo: string
  tagline: string
  taglineBn: string
  email: string
  members: TeamMember[]
  rotatingRoles: RotatingRole[]
}

export interface GuideTocItem {
  depth: number
  id: string
  text: string
}

export interface GuidePage {
  slug: string
  title: string
  sectionKey: string
  sectionTitle: string
  sectionTitleBn: string
  tags: string[]
  readingMinutes: number
  wordCount: number
  relPath: string
  editUrl: string
  toc: GuideTocItem[]
  html: string
  prev: { slug: string; title: string } | null
  next: { slug: string; title: string } | null
}

export interface GuideSearchItem {
  slug: string
  title: string
  section: string
  tags: string[]
  excerpt: string
  content: string
}

export interface CtfTimeTeamResponse {
  id: number
  name: string
  primary_alias?: string
  aliases?: string[]
  country?: string
  academic?: boolean
  logo?: string
  rating?: Record<string, { country_place?: number; rating_points?: number; rating_place?: number }>
}

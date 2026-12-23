export interface AuthUser {
  id: string
  username: string
  displayName: string
  role: 'admin' | 'member'
}

export interface AdminUserRecord {
  id: string
  username: string
  displayName: string
  role: 'admin' | 'member'
  isActive: boolean
  sessionVersion: number
  hashAlgo: string
  createdAt: string
  updatedAt: string | null
}

export interface AuditLogEntry {
  id: string
  userId: string | null
  action: string
  target: string | null
  ipHash: string | null
  createdAt: string
}

export interface VaultSnapshotRecord {
  id: string
  state: 'staging' | 'active' | 'superseded' | 'failed'
  expectedCount: number
  uploadedCount: number
  source: string
  createdAt: string
  publishedAt: string | null
}

export interface TeamMember {
  number: string
  handle: string
  role: string
  specialties: string
  status: 'Active' | 'Open' | string
  isLead?: boolean
  ctftime: boolean
  focus: string[]
  bio: string
}

export interface RotatingRole {
  index: string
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
  tagline: string
  taglineBn: string
  email: string
  members: TeamMember[]
  rotatingRoles: RotatingRole[]
}

export interface VaultTocItem {
  depth: number
  id: string
  text: string
}

export interface VaultNoteListItem {
  slug: string
  title: string
  tags: string[]
  excerpt: string
  readingMinutes: number
  updatedAt: string
}

export interface VaultSection {
  key: string
  order: number
  title: string
  titleBn: string
  items: VaultNoteListItem[]
}

export interface VaultNote {
  slug: string
  title: string
  sectionKey: string
  sectionTitle: string
  sectionTitleBn: string
  tags: string[]
  readingMinutes: number
  wordCount: number
  relPath: string
  toc: VaultTocItem[]
  html: string
  prev: { slug: string; title: string } | null
  next: { slug: string; title: string } | null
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

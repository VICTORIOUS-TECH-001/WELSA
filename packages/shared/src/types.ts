// ── Core content model shared by the website, the admin studio and the API ──

export type ID = string

export interface NavChild {
  label: string
  page: string
}

export interface NavItem {
  label: string
  page: string
  children: NavChild[]
}

export interface SiteSettings {
  siteName: string
  siteShort: string
  tagline: string
  logoUrl: string
  topBarEmail: string
  topBarPhone: string
  socials: {
    instagram: string
    tiktok: string
    x: string
    linkedin: string
  }
  nav: NavItem[]
  footerAbout: string
  commitment: string
  copyright: string
  contactEmails: { label: string; email: string }[]
  telephoneNote: string
  websiteNote: string
}

export interface Post {
  id: ID
  title: string
  slug: string
  date: string
  category: string
  excerpt: string
  body: string
  image: string
  published: boolean
}

export interface EventItem {
  id: ID
  title: string
  date: string
  endDate: string
  location: string
  description: string
  image: string
  url: string
}

export type PersonGroup = 'exec' | 'director' | 'deputy' | 'taskforce'

export interface Person {
  id: ID
  name: string
  title: string
  group: PersonGroup
  country: string
  flagUrl: string
  photo: string
  bio: string
  email: string
  featured: boolean
  order: number
}

export interface ContentBundle {
  settings: SiteSettings
  pages: Record<string, unknown>
  posts: Post[]
  events: EventItem[]
  people: Person[]
}

export interface DraftDoc extends ContentBundle {
  updatedAt: string
}

export interface PublishedDoc extends DraftDoc {
  version: number
  publishedAt: string
}

export interface MediaItem {
  id: ID
  filename: string
  url: string
  mime: string
  size: number
  alt: string
  createdAt: string
}

export interface Submission {
  id: ID
  type: 'membership' | 'contact' | 'subscribe'
  data: Record<string, string>
  read: boolean
  createdAt: string
}

export interface User {
  id: ID
  email: string
  name: string
  role: 'admin' | 'editor'
  createdAt: string
}

// ── Page content shapes (used by the website) ───────────────────────────────

export interface HeroSection {
  title: string
  subtitle: string
  image: string
}

export interface HomeContent {
  hero: {
    titleTop: string
    title: string
    subtitle: string
    images: string[]
    primaryLabel: string
    primaryPage: string
    secondaryLabel: string
    secondaryPage: string
  }
  welcome: {
    badge: string
    heading: string
    paragraphs: string[]
    photo: string
    name: string
    role: string
    org: string
    credentials: string
  }
  stats: { items: { value: string; label: string }[] }
  aboutPreview: { badge: string; heading: string; text: string; image: string; linkLabel: string }
  workPreview: { badge: string; heading: string; intro: string; linkLabel: string }
  newsPreview: { badge: string; heading: string; intro: string; linkLabel: string; count: number }
  cta: { heading: string; text: string; buttonLabel: string; image: string }
}

export interface AboutContent {
  hero: HeroSection
  whoWeAre: { heading: string; paragraphs: string[] }
  background: { heading: string; paragraphs: string[] }
  visionMission: { visionHeading: string; visionText: string; missionHeading: string; missionText: string }
  objectives: { heading: string; items: string[] }
  values: { heading: string; intro: string; items: { title: string; text: string }[] }
}

export interface WhatWeDoContent {
  hero: HeroSection
  intro: { heading: string; paragraphs: string[] }
  areas: { title: string; text: string; image: string }[]
}

export interface EventsContent {
  gallery?: { photos: string[] }
  hero: HeroSection
  ourEvents: { heading: string; intro: string; emptyNote: string }
  activities: { heading: string; paragraphs: string[]; image: string }
  programmes: { heading: string; intro: string; items: { title: string; text: string }[] }
}

export interface ExecContent {
  hero: HeroSection
  intro: { paragraphs: string[] }
  offices: { heading: string; items: string[] }
  note: { paragraphs: string[] }
}

export interface CountryDirectorsContent {
  hero: HeroSection
  intro: { heading: string; paragraphs: string[] }
  directorsNote: { paragraphs: string[] }
  deputiesNote: { paragraphs: string[] }
}

export interface AmbassadorsContent {
  gallery?: { photos: string[] }
  hero: HeroSection
  intro: { paragraphs: string[] }
  responsibilities: { heading: string; items: string[] }
  closing: { paragraphs: string[] }
}

export interface TaskforceContent {
  hero: HeroSection
  intro: { paragraphs: string[] }
  structure: { heading: string; intro: string; items: string[] }
  closing: { paragraphs: string[] }
}

export interface AwardsContent {
  gallery?: { photos: string[] }
  hero: HeroSection
  intro: { paragraphs: string[] }
  categories: { heading: string; items: string[] }
  awardees: { heading: string; note: string }
}

export interface MembershipContent {
  gallery?: { photos: string[] }
  hero: HeroSection
  intro: { paragraphs: string[] }
  involved: { heading: string; items: string[] }
  form: { heading: string; note: string; submitLabel: string }
}

export interface NewsPageContent {
  gallery?: { photos: string[] }
  hero: HeroSection
  intro: { paragraphs: string[] }
}

export interface TextPageContent {
  hero: HeroSection
  intro: { paragraphs: string[] }
}

export interface ContactContent {
  hero: HeroSection
  intro: { heading: string; paragraphs: string[] }
  connect: { heading: string; note: string }
}

// ── Form submissions coming from the public site ────────────────────────────

export type FormType = 'membership' | 'contact' | 'subscribe'

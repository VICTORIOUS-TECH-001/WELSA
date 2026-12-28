// Schema that drives the Admin Studio editors. Every word and image on the
// public website maps to a field here, the admin renders editors from these
// definitions, so everything stays in sync automatically.

import { PAGES } from './pages.js'

export type FieldType =
  | 'text'
  | 'textarea'
  | 'md'
  | 'number'
  | 'image'
  | 'page' // select that resolves to a page id
  | 'stringlist' // list of strings
  | 'objectlist' // repeatable group of fields

export interface FieldDef {
  key: string
  label: string
  type: FieldType
  hint?: string
  placeholder?: string
  rows?: number
  itemFields?: FieldDef[] // for objectlist
  itemTitleKey?: string // which item key to show as the card heading
  fixed?: boolean // objectlist: items cannot be added/removed/reordered
  options?: { value: string; label: string }[] // for select-type fields
}

export interface SectionDef {
  key: string // path of the sub-object inside the page content ('' = root, dotted keys allowed)
  label: string
  description?: string
  fields: FieldDef[]
}

export interface PageDef {
  id: string
  title: string
  shortTitle: string
  icon: string
  path: string
  editable: boolean
  sections: SectionDef[]
}

const pageOptions = PAGES.map((p) => ({ value: p.id, label: p.title }))

const heroFields = (imageHint?: string): FieldDef[] => [
  { key: 'title', label: 'Page title', type: 'text' },
  { key: 'subtitle', label: 'Subtitle', type: 'textarea', rows: 3 },
  { key: 'image', label: 'Banner image', type: 'image', hint: imageHint }
]

const heroSection = (imageHint?: string): SectionDef => ({
  key: 'hero',
  label: 'Page header',
  description: 'The banner at the top of the page.',
  fields: heroFields(imageHint)
})

const PAGE_SELECT = {
  label: 'Links to page',
  type: 'page' as FieldType,
  options: pageOptions
}

// ─────────────────────────────────────────────────────────────────────────────

export const PAGE_DEFS: PageDef[] = [
  {
    id: 'home',
    title: 'Home',
    shortTitle: 'Home',
    icon: 'home',
    path: '/',
    editable: true,
    sections: [
      {
        key: 'hero',
        label: 'Hero banner',
        description: 'The first thing visitors see, headline, intro and rotating photos.',
        fields: [
          { key: 'titleTop', label: 'Small line above title', type: 'text' },
          { key: 'title', label: 'Main title', type: 'text' },
          { key: 'subtitle', label: 'Intro sentence', type: 'textarea', rows: 3 },
          { key: 'images', label: 'Rotating images', type: 'stringlist', hint: 'Shown one after another in the hero.' },
          { key: 'primaryLabel', label: 'Primary button label', type: 'text' },
          { ...PAGE_SELECT, key: 'primaryPage', label: 'Primary button links to' },
          { key: 'secondaryLabel', label: 'Secondary button label', type: 'text' },
          { ...PAGE_SELECT, key: 'secondaryPage', label: 'Secondary button links to' }
        ]
      },
      {
        key: 'welcome',
        label: 'Welcome address',
        description: "The International Chairperson's welcome message.",
        fields: [
          { key: 'badge', label: 'Small label', type: 'text' },
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' },
          { key: 'photo', label: 'Photo of the Chairperson', type: 'image' },
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'role', label: 'Role / title', type: 'text' },
          { key: 'org', label: 'Organisation line', type: 'text' },
          { key: 'credentials', label: 'Credentials line (optional)', type: 'text' }
        ]
      },
      {
        key: 'stats',
        label: 'Key numbers band',
        fields: [
          {
            key: 'items',
            label: 'Numbers',
            type: 'objectlist',
            itemTitleKey: 'value',
            itemFields: [
              { key: 'value', label: 'Number (e.g. 2023)', type: 'text' },
              { key: 'label', label: 'Label', type: 'text' }
            ]
          }
        ]
      },
      {
        key: 'aboutPreview',
        label: 'About preview',
        fields: [
          { key: 'badge', label: 'Small label', type: 'text' },
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'text', label: 'Text', type: 'textarea', rows: 5 },
          { key: 'image', label: 'Image', type: 'image' },
          { key: 'linkLabel', label: 'Link label', type: 'text' }
        ]
      },
      {
        key: 'workPreview',
        label: 'What We Do preview',
        fields: [
          { key: 'badge', label: 'Small label', type: 'text' },
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro text', type: 'textarea', rows: 4 },
          { key: 'linkLabel', label: 'Link label', type: 'text' }
        ]
      },
      {
        key: 'newsPreview',
        label: 'News preview',
        fields: [
          { key: 'badge', label: 'Small label', type: 'text' },
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro text', type: 'textarea', rows: 3 },
          { key: 'linkLabel', label: 'Link label', type: 'text' },
          { key: 'count', label: 'How many posts to show', type: 'number' }
        ]
      },
      {
        key: 'cta',
        label: 'Call-to-action band',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'text', label: 'Text', type: 'textarea', rows: 3 },
          { key: 'buttonLabel', label: 'Button label', type: 'text' },
          { key: 'image', label: 'Background image', type: 'image' }
        ]
      }
    ]
  },
  {
    id: 'about',
    title: 'About Us',
    shortTitle: 'About',
    icon: 'info',
    path: '/about',
    editable: true,
    sections: [
      heroSection('A general photograph of members across participating countries works well here.'),
      {
        key: 'whoWeAre',
        label: 'Who We Are',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }
        ]
      },
      {
        key: 'background',
        label: 'Our Background',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }
        ]
      },
      {
        key: 'visionMission',
        label: 'Vision and Mission',
        fields: [
          { key: 'visionHeading', label: 'Vision heading', type: 'text' },
          { key: 'visionText', label: 'Vision text', type: 'textarea', rows: 4 },
          { key: 'missionHeading', label: 'Mission heading', type: 'text' },
          { key: 'missionText', label: 'Mission text', type: 'textarea', rows: 4 }
        ]
      },
      {
        key: 'objectives',
        label: 'Our Objectives',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'items', label: 'Objectives (numbered automatically)', type: 'stringlist' }
        ]
      },
      {
        key: 'values',
        label: 'Our Core Values',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro line', type: 'text' },
          {
            key: 'items',
            label: 'Values',
            type: 'objectlist',
            itemTitleKey: 'title',
            itemFields: [
              { key: 'title', label: 'Value name', type: 'text' },
              { key: 'text', label: 'Description', type: 'textarea', rows: 2 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'what-we-do',
    title: 'What We Do',
    shortTitle: 'What We Do',
    icon: 'work',
    path: '/what-we-do',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }
        ]
      },
      {
        key: '',
        label: 'Areas of work',
        description: 'Shown as numbered cards (01, 02, 03 …) with an image each.',
        fields: [
          {
            key: 'areas',
            label: 'Areas',
            type: 'objectlist',
            itemTitleKey: 'title',
            itemFields: [
              { key: 'title', label: 'Area name', type: 'text' },
              { key: 'text', label: 'Description', type: 'textarea', rows: 4 },
              { key: 'image', label: 'Image', type: 'image' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'events',
    title: 'Events and Programmes',
    shortTitle: 'Events',
    icon: 'calendar',
    path: '/events',
    editable: true,
    sections: [
      heroSection('Photographs from completed events, flyers and banners work well here.'),
      {
        key: 'ourEvents',
        label: 'Our Events',
        description: 'The events themselves are managed under "Events" in the sidebar.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro text', type: 'textarea', rows: 3 },
          { key: 'emptyNote', label: 'Text shown when there are no events', type: 'textarea', rows: 2 }
        ]
      },
      {
        key: 'activities',
        label: 'Our Activities and Achievements',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' },
          { key: 'image', label: 'Image', type: 'image' }
        ]
      },
      {
        key: 'programmes',
        label: 'Our Programmes',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro text', type: 'textarea', rows: 3 },
          {
            key: 'items',
            label: 'Programmes',
            type: 'objectlist',
            itemTitleKey: 'title',
            itemFields: [
              { key: 'title', label: 'Programme name', type: 'text' },
              { key: 'text', label: 'Description', type: 'textarea', rows: 4 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'executive-committee',
    title: 'International Executive Committee',
    shortTitle: 'Executive Committee',
    icon: 'team',
    path: '/team/executive-committee',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'offices',
        label: 'List of offices',
        description: 'The committee members themselves are managed under "People" in the sidebar.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'items', label: 'Offices', type: 'stringlist' }
        ]
      },
      {
        key: 'note',
        label: 'Closing note',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'country-directors',
    title: 'Country Directors and Deputy Country Directors',
    shortTitle: 'Country Directors',
    icon: 'flag',
    path: '/team/country-directors',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }
        ]
      },
      {
        key: 'directorsNote',
        label: 'Country Directors note',
        description: 'Shown above the Country Directors grid.',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'deputiesNote',
        label: 'Deputy Country Directors note',
        description: 'Shown above the Deputy Country Directors grid.',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'campus-ambassadors',
    title: 'Campus Ambassadors Programme',
    shortTitle: 'Campus Ambassadors',
    icon: 'ambassador',
    path: '/team/campus-ambassadors',
    editable: true,
    sections: [
      heroSection('A group photograph of Campus Ambassadors works well here.'),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'responsibilities',
        label: 'Responsibilities',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'items', label: 'Responsibilities', type: 'stringlist' }
        ]
      },
      {
        key: 'closing',
        label: 'Closing note',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'presidential-taskforce',
    title: 'Presidential Taskforce',
    shortTitle: 'Presidential Taskforce',
    icon: 'taskforce',
    path: '/team/presidential-taskforce',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'structure',
        label: 'Taskforce structure',
        description: 'The taskforce members themselves are managed under "People" in the sidebar.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Intro line', type: 'textarea', rows: 2 },
          { key: 'items', label: 'Offices', type: 'stringlist' }
        ]
      },
      {
        key: 'closing',
        label: 'Closing note',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'awards',
    title: 'Awards and Recognition',
    shortTitle: 'Awards',
    icon: 'award',
    path: '/awards',
    editable: true,
    sections: [
      heroSection('Photographs of award recipients, presentations and ceremonies work well here.'),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'categories',
        label: 'Recognition categories',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'items', label: 'Categories', type: 'stringlist' }
        ]
      },
      {
        key: 'awardees',
        label: 'Awardees',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'note', label: 'Note shown while awardees are pending', type: 'textarea', rows: 3 }
        ]
      }
    ]
  },
  {
    id: 'membership',
    title: 'Membership and Get Involved',
    shortTitle: 'Membership',
    icon: 'members',
    path: '/membership',
    editable: true,
    sections: [
      heroSection('A group photograph of members works well here.'),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      },
      {
        key: 'involved',
        label: 'How to Get Involved',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'items', label: 'Ways to get involved', type: 'stringlist' }
        ]
      },
      {
        key: 'form',
        label: 'Registration form',
        fields: [
          { key: 'heading', label: 'Form heading', type: 'text' },
          { key: 'note', label: 'Note above the form', type: 'textarea', rows: 3 },
          { key: 'submitLabel', label: 'Submit button label', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'news',
    title: 'News and Updates',
    shortTitle: 'News',
    icon: 'news',
    path: '/news',
    editable: true,
    sections: [
      heroSection('Official announcements, campaign graphics and press photos work well here.'),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'resources',
    title: 'Resources',
    shortTitle: 'Resources',
    icon: 'book',
    path: '/resources',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'research-unit',
    title: 'Research Unit',
    shortTitle: 'Research Unit',
    icon: 'book',
    path: '/team/research-unit',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'communications-unit',
    title: 'Communications Unit',
    shortTitle: 'Communications Unit',
    icon: 'megaphone',
    path: '/team/communications-unit',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'subscribe',
    title: 'Subscribe',
    shortTitle: 'Subscribe',
    icon: 'send',
    path: '/subscribe',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [{ key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }]
      }
    ]
  },
  {
    id: 'contact',
    title: 'Contact Us',
    shortTitle: 'Contact',
    icon: 'contact',
    path: '/contact',
    editable: true,
    sections: [
      heroSection(),
      {
        key: 'intro',
        label: 'Introduction',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'stringlist' }
        ]
      },
      {
        key: 'connect',
        label: 'Stay connected',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'note', label: 'Note', type: 'textarea', rows: 3 }
        ]
      }
    ]
  }
]

export const PAGE_DEF_MAP: Record<string, PageDef> = Object.fromEntries(PAGE_DEFS.map((p) => [p.id, p]))

// ── Site settings editor schema ─────────────────────────────────────────────

export const SETTINGS_SECTIONS: SectionDef[] = [
  {
    key: '',
    label: 'General',
    fields: [
      { key: 'siteName', label: 'Full site name', type: 'text' },
      { key: 'siteShort', label: 'Short name (used in menus)', type: 'text' },
      { key: 'tagline', label: 'Tagline / motto', type: 'text' },
      { key: 'logoUrl', label: 'Logo', type: 'image' },
      { key: 'topBarEmail', label: 'Email shown in the top bar', type: 'text' },
      { key: 'topBarPhone', label: 'Phone shown in the top bar (optional)', type: 'text' }
    ]
  },
  {
    key: '',
    label: 'Navigation menu',
    description: 'The main menu at the top of the website. Items with children become dropdowns.',
    fields: [
      {
        key: 'nav',
        label: 'Menu items',
        type: 'objectlist',
        itemTitleKey: 'label',
        itemFields: [
          { key: 'label', label: 'Label', type: 'text' },
          { ...PAGE_SELECT, key: 'page', label: 'Links to page' },
          {
            key: 'children',
            label: 'Dropdown items',
            type: 'objectlist',
            itemTitleKey: 'label',
            itemFields: [
              { key: 'label', label: 'Label', type: 'text' },
              { ...PAGE_SELECT, key: 'page', label: 'Links to page' }
            ]
          }
        ]
      }
    ]
  },
  {
    key: '',
    label: 'Contact information',
    fields: [
      {
        key: 'contactEmails',
        label: 'Email addresses',
        type: 'objectlist',
        itemTitleKey: 'label',
        itemFields: [
          { key: 'label', label: 'Label (e.g. Official Email)', type: 'text' },
          { key: 'email', label: 'Email address', type: 'text' }
        ]
      },
      { key: 'telephoneNote', label: 'Telephone note', type: 'text', hint: 'Shown on the contact page, e.g. "Telephone: to be inserted".' },
      { key: 'websiteNote', label: 'Website note', type: 'text' }
    ]
  },
  {
    key: 'socials',
    label: 'Social media',
    fields: [
      { key: 'instagram', label: 'Instagram profile URL', type: 'text', placeholder: 'https://instagram.com/…' },
      { key: 'tiktok', label: 'TikTok profile URL', type: 'text', placeholder: 'https://tiktok.com/@…' },
      { key: 'x', label: 'X (Twitter) profile URL', type: 'text', placeholder: 'https://x.com/…' },
      { key: 'linkedin', label: 'LinkedIn profile URL', type: 'text', placeholder: 'https://linkedin.com/…' }
    ]
  },
  {
    key: '',
    label: 'Footer',
    fields: [
      { key: 'footerAbout', label: 'Footer about text', type: 'textarea', rows: 4 },
      { key: 'commitment', label: 'Commitment line', type: 'textarea', rows: 3 },
      { key: 'copyright', label: 'Copyright line', type: 'text', hint: 'Use {year} for the current year.' }
    ]
  }
]

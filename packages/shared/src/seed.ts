// Default content seeded into the database on first boot. All wording is the
// official WALSA Female Forum copy; every word and image is editable (and
// replaceable) in the Admin Studio afterwards.

import type { ContentBundle, DraftDoc, EventItem, Person, Post } from './types.js'

const FLAG = (code: string) => `https://flagcdn.com/w80/${code}.png`

const IMG = {
  hero1: '/media/seed/hero-1.jpg',
  hero2: '/media/seed/hero-2.jpg',
  about: '/media/seed/about.jpg',
  advocacy: '/media/seed/wwd-advocacy.jpg',
  capacity: '/media/seed/wwd-capacity.jpg',
  mentorship: '/media/seed/wwd-mentorship.jpg',
  campaign: '/media/seed/wwd-campaign.jpg',
  events: '/media/seed/wwd-events.jpg',
  partnership: '/media/seed/wwd-partnership.jpg',
  cta: '/media/seed/cta.jpg'
}

export const SEED_SETTINGS = {
  siteName: "West Africa Law Students' Association (WALSA) Female Forum",
  siteShort: 'WALSA Female Forum',
  tagline: 'Together, We Lead. Together, We Advocate. Together, We Excel.',
  logoUrl: '/logo.svg',
  topBarEmail: 'walsafemaleforumintl@gmail.com',
  topBarPhone: '',
  socials: {
    instagram: 'https://www.instagram.com/walsa_female_forum_intl',
    tiktok: 'https://www.tiktok.com/@WalsaFemaleForumi',
    x: 'https://x.com/WALSAFFintl',
    linkedin: 'https://www.linkedin.com/company/walsa-female-forum-intl'
  },
  nav: [
    { label: 'Home', page: 'home', children: [] },
    { label: 'News', page: 'news', children: [] },
    { label: 'Events', page: 'events', children: [] },
    {
      label: 'About Us',
      page: 'about',
      children: [
        { label: 'About Us', page: 'about' },
        { label: 'What We Do', page: 'what-we-do' },
        { label: 'Awards and Recognition', page: 'awards' },
        { label: 'Resources', page: 'resources' },
        { label: 'Contact Us', page: 'contact' }
      ]
    },
    {
      label: 'Team',
      page: 'executive-committee',
      children: [
        { label: 'Executive Committee', page: 'executive-committee' },
        { label: 'Country Representatives', page: 'country-directors' },
        { label: 'Research Unit', page: 'research-unit' },
        { label: 'Communications Unit', page: 'communications-unit' },
        { label: 'Campus Ambassadors', page: 'campus-ambassadors' },
        { label: 'Presidential Taskforce', page: 'presidential-taskforce' }
      ]
    },
    { label: 'Members', page: 'membership', children: [] },
    { label: 'Subscribe', page: 'subscribe', children: [] }
  ],
  footerAbout:
    'The West Africa Law Students\' Association (WALSA) Female Forum is a regional platform dedicated to promoting the interests, participation, leadership and professional development of female law students across West Africa.',
  commitment:
    'The WALSA Female Forum remains committed to building a generation of women who are knowledgeable, confident, professionally competent and prepared to contribute meaningfully to the legal profession and society.',
  copyright: '© {year} West Africa Law Students\' Association (WALSA) Female Forum. All rights reserved.',
  contactEmails: [
    { label: 'Official Email', email: 'walsafemaleforumintl@gmail.com' },
    { label: 'Chairperson', email: 'intlchairpersonwalsaff@gmail.com' }
  ],
  telephoneNote: 'Telephone: to be inserted',
  websiteNote: 'Official website address to be inserted.'
}

export const SEED_PAGES: Record<string, unknown> = {
  home: {
    hero: {
      titleTop: "West Africa Law Students' Association (WALSA)",
      title: 'Female Forum',
      subtitle:
        "A regional platform dedicated to advancing women's leadership, advocacy, collaboration and empowerment within the legal profession across West Africa.",
      images: [IMG.hero1, IMG.hero2, IMG.events],
      primaryLabel: 'Explore the Forum',
      primaryPage: 'about',
      secondaryLabel: 'Become a Member',
      secondaryPage: 'membership'
    },
    welcome: {
      badge: 'Welcome Address',
      heading: "Welcome to the official website of the WALSA Female Forum",
      paragraphs: [
        "It is with great pleasure and enthusiasm that I welcome you to the official website of the West Africa Law Students' Association (WALSA) Female Forum, a regional platform dedicated to advancing women's leadership, advocacy, collaboration and empowerment within the legal profession across West Africa.",
        "The WALSA Female Forum remains committed to promoting women's participation in the legal profession, nurturing the next generation of female legal leaders and creating opportunities for meaningful engagement, professional development and regional collaboration among female law students across West African countries.",
        "Through leadership, legal research, policy advocacy, mentorship and impactful programmes, we aspire to build a strong network of empowered women who are equipped to contribute meaningfully to the development of the legal profession and the advancement of justice, equality and women's rights across the region.",
        "We are delighted to have you as part of this growing community. We invite you to explore our initiatives, programmes, partnerships and engagements as we continue to inspire leadership, strengthen solidarity and create lasting impact.",
        'Together, let us be a voice for change, a force for empowerment and a foundation for the next generation of women leaders in law across West Africa.'
      ],
      photo: '',
      name: 'Nwafor Ezichi Precious',
      role: 'International Chairperson',
      org: "West Africa Law Students' Association Female Forum",
      credentials: ''
    },
    stats: {
      items: [
        { value: '2023', label: 'Year Established' },
        { value: '4', label: 'Participating Countries' },
        { value: '5', label: 'Programmes' },
        { value: '8', label: 'Objectives' }
      ]
    },
    aboutPreview: {
      badge: 'About the Forum',
      heading: 'Who We Are',
      text: 'The West Africa Law Students\' Association Female Forum is a regional platform dedicated to promoting the interests, participation, leadership and professional development of female law students across West Africa. The Forum provides a supportive and inclusive environment where female law students can collaborate, share experiences, develop professional competencies and participate in initiatives addressing legal, social and institutional challenges.',
      image: IMG.about,
      linkLabel: 'Learn More About Us'
    },
    workPreview: {
      badge: 'What We Do',
      heading: 'What We Do',
      intro: 'The WALSA Female Forum translates its mission and objectives into practical activities through the following areas:',
      linkLabel: 'See Our Areas of Work'
    },
    newsPreview: {
      badge: 'News and Updates',
      heading: 'News and Updates',
      intro: 'Official announcements and updates from the Forum.',
      linkLabel: 'All News and Updates',
      count: 3
    },
    cta: {
      heading: 'Join the WALSA Female Forum',
      text: 'The WALSA Female Forum welcomes eligible female law students who share its commitment to leadership, advocacy, unity, equality and excellence.',
      buttonLabel: 'Get Involved',
      image: IMG.cta
    }
  },

  about: {
    hero: {
      title: 'About Us',
      subtitle:
        'Who we are, our background, our vision, mission, objectives and the core values that guide the Forum.',
      image: IMG.about
    },
    whoWeAre: {
      heading: 'Who We Are',
      paragraphs: [
        "The West Africa Law Students' Association Female Forum is a regional platform dedicated to promoting the interests, participation, leadership and professional development of female law students across West Africa.",
        'The Forum provides a supportive and inclusive environment where female law students can collaborate, share experiences, develop professional competencies and participate in initiatives addressing legal, social and institutional challenges.'
      ]
    },
    background: {
      heading: 'Our Background',
      paragraphs: [
        "The WALSA Female Forum was established in early 2023 and operates within the broader framework of the West Africa Law Students' Association, with a specific focus on strengthening the participation, representation and advancement of female law students.",
        'Through its programmes, structures and regional engagements, the Forum complements the broader objectives of WALSA while creating opportunities that address issues affecting female law students and promote their growth and development.'
      ]
    },
    visionMission: {
      visionHeading: 'Our Vision',
      visionText:
        'To become a leading regional platform that empowers female law students to excel academically, professionally and in leadership while contributing to justice, equality and sustainable development across West Africa.',
      missionHeading: 'Our Mission',
      missionText:
        'To promote female leadership, empowerment, legal education, advocacy, mentorship and regional collaboration through inclusive programmes and strategic initiatives.'
    },
    objectives: {
      heading: 'Our Objectives',
      items: [
        'To promote the participation and representation of female law students in leadership and decision-making.',
        'To empower female law students through capacity-building programmes and professional development.',
        'To encourage mentorship and networking among female law students and legal practitioners.',
        "To promote awareness of women's rights, gender equality and access to justice.",
        'To facilitate collaboration among female law students across West African countries.',
        'To encourage academic excellence, research and innovation.',
        'To create opportunities for female law students to participate in advocacy and community engagement.',
        "To develop partnerships with institutions and organisations committed to women's empowerment and legal development."
      ]
    },
    values: {
      heading: 'Our Core Values',
      intro: 'The values that guide everything we do.',
      items: [
        { title: 'Integrity', text: 'Upholding honesty, transparency and ethical leadership.' },
        { title: 'Unity', text: 'Promoting solidarity and cooperation among female law students.' },
        { title: 'Equality', text: 'Encouraging equal opportunities and participation.' },
        { title: 'Leadership', text: 'Developing responsible and transformative leaders.' },
        { title: 'Excellence', text: 'Promoting high academic and professional standards.' },
        { title: 'Accountability', text: 'Ensuring responsibility in leadership and service.' },
        { title: 'Inclusiveness', text: 'Creating opportunities for diverse voices and perspectives.' }
      ]
    }
  },

  'what-we-do': {
    hero: {
      title: 'What We Do',
      subtitle: 'Turning our mission and objectives into practical activities across six areas of work.',
      image: IMG.capacity
    },
    intro: {
      heading: 'Our Areas of Work',
      paragraphs: ['The WALSA Female Forum translates its mission and objectives into practical activities through the following areas:']
    },
    areas: [
      {
        title: 'Advocacy',
        text: "We promote awareness of women's rights, gender equality, human rights and access to justice through student-led advocacy initiatives, public discussions and awareness campaigns.",
        image: IMG.advocacy
      },
      {
        title: 'Capacity Building',
        text: 'We organise workshops, seminars, training sessions and professional development programmes to strengthen legal research, legal writing, public speaking, leadership and advocacy skills.',
        image: IMG.capacity
      },
      {
        title: 'Mentorship and Networking',
        text: 'We facilitate connections between female law students, legal practitioners, academics, alumni and other professionals to encourage knowledge-sharing, career guidance and professional growth.',
        image: IMG.mentorship
      },
      {
        title: 'Campaigns',
        text: 'We undertake awareness campaigns addressing issues affecting women, girls and society, encouraging informed participation and constructive engagement.',
        image: IMG.campaign
      },
      {
        title: 'Events and Programmes',
        text: 'We organise conferences, panel discussions, competitions, leadership programmes and other activities that promote academic, personal and professional development.',
        image: IMG.events
      },
      {
        title: 'Partnerships and Collaboration',
        text: 'We establish relationships with law faculties, professional organisations, civil society institutions and other stakeholders to advance our shared objectives and strengthen regional cooperation.',
        image: IMG.partnership
      }
    ]
  },

  events: {
    gallery: { photos: [IMG.events, IMG.capacity, IMG.campaign, IMG.hero1] },
    hero: {
      title: 'Events and Programmes',
      subtitle:
        'The WALSA Female Forum implements programmes and initiatives aimed at strengthening female leadership, legal education, professional development and regional collaboration.',
      image: IMG.events
    },
    ourEvents: {
      heading: 'Our Events',
      intro: '',
      emptyNote:
        'Upcoming events will be announced here. Please check back soon, or follow our official social media platforms for updates.'
    },
    activities: {
      heading: 'Our Activities and Achievements',
      paragraphs: [
        'Since its establishment, the WALSA Female Forum has undertaken several administrative, organisational, advocacy and engagement activities to strengthen its regional presence and institutional structure.'
      ],
      image: IMG.about
    },
    programmes: {
      heading: 'Our Programmes',
      intro:
        'The WALSA Female Forum implements programmes and initiatives aimed at strengthening female leadership, legal education, professional development and regional collaboration.',
      items: [
        {
          title: "Regional Female Law Students' Conference",
          text: "A regional gathering that brings female law students together to discuss female leadership, legal education, gender equality and the future of the legal profession."
        },
        {
          title: 'Women in Law Leadership Programme',
          text: 'A leadership development initiative designed to prepare female law students for leadership positions within academic institutions, professional organisations and society.'
        },
        {
          title: 'Legal Research and Advocacy Workshop',
          text: "A capacity-building programme focused on developing participants' skills in legal research, legal writing, advocacy and public speaking."
        },
        {
          title: 'Mentorship and Career Development Programme',
          text: 'An initiative that connects female law students with experienced female legal practitioners, judges, academics and other professionals for mentorship, guidance and career development.'
        },
        {
          title: 'Gender Equality and Access to Justice Campaign',
          text: "An advocacy initiative that promotes awareness of women's rights, equality before the law and access to justice."
        }
      ]
    }
  },

  'executive-committee': {
    hero: {
      title: 'International Executive Committee',
      subtitle: 'Meet Our Leadership',
      image: IMG.mentorship
    },
    intro: {
      paragraphs: [
        'The International Executive Committee provides leadership, strategic direction, supervision and coordination for the activities of the WALSA Female Forum.'
      ]
    },
    offices: {
      heading: 'The Committee consists of the following offices:',
      items: [
        'International Chairperson',
        'Deputy International Chairperson',
        'Secretary General',
        'Deputy Secretary General',
        'Head of Communications and Protocol',
        'Deputy Head of Communications and Protocol',
        'Head of Projects and Programmes',
        'Head of Partnerships and Strategies',
        'Financial Secretary',
        'Auditor General',
        'Other approved departmental officers'
      ]
    },
    note: {
      paragraphs: [
        'Through their respective responsibilities, members of the Executive Committee work together to advance the objectives of the Forum, coordinate regional activities and ensure effective administration and accountability.'
      ]
    }
  },

  'country-directors': {
    hero: {
      title: 'Country Directors and Deputy Country Directors',
      subtitle: 'Our Country Leadership',
      image: IMG.hero1
    },
    intro: {
      heading: 'Our Country Leadership',
      paragraphs: [
        'The WALSA Female Forum maintains country-level leadership structures to strengthen its presence, coordination and engagement across participating West African countries.',
        'Country Directors oversee the activities of the Forum within their respective countries, coordinate country representatives, promote membership participation and facilitate the implementation of regional programmes at the national level.',
        'Deputy Country Directors support the Country Directors in carrying out these responsibilities and ensure effective coordination and continuity of activities.'
      ]
    },
    directorsNote: {
      paragraphs: ["Meet the Country Directors leading the Forum's work across Ghana, Nigeria, Sierra Leone and The Gambia."]
    },
    deputiesNote: {
      paragraphs: [
        "Deputy Country Directors support the Country Directors and ensure effective coordination and continuity of the Forum's activities in each country."
      ]
    }
  },

  'campus-ambassadors': {
    gallery: { photos: [IMG.mentorship] },
    hero: {
      title: 'Campus Ambassadors Programme',
      subtitle:
        "Strengthening the presence, visibility and participation of the Forum across participating law faculties and institutions in West Africa.",
      image: IMG.hero2
    },
    intro: {
      paragraphs: [
        'The WALSA Female Forum Campus Ambassadors Programme seeks to strengthen the presence, visibility and participation of the Forum across participating law faculties and institutions in West Africa.',
        "Campus Ambassadors serve as representatives of the Forum within their respective institutions, helping to connect female law students with the Forum's activities, opportunities and initiatives."
      ]
    },
    responsibilities: {
      heading: 'Responsibilities of Campus Ambassadors',
      items: [
        'Promoting the activities and objectives of the Forum.',
        'Encouraging female law students to participate in programmes and initiatives.',
        'Sharing official announcements, opportunities and updates.',
        'Identifying issues affecting female law students within their institutions.',
        "Facilitating communication between the Forum and their respective institutions.",
        'Supporting the implementation of approved programmes and activities.',
        'Encouraging membership growth and active participation.'
      ]
    },
    closing: {
      paragraphs: [
        'The programme strengthens grassroots engagement and ensures that the Forum maintains an active presence within participating institutions across the region.'
      ]
    }
  },

  'presidential-taskforce': {
    hero: {
      title: 'Presidential Taskforce',
      subtitle:
        'Support for specific assignments, projects and strategic initiatives undertaken under the leadership of the International Chairperson.',
      image: IMG.capacity
    },
    intro: {
      paragraphs: [
        'The Presidential Taskforce provides support for specific assignments, projects and strategic initiatives undertaken under the leadership of the International Chairperson.',
        'The Taskforce assists with research, programme implementation, institutional coordination, policy development and special projects, depending on the assignments and responsibilities delegated to it.',
        'Its activities are geared towards promoting efficiency, accountability, effective coordination and the successful implementation of the Forum\'s objectives.'
      ]
    },
    structure: {
      heading: 'Presidential Taskforce Structure',
      intro: 'The Presidential Taskforce operates under the leadership of the International Chairperson and comprises the following offices:',
      items: [
        'Chief of Staff',
        'Executive Assistant to the International Chairperson',
        'Liaison Officer'
      ]
    },
    closing: {
      paragraphs: [
        'These offices provide administrative, executive and coordination support to the International Chairperson, facilitating effective communication, the coordination of assignments and the implementation of strategic initiatives of the Forum.'
      ]
    }
  },

  awards: {
    gallery: { photos: [IMG.cta, IMG.hero2] },
    hero: {
      title: 'Awards and Recognition',
      subtitle: 'Celebrating Excellence and Leadership',
      image: IMG.cta
    },
    intro: {
      paragraphs: [
        'The WALSA Female Forum recognises the importance of celebrating outstanding contributions to legal education, leadership, advocacy and community service.',
        'Through its awards and recognition initiatives, the Forum celebrates individuals whose commitment, dedication and contributions reflect its values and objectives.'
      ]
    },
    categories: {
      heading: 'Recognition categories include:',
      items: [
        'Outstanding Female Law Student',
        'Excellence in Legal Research and Writing',
        'Outstanding Leadership and Service',
        'Excellence in Advocacy',
        'Outstanding Campus Ambassador',
        "Outstanding Contribution to Women's Empowerment"
      ]
    },
    awardees: {
      heading: 'Awardees',
      note: 'Awardees will be announced here. The awards and recognition process is guided by transparent selection criteria, fairness and accountability.'
    }
  },

  membership: {
    gallery: { photos: [IMG.hero1, IMG.mentorship] },
    hero: {
      title: 'Membership and Get Involved',
      subtitle: 'Join a growing community of female law students across West Africa.',
      image: IMG.hero1
    },
    intro: {
      paragraphs: [
        "The WALSA Female Forum welcomes eligible female law students who share its commitment to leadership, advocacy, unity, equality and excellence.",
        'Membership provides opportunities for collaboration, professional development, networking, mentorship, leadership and participation in regional initiatives.',
        "Members are encouraged to participate actively in the Forum's activities, contribute ideas, volunteer for programmes and support initiatives that advance its objectives."
      ]
    },
    involved: {
      heading: 'How to Get Involved',
      items: [
        'Register officially as a member of the Forum.',
        'Participate in events and programmes.',
        'Volunteer for advocacy campaigns.',
        'Apply for available leadership opportunities.',
        'Participate in mentorship and career development programmes.',
        'Support regional initiatives and partnerships.',
        "Engage with the Forum's activities within your institution and country."
      ]
    },
    form: {
      heading: 'Become a Member',
      note: 'Fill in the form below to register as a member of the Forum.',
      submitLabel: 'Submit Registration'
    }
  },

  news: {
    gallery: { photos: [IMG.partnership, IMG.campaign] },
    hero: {
      title: 'News and Updates',
      subtitle:
        'Latest updates, announcements, press releases and activity reports from the Forum.',
      image: IMG.advocacy
    },
    intro: {
      paragraphs: [
        'Stay informed with announcements, opportunities, campaigns and activity reports from across the region.'
      ]
    }
  },

  resources: {
    hero: {
      title: 'Resources',
      subtitle: 'For members and the public',
      image: IMG.capacity
    },
    intro: {
      paragraphs: [
        'Documents, toolkits, reports and other materials for members and the public.',
        'Files are added here as they are published. Titles and descriptions are to be inserted.'
      ]
    }
  },
  'research-unit': {
    hero: {
      title: 'Research Unit',
      subtitle: 'Research on the issues facing female law students',
      image: IMG.advocacy
    },
    intro: {
      paragraphs: [
        'The team focused on research and reports on student issues.',
        'Names, photos and further details are to be inserted.'
      ]
    }
  },
  'communications-unit': {
    hero: {
      title: 'Communications Unit',
      subtitle: 'Media, public relations and online presence',
      image: IMG.campaign
    },
    intro: {
      paragraphs: [
        'The team handling media, public relations, and online presence.',
        'Names, photos and further details are to be inserted.'
      ]
    }
  },
  subscribe: {
    hero: {
      title: 'Subscribe',
      subtitle: 'Stay connected with the Forum',
      image: IMG.hero2
    },
    intro: {
      paragraphs: [
        'Subscribe to receive announcements, opportunities and campaign updates.'
      ]
    }
  },
  contact: {
    hero: {
      title: 'Contact Us',
      subtitle: 'Connect With WALSA Female Forum',
      image: IMG.partnership
    },
    intro: {
      heading: 'Connect With WALSA Female Forum',
      paragraphs: [
        'We welcome enquiries, partnerships, collaborations and contributions from individuals and institutions interested in advancing the objectives of the WALSA Female Forum.',
        'Whether you are a female law student, legal practitioner, academic institution, civil society organisation or potential partner, we welcome the opportunity to connect with you.'
      ]
    },
    connect: {
      heading: 'Stay Connected',
      note: 'Stay connected with the WALSA Female Forum through our official social media platforms for updates, announcements, opportunities, campaigns and activities.'
    }
  }
}

// Your wording marks News and Events as "to be inserted", so the site starts
// empty and the Admin Studio adds the real items.
export const SEED_POSTS: Post[] = []

export const SEED_EVENTS: EventItem[] = []

export const SEED_PEOPLE: Person[] = [
  // International Executive Committee
  {
    id: 'person-intl-chairperson',
    name: 'Nwafor Ezichi Precious',
    title: 'International Chairperson',
    group: 'exec',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: 'intlchairpersonwalsaff@gmail.com',
    featured: true,
    order: 1
  },
  {
    id: 'person-deputy-chairperson',
    name: 'To Be Inserted',
    title: 'Deputy International Chairperson',
    group: 'exec',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: '',
    featured: true,
    order: 2
  },
  {
    id: 'person-secretary-general',
    name: 'To Be Inserted',
    title: 'Secretary General',
    group: 'exec',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: '',
    featured: true,
    order: 3
  },
  // Country Directors
  {
    id: 'person-cd-ghana',
    name: 'Stephanie Awutey Elorm',
    title: 'Country Director, Ghana',
    group: 'director',
    country: 'Ghana',
    flagUrl: FLAG('gh'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 1
  },
  {
    id: 'person-cd-nigeria',
    name: 'Bashorun Olafunke',
    title: 'Country Director, Nigeria',
    group: 'director',
    country: 'Nigeria',
    flagUrl: FLAG('ng'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 2
  },
  {
    id: 'person-cd-sierra-leone',
    name: 'Emma Mariatu Kargbo',
    title: 'Country Director, Sierra Leone',
    group: 'director',
    country: 'Sierra Leone',
    flagUrl: FLAG('sl'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 3
  },
  {
    id: 'person-cd-gambia',
    name: 'Maimuna Kolley',
    title: 'Country Director, The Gambia',
    group: 'director',
    country: 'The Gambia',
    flagUrl: FLAG('gm'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 4
  },
  // Deputy Country Directors
  {
    id: 'person-dcd-nigeria',
    name: 'Ekpo Benita Oluomachukwu',
    title: 'Deputy Country Director, Nigeria',
    group: 'deputy',
    country: 'Nigeria',
    flagUrl: FLAG('ng'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 1
  },
  {
    id: 'person-dcd-ghana',
    name: 'Agyeman Adwoa Opoku',
    title: 'Deputy Country Director, Ghana',
    group: 'deputy',
    country: 'Ghana',
    flagUrl: FLAG('gh'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 2
  },
  {
    id: 'person-dcd-sierra-leone',
    name: 'To Be Inserted',
    title: 'Deputy Country Director, Sierra Leone',
    group: 'deputy',
    country: 'Sierra Leone',
    flagUrl: FLAG('sl'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 3
  },
  {
    id: 'person-dcd-gambia',
    name: 'Ndella Senghore',
    title: 'Deputy Country Director, The Gambia',
    group: 'deputy',
    country: 'The Gambia',
    flagUrl: FLAG('gm'),
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 4
  },
  // Presidential Taskforce
  {
    id: 'person-tf-chief-of-staff',
    name: 'To Be Inserted',
    title: 'Chief of Staff',
    group: 'taskforce',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 1
  },
  {
    id: 'person-tf-exec-assistant',
    name: 'To Be Inserted',
    title: 'Executive Assistant to the International Chairperson',
    group: 'taskforce',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 2
  },
  {
    id: 'person-tf-liaison-officer',
    name: 'To Be Inserted',
    title: 'Liaison Officer to the International Chairperson',
    group: 'taskforce',
    country: '',
    flagUrl: '',
    photo: '',
    bio: '',
    email: '',
    featured: false,
    order: 3
  }
]

export function buildSeedDraft(): DraftDoc {
  return {
    settings: SEED_SETTINGS,
    pages: SEED_PAGES,
    posts: SEED_POSTS,
    events: SEED_EVENTS,
    people: SEED_PEOPLE,
    updatedAt: new Date().toISOString()
  }
}

export function buildSeedBundle(): ContentBundle {
  const d = buildSeedDraft()
  return {
    settings: d.settings,
    pages: d.pages,
    posts: d.posts,
    events: d.events,
    people: d.people
  }
}

export const SEED_MEDIA = [
  { filename: 'hero-1.jpg', alt: 'Members of the WALSA Female Forum on campus' },
  { filename: 'hero-2.jpg', alt: 'Moot court session' },
  { filename: 'about.jpg', alt: 'Members across participating countries' },
  { filename: 'wwd-advocacy.jpg', alt: 'Advocacy and awareness campaign' },
  { filename: 'wwd-capacity.jpg', alt: 'Capacity-building workshop' },
  { filename: 'wwd-mentorship.jpg', alt: 'Mentorship and networking' },
  { filename: 'wwd-campaign.jpg', alt: 'Community engagement campaign' },
  { filename: 'wwd-events.jpg', alt: 'Conference and events' },
  { filename: 'wwd-partnership.jpg', alt: 'Partnerships and collaboration' },
  { filename: 'cta.jpg', alt: 'Celebrating achievement' }
]

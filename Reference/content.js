window.SITE_DATA = {
  meta: {
    title: "Site Title",
    description: "Site Description",
    brand: "Brand or Your Name",
    year: 2026
  },

  defaultTheme: "punk",
  themes: [
    { id: "pookie",        label: "Pookie",       swatch: "#ff6fa5" },
    { id: "punk",          label: "Punk",         swatch: "#e0112b" },
    { id: "cyberpunk",     label: "Cyber",        swatch: "#00f0ff" },
    { id: "minimal",       label: "Minimal",      swatch: "#d9261c" },
    { id: "cybersigilism", label: "Cyber Sigilism", swatch: "#EEE7D5" },
    { id: "terminal",      label: "Terminal",     swatch: "#39ff14" }
  ],

  header: {
    logoLabel: "Brand Logo",
    logo: "", // empty = built-in vector mark. Or a transparent PNG/SVG/WebP path, e.g. "assets/logo.png"
    name: [" Name", ""],
    descriptor: ["Header Role Line 1", ""],
    tagline: ["Header Role Line 2", ""],
    cta: { label: "Header Button Text", href: "mailto:your@email.com" }
  },

  hero: {
    title: "Title",
    scroll: "Description",
    image: "https://i.pinimg.com/736x/a9/ff/12/a9ff129dd66c11881b58a84afad3ea0f.jpg"
  },

  about: {
    kicker: "About Section Small Title",
    heading: "About Section Main Heading",
    body: "About Section Main Paragraph"
  },

  showreel: {
    label: "Video Section Title",
    years: "Video Year Range",
    cta: "Play Button Label",
    poster: "https://i.pinimg.com/736x/9d/85/ec/9d85ecee6e6860fc0cb298287df5478f.jpg",
    video: "https://snowy-boat-5da2.digitaldeviant.workers.dev/",
    missing: "Fallback Text If Video Fails"
  },

  focus: {
    kicker: "Notes Section Small Title",
    paragraphs: [
      "Notes Paragraph 1",
      "Notes Paragraph 2"
    ],
    recognitionsKicker: "Stats List Title",
    recognitions: [
      { label: "Stat 1 Label", value: "Stat 1 Value" },
      { label: "Stat 2 Label", value: "Stat 2 Value" },
      { label: "Stat 3 Label", value: "Stat 3 Value" },
      { label: "Stat 4 Label", value: "Stat 4 Value" }
    ]
  },

  archive: {
    kicker: "Projects Section Small Title",
    seeLive: "External Link Button Text",
    openLabel: "Open Card Button Text",
    backLabel: "Back Button Text",
    intro: "Projects Section Intro Text",
    items: [
      {
        id: "entryone",
        title: "Project 1 Title",
        category: "Project 1 Category",
        award: "Project 1 Tag or Badge",
        year: "2026",
        descriptor: "Project 1 Short Summary",
        layout: "editorial",
        roleLabel: "Project 1 Detail Label",
        role: "Project 1 Detail Value",
        url: "https://open.spotify.com",
        cover: "https://i.pinimg.com/736x/f9/44/f6/f944f6c29c7ddc0097c9f86991ea90da.jpg",
        tone: ["#6b5a43", "#1b1510"],
        gallery: [
          {
            src: "https://i.pinimg.com/736x/5d/92/6c/5d926c7898dbe1a8ec5151f4b7bf23b3.jpg",
            caption: "Project 1 Image 1 Caption",
            date: "2026",
            alt: "Project 1 Image 1 Alt Text",
            size: "wide"
          },
          {
            src: "https://i.pinimg.com/736x/a4/e6/ea/a4e6eada06b94909672b5626062b16a1.jpg",
            caption: "Project 1 Image 2 Caption",
            date: "2026",
            alt: "Project 1 Image 2 Alt Text",
            size: "half"
          },
          {
            src: "https://i.pinimg.com/736x/ca/c6/a7/cac6a71a248bd260d696b0d69f4b7baf.jpg",
            caption: "Project 1 Image 3 Caption",
            date: "2026",
            alt: "Project 1 Image 3 Alt Text",
            size: "half"
          }
        ],
        story: {
          heading: "Project 1 Story Heading",
          paragraphs: [
            "Project 1 Story Paragraph 1",
            "Project 1 Story Paragraph 2"
          ],
          pullQuote: {
            text: "Project 1 Quote Text",
            by: "Project 1 Quote Author"
          },
          timeline: [
            { date: "Step 1 Label", text: "Step 1 Description" },
            { date: "Step 2 Label", text: "Step 2 Description" }
          ],
          facts: [
            { label: "Fact 1 Label", value: "Fact 1 Value" },
            { label: "Fact 2 Label", value: "Fact 2 Value" }
          ]
        },
        music: {
          description: "Project 1 Tracklist Description",
          tracks: [
            "Track 1 Name",
            "Track 2 Name",
            "Track 3 Name"
          ]
        },
        socials: [
          { label: "Link 1 Name", url: "https://open.spotify.com" },
          { label: "Link 2 Name", url: "https://music.youtube.com" }
        ],
        extras: []
      },

      {
        id: "entrytwo",
        title: "Project 2 Title",
        category: "Project 2 Category",
        award: "Project 2 Tag or Badge",
        year: "2026",
        descriptor: "Project 2 Short Summary",
        layout: "scrapbook",
        roleLabel: "Project 2 Detail Label",
        role: "Project 2 Detail Value",
        url: "https://pinterest.com",
        cover: "https://i.pinimg.com/1200x/e0/27/a9/e027a96eece094102e7f34d7a7cc4b4b.jpg",
        tone: ["#7a9a4a", "#2a3319"],
        gallery: [
          {
            src: "https://i.pinimg.com/736x/47/4b/5d/474b5d91e3c3a59227632ce19bf18141.jpg",
            caption: "Project 2 Image 1 Caption",
            date: "2026",
            alt: "Project 2 Image 1 Alt Text",
            size: "wide"
          },
          {
            src: "https://i.pinimg.com/736x/71/29/09/712909f27c31efce9db891cca91dcd78.jpg",
            caption: "Project 2 Image 2 Caption",
            date: "2026",
            alt: "Project 2 Image 2 Alt Text",
            size: "half"
          }
        ],
        story: {
          heading: "Project 2 Story Heading",
          paragraphs: [
            "Project 2 Story Paragraph 1",
            "Project 2 Story Paragraph 2"
          ],
          pullQuote: {
            text: "Project 2 Quote Text",
            by: "Project 2 Quote Author"
          },
          timeline: [
            { date: "Step 1 Label", text: "Step 1 Description" },
            { date: "Step 2 Label", text: "Step 2 Description" }
          ],
          facts: [
            { label: "Fact 1 Label", value: "Fact 1 Value" },
            { label: "Fact 2 Label", value: "Fact 2 Value" }
          ]
        },
        music: {},
        socials: [
          { label: "Link 1 Name", url: "https://pinterest.com" }
        ],
        extras: []
      },

      {
        id: "entrythree",
        title: "Project 3 Title",
        category: "Project 3 Category",
        award: "Project 3 Tag or Badge",
        year: "2025",
        descriptor: "Project 3 Short Summary",
        layout: "archive",
        roleLabel: "Project 3 Detail Label",
        role: "Project 3 Detail Value",
        url: "https://are.na",
        cover: "https://i.pinimg.com/736x/c4/d6/0a/c4d60a138185de65250304444b2f26b3.jpg",
        tone: ["#c2733a", "#2a1408"],
        gallery: [
          {
            src: "https://i.pinimg.com/736x/d0/14/d3/d014d3decf9be8292dfb8b1acc1e2817.jpg",
            caption: "Project 3 Image 1 Caption",
            date: "2025",
            alt: "Project 3 Image 1 Alt Text",
            size: "wide"
          }
        ],
        story: {
          heading: "Project 3 Story Heading",
          paragraphs: [
            "Project 3 Story Paragraph 1",
            "Project 3 Story Paragraph 2"
          ],
          pullQuote: {
            text: "Project 3 Quote Text",
            by: "Project 3 Quote Author"
          },
          timeline: [
            { date: "Step 1 Label", text: "Step 1 Description" },
            { date: "Step 2 Label", text: "Step 2 Description" }
          ],
          facts: [
            { label: "Fact 1 Label", value: "Fact 1 Value" },
            { label: "Fact 2 Label", value: "Fact 2 Value" }
          ]
        },
        music: {},
        socials: [],
        extras: []
      },

      {
        id: "entryfour",
        title: "Project 4 Title",
        category: "Project 4 Category",
        award: "Project 4 Tag or Badge",
        year: "2025",
        descriptor: "Project 4 Short Summary",
        layout: "collage",
        roleLabel: "Project 4 Detail Label",
        role: "Project 4 Detail Value",
        url: "https://letterboxd.com",
        cover: "https://i.pinimg.com/736x/14/e0/c9/14e0c934e2584454256d5e81b5660659.jpg",
        tone: ["#8a8a3d", "#262612"],
        gallery: [
          {
            src: "https://i.pinimg.com/736x/78/2d/47/782d471c1907218349318277e6081c98.jpg",
            caption: "Project 4 Image 1 Caption",
            date: "2025",
            alt: "Project 4 Image 1 Alt Text",
            size: "wide"
          }
        ],
        story: {
          heading: "Project 4 Story Heading",
          paragraphs: [
            "Project 4 Story Paragraph 1",
            "Project 4 Story Paragraph 2"
          ],
          pullQuote: {
            text: "Project 4 Quote Text",
            by: "Project 4 Quote Author"
          },
          timeline: [
            { date: "Step 1 Label", text: "Step 1 Description" },
            { date: "Step 2 Label", text: "Step 2 Description" }
          ],
          facts: [
            { label: "Fact 1 Label", value: "Fact 1 Value" },
            { label: "Fact 2 Label", value: "Fact 2 Value" }
          ]
        },
        music: {},
        socials: [
          { label: "Link 1 Name", url: "https://letterboxd.com" }
        ],
        extras: []
      },

      {
        id: "entryfive",
        title: "Project 5 Title",
        category: "Project 5 Category",
        award: "Project 5 Tag or Badge",
        year: "2026",
        descriptor: "Project 5 Short Summary",
        layout: "minimal",
        roleLabel: "Project 5 Detail Label",
        role: "Project 5 Detail Value",
        url: "https://example.com",
        cover: "https://i.pinimg.com/736x/dd/7d/16/dd7d164fac70b02658d3763d60728b58.jpg",
        tone: ["#9fd0e8", "#0b1a26"],
        gallery: [
          {
            src: "https://i.pinimg.com/736x/5d/92/6c/5d926c7898dbe1a8ec5151f4b7bf23b3.jpg",
            caption: "Project 5 Image 1 Caption",
            date: "2026",
            alt: "Project 5 Image 1 Alt Text",
            size: "wide"
          }
        ],
        story: {
          heading: "Project 5 Story Heading",
          paragraphs: [
            "Project 5 Story Paragraph 1",
            "Project 5 Story Paragraph 2"
          ],
          pullQuote: {
            text: "Project 5 Quote Text",
            by: "Project 5 Quote Author"
          },
          timeline: [
            { date: "Step 1 Label", text: "Step 1 Description" },
            { date: "Step 2 Label", text: "Step 2 Description" }
          ],
          facts: [
            { label: "Fact 1 Label", value: "Fact 1 Value" },
            { label: "Fact 2 Label", value: "Fact 2 Value" }
          ]
        },
        music: {},
        socials: [],
        extras: []
      }
    ]
  },

  services: {
    kicker: "Services or Categories Title",
    items: [
      { name: "Item 1 Name", text: "Item 1 Description" },
      { name: "Item 2 Name", text: "Item 2 Description" },
      { name: "Item 3 Name", text: "Item 3 Description" },
      { name: "Item 4 Name", text: "Item 4 Description" }
    ]
  },

  contact: {
    kicker: "Contact Section Small Title",
    lead: ["Contact Heading Line 1", "Contact Heading Line 2"],
    emailPrefix: "Email Label",
    email: "your@email.com",
    nav: [
      { label: "Nav Link 1", href: "#hero" },
      { label: "Nav Link 2", href: "#about" },
      { label: "Nav Link 3", href: "#cases" },
      { label: "Nav Link 4", href: "#services" },
      { label: "Nav Link 5", href: "#contact" }
    ],
    socials: [
      { label: "Social 1", href: "https://instagram.com" },
      { label: "Social 2", href: "https://open.spotify.com" },
      { label: "Social 3", href: "https://letterboxd.com" },
      { label: "Social 4", href: "https://pinterest.com" },
      { label: "Social 5", href: "https://neocities.org" }
    ],
    legal: "Footer Copyright Text"
  }
};
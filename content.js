/* =====================================================================
   YOUR ARCHIVE. This is the only file you need to edit to add stories.
   Everything here is sample text: replace it with your own.

   ADD A PHOTO: copy one { ... } block inside "photos", then change it.
     id           unique, no spaces
     title        shown on hover and in the detail view
     label        small line, e.g. a place or series name
     date         any text you like
     image        e.g. "./photos/sea.jpg" (make a "photos" folder next to
                  index.html). Leave "" for a generated placeholder.
     alt          describe the picture for screen readers
     tags         mood / context words
     feelingStory your long reflection. Use backticks ` ` so it can span
                  many lines. A blank line starts a new paragraph.
     music        remove the whole block if a photo has no song
       songTitle, artist, platform
       url        link to the song (must start with http:// or https://)
       youtube    YouTube song: a video id, or any youtube.com/watch?v=, youtu.be, music.youtube.com or /embed/ link.
                  Also read from youtubeUrl, youtubeId, embedUrl and url. On TV it plays inline ("Play YouTube").
                  A YouTube *search* link has no video, so it cannot play: use a real video link.
       spotify    open.spotify.com/track/... link; on TV it plays inline ("Play Spotify"). Search links cannot play.
       embedUrl   optional player, https only. Examples:
                    https://open.spotify.com/embed/track/TRACK_ID
                    https://www.youtube-nocookie.com/embed/VIDEO_ID
       why        why this song fits the photo

   TV / SCREENSAVER ("tv" block below). Only used when the page is opened with
   ?tv=1 (the Android TV app does this) or when tv.enabledByDefault is true.
   Normal browsers are not affected. No code edits are needed for any of it.
   ===================================================================== */
window.ARCHIVE = {
  site: {
    title: "Screen saver mode",            // top of the page
    particleWords: ["Entering", "Screen-saver mode"], // drawn by the intro particles (keep short)
    introLines: [                         // each item is one revealed line
      "Hello chigga,",
      "How are you my son,",
      "Don't forget to eat your food"
    ],
    enterLabel: "Press okay to enter",
    defaultTheme: "anime-desktop"         // anime-desktop | maximalist-kawaii | cyber-y2k | neo-brutalist | pookie
                                          // dark-academia | chrome-liquid | punk-zine | retro-terminal
                                          // sunlit-editorial | midnight-arcade
  },

  tv: {
    enabledByDefault: false,        // true = preview TV mode in a desktop browser without ?tv=1
    autoEnterIntroMs: 7000,         // app AND screensaver: "Enter experience" enters by itself after this many ms without a key (0 = never)
    autoPreviewIdleMs: 10000,       // no remote key for this long (anywhere) starts / resumes the hands-free preview (0 = off)
    autoSwipeIntervalMs: 5000,      // the preview moves to the next photo story this often, looping forever (0 = off)
    ambientDriftX: -0.35,           // screensaver drift speed, px per 60 Hz frame (negative = grid moves left)
    ambientDriftY: 0.12,            // same, vertical (positive = grid moves down)
    autoSpotlightSeconds: 0,        // > 0: screensaver opens a random story for this many seconds, then closes it. 0 = never
    autoPlayMusicInSpotlight: false, // true = also press "Load player" on spotlighted stories (sound!)
    idleResumeSeconds: 45,          // seconds without a remote press before drift / spotlight start again
    showAmbientClock: true,         // small clock + date in the corner (screensaver only)
    showThemeBarInScreensaver: false, // the old bottom theme bar; off keeps the idle screen clean
    allowThemeSwitchingOnTv: true,  // the remote quick menu may change theme (saved on the TV)
    defaultTvTheme: "",             // "" = use site.defaultTheme; otherwise one of the theme names above
    // Optional over-the-air content. "" = never touches the network (the TV shows only what is bundled in the APK).
    // Set it to the client's uploader, e.g. "https://<name>.pages.dev/api/content" (https only).
    // On launch/resume, when on Wi-Fi/Ethernet, the Android app downloads new photos at full resolution into the TV's
    // internal storage, removes photos deleted from the library, and shows them offline.
    // Offline, or never online yet: last good copy, then this file. Keep this on ONE line: the app reads it from here.
    remoteContentUrl: "",
    syncIntervalMinutes: 60         // how often to look for new remote content while the app is running (min 5)
  },

  photos: [
    {
      id: "last-bus",
      title: "The last bus home",
      label: "Night routes",
      date: "March 2025",
      image: "",
      alt: "Placeholder art for the last bus home",
      tags: ["tired", "safe", "rain"],
      feelingStory: `
I almost did not take this one. My phone was at four percent and the window was fogged, and I remember thinking nobody would ever want to see a blurry road. I wanted it anyway.

There were three of us on the bus and nobody was talking. It was the first hour in weeks when nothing was being asked of me. The heater smelled like dust and the driver had the radio low enough that it was only a shape of a song.

When I look at it now I do not see the road. I see the feeling of being carried somewhere by someone else, and being allowed to close my eyes before I got there.`,
      music: {
        songTitle: "Clair de Lune",
        artist: "Claude Debussy",
        platform: "YouTube",
        url: "https://www.youtube.com/results?search_query=debussy+clair+de+lune",
        embedUrl: "",
        why: "It moves like streetlights passing: slow, unhurried, never quite landing."
      }
    },
    {
      id: "kitchen-window",
      title: "Kitchen window, 7am",
      label: "Home",
      date: "June 2025",
      image: "",
      alt: "Placeholder art for the kitchen window",
      tags: ["quiet", "hopeful"],
      feelingStory: `
The kettle had not boiled yet. Light was coming in sideways and making the cheap glasses look expensive.

I had spent the night before certain that something was about to go wrong. Nothing had. This is a picture of the relief that arrives late, when you are just standing in your socks waiting for water.`,
      music: {
        songTitle: "Gymnopédie No. 1",
        artist: "Erik Satie",
        platform: "YouTube",
        url: "https://youtu.be/NPqtL1dtrlA",
        embedUrl: "",
        why: "It leaves room between the notes, like that morning did."
      }
    },
    {
      id: "paper-lanterns",
      title: "Paper lanterns",
      label: "Festival",
      date: "September 2025",
      image: "",
      alt: "Placeholder art for paper lanterns",
      tags: ["loud", "together", "warm"],
      feelingStory: `
Everyone was shouting over everyone else. I lost my friends twice and found them both times by the sound of one particular laugh.

I took the photo to remember the colours, but what I remember is that laugh.`,
      music: {
        songTitle: "Spring (The Four Seasons)",
        artist: "Antonio Vivaldi",
        platform: "Spotify",
        url: "https://open.spotify.com/search/vivaldi%20spring",
        embedUrl: "",
        why: "Busy, bright, and a little bit out of breath."
      }
    },
    {
      id: "empty-pool", title: "The empty pool", label: "Off season", date: "November 2025", image: "",
      alt: "Placeholder art for the empty pool", tags: ["nostalgic", "still"],
      feelingStory: `Summer places look embarrassed in winter. I stood there longer than made sense, trying to hear the noise that used to be in it.`,
      music: { songTitle: "Nocturne Op. 9 No. 2", artist: "Frédéric Chopin", platform: "YouTube", url: "https://youtu.be/CPy7MfZA8Pc", embedUrl: "", why: "It sounds like remembering something kindly." }
    },
    {
      id: "first-snow", title: "First footprints", label: "Winter", date: "January 2026", image: "",
      alt: "Placeholder art for first footprints", tags: ["new", "cold", "brave"],
      feelingStory: `I did not want to be the one to spoil it. Then I did, and walking across it was the best part of the day.`,
      music: { songTitle: "Winter (The Four Seasons)", artist: "Antonio Vivaldi", platform: "Spotify", url: "https://open.spotify.com/track/1k0JAiH11gHL9dc5dfQjQr?si=9dfeab59be0c4ef5", embedUrl: "", why: "Sharp air, quick steps." }
    },
    {
      id: "desk-mess", title: "A good kind of mess", label: "Studio", date: "February 2026", image: "",
      alt: "Placeholder art for a messy desk", tags: ["focused", "happy"],
      feelingStory: `Three mugs, scraps of tape, a drawing that finally worked. Proof that I had been somewhere inside my own head for hours and liked it there.`
    },
    {
      id: "train-platform", title: "Waiting side", label: "Departures", date: "April 2026", image: "",
      alt: "Placeholder art for a train platform", tags: ["goodbye", "tender"],
      feelingStory: `We had already said everything twice. The train was late, and those nine extra minutes were a present neither of us mentioned.`,
      music: { songTitle: "The Swan", artist: "Camille Saint-Saëns", platform: "YouTube", url: "https://www.youtube.com/results?search_query=saint+saens+the+swan", embedUrl: "", why: "A long line that does not want to end." }
    },
    {
      id: "rooftop", title: "Rooftop, no plan", label: "Summer", date: "July 2026", image: "",
      alt: "Placeholder art for a rooftop evening", tags: ["free", "golden"],
      feelingStory: `Nobody had anywhere to be. The sky did something ridiculous and we all pretended not to be moved by it.`,
      music: { songTitle: "Arabesque No. 1", artist: "Claude Debussy", platform: "YouTube", url: "https://www.youtube.com/results?search_query=debussy+arabesque+1", embedUrl: "", why: "Light that keeps rippling." }
    }
  ]
};

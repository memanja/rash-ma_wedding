// Everything on the site comes from this file.
// Leave a value as "" and the site shows "To be announced" (or hides that piece).
// Personal links: add ?to=Name to the address (e.g. index.html?to=Ravi%20Uncle) to greet a guest by name.
window.WEDDING_CONFIG = {
  theme: "light", // "light" is ivory and gold, "dark" is maroon silk. Guests can also switch with the button in the top bar.

  invocation: "ಶ್ರೀ ಗಣೇಶಾಯ ನಮಃ",

  couple: {
    groom: {
      firstName: "Manoj",
      surname: "Shetty",
      kannada: "ಮನೋಜ್ ಶೆಟ್ಟಿ",
      parents: "", // e.g. "Son of Smt. ___ and Sri. ___ Shetty"
    },
    bride: {
      firstName: "Rashmitha",
      surname: "Gowda",
      kannada: "ರಶ್ಮಿತಾ ಗೌಡ",
      parents: "", // e.g. "Daughter of Smt. ___ and Sri. ___ Gowda"
    },
  },

  inviteLine: "Together with their families, request the honour of your presence",

  // The muhurtham, e.g. "2027-02-14T10:30:00+05:30". Setting this turns on the countdown.
  weddingDate: "",
  city: "", // e.g. "Mangaluru, Karnataka"
  hashtag: "#ManojWedsRashmitha",

  // The "two cultures, one love" section. The two circles show the surnames above.
  union: {
    // The big line that lights up word by word as guests scroll.
    quote: "Our surnames tell different stories. Our hearts chose the same ending.",
    kicker: "Two cultures,",
    title: "one love.",
    kannada: "ಎರಡು ಸಂಸ್ಕೃತಿ, ಒಂದು ಪ್ರೀತಿ",
    line: "Two families, two traditions, one celebration.",
  },

  // Add, remove or reorder freely. date is "YYYY-MM-DD", time is free text, mapUrl is a Google Maps link.
  events: [
    {
      name: "Engagement",
      kannada: "ನಿಶ್ಚಿತಾರ್ಥ",
      about: "Where two families give their word.",
      date: "",
      time: "",
      venue: "",
      address: "",
      mapUrl: "",
    },
    {
      name: "Haldi & Mehendi",
      kannada: "ಅರಿಶಿನ · ಮದರಂಗಿ",
      about: "Turmeric, mehendi and music.",
      date: "",
      time: "",
      venue: "",
      address: "",
      mapUrl: "",
    },
    {
      name: "Muhurtham",
      kannada: "ಮುಹೂರ್ತ",
      about: "The wedding ceremony.",
      date: "",
      time: "",
      venue: "",
      address: "",
      mapUrl: "",
    },
    {
      name: "Reception",
      kannada: "ಆರತಕ್ಷತೆ",
      about: "Dinner, blessings and photographs.",
      date: "",
      time: "",
      venue: "",
      address: "",
      mapUrl: "",
    },
  ],

  // Your story, one chapter per entry. "photo" is optional, e.g. "photos/first-trip.jpg".
  story: [
    {
      when: "Chapter one",
      title: "The first hello",
      text: "Write here where and how you first met. (Edit this text in config.js.)",
      photo: "",
    },
    {
      when: "Chapter two",
      title: "Meeting the families",
      text: "The first visit to each other's home town, the food, the families, the mix-ups.",
      photo: "",
    },
    {
      when: "Chapter three",
      title: "The yes",
      text: "The proposal, or the day both families sat down together and agreed.",
      photo: "",
    },
    {
      when: "Next chapter",
      title: "The wedding",
      text: "And now, we would love for you to be part of the next page.",
      photo: "",
    },
  ],

  // Put image files in the photos/ folder, then set src, e.g. "photos/manoj-childhood.jpg".
  // Entries with an empty src show a "Photo coming soon" frame.
  photos: [
    { src: "", caption: "Little Manoj", year: "" },
    { src: "", caption: "Little Rashmitha", year: "" },
    { src: "", caption: "School days", year: "" },
    { src: "", caption: "College days", year: "" },
    { src: "", caption: "Our first photo together", year: "" },
    { src: "", caption: "The engagement", year: "" },
  ],

  // A guessing game for guests. answer is "groom", "bride" or "both". Remove every entry to hide the quiz.
  // The answers below are placeholders: set the real ones.
  quiz: [
    { question: "Who made the first move?", answer: "groom" },
    { question: "Who takes longer to get ready?", answer: "bride" },
    { question: "Who is the better cook?", answer: "groom" },
    { question: "Who says sorry first?", answer: "both" },
    { question: "Who is always late?", answer: "bride" },
  ],

  rsvp: {
    // WhatsApp number with country code, e.g. "919876543210". Empty hides the form.
    whatsappNumber: "",
    note: "", // e.g. "Kindly reply by 1 January 2027"
  },

  // Optional background music, e.g. "music/nadaswaram.mp3". Empty hides the music button.
  music: "",
};

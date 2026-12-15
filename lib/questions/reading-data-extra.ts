// More original passages in the same shape as reading-data.ts. Every quotation
// in `evidence` is copied verbatim from its passage (scripts/test-learning.ts checks this).
import type { ReadingPassage } from "./reading-data";

export const EXTRA_PASSAGES: ReadingPassage[] = [
  {
    id: "tidal-power",
    genre: "science",
    text: "Unlike wind or sunlight, the tides arrive on a schedule that can be predicted decades in advance. Engineers have long found this reliability attractive, and tidal turbines, which resemble underwater windmills, now generate electricity in a handful of coastal channels. Yet the technology has spread slowly. Seawater corrodes metal, storms batter equipment, and installing a turbine on the seabed costs far more than raising one on land. Supporters argue that the predictability of tidal power justifies the expense, since it could steady an electric grid that otherwise depends on fickle weather.",
    mainIdea: {
      correct: "Tidal power is valued for its predictability, but high costs and harsh conditions have slowed its adoption.",
      wrong: [
        "Tidal turbines have replaced wind turbines in most coastal countries.",
        "Seawater is too corrosive for any machine to survive underwater.",
        "The tides are becoming less predictable as the climate changes.",
      ],
    },
    purpose: {
      correct: "to weigh the advantages of tidal power against the obstacles to using it",
      wrong: ["to urge readers to move to coastal towns", "to prove that wind power should be abandoned", "to recount an engineer's personal career"],
    },
    vocab: {
      word: "fickle",
      correctMeaning: "changing unpredictably",
      wrongMeanings: ["extremely powerful", "easy to store", "expensive to repair"],
    },
    inference: {
      question: "Which conclusion about electric grids is best supported by the passage?",
      correct: "Grids that rely heavily on weather-dependent sources can struggle to supply steady power.",
      wrong: ["Grids work best when they avoid renewable energy entirely.", "Grids are powered mainly by tidal turbines today.", "Grids cannot be connected to coastal areas."],
    },
    evidence: {
      claim: "that installing tidal equipment is expensive",
      correctQuote: "installing a turbine on the seabed costs far more than raising one on land",
      wrongQuotes: [
        "the tides arrive on a schedule that can be predicted decades in advance",
        "tidal turbines, which resemble underwater windmills, now generate electricity",
        "Supporters argue that the predictability of tidal power justifies the expense",
      ],
    },
  },
  {
    id: "late-fines",
    genre: "social science",
    text: "When a mid-sized city library stopped charging late fees, its director expected a flood of overdue books. Instead, returns stayed steady, and something unexpected happened: thousands of residents who had avoided the library for years, embarrassed by old debts, came back to borrow again. Staff noted that families in the poorest neighborhoods, who had been the likeliest to carry fines, showed the largest increase in card use. Fines, it turned out, had raised little money while quietly keeping away the very people the library most hoped to serve.",
    mainIdea: {
      correct: "Ending late fees brought back library users without causing a rise in overdue books.",
      wrong: ["Library directors should never trust their staff.", "Overdue books cost libraries more than any other expense.", "Wealthy families use libraries more than poor families do."],
    },
    purpose: {
      correct: "to describe an unexpected result of a change in library policy",
      wrong: ["to advertise a new library building", "to criticize residents who return books late", "to teach readers how to apply for a library card"],
    },
    vocab: { word: "embarrassed", correctMeaning: "uncomfortable and self-conscious", wrongMeanings: ["unaware", "financially rewarded", "physically tired"] },
    inference: {
      question: "What can be inferred about the library's late fees before they were eliminated?",
      correct: "They discouraged some people from using the library at all.",
      wrong: ["They were the library's main source of income.", "They had been requested by the poorest neighborhoods.", "They had prevented every late return."],
    },
    evidence: {
      claim: "that the policy change reached families the library wanted to help",
      correctQuote: "families in the poorest neighborhoods, who had been the likeliest to carry fines, showed the largest increase in card use",
      wrongQuotes: [
        "its director expected a flood of overdue books",
        "returns stayed steady",
        "Fines, it turned out, had raised little money",
      ],
    },
  },
  {
    id: "harbor-lights",
    genre: "literary fiction",
    text: "Every evening at dusk, Odalys climbed the iron stairs of the lighthouse to polish the great lens, though the harbor had switched to automatic beacons years before. Nobody asked her to. She rubbed the glass in slow circles, humming, as the first fishing boats slid home below. Her grandson, watching from the doorway, wanted to tell her the work was pointless. Instead he picked up a second cloth and began on the brass rail, and neither of them mentioned it when the light, which no one needed, swept out across the water, bright and exact.",
    mainIdea: {
      correct: "A woman continues a meaningful routine that is no longer necessary, and her grandson chooses to join her.",
      wrong: ["A lighthouse is being demolished against the town's wishes.", "A grandson convinces his grandmother to retire.", "Fishing boats are in danger because the beacon has failed."],
    },
    purpose: {
      correct: "to show, through a small scene, the quiet value of a habit and of family support",
      wrong: ["to explain how automatic beacons operate", "to argue that lighthouses should be reopened", "to report on harbor safety regulations"],
    },
    vocab: { word: "pointless", correctMeaning: "without purpose or use", wrongMeanings: ["dangerous", "difficult to see", "extremely valuable"] },
    inference: {
      question: "Why does the grandson most likely pick up a second cloth?",
      correct: "He decides that sharing her work matters more than telling her it is unnecessary.",
      wrong: ["He has been ordered to finish the polishing quickly.", "He wants to take over the lighthouse job for pay.", "He is angry that she will not stop."],
    },
    evidence: {
      claim: "that the lighthouse's work is no longer needed",
      correctQuote: "the harbor had switched to automatic beacons years before",
      wrongQuotes: ["She rubbed the glass in slow circles, humming", "Her grandson, watching from the doorway", "bright and exact"],
    },
  },
  {
    id: "urban-bees",
    genre: "science",
    text: "City rooftops have become an unlikely refuge for honeybees. Parks, balcony planters, and even weedy lots offer a long season of blossoms, while cities rarely spray the wide fields of pesticide that surround some farms. Beekeepers in several cities report hives that produce more honey than country hives nearby. But ecologists urge caution. Honeybees are managed livestock, not wild animals, and crowding too many hives onto one block can leave native bees, which have no keeper to feed them, with less food to eat.",
    mainIdea: {
      correct: "Urban honeybee hives can thrive, but adding too many may harm native bees.",
      wrong: ["Native bees are better honey producers than honeybees.", "Cities have banned beekeeping to protect wildlife.", "Farms are the safest place for any bee to live."],
    },
    purpose: {
      correct: "to present both the benefits and the possible drawbacks of keeping bees in cities",
      wrong: ["to teach readers how to build a hive", "to persuade farmers to move to cities", "to prove that honey is healthier than sugar"],
    },
    vocab: { word: "refuge", correctMeaning: "a place offering shelter or safety", wrongMeanings: ["a tool for harvesting", "a seasonal market", "a type of flower"] },
    inference: {
      question: "What can be inferred about native bees from the passage?",
      correct: "They depend on wild food sources that managed hives can use up.",
      wrong: ["They are fed by beekeepers during winter.", "They produce more honey than managed hives.", "They live only on farms."],
    },
    evidence: {
      claim: "that urban conditions can favor honeybees",
      correctQuote: "cities rarely spray the wide fields of pesticide that surround some farms",
      wrongQuotes: ["Honeybees are managed livestock, not wild animals", "But ecologists urge caution", "crowding too many hives onto one block"],
    },
  },
  {
    id: "map-projection",
    genre: "science",
    text: "Every flat map lies a little, because a sphere cannot be flattened without stretching or tearing it. Mapmakers choose which distortion they can live with. The familiar Mercator map keeps directions true, which helped sailors steer straight courses, but it swells regions near the poles until Greenland looks as large as Africa, which is in fact about fourteen times bigger. Other projections preserve area but bend shapes at the edges. No single map is best; the right one depends on what the reader needs to do.",
    mainIdea: {
      correct: "All flat maps distort the globe in some way, so the best projection depends on its purpose.",
      wrong: ["Mercator maps are accurate in every respect.", "Greenland is larger than Africa.", "Sailors no longer need maps to navigate."],
    },
    purpose: {
      correct: "to explain why map projections involve trade-offs",
      wrong: ["to criticize sailors for relying on old maps", "to persuade readers to buy a globe", "to describe the history of Greenland"],
    },
    vocab: { word: "distortion", correctMeaning: "a change that makes something inaccurate or out of shape", wrongMeanings: ["a drawn border", "a method of measurement", "a clear improvement"] },
    inference: {
      question: "Which statement would the author most likely agree with?",
      correct: "A map that is perfect for navigation may be poor for comparing countries' sizes.",
      wrong: ["Only one projection should ever be used in schools.", "Distortion can be completely eliminated from flat maps.", "Mapmakers choose distortions at random."],
    },
    evidence: {
      claim: "that one common map exaggerates the size of some regions",
      correctQuote: "it swells regions near the poles until Greenland looks as large as Africa",
      wrongQuotes: ["Every flat map lies a little", "which helped sailors steer straight courses", "Other projections preserve area but bend shapes at the edges"],
    },
  },
  {
    id: "community-garden",
    genre: "social science",
    text: "The vacant lot on Alder Street was once a place where people dumped tires. Then a neighbor named Mrs. Okafor proposed turning it into a garden, and thirty households each claimed a raised bed. The harvest, mostly tomatoes and greens, was welcome, but residents say the garden's real crop is something else. People who had lived on the block for years without speaking now trade seeds over the fence, and a retired carpenter has taught teenagers to build trellises. Crime reports on the street have dropped, though the city has not yet studied why.",
    mainIdea: {
      correct: "A community garden transformed an abandoned lot and strengthened connections among neighbors.",
      wrong: ["The city has proven that gardens reduce crime.", "Mrs. Okafor plans to sell the lot to developers.", "Tomatoes are the most difficult vegetable to grow."],
    },
    purpose: {
      correct: "to show how a shared project changed a neighborhood",
      wrong: ["to give instructions for growing tomatoes", "to complain about illegal dumping", "to advertise raised garden beds"],
    },
    vocab: { word: "vacant", correctMeaning: "empty and unused", wrongMeanings: ["crowded", "fenced and guarded", "newly purchased"] },
    inference: {
      question: "What does the author suggest about the drop in crime reports?",
      correct: "It may be connected to the garden, but this has not been confirmed.",
      wrong: ["It was caused by teenagers learning carpentry.", "It proves the garden failed.", "It was reported by the city as a certain result of the garden."],
    },
    evidence: {
      claim: "that the garden has helped neighbors interact",
      correctQuote: "People who had lived on the block for years without speaking now trade seeds over the fence",
      wrongQuotes: ["thirty households each claimed a raised bed", "mostly tomatoes and greens", "the city has not yet studied why"],
    },
  },
  {
    id: "pen-pals",
    genre: "humanities",
    text: "Letters have a quality that messages sent in an instant rarely share: they make the writer wait. A person composing a letter knows the reply will take days, so she writes less about the minute and more about what has lasted, her worries, her plans, a meal she cannot forget. The recipient, in turn, reads slowly, because each letter is the only one there is. Historians prize old correspondence for exactly this reason. Its authors were not performing for an audience of thousands; they were speaking, carefully, to one person.",
    mainIdea: {
      correct: "The slowness of letters encourages thoughtful writing, which makes old correspondence valuable to historians.",
      wrong: ["Instant messages are always more honest than letters.", "Historians prefer reading messages to letters.", "Letters are faster than any other form of communication."],
    },
    purpose: {
      correct: "to reflect on what makes letter writing distinctive",
      wrong: ["to teach readers how to mail a package", "to criticize the speed of modern technology", "to advertise a stationery store"],
    },
    vocab: { word: "correspondence", correctMeaning: "letters exchanged between people", wrongMeanings: ["a formal debate", "a type of paper", "a public announcement"] },
    inference: {
      question: "Why does the author say historians value old letters?",
      correct: "The writers addressed one person rather than a large audience, so the letters tend to be candid.",
      wrong: ["The letters were written by famous people only.", "The letters were produced quickly and without thought.", "The letters were meant for publication."],
    },
    evidence: {
      claim: "that waiting changes what people choose to write about",
      correctQuote: "she writes less about the minute and more about what has lasted",
      wrongQuotes: ["Historians prize old correspondence for exactly this reason", "each letter is the only one there is", "they make the writer wait"],
    },
  },
  {
    id: "telescope-mirror",
    genre: "technology",
    text: "The largest modern telescopes do not rely on a single enormous mirror. Casting and polishing one piece of glass wider than eight meters is nearly impossible, and it would sag under its own weight. Instead, engineers assemble dozens of smaller hexagonal segments into a honeycomb. Tiny motors behind each segment, adjusted many times a minute, keep the surface aligned to within a fraction of the width of a human hair. The result behaves like one flawless mirror, collecting far more faint starlight than any single piece of glass could.",
    mainIdea: {
      correct: "Large telescopes use many small mirror segments, carefully aligned, to act as one giant mirror.",
      wrong: ["Telescope mirrors are made of a single piece of glass eight meters wide.", "Motors are used to move telescopes across continents.", "Hexagonal mirrors collect less light than round mirrors."],
    },
    purpose: {
      correct: "to explain an engineering solution to a problem in building large telescopes",
      wrong: ["to persuade readers to become astronomers", "to compare telescopes with microscopes", "to describe a night of stargazing"],
    },
    vocab: { word: "segments", correctMeaning: "separate sections of a whole", wrongMeanings: ["measuring instruments", "protective covers", "bright points of light"] },
    inference: {
      question: "Why do the mirror segments need constant adjustment?",
      correct: "Even tiny misalignments would prevent the segments from working together as one surface.",
      wrong: ["The segments are made of a soft material that melts.", "The telescope must follow the Sun across the sky.", "The motors are designed to polish the glass."],
    },
    evidence: {
      claim: "that a single large mirror would be impractical",
      correctQuote: "it would sag under its own weight",
      wrongQuotes: ["engineers assemble dozens of smaller hexagonal segments into a honeycomb", "Tiny motors behind each segment", "collecting far more faint starlight than any single piece of glass could"],
    },
  },
  {
    id: "sourdough",
    genre: "science",
    text: "A sourdough starter is a paste of flour and water that has been left to attract wild yeast and bacteria from the air and the grain. Over several days the microbes multiply, and the mixture begins to bubble. Bakers feed it regularly, discarding a portion and adding fresh flour, which keeps the community balanced. Some starters are said to be generations old, passed from baker to baker like heirlooms. Although each loaf rises because of the same basic process, bakers insist that every starter lends its own flavor, shaped by the flour, the temperature, and the kitchen where it lives.",
    mainIdea: {
      correct: "A sourdough starter is a living culture that bakers maintain, and each one gives bread its own flavor.",
      wrong: ["Sourdough bread cannot rise without commercial yeast.", "Starters must be thrown away every week.", "All sourdough starters taste exactly the same."],
    },
    purpose: {
      correct: "to describe what a sourdough starter is and why bakers care for it",
      wrong: ["to criticize bakers who use commercial yeast", "to provide a complete recipe for bread", "to argue that bread is unhealthy"],
    },
    vocab: { word: "heirlooms", correctMeaning: "valued possessions handed down through generations", wrongMeanings: ["recently purchased items", "broken tools", "items kept for sale"] },
    inference: {
      question: "What can be inferred about bakers who share starters?",
      correct: "They treat a well-kept starter as something worth preserving and passing on.",
      wrong: ["They sell starters to make large profits.", "They avoid feeding starters to save flour.", "They believe flavor does not depend on the kitchen."],
    },
    evidence: {
      claim: "that a starter must be fed to stay balanced",
      correctQuote: "Bakers feed it regularly, discarding a portion and adding fresh flour",
      wrongQuotes: ["Over several days the microbes multiply", "Some starters are said to be generations old", "every starter lends its own flavor"],
    },
  },
  {
    id: "night-sky-cities",
    genre: "science",
    text: "For most of history, the Milky Way was a nightly sight. Today, a child born in a large city may never see it. Artificial light, scattered upward by streetlamps and billboards, washes out all but the brightest stars, a condition astronomers call skyglow. The loss is more than aesthetic. Migrating birds, drawn off course by bright towers, collide with buildings, and sea turtle hatchlings crawl toward parking lots instead of the ocean. Some towns have responded with shielded lamps that point their light downward, proving that a bright street and a visible sky need not be rivals.",
    mainIdea: {
      correct: "Artificial light hides the night sky and harms wildlife, but shielded lighting can reduce the problem.",
      wrong: ["Streetlamps have been banned in most large cities.", "The Milky Way has physically disappeared from the sky.", "Sea turtles prefer to nest in parking lots."],
    },
    purpose: {
      correct: "to inform readers about the effects of light pollution and a possible remedy",
      wrong: ["to encourage readers to move to remote towns", "to describe how stars are formed", "to criticize astronomers for working at night"],
    },
    vocab: { word: "aesthetic", correctMeaning: "related to beauty or appearance", wrongMeanings: ["related to money", "related to distance", "related to safety regulations"] },
    inference: {
      question: "What does the final sentence suggest about lighting and safety?",
      correct: "Cities can keep streets well lit while also reducing wasted light.",
      wrong: ["Dark streets are always safer than lit streets.", "Shielded lamps are brighter than ordinary lamps.", "Towns should turn off every light at night."],
    },
    evidence: {
      claim: "that artificial light harms animals",
      correctQuote: "sea turtle hatchlings crawl toward parking lots instead of the ocean",
      wrongQuotes: ["a child born in a large city may never see it", "scattered upward by streetlamps and billboards", "Some towns have responded with shielded lamps"],
    },
  },
];

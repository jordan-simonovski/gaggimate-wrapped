import type { WrappedMetrics } from "./metrics";
import { pick } from "./rng";
import type { RoastProfile, RoastTier } from "./types";

export type TemplateVars = Record<string, string | number>;

export function fillTemplate(template: string, vars: TemplateVars): string {
  let s = template;
  for (const [k, v] of Object.entries(vars)) {
    s = s.split(`{{${k}}}`).join(String(v));
  }
  return s;
}

const INTRO_EMPTY = [
  "No shots recorded this year. Kettle cooled. Hopper full. Year empty. Dignity questionable.",
  "Nothing saved for {{year}}. Either you brewed off the books or you forgot the save button exists. Either's embarrassing.",
  "Empty tally. The puck is bored and judging you. We're filing this under 'choices were made'.",
  "Not one saved pull. Bold year for a machine whose entire job is remembering what you did.",
  "No data, no roast. Pull once, save once. Show up for the hobby you paid for.",
  "{{year}} on file: zero pulls. The wrap is a mirror. An uncomfortable, slightly steam-fogged mirror.",
  "The logbook stayed closed. The grinder didn't get the memo. We're all improvising down here.",
  "No saved shots for {{year}}. Either stealth mode or the export cable's still in the junk drawer with last year's excuses.",
  "Year {{year}}: tumbleweeds where crema should be. Dramatic. Unhelpful. Weirdly expensive.",
  "Nothing to chart. Nothing to roast. Statistically peaceful. Emotionally suspicious.",
];

/** Exactly one shot in the year */
const INTRO_SINGLE_SHOT = [
  "One pull in {{year}}. One. That's not a hobby, that's a hostage situation.",
  "{{year}}: exactly one saved shot. Statistically useless. Emotionally damning.",
  "Single entry. One line on the tasting sheet and a lot of blank space side-eyeing you.",
  "One shot on the books. One bean doesn't tell the harvest story. You tried anyway. Sort of.",
  "The ledger shows one pull in {{year}}. Pilot episode. Nobody ordered a season.",
  "One saved pull in {{year}}. The histogram is a single dot. The vibe is still loud.",
  "Solo shot in {{year}}. Sample size one. Confidence interval: existential.",
  "{{year}} logged a single pull. Either peak minimalism or you disowned the hobby mid-year.",
  "One entry for {{year}}. The year-end party is you, the puck, and a very awkward silence.",
];

/** 2–4 shots */
const INTRO_HANDFUL = [
  "{{total}} shot{{plural}} in {{year}}. Teaser trailer energy. Where's the rest of the franchise.",
  "You stopped at {{total}} in {{year}}. Grinder jammed. Scale batteries died. Dog ate the bag. We're not buying any of it.",
  "{{total}} pulls. The tasting notebook is still mostly blank lines and aspirational hope.",
  "{{year}}: {{total}} entries. You showed up, waved, left before the dip platter came out.",
  "{{total}} in {{year}}. That's a tasting flight with one wing, no fuel, and a bad attitude.",
  "Only {{total}} saved in {{year}}. The machine warmed up. The save button took a sabbatical.",
  "{{year}} holds {{total}} pulls. Enough for a group chat screenshot. Not enough for a pattern. Definitely not enough for a personality.",
];

/** 5–11 shots */
const INTRO_COMMITTED = [
  "{{total}} shot{{plural}} in {{year}}. Real hobby numbers. Still not enough to win an argument at brunch.",
  "{{year}}: {{total}} saved pulls. You're past dabbling. Welcome to the messy middle where excuses stop working.",
  "{{total}} visits to the puck. It knows your tamp pressure better than your dentist knows your flossing lie.",
  "You pulled {{total}} in {{year}}. The year on paper finally looks like a year, not a typo.",
  "{{total}} pulls in {{year}}. The drip tray earned seniority. So did the excuses folder.",
  "{{year}}: {{total}} entries. Enough data to argue online. Not enough data to win.",
  "{{total}} pulls logged. You crossed from 'I like coffee' to 'we need to talk about the counter space'.",
];

/** 12–29 shots */
const INTRO_SERIAL = [
  "{{total}} shot{{plural}} in {{year}}. The machine stopped being a toy around shot twelve. You missed the memo and kept going.",
  "{{year}}: {{total}} entries. Your kitchen smells like a café. Your electric bill noticed and filed a complaint.",
  "{{total}} pulls. The neighbours know your schedule by the pump rhythm. Hi, Karen. Sorry about 6 AM.",
  "{{total}} shot{{plural}}. If descaler were loyalty points you'd have a free hat and a coronation.",
  "{{total}} in {{year}}. Your group head has seen more drama than your group chat. Says a lot.",
  "{{year}} logged {{total}} pulls. The puck filed paperwork. HR approved overtime. HR is you.",
  "{{total}} entries. The grinder has opinions about you now. They are not flattering.",
];

/** 30–59 shots */
const INTRO_INDUSTRIAL = [
  "{{total}} shot{{plural}} in {{year}}. Your water heater knows your name. It sounds tired when it answers.",
  "{{year}} says {{total}}. That's a shift. Overtime pay not included. Neither is therapy.",
  "{{total}} pulls. The drip tray gets emptied more than your junk drawer and twice as often as your inbox.",
  "The ledger hit {{total}} in {{year}}. Buy stock in paper towels. Oh wait, you already did.",
  "{{total}} pulls in {{year}}. Your kettle filed a union grievance. It has a case.",
  "{{year}}: {{total}} entries. The countertop is a runway. The shots keep landing. The money keeps leaving.",
  "{{total}} in {{year}}. Your smoke alarm has learned to ignore you. So has everyone else.",
];

/** 60+ shots */
const INTRO_CONCERNING = [
  "{{total}} shot{{plural}} in {{year}}. The machine should be paying rent. Forward this to your landlord.",
  "{{year}}: {{total}} entries. Your printed wrap would double as a doorstop or a weapon.",
  "{{total}} pulls. James Hoffmann has fewer tasting clips than you have pages in this wrap. That's a diagnosis.",
  "{{total}} shot{{plural}} in {{year}}. The puck is a coworker now. Awkward small talk included.",
  "{{total}} in {{year}}. Your beans have a frequent-flyer tier. You didn't know it existed. It does.",
  "{{year}} says {{total}}. The boiler has tenure. You have receipts. Your partner has questions.",
  "{{total}} pulls. This isn't a hobby anymore, it's a lifestyle brand with one very tired customer.",
];

function introTemplatesForTotal(total: number): readonly string[] {
  if (total <= 1) return INTRO_SINGLE_SHOT;
  if (total <= 4) return INTRO_HANDFUL;
  if (total <= 11) return INTRO_COMMITTED;
  if (total <= 29) return INTRO_SERIAL;
  if (total <= 59) return INTRO_INDUSTRIAL;
  return INTRO_CONCERNING;
}

const INTRO_LIGHT_SINGLE = [
  "{{year}}: one saved shot. A beginning, not the whole story. Still counts.",
  "Single entry in {{year}}. Quiet ledger, peaceful vibes.",
  "One pull in {{year}}. Small sample, zero shame.",
  "One saved pull in {{year}}. Gentle year. Loud potential.",
  "{{year}}: a single line in the log. Room to grow, no pressure.",
];

const INTRO_LIGHT_HANDFUL = [
  "{{total}} shot{{plural}} in {{year}}. Cozy year on the machine.",
  "You saved {{total}} in {{year}}. Light footprint, honest hobby.",
  "{{year}} holds {{total}} gentle entries. The puck says thank you for the work-life balance.",
  "{{total}} pulls in {{year}}. Unhurried pace. Still counts as a ritual.",
  "Soft {{year}}: {{total}} entries. Quality time with the basket.",
];

const INTRO_LIGHT_COMMITTED = [
  "{{total}} shot{{plural}} in {{year}}. Steady practice without the drama.",
  "{{year}}: {{total}} pulls. Healthy cadence; your grinder approves.",
  "You showed up {{total}} times in {{year}}. Consistency beats chaos.",
  "{{total}} in {{year}}. Polite volume. Serious intent.",
  "{{year}} logged {{total}} pulls. The habit stuck; the attitude stayed kind.",
];

const INTRO_LIGHT_SERIAL = [
  "{{total}} shot{{plural}} in {{year}}. Serious dedication, still PG.",
  "{{year}}: {{total}} pulls saved. Impressive volume with receipts to match.",
  "{{total}} entries in {{year}}. Your machine earned its keep politely.",
  "{{total}} pulls in {{year}}. High mileage, low drama.",
  "{{year}}: {{total}} gentle entries. The kitchen stayed a café, not a courtroom.",
];

const INTRO_LIGHT_INDUSTRIAL = [
  "{{total}} shot{{plural}} in {{year}}. High-volume year, gentle roast.",
  "{{year}}: {{total}} pulls. The water department sends regards; we send respect.",
  "{{total}} times in {{year}}. Marathon, not a sprint. Well done.",
  "{{total}} in {{year}}. Busy bar energy, home kitchen manners.",
  "{{year}} says {{total}}. You kept the pace; we kept the tone soft.",
];

const INTRO_LIGHT_CONCERNING = [
  "{{total}} shot{{plural}} in {{year}}. Legendary output. Hope you hydrated.",
  "{{year}} says {{total}}. That's a lot of love for espresso, gently delivered.",
  "{{total}} pulls. The paper trail is thick; the roast stays soft.",
  "{{total}} in {{year}}. Olympic effort. Still cheering from the sideline.",
  "{{year}}: {{total}} entries. Beast mode with a bedtime story.",
];

function introLightTemplatesForTotal(total: number): readonly string[] {
  if (total <= 1) return INTRO_LIGHT_SINGLE;
  if (total <= 4) return INTRO_LIGHT_HANDFUL;
  if (total <= 11) return INTRO_LIGHT_COMMITTED;
  if (total <= 29) return INTRO_LIGHT_SERIAL;
  if (total <= 59) return INTRO_LIGHT_INDUSTRIAL;
  return INTRO_LIGHT_CONCERNING;
}

const INTRO_DARK_SINGLE = [
  "{{year}}: one shot. One. Your three-grand machine pulled fewer shifts than an unpaid intern.",
  "One pull all year. The portafilter gets more action from dust than from you. Tragic.",
  "Single entry in {{year}}. Your Gaggia's been catfished — it thought this was serious.",
  "One saved shot. The WDT tool has more moisture in it than your entire {{year}} did.",
  "Solo pull. The hopper whispers your name at night. It sounds disgusted.",
  "{{year}}: one. The boiler got blue-balled for twelve months and still waited up for you.",
];

const INTRO_DARK_HANDFUL = [
  "{{total}} pulls in {{year}}. That's not a hobby, that's a trial separation from the machine.",
  "{{total}} saves. You ghosted your own espresso machine. There's a circle of hell for that.",
  "{{total}} in {{year}}. Enough foreplay. Pull the damn shots. Save them. Grow up.",
  "{{year}}: {{total}} entries. The machine's begging. The drip tray's bone dry. So's the vibe.",
  "{{total}} shot{{plural}}. Fewer pulls than you have exes. Both embarrassing tallies. Related.",
  "{{total}} in {{year}}. Watching paint dry generates more data. So does your love life, probably.",
];

const INTRO_DARK_COMMITTED = [
  "{{total}} pulls in {{year}}. The machine knows you better than your therapist. Cheaper, louder, still judging.",
  "{{year}}: {{total}} entries. That's a caffeine habit cosplaying as a personality.",
  "{{total}} saves. You're not addicted, you're 'passionate'. Ask your partner which word they use.",
  "{{total}} in {{year}}. Your partner refers to the espresso machine by name. You live in its house now.",
  "{{year}} logged {{total}}. The puck filed a restraining order. It got denied. You're still here. Still thirsty.",
  "{{total}} pulls. 'Hobby' is the polite word. Your bank statement uses a different one. With asterisks.",
];

const INTRO_DARK_SERIAL = [
  "{{total}} shot{{plural}} in {{year}}. You've brewed more cups than you've had honest conversations. Concerning ratio.",
  "{{year}}: {{total}} pulls. The kitchen smells like a café. The bedroom smells like loneliness. Priorities clarified.",
  "{{total}} entries. Even the dog leaves the room when you start the grinder. It's the principle now.",
  "{{total}} pulls. Your downstairs neighbour knows your pump rhythm by heart. They are not charmed.",
  "{{year}} says {{total}}. You don't have an espresso hobby. You have a beautifully chromed excuse not to leave the house.",
  "{{total}} shots logged. Your partner's love language is 'please stop talking about channeling'.",
];

const INTRO_DARK_INDUSTRIAL = [
  "{{total}} shot{{plural}}. The water department sends Christmas cards now. Signed, warmly.",
  "{{year}}: {{total}} pulls. That's not caffeine dependence, that's a lifestyle with a pressure gauge.",
  "{{total}} pulls on the books. The bags under your eyes pay more rent than most of your friends.",
  "{{total}} in {{year}}. You traded a personality for a pressure profile. Someone should tell you. Gently.",
  "{{year}}: {{total}} entries. The machine is an emotional support appliance now. HR knows. HR is you.",
  "{{total}} shots. Your bedroom gets less heat than your portafilter. And it shows. In your posture. And your love life.",
];

const INTRO_DARK_CONCERNING = [
  "{{total}} shot{{plural}} in {{year}}. The machine should claim you on its taxes. Go outside. Talk to a person. Any person.",
  "{{year}} says {{total}}. If this were a sex life the divorce would already be finalised.",
  "{{total}} pulls. You've pulled more shots than you've had real conversations. We did the math. You won't like it.",
  "{{total}} in {{year}}. Pour-over people look at you with pity. Pour-over people. Let that sink in.",
  "{{year}}: {{total}} pulls. The boiler has more intimacy with your hands than your partner does. Fix one. We'd pick that one.",
  "{{total}} shots. Three espresso machines live in this house. Only one of them is housebroken. It's not you.",
  "{{total}} in {{year}}. At this rate the machine inherits everything in the will. It's earned it.",
];

function introDarkTemplatesForTotal(total: number): readonly string[] {
  if (total <= 1) return INTRO_DARK_SINGLE;
  if (total <= 4) return INTRO_DARK_HANDFUL;
  if (total <= 11) return INTRO_DARK_COMMITTED;
  if (total <= 29) return INTRO_DARK_SERIAL;
  if (total <= 59) return INTRO_DARK_INDUSTRIAL;
  return INTRO_DARK_CONCERNING;
}

function introTemplatesForProfile(roastProfile: RoastProfile, total: number): readonly string[] {
  if (roastProfile === "light") return introLightTemplatesForTotal(total);
  if (roastProfile === "dark") return introDarkTemplatesForTotal(total);
  return introTemplatesForTotal(total);
}

const INTRO_EMPTY_LIGHT = [
  "No shots this year. Blank slate. Fresh start. Zero judgment.",
  "Nothing saved for {{year}}. Maybe you brewed off the books. Maybe you lived. Peace either way.",
  "Zero on the tally. The machine is patient. We'll be here when you're ready.",
  "{{year}} with no saves. Quiet year. Loud potential next year.",
  "Empty {{year}} log. Rest counts. Come back when you're ready to brag.",
];

const INTRO_EMPTY_DARK = [
  "No shots in {{year}}. The machine's celibate by default. That's on you.",
  "Zero pulls. You've paid rent on a countertop fling and left it untouched. Cruel and unusual.",
  "Nothing saved. The portafilter's drier than a regulatory filing. Do something.",
  "{{year}}: zero entries. Twelve months of premium abstinence. From espresso. Congrats, I guess.",
  "No data for {{year}}. You own a grinder that costs more than most people's rent. For what. For what.",
  "Not a single saved pull. You polished the machine and skipped the saves. That's a kink, technically.",
];

const INTRO_TITLES_DARK = [
  "Your Year, Unfiltered",
  "Shot Receipts: Now With Swearing",
  "Espresso Autopsy: Rated R",
  "Annual Puck Postmortem: Boiling Hot",
  "Boiler Holding Grudges",
  "Home Barista, Zero Shame",
  "Pressure Profile: Unhinged",
  "Nine Bars And A Nervous Breakdown",
  "Dark Roast: Director's Cut",
  "The Portafilter Files: NC-17",
  "Bare Bars And Bad Decisions",
  "Caffeinated And Cornered",
];

export const INTRO_TITLES = [
  "Gaggimate Wrapped",
  "Your Year, Exposed",
  "The Roast Is Served",
  "Shot Receipts",
  "Espresso Autopsy",
  "Annual Puck Postmortem",
  "Crema Confidential",
  "Dark Roast (Literally)",
  "Portafilter Confessional",
  "Boiler Room Receipts",
  "Pressure + Feelings",
  "The Year In Crema",
];

const UNRATED_TITLES = [
  "Stars? Never Heard of Them",
  "The Silent Treatment",
  "Rating Optional (You Chose Optional)",
  "Cup Quality: Unknown",
  "Zero-Star Discipline",
  "Opinions Declined",
  "Nobody Voted",
  "Star Button Collects Dust",
  "Ratings: Schrödinger's Feedback",
  "The Unrated Archives",
];

const UNRATED_ZERO_SPICY = [
  "{{total}} pulls, zero star taps. You wrote the receipts. You refused the verdict. Tell us about your commitment issues.",
  "Not a single rating across {{total}} shot{{plural}}. Stars work. Your tap finger didn't. Unclear why.",
  "{{total}} entries, {{rated}} ratings. Minimal feedback. Maximum saves. Pick a lane, champ.",
  "You saved {{total}} shot{{plural}} and rated none. The stars want a vote. You're ghosting the election.",
  "{{total}} shot{{plural}}, zero ratings. Detailed telemetry. Zero opinions. Impressively gutless.",
  "Across {{total}} pulls: no stars. Either perfect every time or allergic to closure. We know which.",
  "{{total}} saves, not one star. The log is loud. Your verdict is mime mode.",
];

const UNRATED_ZERO_MEDIUM = [
  "{{total}} shot{{plural}} with no ratings. Filing game strong. Opinion game missing in action.",
  "Zero stars on {{total}} pulls in {{year}}. Loud machine. Quiet ratings. Suspicious silence.",
  "{{total}} shots, no ratings. Crema got judged by your face alone. The logbook will never know.",
  "No ratings across {{total}} pulls. Mystery season. Every cup a cliffhanger. No resolution.",
  "{{total}} entries, stars untouched. Either zen detachment or procrastination cosplay. Probably the latter.",
];

const UNRATED_ZERO_MILD = [
  "{{total}} shot{{plural}}, all unrated. The machine remembers; the wall chart doesn't.",
  "No ratings yet across {{total}} pulls. The year still has room for accountability. Or not.",
  "{{total}} pulls without stars. Soft approach. Harder for future-you to brag.",
  "Zero ratings on {{total}} entries. Gentle year. Silent scoreboard.",
];

const UNRATED_LOW_SPICY = [
  "{{pct}}% rated. {{unrated}} pulls hiding in plain sight. Give a star. It's free. It stings.",
  "You starred {{rated}} of {{total}}. The rest are mystery sink shots until you own them like an adult.",
  "Only {{pct}}% bothered with a rating. Privacy is fine. Cowardice is also fine. We know which this is.",
  "{{pct}}% coverage. {{unrated}} pulls in witness protection. The stars have your address.",
  "Rated {{rated}}, shrugged at {{unrated}}. Picky with saves. Shy with judgment. Grown adult behaviour? Debatable.",
];

const UNRATED_LOW_MEDIUM = [
  "{{pct}}% coverage on {{total}} pulls. Detailed pulls. Sparse opinions. Passionate neutrality.",
  "{{rated}} rated, {{unrated}} shrugged off. The puck did the work. The stars stayed on the bench.",
  "Roughly {{pct}}% got a star. The rest are on mute. We filled in the blanks. Poorly. Rudely.",
  "{{pct}}% rated across {{total}}. Strong data. Weak verdicts. Mixed signals.",
  "{{unrated}} unrated pulls still lurking. Stars optional. Guessing mandatory. Guessing unkind.",
];

const UNRATED_LOW_MILD = [
  "{{pct}}% rated across {{total}} shot{{plural}}. Stars optional. Guessing mandatory.",
  "{{unrated}} unrated pulls this year. The notes are detailed. Your opinions are optional.",
  "{{pct}}% got stars. The rest stayed cozy and undocumented.",
  "Light rating habit: {{rated}} starred, {{unrated}} private. Respect the mystery.",
];

const PROFILE_TITLES = [
  "Certified Creature of Habit",
  "One Profile to Rule Them All",
  "Monogamy (with the puck)",
  "Same Recipe, Same Chaos",
  "Profile Stockholm Syndrome",
  "Same Slot, Same Story",
  "Dial-Once Dynasty",
  "The Monoprofile Era",
];

const PROFILE_SPICY = [
  `"{{profile}}" showed up {{count}} times. Other profiles technically exist. Barely.`,
  `"{{profile}}" × {{count}}. Variety pack sold separately. You never opened it. Probably never will.`,
  `{{count}} pulls on "{{profile}}". New recipes live rent-free in your head. Never in the machine. Lease forever pending.`,
  `"{{profile}}" owns {{count}} entries. One recipe. One groove. One rut with a pretty UI.`,
  `"{{profile}}" clocked {{count}}. The other slots are decorative. Expensive decorative. Shameful decorative.`,
  `{{count}}× "{{profile}}". Commitment issues, but only with change. Classic.`,
  `"{{profile}}" again: {{count}}. Groundhog Day, but the groundhog pulls ristrettos and regrets.`,
];

const PROFILE_MEDIUM = [
  `"{{profile}}" led at {{count}} shots. Consistent. Predictable. Your grinder finishes your sentences now.`,
  `"{{profile}}" clocked {{count}}. Reliable like a door that always creaks the same way at 6 AM.`,
  `{{count}}× "{{profile}}". If it ain't broke you still won't touch the other dials. Or any dials.`,
  `"{{profile}}" tops the board at {{count}}. Familiar lane. Fast checkout. Zero growth.`,
  `{{count}} entries on "{{profile}}". Rotation exists in theory. In practice, a museum exhibit.`,
  `"{{profile}}" at {{count}}. That's a comfort zone with a serial number.`,
];

const PROFILE_MILD = [
  `"{{profile}}" appears {{count}} times. Stable. Boring. We respect it.`,
  `Top slot: "{{profile}}" ({{count}}). Same apron, same corner.`,
  `"{{profile}}" leads with {{count}}. Calm routine. Zero drama.`,
  `{{count}}× "{{profile}}". Your comfort profile. No notes. Maybe one note.`,
];

const RATING_TITLES = [
  "The Honest Average",
  "Stars Don't Lie (Much)",
  "Mean Girl (the rating)",
  "Aggregate Regret",
  "Math, But Make It Coffee",
  "The Number On The Door",
  "Star Math Incoming",
  "Your Mean Streak (Numeric)",
];

const RATING_SPICY = [
  `Mean {{avg}} / 5. Argue with the stars. We brought popcorn and a refund form.`,
  `{{avg}} average. Middle of the road. Middle of the cup. Middle of the feelings. Middle is crowded.`,
  `You averaged {{avg}}. Five stars exist. You used some of them. Math has opinions.`,
  `{{avg}} on the mean. Neither hero nor villain. Main character of mediocrity.`,
  `Average {{avg}}. Stars had opinions. You averaged them into a shrug.`,
  `{{avg}}. That's a participation trophy written in numerals.`,
];

const RATING_MEDIUM = [
  `Your average landed at {{avg}}. Fine. Mid. Fine again. Comfortable, almost embarrassingly so.`,
  `{{avg}}. Not embarrassing. Not braggy. Proud-ish. The safest emotion.`,
  `Average {{avg}}. Three stars is a mood. Own it or fix it. We're not your life coach.`,
  `Mean {{avg}}. Honest year. Honest number. Honesty isn't always flattering.`,
  `{{avg}} overall. Steady hand on the star button. Sleepy thumb on the growth dial.`,
];

const RATING_MILD = [
  `Average {{avg}}. Numbers don't lie. Tasting notes might.`,
  `{{avg}}. Respectable. Boring. We'll allow it.`,
  `Mean {{avg}}. Gentle curve. Room to climb.`,
  `{{avg}} on the books. Calm scoreboard. No fireworks.`,
];

const BAD_TITLES = [
  "Hall of Shame Candidates",
  "Two-Star Tourism",
  "Rough Drafts (Literally)",
  "The Sinking Feeling",
  "Low Orbit",
  "Kitchen Casualties",
  "Drain Adjacent",
  "Star Dumpster Fire",
];

const BAD_SPICY = [
  `{{bad}} shots at ≤2★. Rough year. Rougher cup. We counted. Twice.`,
  `{{bad}} pulls at two stars or below. The sink remembers. So does the notebook. So do we.`,
  `{{bad}} low-rated shots. Bad days stack. Yours built a skyscraper.`,
  `{{bad}} stinkers on record. The stars weren't shy. Neither were we. Neither was the drain.`,
  `{{bad}} pulls at two stars or less. The puck filed complaints in triplicate. Legal is involved.`,
  `{{bad}} rough ones. A greatest-hits compilation of disappointment.`,
];

const BAD_MEDIUM = [
  `{{bad}} pulls at two stars or less. Hydrate. WDT. Try again tomorrow. Lower the expectations.`,
  `{{bad}} rough entries. Off days happen. Yours happened repeatedly, like a bad subscription.`,
  `{{bad}} low stars. Fixable pattern. Annoying pattern. Still yours, though.`,
  `{{bad}} tough pulls. The dial moved. The stars moved faster. In the wrong direction.`,
  `{{bad}} stinkers. Not enough to panic. Enough to notice.`,
];

const BAD_MILD = [
  `At most {{bad}} rough pulls. Everybody drafts a few sink shots.`,
  `{{bad}} stinkers. Salvageable year if you squint.`,
  `{{bad}} low-rated pulls. Small pile. Big lessons.`,
  `{{bad}} rough cups. Gentle year overall; stars told the truth sometimes.`,
];

const BALANCE_TITLES = [
  "Taste Compass",
  "What You Confessed",
  "Flavor Politics",
  "The Bitter Truth (Maybe)",
  "Balance Sheet",
  "Tongue Ballots",
  "Flavor Receipts",
];

const BALANCE_BITTER_SPICY = [
  `Bitter led ({{bitter}}). Long pulls. Long faces. Long year. Long therapy bill.`,
  `{{bitter}} bitter notes. Dial coarser. Breathe deeper. Repeat until something changes. Don't hold your breath.`,
  `Bitter wins: {{bitter}}. Sour {{sour}} watched from the bleachers, taking notes.`,
  `{{bitter}} bitter tags. Channeling ran long. Recovery did not. Neither did patience.`,
  `Bitter ruled the year ({{bitter}}). The cup kept asking why. You kept pulling.`,
];

const BALANCE_BITTER_MEDIUM = [
  `Bitter: {{bitter}}. Dial coarser or own the bite like a character trait.`,
  `Bitter won ({{bitter}}). Sour: {{sour}}. The puck picked sides. It did not pick yours.`,
  `{{bitter}} bitter entries. Balanced {{balanced}} tried to keep peace. It got overruled.`,
  `Bitter led at {{bitter}}. Bright side: you labelled it honestly. That counts for something. A little.`,
];

const BALANCE_BITTER_MILD = [
  `Bitter {{bitter}}, balanced {{balanced}}, sour {{sour}}. Three buckets. One honest year.`,
  `Bitter led ({{bitter}}). Still room for calmer pulls next bag.`,
  `{{bitter}} bitter notes. Data, not destiny.`,
];

const BALANCE_SOUR_SPICY = [
  `Sour dominated ({{sour}}). Fast shot or fine grind. Pick a villain and yell at it until it fixes itself.`,
  `{{sour}} sour hits. Tongue curled. Eyebrow raised. Cup agrees. The neighbours heard the wince.`,
  `Sour: {{sour}}. Bright notes. Loud notes. Notes that linger like regret.`,
  `{{sour}} sour tags. Lemonade year. Espresso costume. Neither fooled anyone.`,
  `Sour took the crown ({{sour}}). Balanced got bronze. Bitter DNF'd.`,
];

const BALANCE_SOUR_MEDIUM = [
  `Sour: {{sour}}. Bloom longer or grind coarser. Or keep suffering, that's a valid path.`,
  `Sour notes: {{sour}}. Bright cup. Bright mood. Bright regret. The holy trinity.`,
  `{{sour}} sour entries. Bitter {{bitter}} lost the race. Barely. On the photo finish.`,
  `Sour led ({{sour}}). Balanced {{balanced}} sent thoughts and prayers. That's all it could send.`,
];

const BALANCE_SOUR_MILD = [
  `Sour notes: {{sour}}. Loud. Honest. Fixable.`,
  `{{sour}} sour tags. Bright year on the tongue.`,
  `Sour led at {{sour}}. Gentle roast; honest labels.`,
];

const BALANCE_WIN = [
  `Balanced entries: {{balanced}}. Rare. Annoy your friends with a photo of the cup. Repeatedly.`,
  `{{balanced}} balanced. Calm year in the cup. Weird flex. Good flex. Smug flex.`,
  `Balanced won ({{balanced}}). Bitter {{bitter}} and sour {{sour}} took notes. They did not take the W.`,
  `{{balanced}} balanced pulls. Adult palate. Childish hobby budget. Balanced.`,
  `Balanced led ({{balanced}}). Competence, on purpose, in espresso. Terrifying.`,
];

const PEAK_TITLES = [
  "Prime Time",
  "When You Actually Pulled",
  "Caffeine O'Clock",
  "The Busy Hour",
  "Rush Hour",
  "Clock In (Literally)",
  "Your Boiler Rush",
];

const PEAK_NIGHT_SPICY = [
  `Peak {{hour}}, but {{pct}}% after dark. Sleep exists. You treat it as optional.`,
  `Busiest around {{hour}}. {{pct}}% in goblin hours. Third wave meets third shift meets third round.`,
  `{{pct}}% after dark near {{hour}}. The sun is free. You declined the coupon repeatedly.`,
  `Clustered at {{hour}} with {{pct}}% night pulls. The boiler has a night shift. You are the shift.`,
  `{{pct}}% nocturnal near {{hour}}. Sleep is a stranger. Espresso is your roommate.`,
];

const PEAK_NIGHT_MEDIUM = [
  `You clustered around {{hour}}. 'One more episode' energy, except it's espresso. Same result.`,
  `Most active near {{hour}}. {{pct}}% in goblin hours. The boiler knows your secrets now.`,
  `{{hour}} peak with {{pct}}% late pulls. Consistent night owl. Inconsistent bedtime. Reliable chaos.`,
  `Busy around {{hour}}; {{pct}}% after dark. Schedule says morning person. The data throws shade.`,
];

const PEAK_NIGHT_MILD = [
  `Most active around {{hour}}. Consistent. Almost suspicious.`,
  `{{hour}} busiest; {{pct}}% night pulls. Evening ritual. Respect.`,
  `Peak {{hour}} with {{pct}}% after dark. Gentle night hobby.`,
];

const PEAK_DAY = [
  `Busiest hour: {{hour}}. Caffeine on a schedule. Jitters sold separately. Pay in cortisol.`,
  `Peak {{hour}}. Boiler hot. You punctual. Rare win. Mark the calendar.`,
  `Most pulls near {{hour}}. Civilised hours. Suspiciously responsible. We're watching.`,
  `{{hour}} is your rush. Alarm clock energy. Not goblin energy. Adulthood detected.`,
  `Clustered at {{hour}}. Sun up. Machine up. Morale negotiable.`,
];

const PRESSURE_TITLES = [
  "Pressure Drama",
  "Boiler Says Relax",
  "Bar Swings",
  "Puck Theatre",
  "Gauge Gossip",
  "Needle Tantrums",
  "Bar Graph Feelings",
];

const PRESSURE_SPICY = [
  `Biggest swing: {{swing}} bar. Prep was messy. The gauge said it out loud. The neighbours heard.`,
  `{{swing}} bar peak swing. The puck threw a fit. You saved the pull anyway. Questionable loyalty.`,
  `{{swing}} bar drama. Opus in three acts: ramp, panic, apology. No curtain call.`,
  `Swing hit {{swing}} bar. The needle moved like it owed money and saw a bailiff.`,
  `{{swing}} bar peak. Prep chaos. Recovery theatre. Encore denied.`,
];

const PRESSURE_MEDIUM = [
  `Max swing {{swing}} bar. Opinions happened. Pressure joined in. Nobody mediated.`,
  `{{swing}} bar. Loud needle. Quiet excuses. Awkward silence.`,
  `Peak swing {{swing}} bar. Prep wobbled. Gauge tattled to everyone in earshot.`,
  `{{swing}} bar range. Not catastrophic. Not boring. Somewhere between.`,
];

const PRESSURE_MILD = [
  `Swing peaked around {{swing}} bar. Could be worse. Could be quieter.`,
  `{{swing}} bar max swing. Controlled chaos.`,
  `Needle hit {{swing}} bar. Honest year. Honest gauge.`,
];

const DIALIN_TITLES = [
  "Dial-In Marathon",
  "Before Decency Arrived",
  "The Long Warm-Up",
  "Bean vs You (You Lost)",
  "Warm-Up Season",
  "The Grind Tax",
  "Paid In Shots",
];

const DIALIN_SPICY = [
  `"{{bean}}": {{n}} shots before a 4★. You and that bag got way too familiar. Both regret it.`,
  `{{n}} attempts on "{{bean}}" before a 4★. Slow burn. Heavy bill. Hostile beans.`,
  `{{n}} pulls on "{{bean}}" until four stars. The bag filed for overtime and severance.`,
  `"{{bean}}" needed {{n}} tries. A romance arc longer than the shot itself. Messier, too.`,
  `"{{bean}}": {{n}} warm-ups. The bean ghosted first. You kept texting.`,
];

const DIALIN_MEDIUM = [
  `"{{bean}}" needed {{n}} tries before a 4★. Persistence or denial. The bag's empty either way.`,
  `{{n}} warm-ups on "{{bean}}". The dial moved. Your patience didn't. Your wallet did.`,
  `{{n}} shots before a 4★ on "{{bean}}". Tuition paid in beans. Education questionable.`,
  `"{{bean}}": {{n}} attempts. Slow class. You still graduated. Barely.`,
];

const DIALIN_MILD = [
  `"{{bean}}": {{n}} pulls to a 4★. Classic painful classic.`,
  `{{n}} tries on "{{bean}}" before four stars. Normal pain. Famous bean.`,
  `"{{bean}}" took {{n}} warm-up pulls. Data-rich. Ego medium.`,
  `{{n}} shots until 4★ on "{{bean}}". Slow dial. Steady hands.`,
  `"{{bean}}" in {{n}} acts. Act four finally tasted right.`,
];

const BEAN_TITLES = [
  "Bean of the Year",
  "House Champion Origin",
  "Your House Bean",
  "Loyalty Program",
  "Bag MVP",
  "Single-Origin Monogamy",
];

const BEAN_LINES = [
  `"{{bean}}": {{count}} shots. House bean. House rules. House mess. House embarrassment.`,
  `"{{bean}}" × {{count}}. Other bags watched. Judged. Got ignored. Filed complaints.`,
  `{{count}}× "{{bean}}". Rotation is a suggestion. You declined. Repeatedly. Smugly.`,
  `"{{bean}}" led with {{count}}. Shelf politics: ruthless. Your loyalty: awkward.`,
  `{{count}} pulls on "{{bean}}". Loyal customer. Fickle explorer. Brave combo.`,
];

const OUTRO_TITLES = [
  "That's a wrap",
  "Curtain",
  "Mic Drop",
  "Go Touch Grass (Then the Puck)",
  "Fin",
  "The End",
  "Credits Roll",
  "Boiler Cools Off",
];

const OUTRO_LINES = [
  "Not Spotify. Smaller portafilter. Same urge to brag about numbers nobody asked for.",
  "See you next year. Save your pulls often. Clean the shower screen sometimes. We beg.",
  "Same time next year. Fewer sink shots would be neat. We won't hold our breath. We'd suffocate.",
  "That's the show. The puck stays salty. You stay caffeinated. Equilibrium.",
  "Step away from the screen. Pull another shot. This wrap will still be here. Still judging.",
  "Fin. Dial something in. Break something. Repeat. That's the hobby. That's the whole thing.",
  "Year logged. Screens off. The puck still remembers that one Tuesday. We all do.",
  "Wrap ends here. The hobby doesn't. Rinse the blind basket for once. Just once. Please.",
];

const OUTRO_LINES_LIGHT = [
  "Thanks for sharing your year. Same time next season, same harmless chaos.",
  "That's a wrap. Hydrate, clean the shower screen, be kind to your future shots.",
  "Fin. Your machine worked hard; you both earned a quiet outro.",
  "Gentle close: good year on the books. See you next export.",
  "Outro soft. Stats loud. Balance achieved.",
];

const OUTRO_DARK = [
  "Not Spotify. Smaller portafilter. Bigger ego. Save more pulls. Thicker spine. Pick one.",
  "Step away. Yeet the guilt. Come back when the crema stops lying to your face.",
  "That's the show. If the puck could talk it would ask for hazard pay and a therapist.",
  "Fin. Outside exists. Pride costs. Beans cost more. Budget accordingly.",
  "Close the app. Open a window. The boiler exhaled. Do the same. Please.",
  "Year ends. The drip tray forgives nothing. It does empty. Learn from it.",
  "Wrap over. Go touch grass. Then the puck. In that order. Non-negotiable.",
  "Show's done. The machine deserves better. So, probably, does everyone in your life. Harsh but fair.",
];

const BEAN_LINES_LIGHT = [
  `"{{bean}}": {{count}} shots. A loyal house choice; rotation is optional, not mandatory.`,
  `{{count}}× "{{bean}}". Familiar, friendly, unfussy.`,
  `"{{bean}}" leads at {{count}}. Comfort bean. No drama.`,
  `{{count}} pulls on "{{bean}}". Gentle loyalty. Shelf approves.`,
];

const BEAN_DARK = [
  `"{{bean}}" × {{count}}. Other bags died of old age in the cupboard. You didn't even send flowers.`,
  `{{count}} shots of "{{bean}}". Branch out. The shelf is a morgue. Some of those bags had kids.`,
  `"{{bean}}" owns you now. Bag empty. Wallet lighter. Dignity negotiable.`,
  `{{count}}× "{{bean}}". Monogamy with a plant. On brand for a caffeine hermit.`,
  `"{{bean}}" at {{count}}. Rotation is a rumor. Other origins are NPCs in your kitchen MMO.`,
  `{{count}} pulls on "{{bean}}". That's not loyalty, that's commitment trauma with tasting notes.`,
];

const PROFILE_DARK = [
  `"{{profile}}" {{count}} times. Same recipe, same rut, same energy as texting your ex at 2 AM.`,
  `{{count}}× "{{profile}}". One profile. One life choice. One personality trait left. Tragic.`,
  `"{{profile}}" again. And again. The other slots are nervous-fidget buttons now.`,
  `"{{profile}}" owns {{count}} entries. Variety is free. You paid for the settings menu and never opened it.`,
  `{{count}} pulls on "{{profile}}". That's not dedication, that's intimacy issues with a touchscreen.`,
  `"{{profile}}" × {{count}}. The other profiles have cobwebs. So does your nightstand drawer. We're not asking.`,
  `{{count}}× "{{profile}}". If this recipe were a relationship it would be codependent. You'd stay anyway.`,
];

const RATING_DARK = [
  `{{avg}} average. That's a "yeah it's fine" from someone about to break up with you.`,
  `Mean {{avg}}. Three stars is what you'd give a motel with clean towels and no bed bugs. Brave.`,
  `{{avg}} on the mean. Hope dies first. Ratings die second. The beans pay for both funerals.`,
  `{{avg}} mean. The stars tried. The puck tried. You averaged the passion straight out of it.`,
  `Average {{avg}}. Mediocrity, documented. The receipts will outlive us all.`,
  `Mean {{avg}}. Your palate went beige and you let it happen. In public. On the internet.`,
];

const BAD_DARK = [
  `{{bad}} shots at two stars or below. The drain got fed more than you did. It's thriving, actually.`,
  `{{bad}} sink-adjacent pulls. Each one a tiny tragedy. Collectively, a monument.`,
  `{{bad}} disasters. Prep was loud. The cup was honest. The recap is brutal.`,
  `{{bad}} rough pulls. If crying over spilled espresso counted as cardio you'd be shredded.`,
  `{{bad}} low stars. Your basket has seen things. It can't unsee them. Neither can we.`,
  `{{bad}} sink shots. That's a body count, technically. The drain is unionising.`,
];

const UNRATED_ZERO_DARK = [
  `{{total}} pulls, zero ratings. You kept the receipts and burned the verdict. Cowards sleep well.`,
  `Not one star across {{total}} shots. That's not humility, that's avoidance with extra steps.`,
  `{{total}} entries, zero stars. Every cup a Schrödinger's disappointment.`,
  `Zero stars on {{total}} saves. You rated the weather, your food, strangers' parking — not this. Weird.`,
  `{{total}} pulls unrated. Grown adult, refuses to commit to a number between one and five. Deeply embarrassing.`,
  `{{total}} saves, no stars. The logbook has more spine than the rater. The rater is you.`,
];

const UNRATED_LOW_DARK = [
  `{{pct}}% rated. {{unrated}} pulls hiding like unpaid invoices. The stars are filing suit.`,
  `You starred {{rated}} of {{total}}. The rest rot in unrated purgatory, unloved and unnumbered.`,
  `{{pct}}% coverage. {{unrated}} pulls never faced the jury. Bet we know why.`,
  `Rated {{rated}}, dodged {{unrated}}. Picky witness. Silent judge. Entire defense attorney.`,
  `Only {{pct}}% rated. The rest got ghosted harder than a Tinder match who opens with their ayahuasca journey.`,
];

const BALANCE_BITTER_DARK = [
  `Bitter led ({{bitter}}). Long pulls, long faces, long therapy bills.`,
  `{{bitter}} bitter wins. Your tongue remembers every one. So do we. So does the therapist.`,
  `Bitter: {{bitter}}. Channeling stayed on, off switch missing. Coincidence with your love life? Unclear.`,
  `{{bitter}} bitter tags. The cup tasted like regret. The regret tasted like a Tuesday.`,
  `Bitter won ({{bitter}}). You drank the evidence anyway. That's on you.`,
];

const BALANCE_SOUR_DARK = [
  `Sour won ({{sour}}). Bright, sharp, screaming — like waking up somewhere you shouldn't have.`,
  `{{sour}} sour notes. Fast pulls add up. Lemon face, too. And it sticks.`,
  `Sour: {{sour}}. Acid forward. Pride backward. Tongue filed a cease-and-desist.`,
  `{{sour}} sour wins. Bitter {{bitter}} lost. The cup's smug. You're not.`,
  `Sour led ({{sour}}). Every pull a tiny interrogation. Nobody confessed. Nobody left happy.`,
];

const BALANCE_WIN_LIGHT = [
  `Balanced entries: {{balanced}}. Genuinely nice. Photo it for the group chat.`,
  `{{balanced}} balanced notes. That's the calm lane; stay in it.`,
  `Balanced led ({{balanced}}). Gentle flex. Valid flex.`,
  `{{balanced}} balanced pulls. Adult cup. Soft year.`,
];

const BALANCE_WIN_DARK = [
  `{{balanced}} balanced. An adult cup in a hobby full of overgrown toddlers. Suspicious.`,
  `{{balanced}} balanced. Either skill, luck, or someone else used the machine. We won't press.`,
  `Balanced: {{balanced}}. Rare. Sexy. Unsettling competence in a sea of denial.`,
  `{{balanced}} calm cups in a loud hobby. Almost mature. Almost threatening.`,
  `{{balanced}} balanced pulls. You peaked. Everything from here is downhill and you know it.`,
];

const PEAK_NIGHT_DARK = [
  `{{pct}}% after dark around {{hour}}. Sleep is real. You treat it like an urban legend.`,
  `{{pct}}% goblin hours near {{hour}}. The boiler runs hot, your cortisol runs hotter.`,
  `{{hour}} peak with {{pct}}% night pulls. Circadian rhythm filed for divorce. You contested.`,
  `{{pct}}% late-night near {{hour}}. Morning person cosplay failed. Night demon confirmed.`,
  `{{pct}}% after-dark. You're not an owl, you're a caffeine-addled raccoon with a nice setup.`,
  `{{hour}} peak, {{pct}}% nocturnal. The bags under your eyes have bags. We can see them from here.`,
];

const PRESSURE_DARK = [
  `{{swing}} bar swing. That needle swung harder than a bad first date.`,
  `{{swing}} bar chaos. The gauge told the truth. The puck told everything else.`,
  `{{swing}} bar swing. If prep were sex, the puck left mid-act. Loudly.`,
  `Peak {{swing}} bar. Drama in bar units. We converted it to therapy hours.`,
  `{{swing}} bar. The needle had a nervous breakdown on camera. We all saw it.`,
  `{{swing}} bar swing. Your prep is having a crisis. Your prep is you.`,
];

const DIALIN_DARK = [
  `{{n}} tries on "{{bean}}" before a 4★. Expensive lesson. The bag's ashes are weeping.`,
  `{{n}} attempts on "{{bean}}". You chased the shot. The shot ran. Classic ending.`,
  `"{{bean}}" cost {{n}} pulls before decency. Wallet remembers. Tongue forgave. Pride never will.`,
  `{{n}} warm-ups on "{{bean}}". The dial moved. Pride limped. The bag emptied crying.`,
  `"{{bean}}" took {{n}} to hit four stars. That's not dialing in, that's a hostage negotiation.`,
  `{{n}} attempts on "{{bean}}" before 4★. The bean gave consent the tenth time. Reluctantly.`,
];

function tierPool(tier: RoastTier, spicy: string[], medium: string[], mild: string[]): string[] {
  if (tier === "spicy") return spicy;
  if (tier === "medium") return medium;
  return mild;
}

/** Maps metrics tier + user roast profile to a pickable line pool. */
export function poolForRoast(
  roastProfile: RoastProfile,
  tier: RoastTier,
  spicy: readonly string[],
  medium: readonly string[],
  mild: readonly string[],
  darkExtra: readonly string[] = [],
): string[] {
  if (roastProfile === "light") {
    if (tier === "spicy") return [...mild, ...medium];
    if (tier === "medium") return [...mild, ...medium];
    return [...mild];
  }
  if (roastProfile === "dark") {
    const hotTier: RoastTier = tier === "mild" ? "medium" : "spicy";
    const base = tierPool(hotTier, [...spicy], [...medium], [...mild]);
    return darkExtra.length ? [...base, ...darkExtra] : base;
  }
  return tierPool(tier, [...spicy], [...medium], [...mild]);
}

export function pickIntroTitle(rng: () => number, roastProfile: RoastProfile): string {
  if (roastProfile === "dark") {
    return pick(rng, [...INTRO_TITLES, ...INTRO_TITLES_DARK]);
  }
  return pick(rng, INTRO_TITLES);
}

export function pickIntroEmptyBody(rng: () => number, roastProfile: RoastProfile, year: number): string {
  const pool =
    roastProfile === "light" ? INTRO_EMPTY_LIGHT : roastProfile === "dark" ? INTRO_EMPTY_DARK : INTRO_EMPTY;
  return fillTemplate(pick(rng, pool), { year });
}

export function pickIntroOkBody(
  rng: () => number,
  roastProfile: RoastProfile,
  year: number,
  total: number,
): string {
  const tpl = pick(rng, introTemplatesForProfile(roastProfile, total));
  return fillTemplate(tpl, {
    year,
    total,
    plural: total === 1 ? "" : "s",
  });
}

/** When to roast missing / sparse ratings (middle slide). */
export function unratedRoastMode(m: WrappedMetrics): "zero" | "low" | null {
  if (m.totalShots === 0) return null;
  if (m.ratedCount === 0) return "zero";
  if (m.totalShots >= 6 && (m.ratingCoveragePercent ?? 100) < 40) return "low";
  return null;
}

export function pickUnratedSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  mode: "zero" | "low",
  ctx: { year: number; total: number; rated: number; unrated: number; pct: string },
): { title: string; body: string; stat: string } {
  const vars: TemplateVars = {
    ...ctx,
    plural: ctx.total === 1 ? "" : "s",
  };
  if (mode === "zero") {
    const pool = poolForRoast(roastProfile, tier, UNRATED_ZERO_SPICY, UNRATED_ZERO_MEDIUM, UNRATED_ZERO_MILD, UNRATED_ZERO_DARK);
    return {
      title: pick(rng, UNRATED_TITLES),
      body: fillTemplate(pick(rng, pool), vars),
      stat: "0★ rated",
    };
  }
  const pool = poolForRoast(roastProfile, tier, UNRATED_LOW_SPICY, UNRATED_LOW_MEDIUM, UNRATED_LOW_MILD, UNRATED_LOW_DARK);
  return {
    title: pick(rng, UNRATED_TITLES),
    body: fillTemplate(pick(rng, pool), vars),
    stat: `${ctx.pct}% rated`,
  };
}

export function pickProfileSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  shotProfile: string,
  count: number,
): { title: string; body: string } {
  const pool = poolForRoast(roastProfile, tier, PROFILE_SPICY, PROFILE_MEDIUM, PROFILE_MILD, PROFILE_DARK);
  return {
    title: pick(rng, PROFILE_TITLES),
    body: fillTemplate(pick(rng, pool), { profile: shotProfile, count }),
  };
}

export function pickRatingSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  avg: string,
  avgStat: string,
): { title: string; body: string; stat: string } {
  const pool = poolForRoast(roastProfile, tier, RATING_SPICY, RATING_MEDIUM, RATING_MILD, RATING_DARK);
  return {
    title: pick(rng, RATING_TITLES),
    body: fillTemplate(pick(rng, pool), { avg }),
    stat: `${avgStat}★`,
  };
}

export function pickBadSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  bad: number,
): { title: string; body: string; stat: string } {
  const pool = poolForRoast(roastProfile, tier, BAD_SPICY, BAD_MEDIUM, BAD_MILD, BAD_DARK);
  return {
    title: pick(rng, BAD_TITLES),
    body: fillTemplate(pick(rng, pool), { bad }),
    stat: String(bad),
  };
}

export function pickBalanceSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  bitter: number,
  sour: number,
  balanced: number,
): { title: string; body: string } | null {
  if (bitter + sour + balanced <= 0) return null;
  const vars = { bitter, sour, balanced };
  let body: string;
  if (bitter >= sour && bitter >= balanced) {
    const pool = poolForRoast(
      roastProfile,
      tier,
      BALANCE_BITTER_SPICY,
      BALANCE_BITTER_MEDIUM,
      BALANCE_BITTER_MILD,
      BALANCE_BITTER_DARK,
    );
    body = fillTemplate(pick(rng, pool), vars);
  } else if (sour >= balanced) {
    const pool = poolForRoast(
      roastProfile,
      tier,
      BALANCE_SOUR_SPICY,
      BALANCE_SOUR_MEDIUM,
      BALANCE_SOUR_MILD,
      BALANCE_SOUR_DARK,
    );
    body = fillTemplate(pick(rng, pool), vars);
  } else {
    const winPool =
      roastProfile === "light"
        ? [...BALANCE_WIN_LIGHT]
        : roastProfile === "dark"
          ? [...BALANCE_WIN, ...BALANCE_WIN_DARK]
          : [...BALANCE_WIN];
    body = fillTemplate(pick(rng, winPool), vars);
  }
  return { title: pick(rng, BALANCE_TITLES), body };
}

export function pickPeakSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  hourLabel: string,
  nightFrac: number | null,
): { title: string; body: string; stat: string } | null {
  if (nightFrac != null && nightFrac >= 0.35) {
    const pool = poolForRoast(
      roastProfile,
      tier,
      PEAK_NIGHT_SPICY,
      PEAK_NIGHT_MEDIUM,
      PEAK_NIGHT_MILD,
      PEAK_NIGHT_DARK,
    );
    const pct = Math.round(nightFrac * 100);
    return {
      title: pick(rng, PEAK_TITLES),
      body: fillTemplate(pick(rng, pool), { hour: hourLabel, pct }),
      stat: hourLabel,
    };
  }
  return {
    title: pick(rng, PEAK_TITLES),
    body: fillTemplate(pick(rng, PEAK_DAY), { hour: hourLabel }),
    stat: hourLabel,
  };
}

export function pickPressureSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  swing: number,
  swingStat: string,
): { title: string; body: string; stat: string } {
  const pool = poolForRoast(roastProfile, tier, PRESSURE_SPICY, PRESSURE_MEDIUM, PRESSURE_MILD, PRESSURE_DARK);
  const s = swing.toFixed(2);
  return {
    title: pick(rng, PRESSURE_TITLES),
    body: fillTemplate(pick(rng, pool), { swing: s }),
    stat: `${swingStat} bar`,
  };
}

export function pickDialinSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  tier: RoastTier,
  bean: string,
  n: number,
): { title: string; body: string; stat: string } {
  const pool = poolForRoast(roastProfile, tier, DIALIN_SPICY, DIALIN_MEDIUM, DIALIN_MILD, DIALIN_DARK);
  return {
    title: pick(rng, DIALIN_TITLES),
    body: fillTemplate(pick(rng, pool), { bean, n }),
    stat: String(n),
  };
}

export function pickBeanSlide(
  rng: () => number,
  roastProfile: RoastProfile,
  bean: string,
  count: number,
): { title: string; body: string; stat: string } {
  const linePool =
    roastProfile === "light"
      ? [...BEAN_LINES_LIGHT]
      : roastProfile === "dark"
        ? [...BEAN_LINES, ...BEAN_DARK]
        : [...BEAN_LINES];
  return {
    title: pick(rng, BEAN_TITLES),
    body: fillTemplate(pick(rng, linePool), { bean, count }),
    stat: `${count}×`,
  };
}

export function pickOutro(rng: () => number, roastProfile: RoastProfile, year: number): { title: string; body: string; subtitle: string } {
  const bodyPool =
    roastProfile === "light" ? OUTRO_LINES_LIGHT : roastProfile === "dark" ? [...OUTRO_LINES, ...OUTRO_DARK] : OUTRO_LINES;
  return {
    title: pick(rng, OUTRO_TITLES),
    subtitle: `${year} · Gaggimate Wrapped`,
    body: pick(rng, bodyPool),
  };
}

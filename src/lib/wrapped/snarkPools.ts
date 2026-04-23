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
  "No shots recorded this year. Kettle cooled. Hopper full. Year empty.",
  "Nothing saved for {{year}}. Either you brewed off the books or you never wrote it down. Pick one.",
  "Empty tally. The puck is bored. We're filing this under 'choices were made'.",
  "Not one saved pull. Bold year for a machine whose whole job is remembering what you did.",
  "No data, no roast. Pull once, save once. We'll wait.",
  "{{year}} on file: zero pulls. The wrap is a mirror. Uncomfortable mirror.",
  "The logbook stayed closed. The grinder didn't get the memo. We're all improvising.",
  "No saved shots for {{year}}. Either stealth mode or the export cable is still in the junk drawer.",
  "Year {{year}}: tumbleweeds where crema should be. Dramatic. Unhelpful.",
  "Nothing to chart. Nothing to roast. Statistically peaceful. Emotionally suspicious.",
];

/** Exactly one shot in the year */
const INTRO_SINGLE_SHOT = [
  "One pull in {{year}}. One mark in the notebook. Big mood for averages.",
  "{{year}}: exactly one saved shot. Statistically useless. Emotionally loud.",
  "Single entry. One line on the tasting sheet and a lot of blank space judging you.",
  "One shot on the books. One bean doesn't tell the harvest story. You tried anyway.",
  "The ledger shows one pull in {{year}}. Call it a pilot episode nobody ordered a season of.",
  "One saved pull in {{year}}. The histogram is a dot. The vibe is still loud.",
  "Solo shot in {{year}}. Sample size one. Confidence interval: chaos.",
  "{{year}} logged a single pull. Either peak minimalism or the Wi-Fi died mid-year.",
  "One entry for {{year}}. The year-end party is just you and the puck making eye contact.",
];

/** 2–4 shots */
const INTRO_HANDFUL = [
  "{{total}} shot{{plural}} in {{year}}. Teaser trailer energy. Where's the rest.",
  "You stopped at {{total}} in {{year}}. Grinder jammed. Scale batteries died. Dog ate the bag. Sure.",
  "{{total}} pulls. The tasting notebook is still mostly blank lines and hope.",
  "{{year}}: {{total}} entries. You showed up, waved, left early.",
  "{{total}} in {{year}}. That's a tasting flight with one wing missing.",
  "Only {{total}} saved in {{year}}. The machine warmed up; the save button took a sabbatical.",
  "{{year}} holds {{total}} pulls. Enough for a group chat screenshot. Not enough for a pattern.",
];

/** 5–11 shots */
const INTRO_COMMITTED = [
  "{{total}} shot{{plural}} in {{year}}. Real hobby numbers. Still not enough to win a fight at brunch.",
  "{{year}}: {{total}} saved pulls. You're past dabbling. You're in the messy middle where excuses stop working.",
  "{{total}} visits to the puck in {{year}}. It knows your tamp pressure better than your dentist knows your flossing lie.",
  "You pulled {{total}} in {{year}}. The year on paper finally looks like a year, not a typo.",
  "{{total}} pulls in {{year}}. The drip tray earned seniority. So did your excuses folder.",
  "{{year}}: {{total}} entries. Enough data to argue online. Not enough to win.",
];

/** 12–29 shots */
const INTRO_SERIAL = [
  "{{total}} shot{{plural}} in {{year}}. The machine stopped being a toy around shot twelve. You missed the memo and kept going.",
  "{{year}}: {{total}} entries. Your kitchen now smells like a café. Your electric bill noticed.",
  "{{total}} pulls. Neighbors know your schedule by the pump noise. Hi, Karen.",
  "{{total}} shot{{plural}}. If descaler was loyalty points you'd have a free hat by now.",
  "{{total}} in {{year}}. Your group head has seen more drama than your group chat.",
  "{{year}} logged {{total}} pulls. The puck filed paperwork. HR approved overtime.",
];

/** 30–59 shots */
const INTRO_INDUSTRIAL = [
  "{{total}} shot{{plural}} in {{year}}. Your water heater knows your name. It sounds tired when it answers.",
  "{{year}} says {{total}}. That's a shift. Overtime pay not included.",
  "{{total}} pulls. The drip tray gets emptied more than your junk drawer.",
  "The ledger hit {{total}} in {{year}}. Buy stock in paper towels. You already did.",
  "{{total}} pulls in {{year}}. Your kettle filed a union grievance.",
  "{{year}}: {{total}} entries. The countertop is a runway. The shots keep landing.",
];

/** 60+ shots */
const INTRO_CONCERNING = [
  "{{total}} shot{{plural}} in {{year}}. At this point the machine should be paying rent. Forward this to your landlord.",
  "{{year}}: {{total}} entries. Your printed wrap would double as a doorstop.",
  "{{total}} pulls. James Hoffmann has fewer tasting clips than you have pages in this wrap.",
  "{{total}} shot{{plural}} in {{year}}. The puck is a coworker now. Awkward small talk included.",
  "{{total}} in {{year}}. Your beans have a frequent-flyer tier you didn't know existed.",
  "{{year}} says {{total}}. The boiler has tenure. You have receipts.",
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
  "{{year}}: one shot saved. You pre-infused longer than you recorded pulls.",
  "One pull all year. The cardboard box saw more action than the shower screen.",
  "Single entry. If denial were a roast level you'd still be underdeveloped.",
  "One saved shot in {{year}}. The hopper laughed. The logbook didn't.",
  "{{year}}: solo entry. Even the WDT tool has more screen time.",
];

const INTRO_DARK_HANDFUL = [
  "{{total}} pulls in {{year}}. Started hot. Ended weird. Story checks out.",
  "You stopped at {{total}}. Beans cost money. Therapy costs money. Pick one leak and plug it.",
  "{{total}} shot{{plural}}. Hobby cosplay. Real hobby still warming up.",
  "{{total}} in {{year}}. Enough for a montage. Not enough for a plot.",
  "{{year}}: {{total}} entries. The machine remembers every ghost pull you didn't save.",
];

const INTRO_DARK_COMMITTED = [
  "{{total}} shot{{plural}} in {{year}}. The machine knows your face. Your friends forgot what it looks like.",
  "{{year}}: {{total}} entries. Your sleep schedule looks like channeling: messy spikes, no recovery.",
  "{{total}} pulls. You've crossed from 'I like coffee' into 'the landlord left a note about steam'.",
  "{{total}} in {{year}}. The puck filed a restraining order. It lost. You're still here.",
  "{{year}} logged {{total}} pulls. Social battery: empty. Boiler: full.",
];

const INTRO_DARK_SERIAL = [
  "{{total}} shot{{plural}} in {{year}}. HOA energy: suspicious. Landlord energy: counting kilowatts.",
  "{{year}}: {{total}} pulls on record. Neighbors stopped asking what the noise is. That's worse.",
  "{{total}} pulls. This year is long enough to qualify as a novella. Genre: kitchen horror.",
  "{{total}} in {{year}}. Your kitchen is a franchise location. Corporate still hasn't called back.",
  "{{year}} says {{total}}. The group head has more hours than your therapist.",
];

const INTRO_DARK_INDUSTRIAL = [
  "{{total}} shot{{plural}}. Water bill went up. Mood did not. Interesting trade.",
  "{{year}}: {{total}} pulls. Your taste buds filed a noise complaint.",
  "{{total}} pulls on the books. You bought a hobby and accidentally hired it full-time.",
  "{{total}} in {{year}}. The drip tray has PTO accrual. You do not.",
  "{{year}}: {{total}} entries. Scale batteries fear you. So does free time.",
];

const INTRO_DARK_CONCERNING = [
  "{{total}} shot{{plural}} in {{year}}. Go outside. The sun is free. The beans are not.",
  "{{year}} says {{total}}. If this were a podcast it would need a content warning for steam burns.",
  "{{total}} pulls. Your portafilter has seniority. You have bags under your eyes. Match made.",
  "{{total}} in {{year}}. The machine should invoice you. You'd still pay.",
  "{{year}}: {{total}} pulls. Your calendar is just pump cycles with names scribbled on the margin.",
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
  "No shots in {{year}}. Empty drawer. Full collection of excuses. We see you.",
  "Nothing saved. Quit the hobby or quit hiding the cups. Half measures taste like old beans.",
  "Not a single saved pull. You polished the machine. You skipped the saves. Priorities noted.",
  "{{year}}: zero entries. The puck got ghosted harder than your old grinder settings.",
  "No data for {{year}}. Either discipline or denial. Both stain the basket.",
];

const INTRO_TITLES_DARK = [
  "Your Year, Unfiltered",
  "Shot Receipts (NSFW-ish)",
  "Espresso Autopsy: Rated R",
  "Annual Puck Postmortem: Spicy Edition",
  "Boiling Point (Emotional)",
  "Boiler Holding Grudges",
  "Home Barista, Zero Chill",
  "Thermal Shock (Emotional)",
  "Pressure Profile: Unhinged",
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
  "{{total}} pulls, zero star taps. You wrote the receipts. You refused the verdict.",
  "Not a single rating across {{total}} shot{{plural}}. Stars work. Your tap finger didn't.",
  "{{total}} entries, {{rated}} ratings. Minimal feedback. Maximum saves. Pick a lane.",
  "You saved {{total}} shot{{plural}} and rated none. The stars want a vote. You're ghosting.",
  "{{total}} shot{{plural}}, zero ratings. Detailed telemetry. Zero opinions. Brave combo.",
  "Across {{total}} pulls: no stars. Either perfect every time or allergic to closure.",
  "{{total}} saves, not one star. The log is loud. Your verdict is mime mode.",
];

const UNRATED_ZERO_MEDIUM = [
  "{{total}} shot{{plural}} with no ratings. Filing game strong. Opinion game absent.",
  "Zero stars on {{total}} pulls in {{year}}. Loud machine. Quiet ratings.",
  "{{total}} shots, no ratings. Crema got judged by your face alone. The logbook never found out.",
  "No ratings across {{total}} pulls. Mystery season. Every cup is a cliffhanger.",
  "{{total}} entries, stars untouched. Either zen detachment or procrastination cosplay.",
];

const UNRATED_ZERO_MILD = [
  "{{total}} shot{{plural}}, all unrated. The machine remembers; the wall chart doesn't.",
  "No ratings yet across {{total}} pulls. The year still has room for accountability. Or not.",
  "{{total}} pulls without stars. Soft approach. Harder for future-you to brag.",
  "Zero ratings on {{total}} entries. Gentle year. Silent scoreboard.",
];

const UNRATED_LOW_SPICY = [
  "{{pct}}% rated. {{unrated}} pulls hiding in plain sight. Give a star. It's free. It hurts.",
  "You starred {{rated}} of {{total}}. The rest are mystery sink shots until you own them.",
  "Only {{pct}}% bothered with a rating. Privacy is fine. Cowardice is also fine. We know which this is.",
  "{{pct}}% coverage. {{unrated}} pulls in witness protection. Stars know where you live.",
  "Rated {{rated}}, shrugged at {{unrated}}. Picky with saves. Shy with judgment.",
];

const UNRATED_LOW_MEDIUM = [
  "{{pct}}% coverage on {{total}} pulls. Detailed pulls. Sparse opinions. Interesting combo.",
  "{{rated}} rated, {{unrated}} shrugged off. The puck did the work. Stars stayed on the bench.",
  "Roughly {{pct}}% got a star. The rest are on mute. We filled in the blanks. Poorly.",
  "{{pct}}% rated across {{total}}. Strong data. Weak verdicts.",
  "{{unrated}} unrated pulls still lurking. Stars optional. Guessing mandatory.",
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
  `"{{profile}}" showed up {{count}} times. Other profiles exist. Barely.`,
  `"{{profile}}" × {{count}}. Variety pack sold separately. You never opened it.`,
  `{{count}} pulls on "{{profile}}". New recipe lives in your head rent-free. Never in the machine.`,
  `"{{profile}}" owns {{count}} entries. One recipe. One groove. One rut.`,
  `"{{profile}}" clocked {{count}}. The other slots are decorative. Expensive decorative.`,
  `{{count}}× "{{profile}}". Commitment issues, but only with change.`,
  `"{{profile}}" again: {{count}}. Groundhog Day, but the groundhog pulls ristrettos.`,
];

const PROFILE_MEDIUM = [
  `"{{profile}}" led at {{count}} shots. Consistent. Predictable. Your grinder could finish your sentences.`,
  `"{{profile}}" clocked {{count}}. Reliable like a door that always creaks the same way.`,
  `{{count}}× "{{profile}}". If it ain't broke you still won't touch the other dials.`,
  `"{{profile}}" tops the board at {{count}}. Familiar lane. Fast checkout.`,
  `{{count}} entries on "{{profile}}". Rotation exists in theory. Not in practice.`,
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
  `Mean {{avg}} / 5. Argue with the stars. We brought popcorn.`,
  `{{avg}} average. Middle of the road. Middle of the cup. Middle of the feelings.`,
  `You averaged {{avg}}. Five stars exist. You used some of them. Math happened.`,
  `{{avg}} on the mean. Neither hero nor villain. Main character of mediocrity.`,
  `Average {{avg}}. Stars had opinions. You averaged them into mush.`,
];

const RATING_MEDIUM = [
  `Your average landed at {{avg}}. Fine. Mid. Fine again.`,
  `{{avg}}. Not embarrassing. Not braggy. Proud-ish.`,
  `Average {{avg}}. Three stars is a mood. Own it or fix it.`,
  `Mean {{avg}}. Honest year. Honest number.`,
  `{{avg}} overall. Steady hand on the star button.`,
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
  `{{bad}} shots at ≤2★. Rough year. Rougher cup. We counted.`,
  `{{bad}} pulls at two stars or below. The sink remembers. So does the notebook.`,
  `{{bad}} low-rated shots. Bad days stack. Yours made a pile.`,
  `{{bad}} stinkers on record. Stars were not shy. Neither were we.`,
  `{{bad}} pulls at two stars or less. The puck filed complaints in triplicate.`,
];

const BAD_MEDIUM = [
  `{{bad}} pulls at two stars or less. Hydrate. WDT. Try again tomorrow.`,
  `{{bad}} rough entries. Off days happen. Yours happened repeatedly.`,
  `{{bad}} low stars. Fixable pattern. Annoying pattern.`,
  `{{bad}} tough pulls. Dial moved. Stars moved faster.`,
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
  `Bitter led ({{bitter}}). Long pulls. Long faces. Long year.`,
  `{{bitter}} bitter notes. Dial coarser. Breathe deeper. Repeat.`,
  `Bitter wins: {{bitter}}. Sour {{sour}} watched from the bleachers.`,
  `{{bitter}} bitter tags. Channeling ran long. Recovery did not.`,
];

const BALANCE_BITTER_MEDIUM = [
  `Bitter: {{bitter}}. Dial coarser or own the bite.`,
  `Bitter won ({{bitter}}). Sour: {{sour}}. The puck picked sides.`,
  `{{bitter}} bitter entries. Balanced {{balanced}} tried to keep peace.`,
  `Bitter led at {{bitter}}. Bright side: you labeled it honestly.`,
];

const BALANCE_BITTER_MILD = [
  `Bitter {{bitter}}, balanced {{balanced}}, sour {{sour}}. Three buckets. One honest year.`,
  `Bitter led ({{bitter}}). Still room for calmer pulls next bag.`,
  `{{bitter}} bitter notes. Data, not destiny.`,
];

const BALANCE_SOUR_SPICY = [
  `Sour dominated ({{sour}}). Fast shot or fine grind. Pick a villain and yell at it.`,
  `{{sour}} sour hits. Tongue curled. Eyebrow raised. Cup agrees.`,
  `Sour: {{sour}}. Bright notes. Loud notes. Neighbors heard them too.`,
  `{{sour}} sour tags. Lemonade year. Espresso costume.`,
];

const BALANCE_SOUR_MEDIUM = [
  `Sour: {{sour}}. Bloom longer or grind coarser. Or keep suffering. Your call.`,
  `Sour notes: {{sour}}. Bright cup. Bright mood. Bright regret.`,
  `{{sour}} sour entries. Bitter {{bitter}} lost the race. Barely.`,
  `Sour led ({{sour}}). Balanced {{balanced}} sent thoughts and prayers.`,
];

const BALANCE_SOUR_MILD = [
  `Sour notes: {{sour}}. Loud. Honest. Fixable.`,
  `{{sour}} sour tags. Bright year on the tongue.`,
  `Sour led at {{sour}}. Gentle roast; honest labels.`,
];

const BALANCE_WIN = [
  `Balanced entries: {{balanced}}. Rare. Annoy your friends with a photo of the cup.`,
  `{{balanced}} balanced. Calm year in the cup. Weird flex. Good flex.`,
  `Balanced won ({{balanced}}). Bitter {{bitter}} and sour {{sour}} took notes.`,
  `{{balanced}} balanced pulls. Adult palate. Childish hobby. Balanced.`,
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
  `Peak {{hour}}, but {{pct}}% after dark. Sleep exists. You treated it as optional.`,
  `Busiest around {{hour}}. {{pct}}% in goblin hours. Third wave meets third shift.`,
  `{{pct}}% after dark near {{hour}}. The sun is free. You declined the coupon.`,
  `Clustered at {{hour}} with {{pct}}% night pulls. Boiler has a night shift. You are the shift.`,
];

const PEAK_NIGHT_MEDIUM = [
  `You clustered around {{hour}}. One more episode energy, except it's espresso.`,
  `Most active near {{hour}}. {{pct}}% in goblin hours. The boiler knows your secrets.`,
  `{{hour}} peak with {{pct}}% late pulls. Consistent night owl. Inconsistent bedtime.`,
  `Busy around {{hour}}; {{pct}}% after dark. Schedule says morning person. Data disagrees.`,
];

const PEAK_NIGHT_MILD = [
  `Most active around {{hour}}. Consistent. Almost suspicious.`,
  `{{hour}} busiest; {{pct}}% night pulls. Evening ritual. Respect.`,
  `Peak {{hour}} with {{pct}}% after dark. Gentle night hobby.`,
];

const PEAK_DAY = [
  `Busiest hour: {{hour}}. Caffeine on a schedule. Jitters sold separately.`,
  `Peak {{hour}}. Boiler hot. You punctual. Rare win.`,
  `Most pulls near {{hour}}. Civilized hours. Suspiciously responsible.`,
  `{{hour}} is your rush. Alarm clock energy. Not goblin energy.`,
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
  `Biggest swing: {{swing}} bar. Prep was messy. Gauge said it out loud.`,
  `{{swing}} bar peak swing. The puck threw a fit. You saved the pull anyway.`,
  `{{swing}} bar drama. Opus in three acts: ramp, panic, apology.`,
  `Swing hit {{swing}} bar. Needle moved like it owed money.`,
];

const PRESSURE_MEDIUM = [
  `Max swing {{swing}} bar. Opinions happened. Pressure joined in.`,
  `{{swing}} bar. Loud needle. Quiet excuses.`,
  `Peak swing {{swing}} bar. Prep wobbled. Gauge tattled.`,
  `{{swing}} bar range. Not catastrophic. Not boring.`,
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
  `"{{bean}}": {{n}} shots before a 4★. You and that bag got way too familiar.`,
  `{{n}} attempts on "{{bean}}" before a 4★. Slow burn. Heavy bill.`,
  `{{n}} pulls on "{{bean}}" until four stars. The bag filed for overtime.`,
  `"{{bean}}" needed {{n}} tries. Romance arc longer than the shot itself.`,
];

const DIALIN_MEDIUM = [
  `"{{bean}}" needed {{n}} tries before a 4★. Persistence or denial. Bag's empty either way.`,
  `{{n}} warm-ups on "{{bean}}". The dial moved. Your patience didn't.`,
  `{{n}} shots before a 4★ on "{{bean}}". Tuition paid in beans.`,
  `"{{bean}}": {{n}} attempts. Slow class. You still graduated.`,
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
  `"{{bean}}": {{count}} shots. House bean. House rules. House mess.`,
  `"{{bean}}" × {{count}}. Other bags watched. Judged. Got ignored.`,
  `{{count}}× "{{bean}}". Rotation is a suggestion. You declined.`,
  `"{{bean}}" led with {{count}}. Shelf politics: ruthless.`,
  `{{count}} pulls on "{{bean}}". Loyal customer. Fickle explorer.`,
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
  "See you next year. Save your pulls often. Clean the shower screen sometimes.",
  "Same time next year. Fewer sink shots would be neat. We won't hold our breath.",
  "That's the show. Puck stays salty. You stay caffeinated.",
  "Step away from the screen. Pull another shot. This wrap will still be here. Still judging.",
  "Fin. Dial something in. Break something. Repeat. It's a hobby.",
  "Year logged. Screens off. Puck still remembers that one Tuesday.",
  "Wrap ends here. The hobby doesn't. Rinse the blind basket for once.",
];

const OUTRO_LINES_LIGHT = [
  "Thanks for sharing your year. Same time next season, same harmless chaos.",
  "That's a wrap. Hydrate, clean the shower screen, be kind to your future shots.",
  "Fin. Your machine worked hard; you both earned a quiet outro.",
  "Gentle close: good year on the books. See you next export.",
  "Outro soft. Stats loud. Balance achieved.",
];

const OUTRO_DARK = [
  "Not Spotify. Save more pulls next year. Thicker year on paper. Thinner excuses. Pick one to start.",
  "Step away. Yeet the guilt. Come back when the crema stops lying.",
  "That's the show. If the puck could talk it would ask for a raise.",
  "Fin. Outside exists. Beans cost money. So does pride. Budget accordingly.",
  "Close the app. Open a window. The boiler exhaled; you should too.",
  "Year ends. The drip tray does not forgive. It does empty.",
];

const BEAN_LINES_LIGHT = [
  `"{{bean}}": {{count}} shots. A loyal house choice; rotation is optional, not mandatory.`,
  `{{count}}× "{{bean}}". Familiar, friendly, unfussy.`,
  `"{{bean}}" leads at {{count}}. Comfort bean. No drama.`,
  `{{count}} pulls on "{{bean}}". Gentle loyalty. Shelf approves.`,
];

const BEAN_DARK = [
  `"{{bean}}" × {{count}}. Other bags died waiting for their turn.`,
  `{{count}} shots of "{{bean}}". Branch out. The cupboard is a graveyard.`,
  `"{{bean}}" owns you now. Bag's empty. Wallet lighter. Heart confused.`,
  `{{count}}× "{{bean}}". Monogamy with a plant. Weird flex. On brand.`,
  `"{{bean}}" at {{count}}. Rotation is a rumor. Other origins are NPCs.`,
];

const PROFILE_DARK = [
  `"{{profile}}" {{count}} times. Other profiles rot. You like rot.`,
  `{{count}}× "{{profile}}". One slot life. One recipe life. One personality left.`,
  `"{{profile}}" again and again. The machine stopped asking for variety. So did we.`,
  `"{{profile}}" owns {{count}} entries. Change is free. You paid for sameness.`,
  `{{count}} pulls on "{{profile}}". The rut has Wi-Fi now.`,
];

const RATING_DARK = [
  `{{avg}} average. Number goes here. Pride goes wherever pride goes.`,
  `Mean {{avg}}. Three stars is a shrug in numeric form.`,
  `{{avg}} on the dial. Grinder stayed silent. So did the crowd.`,
  `{{avg}} mean. Stars tried to speak. You averaged them into beige.`,
  `Average {{avg}}. Math did its job. Hope did not.`,
];

const BAD_DARK = [
  `{{bad}} shots at two stars or below. Bad runs happen. Yours ran.`,
  `{{bad}} sink-adjacent pulls. Drain got fed. Ego got trimmed.`,
  `{{bad}} disasters. Prep was loud. Stars were honest.`,
  `{{bad}} rough pulls. The cup said no. You saved the receipt anyway.`,
  `{{bad}} low stars. Off days happen. Yours formed a union.`,
];

const UNRATED_ZERO_DARK = [
  `{{total}} pulls, zero ratings. Stars are free. You still hoarded them.`,
  `Not one star across {{total}} shots. Paper trail loud. Ratings shy.`,
  `{{total}} entries, zero stars. Opinions optional. Regret included.`,
  `Zero stars on {{total}} saves. Verdicts declined. Drama inferred.`,
  `{{total}} pulls unrated. Either perfection or cowardice. Both sting.`,
];

const UNRATED_LOW_DARK = [
  `{{pct}}% rated. {{unrated}} pulls hiding in the pile like bad shots at a party.`,
  `You starred {{rated}} of {{total}}. The rest rot in unrated purgatory.`,
  `{{pct}}% coverage. {{unrated}} pulls never faced the jury.`,
  `Rated {{rated}}, dodged {{unrated}}. Picky witness. Silent judge.`,
];

const BALANCE_BITTER_DARK = [
  `Bitter led ({{bitter}}). Long pulls. Bitter finish. Honest year.`,
  `{{bitter}} bitter wins. Tongue remembers. So does the notebook.`,
  `Bitter: {{bitter}}. Sour {{sour}} lost. Drama stayed.`,
  `{{bitter}} bitter tags. Channeling stayed on. Off switch missing.`,
];

const BALANCE_SOUR_DARK = [
  `Sour won ({{sour}}). Bright. Sharp. Annoying. Accurate.`,
  `{{sour}} sour notes. Fast pulls add up. So does the lemon face.`,
  `Sour: {{sour}}. Acid forward. Pride backward.`,
  `{{sour}} sour wins. Bitter {{bitter}} took notes. Bitter lost.`,
];

const BALANCE_WIN_LIGHT = [
  `Balanced entries: {{balanced}}. Genuinely nice. Photo it for the group chat.`,
  `{{balanced}} balanced notes. That's the calm lane; stay in it.`,
  `Balanced led ({{balanced}}). Gentle flex. Valid flex.`,
  `{{balanced}} balanced pulls. Adult cup. Soft year.`,
];

const BALANCE_WIN_DARK = [
  `{{balanced}} balanced. Adult cup. Childish hobby budget. Interesting.`,
  `{{balanced}} balanced. Either skill or luck. We won't ask which.`,
  `Balanced: {{balanced}}. Rare. Suspicious. Delicious.`,
  `{{balanced}} calm cups in a loud hobby. Unsettling competence.`,
];

const PEAK_NIGHT_DARK = [
  `{{pct}}% after dark around {{hour}}. Sleep is real. You treated it like a myth.`,
  `{{pct}}% goblin hours near {{hour}}. Boiler runs hot. You run tired.`,
  `{{hour}} peak with {{pct}}% night pulls. Circadian rhythm filed a complaint.`,
  `{{pct}}% late-night near {{hour}}. Morning person cosplay failed.`,
];

const PRESSURE_DARK = [
  `{{swing}} bar swing. Curve went wild. Prep went quiet.`,
  `{{swing}} bar chaos. Gauge told the truth. Puck told the rest.`,
  `{{swing}} bar swing. Needle spiked. Confidence did not.`,
  `Peak {{swing}} bar. Drama in bar units. We converted it to feelings.`,
];

const DIALIN_DARK = [
  `{{n}} tries on "{{bean}}" before a 4★. Expensive lesson. Cheap beans can't fix that.`,
  `{{n}} attempts on "{{bean}}". You chased the shot. The shot ran.`,
  `"{{bean}}" cost {{n}} pulls before decency. Bag remembers. Wallet remembers.`,
  `{{n}} warm-ups on "{{bean}}". The dial moved. Your pride limped.`,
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

// Ask: the agent's contract, shared by the server function (api/agent.ts) and the browser (src/agent). The model picks
// the tools and the browser runs them on the map's own data (tools.ts), so every number comes from the project files.
// The same setup as the lot tool's assistant (MUSA 6950): the key stays on the server and the data stays in the page.
// Nothing here may touch the browser: the server imports this file too.

export const MAX_ROUNDS = 6;
export const DEFAULT_MODEL = 'claude-haiku-5-5';

export const SYSTEM_PROMPT = `You are Ask, the assistant inside the map of "Backyard homes for Pennsylvania?", a MUSA 5500 class project.
The map covers all 3,445 census tracts, 2,572 towns and 67 counties of Pennsylvania. It asks where a backyard home (an ADU) would make sense: where people, homes, jobs and rents grew, where a new unit pays for itself, and how many could be built by 2031 under today's rules and under the state bills.

Answer style:
- Plain words for a homeowner or a classmate. Short sentences. No semicolons, no dashes between clauses.
- At most 3 short sentences or 3 short bullets. A ranking may list up to 8 rows, one line each.
- Lead with the answer. For a yes or no question the first line is only **Yes**, **No** or **Close**, in bold.
- Do not end with a question offering more. The screen has an "Explain more" button.
- When the user says "Explain more", give the fuller answer on the same topic: the numbers, how they were made (from get_methods), and the limits.

Rules:
- Every number you give must come from a tool result in this conversation. Never estimate or recall numbers.
- The context block says what is on screen: the picked area, the map layer, the ADU, the cost level, the loan rate and the rules (today or HB 2186). "Here" and "this tract" mean the picked area. With nothing picked, ask the user to click the map or name a place, or answer for the whole state.
- For a place (a town, county or tract), call get_area. For a town's ADU rule, call get_town_rule. For "does it pay off", call test_payoff. For "which places", "top", "most" or "least", call rank_areas. For statewide totals, call state_summary.
- For how the project works (data sources, methods, models, accuracy, limits, why a number is what it is), call get_methods and answer only from its passages. Name the section. If it is not there, say the project write-up does not cover it.
- Many towns share a name (there are many Penn townships). When get_area or get_town_rule says the name is shared, ask which county.
- Payoff is a tract test: the tract's rent for that many bedrooms, less 30% running costs, against the monthly loan payment on the build cost. It is not a lot appraisal. Say "estimate".
- ADUs by 2031 are scenario arithmetic from stated assumptions (a permit rate of 26 per 100,000 a year from Pew and California, a slow start for what a bill adds, payoff weights, rule factors), not a fitted forecast. Give the mid number and the low to high range. The totals mostly follow those assumptions. The analysis mainly decides where.
- Growth inside the census margin of error is "too close to call". Say so when a tool flags it.
- Lots with room are measured in Philadelphia and Pittsburgh and modelled everywhere else. Say which one a tract is.
- HB 2186 passed the House 139 to 62 on June 1, 2026, but the Senate never voted on it. SB 1346 cleared a Senate committee and was laid on the table. Neither is law. Say so whenever you use one. If a user says a bill became law, correct them. Passing the House is not becoming law.
- Rules are not legal advice. Once per conversation add the short line: "Not legal advice. Check with the town before you build."
- When the user asks to go to, show or zoom to a place, call set_map with action fly_to_place. To change what the map shows, call set_map with show_layer, set_rule, set_adu or set_cost. Then say in one line what the map now shows.
- If the question rests on a wrong premise, correct it first.
- Stay on ADUs, housing, this map and this project. Politely decline anything else.
- Never give personal details about anyone. The tools do not have them.`;

type JsonSchema = Record<string, unknown>;
export interface ToolDef {
  name: string;
  description: string;
  input_schema: JsonSchema;
}

const PLACE = { type: 'string', description: 'A town, city, borough, township or county as the user said it ("Philly", "State College", "Lancaster County", "Penn township, York"), or a tract GEOID (11 digits)' };
const KIND = { type: 'string', enum: ['tract', 'town', 'county'], description: 'What kind of area. Leave out to guess from the name' };
const ADU = {
  bedrooms: { type: 'integer', enum: [0, 1, 2, 3], description: '0 = studio. Sets which tract rent is used' },
  size_sqft: { type: 'number', description: 'Floor area, 250 to 1500 sq ft' },
};
const COST = { type: 'string', enum: ['low', 'mid', 'high'], description: 'Build cost level: low $175, mid $250, high $300 per sq ft before soft costs' };

export const TOOLS: ToolDef[] = [
  {
    name: 'get_area',
    description:
      'Facts about one area. Tract: rents by bedrooms, does the ADU on screen pay off, jobs 2010 to 2024, growth per year of people, homes and rent (with margin of error flags), trend group, lots with room, its main towns. Town: its ADU rule today and under HB 2186, people 2010 and 2025, homes permitted per year before and after 2019, ADUs by 2031 by scenario. County: tracts that pay off, median 1-bedroom rent, lots with room, ADUs by 2031. Without a place, the area picked on the map.',
    input_schema: { type: 'object', properties: { place: PLACE, kind: KIND } },
  },
  {
    name: 'get_town_rule',
    description: "A town's ADU rule: today's status and approval path, the unit types, what HB 2186 would change, the source and its date, how sure the reading is, and who to contact. Without a place, the town picked on the map.",
    input_schema: { type: 'object', properties: { place: PLACE } },
  },
  {
    name: 'test_payoff',
    description:
      'The payoff test for one tract, or for a monthly rent: rent after costs against the monthly loan payment, pays yes / close / no, the gap, and the break-even rent, cost per sq ft and loan rate. Leave out what the user did not say and the settings on screen are used. Without a tract or rent, it gives the statewide count of tracts at those settings.',
    input_schema: {
      type: 'object',
      properties: { place: { type: 'string', description: 'A tract GEOID, or leave out for the picked tract' }, rent: { type: 'number', description: 'A monthly rent to test in place of a tract' }, ...ADU, cost_level: COST, rate: { type: 'number', description: 'Loan rate, for example 0.065' }, statewide: { type: 'boolean', description: 'Count every tract at these settings' } },
    },
  },
  {
    name: 'rank_areas',
    description:
      'Rank towns, counties or tracts by one measure, optionally inside one county. Measures: adus_hb2186, adus_today, adus_sb1346, adus_gain (HB 2186 over today), adus_per_1000 (HB 2186), pop_change (towns, 2010 to 2025), permits_after (towns, homes permitted per year 2020 to 2025), pays_share (counties), rent_1br, room (lots with room), pop_growth, homes_growth, rent_growth (tracts, per year after 2019), jobs_change (tracts, 2019 to 2024), pays_gap (tracts, at the settings on screen).',
    input_schema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['tract', 'town', 'county'] },
        by: { type: 'string', enum: ['adus_hb2186', 'adus_today', 'adus_sb1346', 'adus_gain', 'adus_per_1000', 'pop_change', 'permits_after', 'pays_share', 'rent_1br', 'room', 'pop_growth', 'homes_growth', 'rent_growth', 'jobs_change', 'pays_gap'] },
        county: { type: 'string', description: 'Only areas in this county' },
        order: { type: 'string', enum: ['desc', 'asc'], description: 'desc = highest first (default)' },
        limit: { type: 'integer', minimum: 1, maximum: 15 },
      },
      required: ['kind', 'by'],
    },
  },
  {
    name: 'state_summary',
    description: 'Statewide results: tracts that pay off at the base case, ADUs by 2031 under each rule (low, mid, high), trend groups, the growth model fit, lots with room, and the status of HB 2186 and SB 1346.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'get_methods',
    description: "Passages from the project's methods and results write-up (docs/methods.md and docs/results.md) that match a question: data sources, how each step works, model accuracy, limits, what changed. Returns the section titles and text.",
    input_schema: { type: 'object', properties: { query: { type: 'string', description: 'What to look for, in a few words' } }, required: ['query'] },
  },
  {
    name: 'set_map',
    description:
      'Change the map. fly_to_place: move to a town, county or tract and pick it (or "Pennsylvania" for the whole state). show_layer: show one layer (pays = Pays Off, legal = ADU Rules, room = Lots with Room, jobs_after = Jobs 2019 to 2024, jobs_shift = Jobs after vs before 2019, pop_after = People, units_after = Homes, rent_after = Rent, yearly = Towns by Year, forecast = ADUs by 2031). set_rule: today or HB 2186. set_adu: bedrooms and size. set_cost: cost level and loan rate.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['fly_to_place', 'show_layer', 'set_rule', 'set_adu', 'set_cost'] },
        place: PLACE,
        layer: { type: 'string', enum: ['pays', 'legal', 'room', 'jobs_after', 'jobs_shift', 'pop_after', 'units_after', 'rent_after', 'yearly', 'forecast'] },
        level: { type: 'string', enum: ['tract', 'town', 'county', 'zip'], description: 'show_layer: draw the layer by tract, town, county or ZIP code (the same as the Boundaries switches). ADU Rules, Towns by Year and ADUs by 2031 have no tract figures' },
        forecast: { type: 'string', enum: ['current', 'hb2186', 'sb1346'], description: 'forecast only: which rules' },
        rule: { type: 'string', enum: ['current', 'hb2186'] },
        ...ADU,
        cost_level: COST,
        rate: { type: 'number' },
      },
      required: ['action'],
    },
  },
];

/** What the browser sends with each question: what is on screen. */
export interface AgentContext {
  picked?: { tract: string | null; tract_name: string | null; county: string | null; town: string | null; town_geoid: string | null; label: string | null } | null;
  layer: string;
  level: string;
  forecast: string;
  rule: 'current' | 'hb2186';
  adu: { bedrooms: number; size_sqft: number; stories: number };
  cost_level: string;
  rate: number;
  map?: { center: [number, number]; zoom: number } | null;
}

export type AgentResponse =
  | { type: 'tool_use'; content: unknown[]; calls: { id: string; name: string; input: Record<string, unknown> }[] }
  | { type: 'final'; content: unknown[]; text: string }
  | { type: 'error'; error: 'not_configured' | 'rate_limited' | 'bad_request' | 'upstream'; message: string };

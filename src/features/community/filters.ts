import { GOALS, VOCATIONS, WORLD_REGIONS, levelBandFor, type Goal, type Vocation, type WorldRegion } from "@/lib/domain";

export type TeamFilter = "" | "SOLO" | "DUO" | "QUAD";

export interface CommunityFilters {
  q: string;
  vocation: Vocation | "";
  levelMin: number | null;
  levelMax: number | null;
  goal: Goal;
  account: "FREE" | "PREMIUM" | "";
  imbuements: "yes" | "no" | "";
  world: string;
  region: WorldRegion | "";
  /** Atalho por formato de equipe: SOLO/DUO (tag da hunt) ou QUAD (4 vocações observadas). */
  team: TeamFilter;
  /** Apenas hunts que contêm a criatura boosted do dia. */
  boosted: boolean;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parseCommunityFilters(params: RawSearchParams): CommunityFilters {
  const vocationValue = first(params.vocation).toUpperCase();
  const accountValue = first(params.account).toUpperCase();
  const goalValue = first(params.goal).toUpperCase();
  const imbuementsValue = first(params.imbuements).toLowerCase();
  const teamValue = first(params.team).toUpperCase();
  const levelMin = Number.parseInt(first(params.levelMin), 10);
  const levelMax = Number.parseInt(first(params.levelMax), 10);

  return {
    q: first(params.q).trim().slice(0, 80),
    vocation: (VOCATIONS as readonly string[]).includes(vocationValue) ? (vocationValue as Vocation) : "",
    levelMin: Number.isFinite(levelMin) && levelMin > 0 ? Math.min(levelMin, 3000) : null,
    levelMax: Number.isFinite(levelMax) && levelMax > 0 ? Math.min(levelMax, 3000) : null,
    goal: (GOALS.map((goal) => goal.id) as string[]).includes(goalValue) ? (goalValue as Goal) : "XP",
    account: accountValue === "FREE" || accountValue === "PREMIUM" ? accountValue : "",
    imbuements: imbuementsValue === "yes" || imbuementsValue === "no" ? imbuementsValue : "",
    world: first(params.world).trim().slice(0, 40),
    region: (WORLD_REGIONS as readonly string[]).includes(first(params.region).toUpperCase())
      ? (first(params.region).toUpperCase() as WorldRegion)
      : "",
    team: (["SOLO", "DUO", "QUAD"] as const).includes(teamValue as "SOLO" | "DUO" | "QUAD")
      ? (teamValue as TeamFilter)
      : "",
    boosted: first(params.boosted) === "1",
  };
}

export function hasActiveFilters(filters: CommunityFilters): boolean {
  return Boolean(
    filters.q ||
      filters.vocation ||
      filters.levelMin ||
      filters.levelMax ||
      filters.account ||
      filters.imbuements ||
      filters.world ||
      filters.region ||
      filters.team ||
      filters.boosted ||
      filters.goal !== "XP",
  );
}

export function filterQuery(filters: CommunityFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.vocation) params.set("vocation", filters.vocation);
  if (filters.levelMin) params.set("levelMin", String(filters.levelMin));
  if (filters.levelMax) params.set("levelMax", String(filters.levelMax));
  if (filters.goal !== "XP") params.set("goal", filters.goal);
  if (filters.account) params.set("account", filters.account);
  if (filters.imbuements) params.set("imbuements", filters.imbuements);
  if (filters.world) params.set("world", filters.world);
  if (filters.region) params.set("region", filters.region);
  if (filters.team) params.set("team", filters.team);
  if (filters.boosted) params.set("boosted", "1");
  return params.toString();
}

export { levelBandFor };

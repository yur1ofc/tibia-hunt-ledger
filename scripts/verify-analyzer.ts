import { SAMPLE_ANALYZER_JSON, SAMPLE_ANALYZER_TEXT, parseAnalyzer } from "../src/lib/analyzer";

const json = parseAnalyzer(SAMPLE_ANALYZER_JSON);
const text = parseAnalyzer(SAMPLE_ANALYZER_TEXT);

console.log("JSON:", {
  duration: json.durationMinutes,
  xp: json.xpGained,
  loot: json.lootTotal,
  supplies: json.suppliesTotal,
  creatures: json.creatures,
  items: json.items,
  suppliesUsed: json.supplies,
  warnings: json.warnings,
});

console.log("TEXT:", {
  duration: text.durationMinutes,
  xp: text.xpGained,
  loot: text.lootTotal,
  supplies: text.suppliesTotal,
  creatures: text.creatures,
  items: text.items,
  suppliesUsed: text.supplies,
  sections: text.sections,
  warnings: text.warnings,
});

const legacy = parseAnalyzer(`Hunt Analyzer
Session data: From 2026-11-20, 18:00 to 2026-11-20, 19:32
Session: 01:32h
Loot Type: Market
XP Gained: 1,248,000
XP/h: 813,913
Loot: 486,300
Supplies: 132,400
Balance: 353,900

Killed Creatures:
Mutated Tiger  312  110  34,320
Mutated Rat  96  85  8,160

Loot:
Sabretooth  18  320  5,760
Mutated Tiger Skin  9  150  1,350
Gold Coin  486  1  486

Supplies used:
Great Health Potion  208  41,600
Mana Potion  518  25,900`);

console.log("LEGACY:", {
  duration: legacy.durationMinutes,
  xp: legacy.xpGained,
  loot: legacy.lootTotal,
  supplies: legacy.suppliesTotal,
  creatures: legacy.creatures,
  items: legacy.items,
  suppliesUsed: legacy.supplies,
  warnings: legacy.warnings,
});

const empty = parseAnalyzer("{\"foo\": 1}");
console.log("EMPTY:", empty.warnings);

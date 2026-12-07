import {
  ErosionConquerorJadeMaterial,
  ErosionConquerorT2Material,
} from "../../interface/Item.interface";

export const ErosionConquerorJadeMaterialTable: ErosionConquerorJadeMaterial[] =
  [
    {
      encLevel: 1,
      erosionFragment: 2,
      goldLotusCrown: 1000,
      gold: 5000,
    },
    {
      encLevel: 2,
      erosionFragment: 3,
      goldLotusCrown: 1000,
      gold: 5000,
    },
    {
      encLevel: 3,
      erosionFragment: 5,
      goldLotusCrown: 1000,
      gold: 5000,
    },
    {
      encLevel: 4,
      erosionFragment: 7,
      goldLotusCrown: 1000,
      gold: 5000,
    },
    {
      encLevel: 5,
      erosionFragment: 10,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 6,
      erosionFragment: 13,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 7,
      erosionFragment: 16,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 8,
      erosionFragment: 19,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 9,
      erosionFragment: 22,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 10,
      erosionFragment: 26,
      goldLotusCrown: 2000,
      gold: 5000,
    },
    {
      encLevel: 11,
      erosionFragment: 30,
      goldLotusCrown: 3000,
      gold: 5000,
    },
    {
      encLevel: 12,
      erosionFragment: 34,
      goldLotusCrown: 3000,
      gold: 5000,
    },
    {
      encLevel: 13,
      erosionFragment: 38,
      goldLotusCrown: 3000,
      gold: 5000,
    },
    {
      encLevel: 14,
      erosionFragment: 42,
      goldLotusCrown: 3000,
      gold: 5000,
    },
    {
      encLevel: 15,
      erosionFragment: 50,
      goldLotusCrown: 3000,
      gold: 5000,
    },
    {
      encLevel: 16,
      erosionFragment: 60,
      goldLotusCrown: 5000,
      gold: 5000,
    },
    {
      encLevel: 17,
      erosionFragment: 70,
      goldLotusCrown: 5000,
      gold: 5000,
    },
    {
      encLevel: 18,
      erosionFragment: 80,
      goldLotusCrown: 5000,
      gold: 5000,
    },
    {
      encLevel: 19,
      erosionFragment: 90,
      goldLotusCrown: 5000,
      gold: 5000,
    },
    {
      encLevel: 20,
      erosionFragment: 100,
      goldLotusCrown: 5000,
      gold: 5000,
    },
  ];

// Tier 2 (evolved from Tier 1 +20 with a Purple Erosion Flower).
// Every Tier 2 level can fail, and a failed attempt still uses up the
// materials; the cost shown is per attempt.
// +1 to +15: materials from v81 (2023-07-04), which says only that success is
// probability-based; the rates come from a community table ("Overcome Erosion
// tier 2 Jade Enhancement", BananaCredits), not a patch note.
// +16 to +20: v180 (2026-04-10), 5% success.
const T2_COMMUNITY_RATES = [15, 15, 15, 15, 15, 13, 13, 13, 13, 13, 10, 9, 9, 8, 7];
export const ErosionConquerorJadeT2MaterialTable: ErosionConquerorT2Material[] =
  [
    ...T2_COMMUNITY_RATES.map((successRate, i) => ({
      encLevel: i + 1,
      concentratedFragment: 10,
      goldLotusCrown: 300,
      gold: 5000,
      successRate,
    })),
    { encLevel: 16, concentratedFragment: 20, goldLotusCrown: 300, gold: 10000, successRate: 5 },
    { encLevel: 17, concentratedFragment: 25, goldLotusCrown: 300, gold: 10000, successRate: 5 },
    { encLevel: 18, concentratedFragment: 30, goldLotusCrown: 300, gold: 10000, successRate: 5 },
    { encLevel: 19, concentratedFragment: 40, goldLotusCrown: 300, gold: 10000, successRate: 5 },
    { encLevel: 20, concentratedFragment: 50, goldLotusCrown: 300, gold: 10000, successRate: 5 },
  ];

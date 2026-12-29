export type TourismVisitorRecord = {
  municipality: "白馬村" | "小谷村" | "大町市";
  calendarYear: number;
  totalHundredPersons: number | null;
  monthlyHundredPersons: readonly [number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null];
  sourceDocument: string | null;
};

export const hakubaAreaTourismVisitors: readonly TourismVisitorRecord[] = [
  {
    municipality: "白馬村",
    calendarYear: 2021,
    totalHundredPersons: 14170,
    monthlyHundredPersons: [1497, 1668, 1212, 494, 661, 528, 1056, 2437, 1308, 1171, 524, 1614],
    sourceDocument: "r4kankoutiteiseir7nen8gatsu",
  },
  {
    municipality: "白馬村",
    calendarYear: 2022,
    totalHundredPersons: 19784,
    monthlyHundredPersons: [2049, 2220, 1653, 707, 1171, 1008, 1221, 4043, 1904, 1329, 489, 1990],
    sourceDocument: "r4kankoutiteiseir7nen8gatsu",
  },
  {
    municipality: "白馬村",
    calendarYear: 2023,
    totalHundredPersons: 23785,
    monthlyHundredPersons: [3347, 3384, 1876, 546, 1118, 1003, 1518, 4826, 2121, 1242, 563, 2241],
    sourceDocument: "r5kankoutir7nen8gatsuteisei",
  },
  {
    municipality: "白馬村",
    calendarYear: 2024,
    totalHundredPersons: 27006,
    monthlyHundredPersons: [4168, 4377, 2013, 699, 1124, 1049, 1344, 4854, 2372, 1578, 794, 2634],
    sourceDocument: "r6kankoutiteiseir8",
  },
  {
    municipality: "白馬村",
    calendarYear: 2025,
    totalHundredPersons: 29057,
    monthlyHundredPersons: [4804, 4726, 2415, 741, 1216, 1162, 1768, 5027, 2185, 1387, 776, 2850],
    sourceDocument: "r7kankouti2",
  },
  {
    municipality: "小谷村",
    calendarYear: 2021,
    totalHundredPersons: 3762,
    monthlyHundredPersons: [527, 698, 626, 259, 34, 50, 241, 264, 144, 371, 72, 476],
    sourceDocument: "r4kankoutiteiseir7nen8gatsu",
  },
  {
    municipality: "小谷村",
    calendarYear: 2022,
    totalHundredPersons: 5290,
    monthlyHundredPersons: [977, 907, 799, 202, 212, 196, 296, 464, 249, 360, 62, 566],
    sourceDocument: "r4kankoutiteiseir7nen8gatsu",
  },
  {
    municipality: "小谷村",
    calendarYear: 2023,
    totalHundredPersons: 8740,
    monthlyHundredPersons: [1949, 1819, 1135, 272, 399, 301, 446, 909, 286, 371, 74, 779],
    sourceDocument: "r5kankoutir7nen8gatsuteisei",
  },
  {
    municipality: "小谷村",
    calendarYear: 2024,
    totalHundredPersons: 10282,
    monthlyHundredPersons: [2421, 2326, 1241, 315, 406, 221, 435, 908, 336, 607, 94, 972],
    sourceDocument: "r6kankoutiteiseir8",
  },
  {
    municipality: "小谷村",
    calendarYear: 2025,
    totalHundredPersons: 11669,
    monthlyHundredPersons: [2722, 2577, 1541, 366, 383, 247, 496, 1018, 363, 579, 92, 1285],
    sourceDocument: "r7kankouti2",
  },
  {
    municipality: "大町市",
    calendarYear: 2021,
    totalHundredPersons: null,
    monthlyHundredPersons: [null, null, null, null, null, null, null, null, null, null, null, null],
    sourceDocument: null,
  },
  {
    municipality: "大町市",
    calendarYear: 2022,
    totalHundredPersons: 21747,
    monthlyHundredPersons: [1063, 857, 837, 1206, 2624, 1552, 2168, 3763, 2207, 2888, 1719, 863],
    sourceDocument: "r4kankoutiteiseir7nen8gatsu",
  },
  {
    municipality: "大町市",
    calendarYear: 2023,
    totalHundredPersons: 25626,
    monthlyHundredPersons: [1340, 1094, 902, 1810, 3158, 1601, 2678, 4350, 2797, 3039, 1905, 952],
    sourceDocument: "r5kankoutir7nen8gatsuteisei",
  },
  {
    municipality: "大町市",
    calendarYear: 2024,
    totalHundredPersons: 29155,
    monthlyHundredPersons: [1365, 1423, 944, 2211, 3361, 1803, 2723, 4625, 3399, 3881, 2272, 1148],
    sourceDocument: "r6kankoutiteiseir8",
  },
  {
    municipality: "大町市",
    calendarYear: 2025,
    totalHundredPersons: 28104,
    monthlyHundredPersons: [1715, 1675, 1131, 2183, 3402, 1774, 2989, 4293, 2713, 3055, 1894, 1280],
    sourceDocument: "r7kankouti2",
  },
];

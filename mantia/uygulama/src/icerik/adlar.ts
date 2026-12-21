// Ekranlarda kimlikten türetilen adlar: t(bas(kimlik)) ile çevrilir ("aries" → t("Aries")). Kodda kullanılmaz;
// çeviri kaynağına (araclar/metinler.mjs, src/icerik altındaki düz yazılar) girsinler diye burada durur.
export const ADLAR = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Lilith", "Ketu", "Rahu",
  "Fire", "Earth", "Air", "Water", "Wood", "Metal",
  "Cardinal", "Fixed", "Mutable",
  "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig",
  "Conjunction", "Sextile", "Square", "Trine", "Opposition",
  "New", "Waxing crescent", "First quarter", "Waxing gibbous", "Full", "Waning gibbous", "Last quarter", "Waning crescent",
  "Wolf", "Snow", "Worm", "Pink", "Flower", "Strawberry", "Buck", "Sturgeon", "Corn", "Harvest", "Hunter's", "Beaver", "Cold",
  "Total", "Annular", "Partial", "Penumbral", "Hybrid",
  "Birch", "Rowan", "Ash", "Alder", "Willow", "Hawthorn", "Oak", "Holly", "Hazel", "Vine", "Ivy", "Reed", "Elder",
] as const;

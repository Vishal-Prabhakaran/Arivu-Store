// Bilingual Tamil <-> English <-> Tanglish grocery search helper
// Allows speaking Tamil (e.g. "அரிசி", "பூண்டு", "சர்க்கரை") to find English items
// AND speaking English (e.g. "rice", "garlic", "sugar") to find Tamil items.

const SYNONYM_GROUPS = [
  ["rice", "ponni", "sona", "masoori", "basmati", "boiled", "raw", "idli", "pachai", "அரிசி", "பொன்னி", "பாஸ்மதி", "சோனா", "புழுங்கல்", "பச்சரிசி", "arisi"],
  ["dal", "dhal", "lentil", "pulses", "paruppu", "பருப்பு"],
  ["toor", "thuvaram", "thoor", "துவரம்", "துவரம்பருப்பு"],
  ["moong", "green gram", "paasi", "பாசி", "பயறு", "பாசிப்பருப்பு"],
  ["urad", "ulundhu", "உளுந்து", "உளுத்தம்பருப்பு"],
  ["chana", "bengal gram", "kadalai", "கடலை", "கடலைப்பருப்பு", "பொட்டுக்கடலை", "fried gram"],
  ["sugar", "sarkarai", "seeni", "சர்க்கரை", "சீனி"],
  ["jaggery", "vellam", "karupatti", "வெல்லம்", "கருப்பட்டி", "நாட்டு சர்க்கரை"],
  ["wheat", "flour", "atta", "chakki", "maida", "godhumai", "maavu", "கோதுமை", "மாவு", "ஆட்டா", "மைதா"],
  ["oil", "groundnut", "gingelly", "sesame", "sunflower", "coconut", "palm", "ennai", "winner", "gold winner", "idhayam", "mantra", "எண்ணெய்", "நல்லெண்ணெய்", "கடலெண்ணெய்", "தேங்காய் எண்ணெய்", "இதயம்", "மந்திரா"],
  ["ghee", "nei", "நெய்"],
  ["milk", "aavin", "paal", "பால்", "ஆவின்"],
  ["curd", "yogurt", "thayir", "தயிர்"],
  ["butter", "vennai", "வெண்ணெய்"],
  ["egg", "eggs", "country egg", "muttai", "முட்டை", "நாட்டுக்கோழி முட்டை"],
  ["salt", "rock salt", "crystal salt", "tata salt", "uppu", "kal uppu", "உப்பு", "கல் உப்பு", "சால்ட்"],
  ["turmeric", "manjal", "மஞ்சள்", "மஞ்சள்தூள்", "மஞ்சத்தூள்"],
  ["chilli", "chili", "red chilli", "milagai", "vathal", "மிளகாய்", "மிளகாய்த்தூள்", "வத்தல்"],
  ["coriander", "malli", "dhania", "மல்லி", "மல்லித்தூள்", "கொத்தமல்லி"],
  ["pepper", "black pepper", "milagu", "மிளகு"],
  ["cumin", "jeera", "jeeragam", "seeragam", "சீரகம்"],
  ["fennel", "sombu", "சோம்பு"],
  ["mustard", "kadugu", "கடுகு"],
  ["fenugreek", "methi", "vendhayam", "வெந்தயம்"],
  ["asafoetida", "hing", "lg", "perungayam", "பெருங்காயம்"],
  ["star anise", "annachi", "அண்ணாச்சிப்பூ", "அண்ணாச்சி"],
  ["cinnamon", "pattai", "surul", "பட்டை", "சுருள்பட்டை"],
  ["clove", "cloves", "krambu", "கிராம்பு"],
  ["cardamom", "elakkai", "elaichi", "ஏலக்காய்"],
  ["kalpasi", "stone flower", "கல்பாசி"],
  ["garlic", "poondu", "பூண்டு"],
  ["onion", "shallot", "vengayam", "வெங்காயம்", "சின்ன வெங்காயம்"],
  ["ginger", "inji", "இஞ்சி"],
  ["tamarind", "puli", "புளி"],
  ["cashew", "mundhiri", "முந்திரி"],
  ["almond", "badam", "பாதாம்"],
  ["raisin", "kishmish", "திராட்சை", "உலர் திராட்சை"],
  ["chicken", "masala", "சிக்கன்", "கோழி"],
  ["mutton", "மட்டன்", "ஆட்டு"],
  ["masala", "sakthi", "spice", "மசாலா", "சக்தி"],
  ["biscuit", "biscuits", "cookie", "good day", "britannia", "parle", "பிஸ்கட்"],
  ["tea", "tea powder", "டீ", "தேநீர்", "தேயிலை"],
  ["coffee", "காபி", "காப்பி"],
  ["rava", "sooji", "semolina", "ரவை"],
  ["vermicelli", "semiya", "சேமியா"],
  ["poha", "aval", "அவல்"],
  ["papad", "appalam", "அப்பளம்"],
  ["soap", "bath soap", "detergent", "சோப்பு"],
  ["shampoo", "ஷாம்பு"],
  ["toothpaste", "paste", "பற்பசை", "பேஸ்ட்"],
  ["noodles", "maggi", "நூடுல்ஸ்", "மேகி"],
  ["honey", "then", "தேன்"],
  ["peanut", "groundnut", "nilakadalai", "வேர்க்கடலை"],
  ["sago", "javvarisi", "ஜவ்வரிசி"],
  ["millet", "ragi", "kambu", "thinai", "கேழ்வரகு", "ராகி", "கம்பு", "தினை"],
];

// Clean filler words commonly picked up in Tamil/English voice search
const NOISE_WORDS = new Set([
  "kg",
  "kilo",
  "gram",
  "grams",
  "g",
  "packet",
  "pack",
  "pcs",
  "piece",
  "pieces",
  "கிலோ",
  "கிராம்",
  "பாக்கெட்",
  "வேண்டும்",
  "காட்டு",
  "தேடு",
  "show",
  "find",
  "search",
  "item",
  "please",
  "give",
]);

const normalizeText = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[.,!?।;:"'()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const getExpandedTerms = (token) => {
  const expanded = new Set([token]);
  if (!token || token.length < 2) return expanded;

  for (const group of SYNONYM_GROUPS) {
    const matched = group.some(
      (word) =>
        word === token ||
        (token.length >= 3 && word.includes(token)) ||
        (word.length >= 3 && token.includes(word))
    );
    if (matched) {
      for (const word of group) {
        expanded.add(word);
      }
    }
  }
  return expanded;
};

export const matchesGroceryQuery = (item, rawQuery) => {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return true;

  const haystack = normalizeText(
    `${item?.name || ""} ${item?.sku || ""} ${item?.category || ""}`
  );

  // Fast direct substring match
  if (haystack.includes(normalizedQuery)) return true;

  // Tokenize and strip voice filler words
  const allTokens = normalizedQuery.split(" ").filter(Boolean);
  const meaningfulTokens = allTokens.filter((t) => !NOISE_WORDS.has(t));
  const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : allTokens;

  // Match if EVERY meaningful token matches either directly OR via Tamil<->English synonym group
  const allMatch = tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const synonyms = getExpandedTerms(token);
    for (const syn of synonyms) {
      if (haystack.includes(syn)) return true;
    }
    return false;
  });

  if (allMatch) return true;

  // For multi-word voice transcripts (e.g. "சக்தி மிளகாய் தூள் 50"), accept if at least one meaningful word matches a synonym/name
  if (tokens.length > 1) {
    return tokens.some((token) => {
      if (token.length < 2) return false;
      if (haystack.includes(token)) return true;
      const synonyms = getExpandedTerms(token);
      for (const syn of synonyms) {
        if (syn.length >= 3 && haystack.includes(syn)) return true;
      }
      return false;
    });
  }

  return false;
};

export const pickBestTranscript = (alternatives, items = []) => {
  if (!Array.isArray(alternatives) || alternatives.length === 0) return "";
  const cleaned = alternatives
    .map((alt) =>
      String(alt || "")
        .replace(/[.,!?।]+$/g, "")
        .trim()
    )
    .filter(Boolean);

  if (cleaned.length === 0) return "";
  if (!Array.isArray(items) || items.length === 0) return cleaned[0];

  // Prefer whichever speech alternative actually matches a product in inventory!
  for (const candidate of cleaned) {
    if (items.some((item) => matchesGroceryQuery(item, candidate))) {
      return candidate;
    }
  }
  return cleaned[0];
};


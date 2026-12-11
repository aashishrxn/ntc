import { TOPIC_BY_ID } from '../data/syllabus.js';

// The class titles carry lesson numbers like "1.6.12" or "3.4.1", but the same number
// means different things depending on the track (GK, office management, NTC, maths).
// So we first decide the track from instructor/tag, then use keywords, then the number.

const has = (s, re) => re.test(s);

function detectTrack(raw) {
  const s = raw.toUpperCase();
  if (/NIRAJ|WRITTEN/.test(s)) return 'office'; // द्वितीय पत्र, खण्ड क (१)
  if (/\bQAD\b|MODEL QUESTION|QUESTIONS? & ANSWER/.test(s)) return 'practice';
  if (/\bIQ\b|MATH|RAMAN|SURYA|MAHENDRA|AVERAGE|PROFIT|PERCENT|FRACTION|DECIMAL|INTEREST|RATIO|TIME\s+AND\s+WORK|MEAN\b/.test(s))
    return 'math';
  if (/KRISHNA|GAUTAM|BELBASE|\bNTC\b/.test(s)) return 'ntc';
  return 'gk';
}

// Leading lesson number, e.g. "1.10.7नेपाल" -> [1,10,7]; "1.4..1" -> [1,4,1]; "1.10. 3" -> [1,10,3]
function lessonNumber(raw) {
  const m = raw.trim().match(/^(\d+(?:\s*\.+\s*\d+)+)/);
  if (!m) return null;
  return m[1].split(/\s*\.+\s*/).map(Number);
}

// Longest syllabus code (within a paper) that the lesson number starts with.
function byNumber(paperId, nums, allowedSections) {
  if (!nums) return null;
  if (allowedSections && !allowedSections.includes(String(nums[0]))) return null;
  for (let len = Math.min(nums.length, 3); len >= 2; len--) {
    const id = `${paperId}-${nums.slice(0, len).join('.')}`;
    if (TOPIC_BY_ID[id]) return id;
  }
  return null;
}

const GK_RULES = [
  [/SCIENCE|विज्ञान|आविष्कार|जैविक प्रविधि|सापेक्षिक घनत्व|PHOBIA|वैज्ञानिक|प्रयोग हुने वस्तु/i, 'p1-1.9'],
  [/VITAMIN|चिल्लो|fats|जनस्वास्थ्य|पोषण|प्रदूषण|POLLUTION|जनसंख्या|POPULATION|जनसांखिक|वातावरण|पारिस्थितिक|दिगो विकास/i, 'p1-1.8'],
  [/IMF|WORLD BANK|विश्व बैँक|विश्व वैंक|संघसंस्था|संघ संस्था|UNO|संयुक्त राष्ट्र|SAARC|AARC|सार्क|ASEAN|आसियान|BIMSTEC|बिम्स्टेक|\bEU\b|यूरो|परराष्ट्र|अन्तराष्ट्रिय सम्बन्ध|अन्तराष्ट्रिय सहायोग|सुरक्षा परिषद्/i, 'p1-1.10'],
  [/विद्युत|राष्ट्रिय निकुञ्ज|नदी|ताल\b/, 'p1-1.2'],
  [/अर्थतन्त्र|आर्थिक|बजेट|BUDGET|योजना|GDP|कृषि|उद्योग|व्यापार|पर्यटन|यातायात|राजमार्ग|शिक्षा|सार्वजनिक संस्थान|गौरवको आयोजना|गरिबी/i, 'p1-1.7'],
  [/इतिहास|राणा|वंश/, 'p1-1.3'],
  [/धर्म|जातजाति|प्रथा|परम्परा|सांस्कृतिक/, 'p1-1.4'],
  [/राजनीतिक व्यवस्था|शासन पद्धति|स्थानीय सरकार|प्रदेश संरचना/, 'p1-1.5'],
  [/संविधान|CONSTITUTION|अनुसूची|अनुसुचि|धारा|मौलिक हक|व्यवस्थापिका|राज्य संरचना|निर्देशक सिद्धान्त|नजिर|विधायन|कानून|निर्वाचन|मानव अधिकार/i, 'p1-1.6'],
  [/भूगोल|भुगाेल|भौगोलिक|हिम|पहाडी/, 'p1-1.1'],
];

const MATH_RULES = [
  [/TIME\s+AND\s+WORK|समय र काम|UNITARY|ऐकिक/i, 'p1-3.1'],
  [/FRACTION|FRACTON|DECIMAL|भिन्न|दशमलव|PERCENT|प्रतिशत/i, 'p1-3.2'],
  [/PROFIT|LOSS|नाफा/i, 'p1-3.3'],
  [/INTEREST|ब्याज/i, 'p1-3.4'],
  [/RATIO|अनुपात/i, 'p1-3.5'],
  [/AVERAGE|MEAN|MEDIAN|औसत/i, 'p1-3.6'],
];

const NTC_RULES = [
  [/अन्तराष्ट्रिय दुरसञ्चार निगम|\bITU\b/i, ['p1-2.4']],
  [/संविधान|अनुसुचि|अनुसूची/, ['p1-1.6']],
  [/सेवा प्रदायक संस्था/, ['p2-3.6', 'p1-2.4']],
  [/विकासक्रम|VISION|सांगठनिक संरचना/i, ['p2-3.1', 'p1-2.1']],
  [/संगठनको परिचय|गठनका आधार/, ['p2-2.2']],
  [/सेवा प्रवाह/, ['p2-2.4']],
  [/वडापत्र|बडापत्र/, ['p2-2.3']],
  [/सुशासन/, ['p2-2.6']],
  [/सुचनाको हक|सूचनाको हक/, ['p2-2.7']],
  [/सार्वजनिक प्रशासन/, ['p2-2.1']],
  [/प्रबन्धपत्र|नियमावली/, null], // decided by number below (3.2 vs 3.4 vs 3.5)
  [/ग्राहाक सेवा|ग्राहक सेवा/, ['p2-4.4']],
  [/तत्व.*वर्गीकरण/, ['p2-4.2', 'p2-4.3']],
  [/वर्गीकरण/, ['p2-4.3']],
  [/तत्व/, ['p2-4.2']],
];

const OFFICE_RULES = [
  [/गोश्वारा भौचर|बैंक नगदी किताब|बजेट हिसाब/, 'p2-1.15'],
  [/लेखा परि/, 'p2-1.13'],
];

// Returns ordered list of syllabus topic ids (primary first). Never empty.
export function mapVideoToTopics(raw) {
  const title = raw || '';
  const track = detectTrack(title);
  const nums = lessonNumber(title);

  if (/ORIENTATION/i.test(title) && !/CONSTITUTION|संविधान/i.test(title)) return ['extra'];

  if (track === 'practice') {
    // Topic-specific practice (e.g. "AVERAGE (QAD)", "PROFIT AND LOSS MODEL QUESTION")
    for (const [re, id] of MATH_RULES) if (has(title, re)) return [id];
    return ['extra'];
  }

  if (track === 'office') {
    for (const [re, id] of OFFICE_RULES) if (has(title, re)) return [id];
    return [byNumber('p2', nums, ['1']) || 'extra'];
  }

  if (track === 'math') {
    for (const [re, id] of MATH_RULES) if (has(title, re)) return [id];
    return ['extra'];
  }

  if (track === 'ntc') {
    for (const [re, ids] of NTC_RULES) if (has(title, re) && ids) return ids;
    const id = byNumber('p2', nums, ['2', '3', '4']);
    if (id === 'p2-3.1') return ['p2-3.1', 'p1-2.1'];
    if (id === 'p2-3.6') return ['p2-3.6', 'p1-2.4'];
    return [id || 'extra'];
  }

  // GK (प्रथम पत्र, सामान्य ज्ञान): numbering for these series is reliable.
  const trusted = byNumber('p1', nums, ['1']);
  if (trusted && ['p1-1.1', 'p1-1.2', 'p1-1.3', 'p1-1.4', 'p1-1.5', 'p1-1.6', 'p1-1.10'].includes(trusted))
    return [trusted];
  for (const [re, id] of GK_RULES) if (has(title, re)) return [id];
  return [trusted || 'extra'];
}

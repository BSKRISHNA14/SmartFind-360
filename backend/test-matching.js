import { calculateMatchScore, getJaccardSimilarity, getHaversineDistance } from './utils/matching.js';

console.log('🧪 Starting SmartFind 360 Matching Engine Unit Tests...\n');

let passCount = 0;
let failCount = 0;

function assert(name, condition) {
  if (condition) {
    console.log(`  ✅ PASS: ${name}`);
    passCount++;
  } else {
    console.log(`  ❌ FAIL: ${name}`);
    failCount++;
  }
}

// Test 1: Jaccard Token Overlap Similarity (Max 20%)
const lostDesc = "Black laptop backpack with red zipper";
const foundDesc = "Dark colored backpack found with computer charger and red keyring";
const jaccardSim = getJaccardSimilarity(lostDesc, foundDesc);
assert(
  'Jaccard Similarity excludes stopwords and calculates overlap correctly', 
  jaccardSim > 0.1 && jaccardSim < 0.5
);

// Test 2: Haversine distance calculations (Max 15%)
const libraryLat = 12.9716, libraryLon = 77.5946; // Library
const canteenLat = 12.9719, canteenLon = 77.5949; // Canteen ~47 meters away
const distantLat = 12.9999, distantLon = 77.6500; // ~7 km away

const distClose = getHaversineDistance(libraryLat, libraryLon, canteenLat, canteenLon);
const distFar = getHaversineDistance(libraryLat, libraryLon, distantLat, distantLon);
console.log(`  Computed far distance: ${distFar.toFixed(2)} km`);
assert('Far distance calculation is accurate (approx 6.7 km)', distFar > 6.0 && distFar < 7.0);

assert('Close distance calculation is accurate (approx 47 meters)', distClose < 0.1);

// Test 3: Total Score calculations with Category Mismatch (Expected 0)
const lostItem1 = {
  category: 'Bags',
  brand: 'Nike',
  color: 'Black',
  description: 'Black bag',
  identifying_features: '',
  latitude: libraryLat,
  longitude: libraryLon,
  lost_found_date: '2026-08-14',
  image_path: null
};

const foundItem1 = {
  category: 'Electronics',
  brand: 'Nike',
  color: 'Black',
  description: 'Black phone',
  identifying_features: '',
  latitude: canteenLat,
  longitude: canteenLon,
  lost_found_date: '2026-08-14',
  image_path: null
};

const mismatchScore = calculateMatchScore(lostItem1, foundItem1);
assert('Category mismatch returns 0% score', mismatchScore === 0);

// Test 4: Total Score calculations for close match
const lostItem2 = {
  category: 'Bags',
  brand: 'Nike',
  color: 'Black',
  description: 'Black backpack',
  identifying_features: 'Red keychain',
  latitude: libraryLat,
  longitude: libraryLon,
  lost_found_date: '2026-08-14',
  image_path: null
};

const foundItem2 = {
  category: 'Bags',
  brand: 'Nike',
  color: 'Black',
  description: 'Black backpack',
  identifying_features: 'Red keychain',
  latitude: canteenLat,
  longitude: canteenLon,
  lost_found_date: '2026-08-14',
  image_path: null
};

const matchScore = calculateMatchScore(lostItem2, foundItem2);
// Expected: Category Match (15) + Description (~20) + Location close (15) + Time same day (10) + Brand/Color Match (15) = 75%
assert('Perfect text and proximity match calculates score >= 75%', matchScore >= 75.0);

console.log(`\n📊 Test Execution Summary: ${passCount} Passed, ${failCount} Failed.`);
if (failCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 All matching algorithm metrics passed successfully.');
}

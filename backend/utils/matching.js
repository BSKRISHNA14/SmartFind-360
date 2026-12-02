import db from '../db.js';

// Calculate Jaccard similarity index for description token overlap
export function getJaccardSimilarity(text1, text2) {
  if (!text1 || !text2) return 0;
  const stopWords = new Set(['a', 'an', 'the', 'is', 'at', 'on', 'in', 'near', 'with', 'for', 'of', 'and', 'or', 'to', 'it', 'my', 'has', 'was', 'this', 'that', 'there', 'here', 'some']);
  
  const getTokens = (text) => {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 1 && !stopWords.has(token));
  };

  const tokens1 = new Set(getTokens(text1));
  const tokens2 = new Set(getTokens(text2));
  
  if (tokens1.size === 0 && tokens2.size === 0) return 0;
  
  const intersection = new Set([...tokens1].filter(t => tokens2.has(t)));
  const union = new Set([...tokens1, ...tokens2]);
  
  return intersection.size / union.size;
}

// Calculate Haversine distance between two sets of GPS coordinates in km
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) return 9999;
  
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // distance in km
}

// Calculate Combined Match Score
export function calculateMatchScore(lostItem, foundItem) {
  let score = 0;

  // 1. Category Similarity (Max 15%)
  if (lostItem.category.toLowerCase() === foundItem.category.toLowerCase()) {
    score += 15;
  } else {
    return 0; // If categories don't match, overall score is 0
  }

  // 2. Description Similarity (Max 20%)
  const descSim = getJaccardSimilarity(
    `${lostItem.description} ${lostItem.identifying_features}`, 
    `${foundItem.description} ${foundItem.identifying_features}`
  );
  score += descSim * 20;

  // 3. Location Proximity (Max 15%)
  const dist = getHaversineDistance(lostItem.latitude, lostItem.longitude, foundItem.latitude, foundItem.longitude);
  if (dist <= 0.1) {       // <= 100 meters
    score += 15;
  } else if (dist <= 0.5) { // <= 500 meters
    score += 10;
  } else if (dist <= 2.0) { // <= 2 km
    score += 5;
  }

  // 4. Time Proximity (Max 10%)
  const date1 = new Date(lostItem.lost_found_date);
  const date2 = new Date(foundItem.lost_found_date);
  const timeDiff = Math.abs(date1 - date2);
  const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 0) {
    score += 10;
  } else if (daysDiff <= 2) {
    score += 7;
  } else if (daysDiff <= 7) {
    score += 4;
  }

  // 5. Brand & Color Similarity (Max 15%)
  let brandColorScore = 0;
  if (lostItem.brand && foundItem.brand && lostItem.brand.toLowerCase() === foundItem.brand.toLowerCase()) {
    brandColorScore += 7.5;
  }
  if (lostItem.color && foundItem.color && lostItem.color.toLowerCase() === foundItem.color.toLowerCase()) {
    brandColorScore += 7.5;
  }
  score += brandColorScore;

  // 6. Image Match (Max 25%)
  // Phase 1: simple check. If both items have images, they receive 15% base. 
  // If the color matches, we reward another 10% (max 25%).
  if (lostItem.image_path && foundItem.image_path) {
    let imgSim = 15;
    if (lostItem.color && foundItem.color && lostItem.color.toLowerCase() === foundItem.color.toLowerCase()) {
      imgSim += 10;
    }
    score += imgSim;
  }

  return parseFloat(score.toFixed(1));
}

// Trigger matching calculations for an item
export function runMatchingForItem(item) {
  try {
    const itemsTable = db.table('items');
    const matchesTable = db.table('matches');
    const notifTable = db.table('notifications');

    const oppositeType = item.type === 'lost' ? 'found' : 'lost';
    
    // Find all items of the opposite type that are not returned
    const candidates = itemsTable.find({ type: oppositeType }).filter(c => c.status !== 'returned');

    candidates.forEach(candidate => {
      const lostItem = item.type === 'lost' ? item : candidate;
      const foundItem = item.type === 'found' ? item : candidate;
      
      const score = calculateMatchScore(lostItem, foundItem);
      
      if (score >= 50.0) { // Keep matches that have at least 50% score
        // Check if match already exists
        const existingMatch = matchesTable.findOne({
          lost_item_id: lostItem.id,
          found_item_id: foundItem.id
        });

        if (existingMatch) {
          matchesTable.update({ id: existingMatch.id }, { score });
        } else {
          matchesTable.insert({
            lost_item_id: lostItem.id,
            found_item_id: foundItem.id,
            score,
            status: 'potential'
          });

          // Insert Notification for Lost reporter (Loser)
          notifTable.insert({
            user_id: lostItem.reporter_id,
            type: 'match',
            title: '🔎 Potential Match Found',
            message: `System calculated a ${score}% match score for your "${lostItem.name}" with a found item.`,
            is_read: 0
          });

          // Insert Notification for Found reporter (Finder)
          notifTable.insert({
            user_id: foundItem.reporter_id,
            type: 'match',
            title: '🔎 Potential Match Found',
            message: `System calculated a ${score}% match score for the "${foundItem.name}" you found.`,
            is_read: 0
          });
        }
      }
    });
  } catch (err) {
    console.error('Error running matching trigger:', err);
  }
}

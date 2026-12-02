import express from 'express';
import db from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Submit a claim on a potential match
router.post('/', authenticateToken, (req, res) => {
  try {
    const { match_id, evidence_notes, answers } = req.body; // answers is a JSON string or object

    if (!match_id || !evidence_notes) {
      return res.status(400).json({ message: 'Match ID and evidence notes are required.' });
    }

    const matchId = parseInt(match_id);
    const matchesTable = db.table('matches');
    const match = matchesTable.findOne({ id: matchId });

    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const itemsTable = db.table('items');
    const lostItem = itemsTable.findOne({ id: match.lost_item_id });
    const foundItem = itemsTable.findOne({ id: match.found_item_id });

    if (!lostItem || !foundItem) {
      return res.status(400).json({ message: 'Linked items not found.' });
    }

    // Verify logged-in user is claimant (reporter of lost item)
    if (lostItem.reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. Only the owner who lost the item can file a claim.' });
    }

    const claimsTable = db.table('claims');
    const historyTable = db.table('item_history');

    // Check if claim already exists
    const existing = claimsTable.findOne({ match_id: matchId, claimant_id: req.user.id });
    if (existing && existing.status !== 'rejected') {
      return res.status(400).json({ message: 'An active claim is already under review for this match.' });
    }

    // Insert claim
    const newClaim = claimsTable.insert({
      match_id: matchId,
      claimant_id: req.user.id,
      evidence_notes,
      answers: typeof answers === 'string' ? answers : JSON.stringify(answers || []),
      status: 'submitted',
      reviewed_by: null,
      reviewed_at: null,
      rejection_reason: null
    });

    // Update match status
    matchesTable.update({ id: matchId }, { status: 'claimed' });
    
    // Update items status to claim_submitted
    itemsTable.update({ id: lostItem.id }, { status: 'claim_submitted' });
    itemsTable.update({ id: foundItem.id }, { status: 'claim_submitted' });

    // Log to item histories
    historyTable.insert({
      item_id: lostItem.id,
      changed_by: req.user.id,
      old_status: lostItem.status,
      new_status: 'claim_submitted',
      remarks: 'Claim submitted by owner. Verification pending.'
    });
    historyTable.insert({
      item_id: foundItem.id,
      changed_by: req.user.id,
      old_status: foundItem.status,
      new_status: 'claim_submitted',
      remarks: 'Claim submitted. Under review by staff.'
    });

    // Send notifications to finder (if it is a user) and organization staff/admin
    if (foundItem.reporter_id) {
      db.table('notifications').insert({
        user_id: foundItem.reporter_id,
        type: 'claim',
        title: '📋 Claim Filed on Found Item',
        message: `A user has claimed ownership of the "${foundItem.name}" you found.`,
        is_read: 0
      });
    }

    // Alert organization staff if item belongs to an organization
    const staffMembers = db.table('users').find({ organization_id: foundItem.organization_id, role: 'staff' });
    staffMembers.forEach(staff => {
      db.table('notifications').insert({
        user_id: staff.id,
        type: 'claim',
        title: '📋 New Claim Requires Review',
        message: `Claim filed for "${foundItem.name}" (ID ${foundItem.id}) reported in your organization.`,
        is_read: 0
      });
    });

    res.status(201).json(newClaim);
  } catch (err) {
    res.status(500).json({ message: 'Error submitting claim.', error: err.message });
  }
});

// Fetch claims list based on role
router.get('/', authenticateToken, (req, res) => {
  try {
    const claimsTable = db.table('claims');
    const matchesTable = db.table('matches');
    const itemsTable = db.table('items');
    const usersTable = db.table('users');

    let claims = [];

    if (req.user.role === 'user') {
      claims = claimsTable.find({ claimant_id: req.user.id });
    } else if (['staff', 'org_admin'].includes(req.user.role)) {
      // Find found items reported in their organization
      const orgItems = itemsTable.find({ organization_id: req.user.organization_id, type: 'found' });
      const orgItemIds = orgItems.map(item => item.id);
      
      const orgMatches = matchesTable.getAll().filter(m => orgItemIds.includes(m.found_item_id));
      const orgMatchIds = orgMatches.map(m => m.id);

      claims = claimsTable.getAll().filter(c => orgMatchIds.includes(c.match_id));
    } else {
      // Super Admin sees all
      claims = claimsTable.getAll();
    }

    const enrichedClaims = claims.map(claim => {
      const match = matchesTable.findOne({ id: claim.match_id });
      const claimant = usersTable.findOne({ id: claim.claimant_id });
      
      let lostItem = null;
      let foundItem = null;

      if (match) {
        lostItem = itemsTable.findOne({ id: match.lost_item_id });
        foundItem = itemsTable.findOne({ id: match.found_item_id });
      }

      return {
        ...claim,
        claimant_name: claimant ? claimant.name : 'Unknown User',
        lost_item_name: lostItem ? lostItem.name : 'Unknown Lost Item',
        found_item_name: foundItem ? foundItem.name : 'Unknown Found Item',
        lost_item_id: lostItem ? lostItem.id : null,
        found_item_id: foundItem ? foundItem.id : null
      };
    });

    res.json(enrichedClaims);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving claims.', error: err.message });
  }
});

// Fetch detailed single claim
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const claim = db.table('claims').findOne({ id });

    if (!claim) {
      return res.status(404).json({ message: 'Claim not found.' });
    }

    const match = db.table('matches').findOne({ id: claim.match_id });
    const claimant = db.table('users').findOne({ id: claim.claimant_id });
    const itemsTable = db.table('items');

    const lostItem = match ? itemsTable.findOne({ id: match.lost_item_id }) : null;
    const foundItem = match ? itemsTable.findOne({ id: match.found_item_id }) : null;
    const auditor = claim.reviewed_by ? db.table('users').findOne({ id: claim.reviewed_by }) : null;

    res.json({
      ...claim,
      claimant_details: claimant ? { name: claimant.name, email: claimant.email, phone: claimant.phone } : null,
      lost_item: lostItem,
      found_item: foundItem,
      auditor_name: auditor ? auditor.name : null
    });
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving claim details.', error: err.message });
  }
});

// Verify Claim (Approved / Rejected) by Staff or Admin
router.post('/:id/verify', authenticateToken, requireRole(['staff', 'org_admin', 'super_admin']), (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, rejection_reason } = req.body; // status: 'approved' or 'rejected'

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Verification status must be approved or rejected.' });
    }

    const claimsTable = db.table('claims');
    const matchesTable = db.table('matches');
    const itemsTable = db.table('items');
    const historyTable = db.table('item_history');

    const claim = claimsTable.findOne({ id });
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found.' });
    }

    const match = matchesTable.findOne({ id: claim.match_id });
    if (!match) {
      return res.status(400).json({ message: 'Linked match record not found.' });
    }

    const lostItem = itemsTable.findOne({ id: match.lost_item_id });
    const foundItem = itemsTable.findOne({ id: match.found_item_id });

    // Authorization verification: staff must belong to organization of found item
    const isSuperAdmin = req.user.role === 'super_admin';
    const isOrgStaffOrAdmin = foundItem && foundItem.organization_id === req.user.organization_id;

    if (!isSuperAdmin && !isOrgStaffOrAdmin) {
      return res.status(403).json({ message: 'Forbidden. You do not have permissions to review this claim.' });
    }

    // Update claim status with auditing
    claimsTable.update({ id }, {
      status,
      reviewed_by: req.user.id,
      reviewed_at: new Date().toISOString(),
      rejection_reason: status === 'rejected' ? rejection_reason : null
    });

    if (status === 'approved') {
      // 1. Update Match status
      matchesTable.update({ id: match.id }, { status: 'resolved' });

      // 2. Update Item statuses to 'verified'
      itemsTable.update({ id: lostItem.id }, { status: 'verified' });
      itemsTable.update({ id: foundItem.id }, { status: 'verified' });

      // 3. Log history
      historyTable.insert({
        item_id: lostItem.id,
        changed_by: req.user.id,
        old_status: 'claim_submitted',
        new_status: 'verified',
        remarks: `Claim approved by staff (${req.user.name}). Ownership verified.`
      });
      historyTable.insert({
        item_id: foundItem.id,
        changed_by: req.user.id,
        old_status: 'claim_submitted',
        new_status: 'verified',
        remarks: `Claim approved by staff (${req.user.name}). Ownership verified.`
      });

      // 4. Notify Claimant
      db.table('notifications').insert({
        user_id: claim.claimant_id,
        type: 'claim',
        title: '🔐 Claim Approved! 🎉',
        message: `Your ownership claim for "${lostItem.name}" has been approved! You can coordinate pickup.`,
        is_read: 0
      });

    } else {
      // Rejection branch
      // 1. Reset match status back to potential
      matchesTable.update({ id: match.id }, { status: 'potential' });

      // 2. Reset item statuses back to matching
      itemsTable.update({ id: lostItem.id }, { status: 'matching' });
      itemsTable.update({ id: foundItem.id }, { status: 'matching' });

      // 3. Log history
      historyTable.insert({
        item_id: lostItem.id,
        changed_by: req.user.id,
        old_status: 'claim_submitted',
        new_status: 'matching',
        remarks: `Claim rejected: "${rejection_reason}". Reverted status back to matching.`
      });
      historyTable.insert({
        item_id: foundItem.id,
        changed_by: req.user.id,
        old_status: 'claim_submitted',
        new_status: 'matching',
        remarks: `Claim rejected: "${rejection_reason}". Reverted status back to matching.`
      });

      // 4. Notify Claimant
      db.table('notifications').insert({
        user_id: claim.claimant_id,
        type: 'claim',
        title: '❌ Claim Rejected',
        message: `Your ownership claim for "${lostItem.name}" was rejected. Reason: ${rejection_reason}`,
        is_read: 0
      });
    }

    res.json({ message: `Claim status successfully processed: ${status}.` });
  } catch (err) {
    res.status(500).json({ message: 'Error verifying claim.', error: err.message });
  }
});

export default router;

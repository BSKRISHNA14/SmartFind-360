import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { ShieldCheck, CheckCircle2, XCircle, Clock, Send, PackageCheck } from 'lucide-react';

export default function ClaimsPage() {
  const { user, setPage } = useApp();
  const [claims, setClaims] = useState([]);
  const [matches, setMatches] = useState([]);
  const [activeTab, setActiveTab] = useState('incoming'); // 'incoming' | 'submitted'
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Submit new claim form states
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [verificationAnswer, setVerificationAnswer] = useState('');

  // Rejection reason per claim
  const [rejectReasons, setRejectReasons] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [claimsList, matchesList] = await Promise.all([
        api.getClaims(),
        api.getMatches()
      ]);
      setClaims(claimsList);
      setMatches(matchesList);

      // Default to whichever tab has pending items
      const hasIncoming = claimsList.some(c => c.claim_role === 'finder');
      const hasSubmitted = claimsList.some(c => c.claim_role === 'claimant');
      if (!hasIncoming && hasSubmitted) {
        setActiveTab('submitted');
      }
    } catch (err) {
      console.error('Error loading claims:', err);
    } finally {
      setLoading(false);
    }
  };

  const incomingClaims = claims.filter(c => c.claim_role === 'finder');
  const submittedClaims = claims.filter(c => c.claim_role === 'claimant');

  // Matches where current user is the owner of the lost item and hasn't filed an active claim yet
  const claimableMatches = matches.filter(m => {
    const isLostOwner = m.lost_item?.reporter_id === user?.id;
    const hasActiveClaim = submittedClaims.some(c => c.match_id === m.id && c.status !== 'rejected');
    return isLostOwner && !hasActiveClaim && m.status !== 'resolved';
  });

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!selectedMatchId || !evidenceNotes.trim()) return;
    setActionLoadingId('submit');
    try {
      const answers = verificationAnswer.trim()
        ? [{ question: 'Identifying details & proof of ownership', answer: verificationAnswer.trim() }]
        : [];
      await api.submitClaim(parseInt(selectedMatchId), evidenceNotes.trim(), answers);
      setSelectedMatchId('');
      setEvidenceNotes('');
      setVerificationAnswer('');
      alert('Claim submitted! The finder has been notified to review and approve it.');
      await loadData();
      setActiveTab('submitted');
    } catch (err) {
      alert(err.message || 'Failed to submit claim.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleVerifyClaim = async (claimId, status) => {
    const reason = rejectReasons[claimId]?.trim() || 'Details did not match the found item.';
    if (status === 'rejected' && !rejectReasons[claimId]?.trim()) {
      const confirmed = window.confirm('Reject this claim with the default reason ("Details did not match the found item.")?');
      if (!confirmed) return;
    }

    setActionLoadingId(claimId);
    try {
      await api.verifyClaim(claimId, status, status === 'rejected' ? reason : null);
      alert(status === 'approved' ? 'Claim approved! Ownership is now verified.' : 'Claim rejected.');
      await loadData();
    } catch (err) {
      alert(err.message || 'Error updating claim.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkReturned = async (claim) => {
    setActionLoadingId(`return-${claim.id}`);
    try {
      if (claim.lost_item_id) {
        await api.updateItemStatus(claim.lost_item_id, 'returned', 'Item handoff completed and marked returned.');
      }
      if (claim.found_item_id) {
        await api.updateItemStatus(claim.found_item_id, 'returned', 'Item handoff completed and marked returned.');
      }
      alert('Items marked as Returned!');
      await loadData();
    } catch (err) {
      alert(err.message || 'Could not update return status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderAnswers = (rawAnswers) => {
    if (!rawAnswers) return null;
    try {
      const parsed = typeof rawAnswers === 'string' ? JSON.parse(rawAnswers) : rawAnswers;
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      return (
        <div style={{ marginTop: '0.5rem', padding: '0.75rem', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.85rem' }}>
          {parsed.map((item, idx) => (
            <div key={idx}>
              <strong>{item.question || 'Answer'}:</strong> {item.answer}
            </div>
          ))}
        </div>
      );
    } catch {
      return null;
    }
  };

  const statusBadge = (status) => {
    if (status === 'approved') return <span className="badge badge-success">Approved</span>;
    if (status === 'rejected') return <span className="badge badge-danger">Rejected</span>;
    return <span className="badge badge-warning">Pending Finder Review</span>;
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-medium)' }}>Loading claims...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ marginBottom: '0.25rem' }}>Claims &amp; Ownership Approvals</h1>
        <p style={{ color: 'var(--text-medium)', fontSize: '0.95rem' }}>
          Review incoming claims for items you found, or track ownership claims you submitted for lost items.
        </p>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid var(--border-color)' }}>
        <button
          onClick={() => setActiveTab('incoming')}
          style={{
            padding: '0.75rem 1rem',
            border: 'none',
            background: 'none',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'incoming' ? 'var(--primary-color)' : 'var(--text-medium)',
            borderBottom: activeTab === 'incoming' ? '2px solid var(--primary-color)' : '2px solid transparent',
            marginBottom: '-2px'
          }}
        >
          Incoming Approvals ({incomingClaims.length})
        </button>
        <button
          onClick={() => setActiveTab('submitted')}
          style={{
            padding: '0.75rem 1rem',
            border: 'none',
            background: 'none',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'submitted' ? 'var(--primary-color)' : 'var(--text-medium)',
            borderBottom: activeTab === 'submitted' ? '2px solid var(--primary-color)' : '2px solid transparent',
            marginBottom: '-2px'
          }}
        >
          My Submitted Claims ({submittedClaims.length})
        </button>
      </div>

      {/* ================= TAB 1: INCOMING APPROVALS (FINDER) ================= */}
      {activeTab === 'incoming' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {incomingClaims.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-light)' }}>
              No incoming ownership claims to review right now. When someone claims an item you found, it will appear here for your approval.
            </div>
          ) : (
            incomingClaims.map(claim => {
              const isReturned = claim.found_item_status === 'returned' && claim.lost_item_status === 'returned';
              return (
                <div key={claim.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                        {claim.found_item_name} ↔ {claim.lost_item_name}
                      </h3>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', marginTop: '0.2rem' }}>
                        Claimed by <strong>{claim.claimant_name}</strong>
                      </div>
                    </div>
                    {statusBadge(claim.status)}
                  </div>

                  <div style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>
                    <strong>Evidence Notes:</strong> {claim.evidence_notes}
                    {renderAnswers(claim.answers)}
                  </div>

                  {claim.status === 'submitted' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Optional rejection reason (if rejecting)"
                        value={rejectReasons[claim.id] || ''}
                        onChange={(e) => setRejectReasons(prev => ({ ...prev, [claim.id]: e.target.value }))}
                      />
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => handleVerifyClaim(claim.id, 'approved')}
                          className="btn btn-success"
                          disabled={actionLoadingId === claim.id}
                        >
                          <CheckCircle2 size={16} /> Approve Claim
                        </button>
                        <button
                          onClick={() => handleVerifyClaim(claim.id, 'rejected')}
                          className="btn btn-outline"
                          style={{ color: 'var(--danger-color)', borderColor: 'var(--danger-color)' }}
                          disabled={actionLoadingId === claim.id}
                        >
                          <XCircle size={16} /> Reject Claim
                        </button>
                      </div>
                    </div>
                  )}

                  {claim.status === 'approved' && !isReturned && (
                    <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                      <button
                        onClick={() => handleMarkReturned(claim)}
                        className="btn btn-primary"
                        disabled={actionLoadingId === `return-${claim.id}`}
                      >
                        <PackageCheck size={16} /> Mark as Returned
                      </button>
                      <button onClick={() => setPage('chat', { matchId: claim.match_id })} className="btn btn-outline">
                        Open Chat
                      </button>
                    </div>
                  )}

                  {isReturned && (
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--success-color)' }}>
                      ✔ Item handoff completed and marked Returned.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ================= TAB 2: MY SUBMITTED CLAIMS (OWNER) ================= */}
      {activeTab === 'submitted' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Submit New Claim Form (when user has eligible matches) */}
          {claimableMatches.length > 0 && (
            <form onSubmit={handleSubmitClaim} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid var(--primary-light)' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={18} color="var(--primary-color)" />
                <span>Submit an Ownership Claim</span>
              </h3>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Select Potential Match *</label>
                <select
                  className="form-select"
                  value={selectedMatchId}
                  onChange={(e) => setSelectedMatchId(e.target.value)}
                  required
                >
                  <option value="">-- Choose a matched item --</option>
                  {claimableMatches.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.lost_item?.name} ↔ {m.found_item?.name} ({m.score}% match — found by {m.found_item?.reporter_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Proof of Ownership / Evidence Notes *</label>
                <textarea
                  className="form-textarea"
                  rows="3"
                  placeholder="Describe hidden contents, serial numbers, keychains, scratches, or unique marks only the owner knows..."
                  value={evidenceNotes}
                  onChange={(e) => setEvidenceNotes(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Unique Identifying Answer (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Red keychain on front zip and notebook inside"
                  value={verificationAnswer}
                  onChange={(e) => setVerificationAnswer(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={actionLoadingId === 'submit'}>
                  <Send size={16} /> {actionLoadingId === 'submit' ? 'Submitting...' : 'Submit Claim to Finder'}
                </button>
              </div>
            </form>
          )}

          {submittedClaims.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-light)' }}>
              You haven&apos;t submitted any claims yet. Check <strong>Potential Matches</strong> when a match is found for your lost item.
            </div>
          ) : (
            submittedClaims.map(claim => {
              const isReturned = claim.found_item_status === 'returned' && claim.lost_item_status === 'returned';
              return (
                <div key={claim.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                        {claim.lost_item_name} ↔ {claim.found_item_name}
                      </h3>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', marginTop: '0.2rem' }}>
                        Found by <strong>{claim.finder_name}</strong>
                      </div>
                    </div>
                    {statusBadge(claim.status)}
                  </div>

                  <div style={{ fontSize: '0.9rem' }}>
                    <strong>Your Evidence:</strong> {claim.evidence_notes}
                    {renderAnswers(claim.answers)}
                  </div>

                  {claim.status === 'submitted' && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-medium)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={14} /> Waiting for {claim.finder_name} to review and approve your claim.
                    </div>
                  )}

                  {claim.status === 'rejected' && claim.rejection_reason && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--danger-color)', fontWeight: 600 }}>
                      Rejection Reason: {claim.rejection_reason}
                    </div>
                  )}

                  {claim.status === 'approved' && !isReturned && (
                    <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                      <button
                        onClick={() => handleMarkReturned(claim)}
                        className="btn btn-success"
                        disabled={actionLoadingId === `return-${claim.id}`}
                      >
                        <PackageCheck size={16} /> Mark as Returned
                      </button>
                      <button onClick={() => setPage('chat', { matchId: claim.match_id })} className="btn btn-outline">
                        Open Chat
                      </button>
                    </div>
                  )}

                  {isReturned && (
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--success-color)' }}>
                      ✔ Returned and resolved!
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

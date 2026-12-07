import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import MatchingAnimation from '../components/MatchingAnimation.jsx';
import { ArrowLeft, MessageSquare, ShieldAlert, Sparkles, Send, Shield } from 'lucide-react';

export default function MatchesList() {
  const { setPage } = useApp();
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedMatchDetails, setSelectedMatchDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const list = await api.getMatches();
      setMatches(list);
    } catch (err) {
      console.error('Error fetching matches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatch = async (match) => {
    setSelectedMatch(match);
    setLoading(true);
    try {
      const details = await api.getMatchDetails(match.id);
      setSelectedMatchDetails(details);
    } catch (err) {
      console.error('Error loading match details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendContactRequest = async () => {
    if (!selectedMatch) return;
    setActionLoading(true);
    try {
      await api.sendContactRequest(selectedMatch.id);
      alert('Contact request sent! You will be notified when they accept to enable chat.');
      setPage('chat');
    } catch (err) {
      alert(err.message || 'Error sending request.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !selectedMatch) {
    return <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-medium)' }}>Loading matching assessments...</div>;
  }

  return (
    <div>
      {/* Detail View (Frame 9/10 Comparison) */}
      {selectedMatch && selectedMatchDetails ? (
        <div>
          {/* Back button */}
          <button 
            onClick={() => { setSelectedMatch(null); setSelectedMatchDetails(null); }}
            className="btn btn-outline"
            style={{ marginBottom: '1.5rem' }}
          >
            <ArrowLeft size={16} /> Back to Matches List
          </button>

          {/* Core Matching Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Matching progress circular graphics element */}
            <MatchingAnimation 
              score={selectedMatchDetails.overall_score}
              breakdown={selectedMatchDetails.breakdown}
              lostName={selectedMatchDetails.lost_item?.name}
              foundName={selectedMatchDetails.found_item?.name}
            />

            {/* Core Item Properties Side-by-Side Comparison */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2rem'
            }}>
              {/* Lost Item Column (Left) */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0 }}>Lost Item Details</h3>
                  <span className="badge badge-danger">Lost</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
                  {selectedMatchDetails.lost_item?.image_path && (
                    <img 
                      src={`http://localhost:5000/${selectedMatchDetails.lost_item.image_path}`} 
                      alt="Lost Item" 
                      style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.5rem' }} 
                    />
                  )}
                  <div><strong>Name:</strong> {selectedMatchDetails.lost_item?.name}</div>
                  <div><strong>Category:</strong> {selectedMatchDetails.lost_item?.category}</div>
                  <div><strong>Brand:</strong> {selectedMatchDetails.lost_item?.brand || 'N/A'}</div>
                  <div><strong>Color:</strong> {selectedMatchDetails.lost_item?.color}</div>
                  <div><strong>Description:</strong> {selectedMatchDetails.lost_item?.description}</div>
                  <div><strong>Key Features:</strong> {selectedMatchDetails.lost_item?.identifying_features || 'N/A'}</div>
                  <div><strong>Location:</strong> {selectedMatchDetails.lost_item?.location_name}</div>
                  <div><strong>Loss Date:</strong> {selectedMatchDetails.lost_item?.lost_found_date}</div>
                </div>
              </div>

              {/* Found Item Column (Right) */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0 }}>Found Item Details</h3>
                  <span className="badge badge-success">Found</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
                  {selectedMatchDetails.found_item?.image_path && (
                    <img 
                      src={`http://localhost:5000/${selectedMatchDetails.found_item.image_path}`} 
                      alt="Found Item" 
                      style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.5rem' }} 
                    />
                  )}
                  <div><strong>Name:</strong> {selectedMatchDetails.found_item?.name}</div>
                  <div><strong>Category:</strong> {selectedMatchDetails.found_item?.category}</div>
                  <div><strong>Brand:</strong> {selectedMatchDetails.found_item?.brand || 'N/A'}</div>
                  <div><strong>Color:</strong> {selectedMatchDetails.found_item?.color}</div>
                  <div><strong>Description:</strong> {selectedMatchDetails.found_item?.description}</div>
                  <div><strong>Key Features:</strong> {selectedMatchDetails.found_item?.identifying_features || 'N/A'}</div>
                  <div><strong>Location:</strong> {selectedMatchDetails.found_item?.location_name}</div>
                  <div><strong>Found Date:</strong> {selectedMatchDetails.found_item?.lost_found_date}</div>
                </div>
              </div>
            </div>

            {/* Action Bar (Frame 10 style Request) */}
            <div className="card" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#fafbfe',
              border: '1px solid var(--primary-light)',
              padding: '1.5rem 2rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Shield size={18} color="var(--primary-color)" />
                  <span>Secure Communication Channel Required</span>
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)', marginTop: '0.25rem' }}>
                  To communicate, you must request connection consent. Contact information remains locked.
                </p>
              </div>

              {selectedMatch.status === 'potential' ? (
                <button 
                  onClick={handleSendContactRequest} 
                  className="btn btn-primary"
                  style={{ padding: '0.7rem 1.8rem' }}
                  disabled={actionLoading}
                >
                  <Send size={16} /> Send Contact Request
                </button>
              ) : (
                <span className="badge badge-info" style={{ padding: '0.6rem 1.2rem', fontSize: '0.8rem' }}>
                  Request Status: {selectedMatch.status.toUpperCase().replace('_', ' ')}
                </span>
              )}
            </div>

          </div>
        </div>
      ) : (
        /* Summary List View (Frame 9/Matches Table) */
        <div>
          <h1>Potential Item Matches</h1>
          <p style={{ color: 'var(--text-medium)', marginBottom: '2rem' }}>
            The AI engine automatically cross-references reported items and lists candidates matching categories, locations, and traits.
          </p>

          {matches.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-light)' }}>
              No matches found yet. The system runs calculations periodically as new items are filed.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {matches.map(match => (
                <div 
                  key={match.id}
                  onClick={() => handleSelectMatch(match)}
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.25rem 1.5rem',
                    cursor: 'pointer',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexGrow: 1 }}>
                    {/* Visual match badge */}
                    <div style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-light)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: '1.1rem',
                      color: 'var(--primary-color)',
                      boxShadow: '0 0 0 4px #eef2ff'
                    }}>
                      {match.score}%
                    </div>

                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem' }}>
                        Match: {match.lost_item?.name} ↔ {match.found_item?.name}
                      </h3>
                      <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.25rem' }}>
                        <span>📍 {match.lost_item?.location_name} ↔ {match.found_item?.location_name}</span>
                        <span>•</span>
                        <span style={{ textTransform: 'capitalize' }}>Status: {match.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>

                  <button className="btn btn-outline" style={{ fontSize: '0.8rem' }}>
                    View Match Analysis
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

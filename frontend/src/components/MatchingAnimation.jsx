import React, { useState, useEffect } from 'react';
import { ShieldCheck, HelpCircle } from 'lucide-react';
import backpackBlack from '../assets/backpack_black.jpg';

export default function MatchingAnimation({ score, breakdown = {}, lostName, foundName }) {
  const [animatedScore, setAnimatedScore] = useState(0);

  // Animate the score progress from 0 to target score on mount
  useEffect(() => {
    let current = 0;
    const interval = setInterval(() => {
      if (current >= score) {
        setAnimatedScore(score);
        clearInterval(interval);
      } else {
        current += 1;
        setAnimatedScore(current);
      }
    }, 15);
    return () => clearInterval(interval);
  }, [score]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '2rem 1rem',
      backgroundColor: '#ffffff',
      borderRadius: 'var(--border-radius-lg)',
      border: '1px solid var(--border-color)',
      maxWidth: '650px',
      margin: '0 auto',
      boxShadow: 'var(--shadow-md)'
    }}>
      <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-dark)', marginBottom: '1.5rem', textAlign: 'center' }}>
        AI Intelligent Match Assessment
      </h3>

      {/* Visual Matching Core */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: '2.5rem',
        gap: '1rem'
      }}>
        {/* Lost Item Side */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '30%' }}>
          <div className="matching-pulse-circle" style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: '2px solid var(--primary-color)',
            marginBottom: '0.75rem'
          }}>
            <img src={backpackBlack} alt="Lost Item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-medium)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
            {lostName}
          </div>
          <span className="badge badge-primary" style={{ marginTop: '0.25rem', fontSize: '0.65rem' }}>Lost Item</span>
        </div>

        {/* Dynamic Circular Graph */}
        <div style={{ position: 'relative', width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyItems: 'center' }}>
          <svg style={{ transform: 'rotate(-90deg)', width: '150px', height: '150px' }}>
            <circle 
              cx="75" 
              cy="75" 
              r="60" 
              stroke="#f1f5f9" 
              strokeWidth="10" 
              fill="transparent" 
            />
            <circle 
              cx="75" 
              cy="75" 
              r="60" 
              stroke="var(--primary-color)" 
              strokeWidth="10" 
              fill="transparent" 
              strokeDasharray={2 * Math.PI * 60}
              strokeDashoffset={2 * Math.PI * 60 * (1 - animatedScore / 100)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.15s ease-out' }}
            />
          </svg>
          
          {/* Central Percentage */}
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--primary-color)' }}>
              {animatedScore}%
            </span>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.05em' }}>
              Match Score
            </span>
          </div>
        </div>

        {/* Found Item Side */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '30%' }}>
          <div className="matching-pulse-circle" style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: '2px solid var(--success-color)',
            marginBottom: '0.75rem'
          }}>
            <img src={backpackBlack} alt="Found Item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-medium)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
            {foundName}
          </div>
          <span className="badge badge-success" style={{ marginTop: '0.25rem', fontSize: '0.65rem' }}>Found Item</span>
        </div>
      </div>

      {score >= 80 ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: 'var(--success-light)',
          color: 'var(--success-color)',
          padding: '0.5rem 1rem',
          borderRadius: '8px',
          fontWeight: 700,
          fontSize: '0.9rem',
          marginBottom: '2rem'
        }}>
          <span>🔥 Strong Match Found!</span>
        </div>
      ) : (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: '#eff6ff',
          color: 'var(--primary-color)',
          padding: '0.5rem 1rem',
          borderRadius: '8px',
          fontWeight: 700,
          fontSize: '0.9rem',
          marginBottom: '2rem'
        }}>
          <span>🔎 Potential Match Found</span>
        </div>
      )}

      {/* Breakdown Breakdown Checklist */}
      <div style={{
        width: '100%',
        backgroundColor: 'var(--bg-app)',
        padding: '1.25rem',
        borderRadius: 'var(--border-radius-md)',
        border: '1px solid var(--border-color)'
      }}>
        <h4 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-medium)', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
          Match Factor Breakdown
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
          
          {Object.keys(breakdown).map(key => {
            const val = breakdown[key];
            const pct = Math.round((val.percentage / val.max) * 100) || 0;
            const matchesMetric = pct >= 70;

            // Make labels human readable
            const labels = {
              category: 'Item Category',
              description: 'Text Description',
              location: 'GPS Location',
              time: 'Time & Date Window',
              brand: 'Manufacturer Brand',
              color: 'Item Primary Color',
              image: 'Visual Image Profile'
            };

            return (
              <div 
                key={key} 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.5rem',
                  backgroundColor: 'white',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.8rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ color: matchesMetric ? 'var(--success-color)' : 'var(--text-light)' }}>
                    {matchesMetric ? '✓' : '•'}
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--text-medium)' }}>{labels[key] || key}</span>
                </div>
                <div style={{ fontWeight: 700, color: matchesMetric ? 'var(--success-color)' : 'var(--text-medium)' }}>
                  {pct}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

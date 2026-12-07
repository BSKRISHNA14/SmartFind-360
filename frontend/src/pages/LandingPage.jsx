import React from 'react';
import { useApp } from '../context/AppContext.jsx';
import { Sparkles, Globe, ShieldCheck, Mic, MapPin, Lock, HelpCircle } from 'lucide-react';
import landingHero from '../assets/landing_hero.jpg';

export default function LandingPage() {
  const { setPage, user } = useApp();

  const handleReportClick = (type) => {
    if (!user) {
      setPage('login', { authMode: 'signin' });
    } else {
      setPage('report', { itemType: type });
    }
  };

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '4rem 2rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '4rem'
    }}>
      {/* Hero Section */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '4rem',
        flexWrap: 'wrap'
      }}>
        {/* Left Copy */}
        <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h1 style={{ fontSize: '3.5rem', lineHeight: 1.15, fontWeight: 900 }}>
            Find What Matters.<br />
            <span style={{ color: 'var(--primary-color)' }}>Return What Belongs.</span>
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-medium)', maxWidth: '500px' }}>
            SmartFind 360 is an intelligent lost-and-found platform where anyone can report lost or found items at any location. Our matching engine connects owners and finders safely.
          </p>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <button 
              onClick={() => handleReportClick('lost')}
              className="btn btn-primary"
              style={{ padding: '0.8rem 1.8rem', borderRadius: '8px', fontSize: '1rem' }}
            >
              Report Lost Item
            </button>
            <button 
              onClick={() => handleReportClick('found')}
              className="btn btn-outline"
              style={{ padding: '0.8rem 1.8rem', borderRadius: '8px', fontSize: '1rem', border: '2px solid var(--border-color)' }}
            >
              Report Found Item
            </button>
          </div>
        </div>

        {/* Right Photographic Visual representation */}
        <div style={{
          flex: '1 1 400px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '420px',
            height: '380px',
            borderRadius: '24px',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden'
          }}>
            <img src={landingHero} alt="SmartFind Hero" style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1 }} />
            
            {/* Glowing search radar ring */}
            <div className="matching-pulse-circle" style={{
              position: 'absolute',
              width: '140px',
              height: '140px',
              border: '2px dashed var(--primary-color)',
              borderRadius: '50%',
              opacity: 0.3
            }} />
          </div>
        </div>
      </div>

      {/* Features highlights Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '2rem',
        marginTop: '2rem'
      }}>
        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <div style={{
            padding: '0.75rem',
            borderRadius: '12px',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary-color)'
          }}>
            <Sparkles size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>Intelligent Matching</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-medium)' }}>
              Compares description semantics, location distances, loss-to-found timeline windows, and image profiles to compute combined match scores.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <div style={{
            padding: '0.75rem',
            borderRadius: '12px',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary-color)'
          }}>
            <Globe size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>Location-Aware Search</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-medium)' }}>
              Pin exact locations anywhere on the interactive map and match items across nearby areas using GPS proximity scoring.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <div style={{
            padding: '0.75rem',
            borderRadius: '12px',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary-color)'
          }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>Secure Recovery</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-medium)' }}>
              Protects user privacy behind contact request approvals, ownership verification questions, and finder-confirmed claim resolutions.
            </p>
          </div>
        </div>
      </div>

      {/* ================= HOW IT WORKS SECTION ================= */}
      <section id="how" style={{ marginTop: '5rem', paddingTop: '2rem', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '0.5rem' }}>How It Works</h2>
          <p style={{ color: 'var(--text-medium)', fontSize: '1rem', maxWidth: '600px', margin: '0 auto' }}>
            Reuniting you with your lost items in three simple steps.
          </p>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem',
              fontWeight: 800,
              margin: '0 auto 1.5rem auto'
            }}>
              1
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Report Your Item</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
              Submit details using our multi-step wizard. Losers can dictate details hands-free via voice, while finders can upload photo attachments directly in step 1.
            </p>
          </div>

          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem',
              fontWeight: 800,
              margin: '0 auto 1.5rem auto'
            }}>
              2
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>AI Matching Scans</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
              The matching engine runs automatically on report creation, scoring category, Jaccard overlaps, coordinate distance (Haversine), time windows, and colors.
            </p>
          </div>

          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem',
              fontWeight: 800,
              margin: '0 auto 1.5rem auto'
            }}>
              3
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Secure Recovery</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
              Accept a contact request to initiate chat. Exchange questions to confirm ownership, release phone numbers with mutual consent, and recover your item.
            </p>
          </div>
        </div>
      </section>

      {/* ================= FEATURES DETAIL SECTION ================= */}
      <section id="features" style={{ marginTop: '5rem', paddingTop: '2rem', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '0.5rem' }}>Key Capabilities</h2>
          <p style={{ color: 'var(--text-medium)', fontSize: '1rem', maxWidth: '600px', margin: '0 auto' }}>
            Designed for secure recovery, smart matching, and privacy-first user-to-user coordination.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
              <Mic size={20} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Voice-Based Reporting</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
                Natively uses the HTML5 Web Speech API to capture speech, transcribe voice, and automatically pre-fill details like color, brand, and category.
              </p>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
              <MapPin size={20} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Interactive Leaflet Maps</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
                Integrates Leaflet and OpenStreetMap tiles to plot coordinates. Computes Haversine distances for precise proximity scoring.
              </p>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
              <Lock size={20} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Privacy Consent Locks</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
                Protects user identity by masking phone numbers. Contact numbers are only revealed once both finder and owner explicitly check "Share Phone".
              </p>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
              <HelpCircle size={20} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Ownership Verification</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
                Presents claimant verification questionnaire challenges (accessories, markings, details) matching original keywords before confirming claims.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ABOUT SECTION ================= */}
      <section id="about" style={{ marginTop: '5rem', paddingTop: '2rem', paddingBottom: '3rem', borderTop: '1px solid var(--border-color)', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '1.25rem' }}>About SmartFind 360</h2>
        <p style={{ color: 'var(--text-medium)', fontSize: '1rem', maxWidth: '700px', margin: '0 auto 2rem auto', lineHeight: 1.6 }}>
          SmartFind 360 was created with a single vision: to reunite people with their belongings in a secure, efficient, and intelligent way. By combining text similarity matching with GPS Haversine distance scoring and privacy-first chat, we connect owners and finders directly.
        </p>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.05em' }}>
          🛡️ Safe • Intelligent • Verified • User-to-User Recovery
        </span>
      </section>
    </div>
  );
}

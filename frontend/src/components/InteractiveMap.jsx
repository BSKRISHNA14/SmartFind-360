import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function InteractiveMap({ 
  markers = [], // Array of { id, latitude, longitude, title, type: 'lost'|'found'|'org' }
  center = [12.9716, 77.5946], // Default center (ABC College area)
  zoom = 14,
  isPicker = false, // If true, allows clicking to select a location
  onLocationSelect // Callback function (lat, lng) when location selected
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersGroupRef = useRef(null);
  const pickerMarkerRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Leaflet Map instance
    const map = L.map(mapContainerRef.current).setView(center, zoom);
    mapInstanceRef.current = map;

    // Load OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Create a LayerGroup to hold dynamically added markers
    const markersGroup = L.layerGroup().addTo(map);
    markersGroupRef.current = markersGroup;

    // Custom CSS circle markers to avoid broken asset image paths
    const createCustomIcon = (type) => {
      const color = type === 'lost' ? '#ef4444' : type === 'found' ? '#10b981' : '#0052ff';
      return L.divIcon({
        html: `<div style="
          background-color: ${color}; 
          width: 18px; 
          height: 18px; 
          border: 3px solid white; 
          border-radius: 50%; 
          box-shadow: 0 2px 5px rgba(0,0,0,0.4);
          cursor: pointer;
        "></div>`,
        className: 'custom-leaflet-marker',
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });
    };

    // Populate markers if provided
    markers.forEach(m => {
      if (m.latitude && m.longitude) {
        L.marker([m.latitude, m.longitude], {
          icon: createCustomIcon(m.type)
        })
        .bindPopup(`<b>${m.title}</b><br><span style="text-transform: capitalize;">${m.type}</span> location`)
        .addTo(markersGroup);
      }
    });

    // If Map is in picker mode, enable click placement triggers
    if (isPicker) {
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        
        // Remove previous picker pin if it exists
        if (pickerMarkerRef.current) {
          markersGroup.removeLayer(pickerMarkerRef.current);
        }

        // Add a new picker pin
        const marker = L.marker([lat, lng], {
          icon: createCustomIcon('org') // Blue color pin
        }).addTo(markersGroup);

        pickerMarkerRef.current = marker;

        if (onLocationSelect) {
          onLocationSelect(lat, lng);
        }
      });
    }

    // Cleanup on unmount
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Sync markers updates dynamically
  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current || isPicker) return;

    // Clear old markers
    markersGroupRef.current.clearLayers();

    // Re-create icons helper
    const createCustomIcon = (type) => {
      const color = type === 'lost' ? '#ef4444' : type === 'found' ? '#10b981' : '#0052ff';
      return L.divIcon({
        html: `<div style="
          background-color: ${color}; 
          width: 18px; 
          height: 18px; 
          border: 3px solid white; 
          border-radius: 50%; 
          box-shadow: 0 2px 5px rgba(0,0,0,0.4);
        "></div>`,
        className: 'custom-leaflet-marker',
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });
    };

    markers.forEach(m => {
      if (m.latitude && m.longitude) {
        L.marker([m.latitude, m.longitude], {
          icon: createCustomIcon(m.type)
        })
        .bindPopup(`<b>${m.title}</b><br><span style="text-transform: capitalize;">${m.type}</span>`)
        .addTo(markersGroupRef.current);
      }
    });

  }, [markers]);

  return (
    <div style={{ position: 'relative' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '350px', borderRadius: '12px' }} />
      {isPicker && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '10px',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          padding: '0.25rem 0.5rem',
          borderRadius: '4px',
          fontSize: '0.7rem',
          fontWeight: 600,
          color: 'var(--text-medium)',
          zIndex: 1000,
          border: '1px solid var(--border-color)',
          pointerEvents: 'none'
        }}>
          🗺️ Click anywhere on map to pin coordinates
        </div>
      )}
    </div>
  );
}

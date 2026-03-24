import React from 'react';
import { Metadata } from 'next';
import EventCard from '@/components/EventCard';

export const metadata: Metadata = {
  title: 'Explore Events | Evently',
  description: 'Discover upcoming events, workshops, and meetups.',
};

// Revalidate every 60 seconds (Incremental Static Regeneration)
export const revalidate = 60;

// This API URL is the internal Docker network URL reachable from the Next.js server container
const API_URL = process.env.INTERNAL_API_URL || 'http://localhost:80';

async function getEvents() {
  try {
    const res = await fetch(`${API_URL}/api/events`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) throw new Error('Failed to fetch events');
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('Error fetching events:', error);
    return [];
  }
}

export default async function EventsPage() {
  const events = await getEvents();

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>Explore Events</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
          Discover what's happening around you and online.
        </p>
      </div>

      {events.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '100px 0', color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: '1.2rem' }}>No events found. Check back later!</p>
        </div>
      ) : (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
          gap: '30px' 
        }}>
          {events.map((event: any) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}

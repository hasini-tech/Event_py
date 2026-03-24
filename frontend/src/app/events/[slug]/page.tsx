import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, MapPin, Users, Clock, Info } from 'lucide-react';
import { format } from 'date-fns';
import BookingButton from './BookingButton';

// ISR Revalidation time
export const revalidate = 60;
const API_URL = process.env.INTERNAL_API_URL || 'http://localhost:80';

async function getEventDetails(slug: string) {
  try {
    const res = await fetch(`${API_URL}/api/events/${slug}`, {
      next: { revalidate: 60 }
    });
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error('Failed to fetch event details');
    }
    return res.json();
  } catch (error) {
    console.error('Error fetching event:', error);
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const event = await getEventDetails(params.slug);
  if (!event) return { title: 'Event Not Found | Evently' };
  
  return {
    title: `${event.title} | Evently`,
    description: event.description.substring(0, 160),
    openGraph: {
      images: [event.cover_image || ''],
    }
  };
}

export default async function EventDetailsPage({ params }: { params: { slug: string } }) {
  const event = await getEventDetails(params.slug);
  
  if (!event) {
    notFound();
  }

  const eventDate = new Date(event.date);

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '40px 20px', paddingBottom: '100px' }}>
      {/* Hero Section */}
      <div style={{ position: 'relative', width: '100%', height: '400px', borderRadius: '24px', overflow: 'hidden', marginBottom: '40px', backgroundColor: 'var(--surface-color)' }}>
        {event.cover_image ? (
          <img src={event.cover_image} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            No Cover Image Available
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 100%)' }} />
        <div style={{ position: 'absolute', bottom: '40px', left: '40px', right: '40px' }}>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <span style={{ padding: '6px 12px', background: 'var(--primary-color)', borderRadius: '20px', fontSize: '14px', fontWeight: 'bold' }}>
              {event.is_online ? 'Online Event' : 'In-Person'}
            </span>
            <span style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', borderRadius: '20px', fontSize: '14px', fontWeight: 'bold' }}>
              {event.is_paid ? `$${event.ticket_price}` : 'Free Entry'}
            </span>
          </div>
          <h1 style={{ fontSize: '3rem', margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{event.title}</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '40px' }}>
        
        {/* Left Column: Details */}
        <div>
          <section style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Info size={24} color="var(--primary-color)" /> About This Event
            </h2>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: '1.1rem', whiteSpace: 'pre-wrap' }}>
              {event.description}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px' }}>Hosted By</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', background: 'var(--surface-color)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
              {event.host_image ? (
                <img src={event.host_image} alt={event.host_name} style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={32} />
                </div>
              )}
              <div>
                <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{event.host_name}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '5px 0 0 0' }}>{event.host_bio || 'Event Organizer'}</p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Sidebar */}
        <div>
          <div style={{ position: 'sticky', top: '100px', background: 'var(--surface-color)', padding: '30px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 20px 0' }}>Date & Time</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(108, 99, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{format(eventDate, 'EEEE, MMMM d, yyyy')}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(108, 99, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                  <Clock size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{event.time}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(108, 99, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 'bold' }}>{event.is_online ? 'Online Event' : 'Location'}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>{event.location}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(108, 99, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                  <Users size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 'bold' }}>Capacity</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                    {event.max_seats === 0 ? 'Unlimited' : `${event.seats_left} / ${event.max_seats} left`}
                  </div>
                </div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '20px 0' }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <span style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Total</span>
              <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>{event.is_paid ? `$${event.ticket_price}` : 'Free'}</span>
            </div>

            {/* Client Component isolated for booking logic */}
            <BookingButton event={event} />
          </div>
        </div>
      </div>
    </div>
  );
}

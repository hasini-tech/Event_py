'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Users, DollarSign } from 'lucide-react';
import { format } from 'date-fns';

interface EventProps {
  event: any;
}

export default function EventCard({ event }: EventProps) {
  const eventDate = new Date(event.date);
  const formattedDate = format(eventDate, 'MMM d, yyyy');

  return (
    <Link href={`/events/${event.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={{ 
        background: 'var(--surface-color)', 
        borderRadius: '16px', 
        overflow: 'hidden', 
        border: '1px solid var(--border-color)',
        transition: 'transform 0.2s, box-shadow 0.2s',
        cursor: 'pointer',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-5px)';
        e.currentTarget.style.boxShadow = '0 10px 30px -10px rgba(108, 99, 255, 0.3)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
      >
        <div style={{ width: '100%', height: '200px', backgroundColor: 'var(--bg-color)', position: 'relative' }}>
          {event.cover_image ? (
            <img src={event.cover_image} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
             <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
               No Cover Image
             </div>
          )}
          <div style={{ position: 'absolute', top: '15px', right: '15px', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
            {event.is_paid ? `$${event.ticket_price}` : 'FREE'}
          </div>
        </div>
        
        <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '15px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {event.title}
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              <Calendar size={16} />
              <span>{formattedDate} at {event.time}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              <MapPin size={16} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {event.is_online ? 'Online Event' : event.location}
              </span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '14px', marginTop: '5px' }}>
                <Users size={16} />
                <span>
                   {event.max_seats === 0 ? 'Unlimited Capacity' : `${event.seats_left} seats remaining`}
                </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

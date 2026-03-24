'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export default function Home() {
  return (
    <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{ textAlign: 'center', margin: '80px 0' }}
      >
        <h1 style={{ fontSize: '3.5rem', marginBottom: '20px', background: 'linear-gradient(to right, #6c63ff, #ff6584)', WebkitBackgroundClip: 'text', color: 'transparent' }}>
          Seamless Event <br />Management
        </h1>
        <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto 40px auto' }}>
          Discover amazing experiences, host your own events, and manage everything from ticketing to check-ins securely.
        </p>
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <Link href="/events" passHref>
            <button style={{ padding: '15px 30px', fontSize: '1rem', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              Explore Events
            </button>
          </Link>
          <Link href="/create-event" passHref>
            <button style={{ padding: '15px 30px', fontSize: '1rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '2px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              Create Event
            </button>
          </Link>
        </div>
      </motion.div>

      {/* Placeholder for featured events section */}
      <section style={{ marginTop: '100px' }}>
         <h2 style={{ fontSize: '2rem', marginBottom: '30px' }}>Trending Events</h2>
         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '30px' }}>
           {/* Event cards would be rendered here */}
         </div>
      </section>
    </div>
  );
}

"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { CalendarRange, Menu, X, User } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/');
    setIsMenuOpen(false);
  };

  return (
    <nav style={{ 
      padding: '20px', 
      borderBottom: '1px solid var(--border-color)', 
      position: 'sticky', 
      top: 0, 
      backgroundColor: 'var(--bg-color)', 
      zIndex: 100 
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'var(--primary-color)' }}>
          <CalendarRange size={32} />
          <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Evently</span>
        </Link>

        {/* Desktop Menu */}
        <div className="desktop-menu" style={{ display: 'none', gap: '30px', alignItems: 'center' }}>
          <Link href="/events" style={{ textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 500 }}>Explore</Link>
          
          {user ? (
            <>
               <Link href="/create-event" style={{ textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 500 }}>Create Event</Link>
               <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '15px' }}>
                 <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'var(--text-primary)' }}>
                    {user.profile_image ? (
                        <img src={user.profile_image} alt="profile" style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--surface-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <User size={20} />
                        </div>
                    )}
                    <span style={{ fontWeight: 500 }}>{user.name.split(' ')[0]}</span>
                 </Link>
                 <button onClick={handleLogout} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                   Logout
                 </button>
               </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '15px' }}>
              <Link href="/login" passHref>
                <button style={{ padding: '10px 20px', background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 500, cursor: 'pointer' }}>Login</button>
              </Link>
              <Link href="/signup" passHref>
                <button style={{ padding: '10px 20px', background: 'var(--primary-color)', border: 'none', borderRadius: '6px', color: 'white', fontWeight: 500, cursor: 'pointer' }}>Sign Up</button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <div className="mobile-toggle" style={{ display: 'block', cursor: 'pointer' }} onClick={() => setIsMenuOpen(!isMenuOpen)}>
           {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </div>
      </div>

      {/* Basic CSS within component for demonstration purposes */}
      <style dangerouslySetInnerHTML={{__html: `
        @media (min-width: 768px) {
          .desktop-menu { display: flex !important; }
          .mobile-toggle { display: none !important; }
        }
      `}} />

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div style={{ padding: '20px', background: 'var(--surface-color)', position: 'absolute', top: '75px', left: 0, right: 0, borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <Link href="/events" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontSize: '1.2rem' }}>Explore Events</Link>
          {user ? (
            <>
              <Link href="/create-event" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontSize: '1.2rem' }}>Create Event</Link>
              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontSize: '1.2rem' }}>Dashboard</Link>
              <Link href="/profile" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontSize: '1.2rem' }}>Profile</Link>
              <button onClick={handleLogout} style={{ padding: '12px', background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-secondary)', fontSize: '1.1rem', cursor: 'pointer' }}>Logout</button>
            </>
          ) : (
             <>
               <Link href="/login" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontSize: '1.2rem' }}>Login</Link>
               <Link href="/signup" onClick={() => setIsMenuOpen(false)} style={{ textDecoration: 'none', color: 'var(--primary-color)', fontSize: '1.2rem', fontWeight: 'bold' }}>Sign Up</Link>
             </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;

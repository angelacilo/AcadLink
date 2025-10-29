import React, { useEffect, useState } from 'react';

export default function Navigation({ active, onChange }) {
    const [user, setUser] = useState({ name: 'Admin User', email: '' });
    useEffect(() => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        (async () => {
            try {
                const res = await fetch('/api/user', { credentials: 'include', headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) } });
                if (res.ok) {
                    const data = await res.json().catch(()=>null);
                    const name = data?.name || data?.user?.name || user.name;
                    const email = data?.email || data?.user?.email || '';
                    setUser({ name, email });
                }
            } catch(_) {}
        })();
    }, []);
    const Icon = {
        Brand: (
            // graduation cap (solid-ish)
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                <path d="M2 17v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
        ),
        Dashboard: (
            // simple bar-chart / dashboard icon (filled bars)
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="4" y="10" width="3" height="8" rx="1" fill="currentColor" />
                <rect x="10.5" y="6" width="3" height="12" rx="1" fill="currentColor" />
                <rect x="17" y="3" width="3" height="15" rx="1" fill="currentColor" />
            </svg>
        ),
        People: (
            // faculty / group icon
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 11a3 3 0 1 0-6 0 3 3 0 0 0 6 0z" fill="currentColor" />
                <path d="M2 20c0-2.8 2.2-5 5-5h5c2.8 0 5 2.2 5 5v1H2v-1z" fill="currentColor" />
                <path d="M19 8c.6 0 1-.4 1-1s-.4-1-1-1-1 .4-1 1 .4 1 1 1z" fill="currentColor" opacity="0.0" />
            </svg>
        ),
        User: (
            // single user icon
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="8" r="3" fill="currentColor" />
                <path d="M4 20c0-2.7 3.6-4.5 8-4.5s8 1.8 8 4.5v1H4v-1z" fill="currentColor" />
            </svg>
        ),
        Report: (
            // pie / reporting icon
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 12A9 9 0 1 1 3 12h9V3a9 9 0 0 1 9 9z" fill="currentColor" />
                <path d="M12 12V4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
        Settings: (
            // gear - simpler filled gear silhouette
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7z" fill="currentColor" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.01a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06c.5.5 1.17.78 1.82.78h.02c.65 0 1.32-.28 1.82-.78l.06-.06A2 2 0 0 1 11 4.6l.01.02c.36.2.77.32 1.21.32s.85-.12 1.21-.32L13.99 4.6a2 2 0 0 1 1.41-.59h.01c.65 0 1.32.28 1.82.78l.06.06c.5.5.78 1.17.78 1.82v.01c0 .44.12.85.32 1.21l.02.01c.2.36.31.77.31 1.21s-.11.85-.31 1.21L19.4 15z" fill="currentColor" opacity="0.95" />
            </svg>
        )
    };
    const items = [
        { key: 'home', label: 'Dashboard', icon: Icon.Dashboard, path: '/dashboard' },
        { key: 'faculty', label: 'Faculty', icon: Icon.People, path: '/faculty' },
        { key: 'students', label: 'Student', icon: Icon.User, path: '/students' },
        // Profile is available via the profile card dropdown; avoid duplicate nav entry
        { key: 'reporting', label: 'Reporting', icon: Icon.Report, path: '/reporting' },
        { key: 'settings', label: 'Settings', icon: Icon.Settings, path: '/settings' }
    ];

    const handleNavigation = (item) => {
        // Update URL without page reload
        window.history.pushState({}, '', item.path);
        // Call the onChange callback to update the active state
        onChange(item.key);
    };

    const handleLogout = async () => {
        try {
            const response = await fetch('/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (response.ok) {
                window.location.href = '/login';
            }
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    return (
        <aside className="sidebar" style={{ background: '#EDE7FF', display:'flex', flexDirection:'column', minHeight:'100vh' }}>
            <div className="brand" style={{ color:'#4B2FAE', fontWeight:700 }}>
                <span className="icon">{Icon.Brand}</span>
                <span>AcadLink</span>
            </div>
            <nav className="nav" style={{ flex:1 }}>
                {items.map(item => (
                    <button
                        key={item.key}
                        className={active === item.key ? 'active' : ''}
                        onClick={() => handleNavigation(item)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '12px 16px',
                            border: 'none',
                            background: active === item.key ? '#C8BEF6' : 'transparent',
                            color: active === item.key ? '#1E1E1E' : '#1E1E1E',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                            borderRadius: '8px',
                            marginBottom: '4px',
                            fontWeight: active === item.key ? 600 : 500
                        }}
                    >
                        <span className="icon" aria-hidden>{item.icon}</span>
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>
            <div style={{ padding: '12px' }}>
                {/* Profile card with avatar + dropdown */}
                <ProfileCard user={user} onNavigate={(path) => { window.history.pushState({}, '', path); onChange(path.replace('/', '') || 'home'); }} onLogout={handleLogout} />
            </div>
        </aside>
    );
}

function ProfileCard({ user, onNavigate, onLogout }) {
    const [open, setOpen] = React.useState(false);
    const [avatar, setAvatar] = React.useState(null);
    useEffect(() => {
        try {
            const stored = localStorage.getItem('profile_avatar');
            if (stored) setAvatar(stored);
        } catch(_) {}
    }, []);
    const handleFile = (file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try { localStorage.setItem('profile_avatar', e.target.result); } catch(_) {}
            setAvatar(e.target.result);
        };
        reader.readAsDataURL(file);
    };
    const removeAvatar = () => {
        try { localStorage.removeItem('profile_avatar'); } catch(_) {}
        setAvatar(null);
    };
    const initials = (user && user.name) ? user.name.split(' ').slice(0,2).map(n=>n[0]?.toUpperCase()).join('') : 'AU';
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width:48, height:48, borderRadius:999, background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', border:'1px solid #E6E6F2' }}>
                    {avatar ? <img src={avatar} alt="avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <div style={{ fontWeight:700, color:'#4B2FAE' }}>{initials}</div>}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:14, fontWeight:700, color:'#1E1E1E', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user.name}</div>
                    <div style={{ fontSize:12, color:'#6B7280', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user.email}</div>
                </div>
                <div style={{ display: 'flex', gap:8, alignItems:'center' }}>
                    <button onClick={onLogout} title="Sign out" style={{ padding:'8px 12px', borderRadius:8, border:'none', background:'#fff', boxShadow:'0 1px 2px rgba(0,0,0,0.04)', cursor:'pointer' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/><path d="M9 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>
                    </button>
                    <button onClick={()=>setOpen(o=>!o)} style={{ padding:6, borderRadius:8, border:'1px solid #D1D5DB', background:'white', cursor:'pointer' }}>{open ? '▴' : '▾'}</button>
                </div>
            </div>
            {open && (
                <div style={{ background:'white', border:'1px solid #E6E6F2', borderRadius:8, padding:8, display:'flex', flexDirection:'column', gap:8 }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                        <button onClick={() => {
                            // Prefer the provided navigation callback; fall back to history navigation if missing
                            try {
                                if (typeof onNavigate === 'function') {
                                    onNavigate('/profile');
                                } else {
                                    window.history.pushState({}, '', '/profile');
                                    // trigger popstate so the Dashboard can pick up the URL change
                                    try { window.dispatchEvent(new PopStateEvent('popstate')); } catch (_) { window.dispatchEvent(new Event('popstate')); }
                                }
                            } catch(_) {
                                // last resort: full reload
                                window.location.href = '/profile';
                            }
                            setOpen(false);
                        }} style={{ textAlign:'left', padding:'8px', border:'none', background:'transparent', cursor:'pointer', borderRadius:6, display:'flex', alignItems:'center', gap:8 }}>
                            <span style={{ display:'inline-flex', width:20, height:20, alignItems:'center', justifyContent:'center' }}>
                                {/** user icon */}
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3"/><path d="M4 20v-1a7 7 0 0 1 14 0v1"/></svg>
                            </span>
                            <span>My Profile</span>
                        </button>
                        <button onClick={onLogout} title="Logout" style={{ padding:6, border:'none', background:'transparent', cursor:'pointer' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/><path d="M9 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>
                        </button>
                    </div>
                    <button onClick={() => { onNavigate('/settings'); setOpen(false); }} style={{ textAlign:'left', padding:'8px', border:'none', background:'transparent', cursor:'pointer', borderRadius:6 }}>Settings</button>
                    <div style={{ height:1, background:'#F3F4F6', margin:'4px 0' }} />
                    <div style={{ display:'flex', gap:8 }}>
                        <button onClick={removeAvatar} style={{ flex:1, padding:'8px', border:'1px solid #E5E7EB', borderRadius:6, background:'#fff', cursor:'pointer' }}>Remove photo</button>
                        <button onClick={onLogout} style={{ flex:1, padding:'8px', border:'none', borderRadius:6, background:'#ef4444', color:'#fff', cursor:'pointer' }}>Sign out</button>
                    </div>
                </div>
            )}
        </div>
    );
}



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
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/>
                <path d="M2.5 6.5h11"/>
            </svg>
        ),
        Dashboard: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2.5" y="9.5" width="2.5" height="4"/>
                <rect x="6.25" y="7.5" width="2.5" height="6"/>
                <rect x="10" y="5.5" width="2.5" height="8"/>
            </svg>
        ),
        People: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="5" cy="6" r="2.25"/>
                <circle cx="11" cy="7.25" r="1.75"/>
                <path d="M2.5 12.5c.6-2 2.2-3 4.5-3s3.9 1 4.5 3"/>
            </svg>
        ),
        Report: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2.5 11.5l3-3 2 2 4-5"/>
            </svg>
        ),
        Settings: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="2.25"/>
                <path d="M3 8h-1M14 8h-1M8 3v-1M8 14v-1M4.6 4.6l-.7-.7M12.1 12.1l-.7-.7M11.4 4.6l.7-.7M3.9 12.1l.7-.7"/>
            </svg>
        ),
        User: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="6" r="2.25"/>
                <path d="M3 13c.9-2 2.5-3 5-3s4.1 1 5 3"/>
            </svg>
        )
    };
    const items = [
        { key: 'home', label: 'Dashboard', icon: Icon.Dashboard, path: '/dashboard' },
        { key: 'faculty', label: 'Faculty', icon: Icon.People, path: '/faculty' },
        { key: 'students', label: 'Student', icon: Icon.User, path: '/students' },
        { key: 'reporting', label: 'Reporting', icon: Icon.Report, path: '/reporting' },
        { key: 'settings', label: 'Settings', icon: Icon.Settings, path: '/settings' },
        { key: 'profile', label: 'My Profile', icon: Icon.User, path: '/profile' },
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
                <div style={{ display:'flex', gap:8 }}>
                    <label style={{ cursor:'pointer', padding:6, borderRadius:8, background:'white', border:'1px solid #D1D5DB' }} title="Change photo">
                        <input type="file" accept="image/*" style={{ display:'none' }} onChange={(e)=>{ const f = e.target.files && e.target.files[0]; if (f) handleFile(f); }} />
                        ✎
                    </label>
                    <button onClick={()=>setOpen(o=>!o)} style={{ padding:6, borderRadius:8, border:'1px solid #D1D5DB', background:'white', cursor:'pointer' }}>{open ? '▴' : '▾'}</button>
                </div>
            </div>
            {open && (
                <div style={{ background:'white', border:'1px solid #E6E6F2', borderRadius:8, padding:8, display:'flex', flexDirection:'column', gap:8 }}>
                    <button onClick={() => { onNavigate('/profile'); setOpen(false); }} style={{ textAlign:'left', padding:'8px', border:'none', background:'transparent', cursor:'pointer', borderRadius:6 }}>My Profile</button>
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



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
                <button onClick={handleLogout} style={{ width:'100%', background:'transparent', border:'none', color:'#1E1E1E', textAlign:'left', cursor:'pointer', padding:'10px 8px', borderRadius:8 }}>Sign out</button>
            </div>
        </aside>
    );
}



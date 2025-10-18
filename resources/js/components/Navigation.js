import React from 'react';

export default function Navigation({ active, onChange }) {
    const items = [
        { key: 'home', label: 'Dashboard', icon: '📊', path: '/dashboard' },
        { key: 'profile', label: 'My Profile', icon: '👤', path: '/profile' },
        { key: 'faculty', label: 'Faculty', icon: '👥', path: '/faculty' },
        { key: 'students', label: 'Student', icon: '👨‍🎓', path: '/students' },
        { key: 'reporting', label: 'Reporting', icon: '📈', path: '/reporting' },
        { key: 'settings', label: 'Settings', icon: '⚙️', path: '/settings' },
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
        <aside className="sidebar">
            <div className="brand">
                <span className="icon">🎓</span>
                <span>AcadLink</span>
            </div>
            <nav className="nav">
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
                            background: active === item.key ? '#C8B6E2' : 'transparent',
                            color: active === item.key ? 'white' : '#666',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                            borderRadius: '8px',
                            marginBottom: '4px',
                            fontWeight: active === item.key ? 600 : 400
                        }}
                    >
                        <span className="icon">{item.icon}</span>
                        <span>{item.label}</span>
                    </button>
                ))}
                <button 
                    className="logout" 
                    onClick={handleLogout}
                    style={{
                        marginTop: '1rem',
                        padding: '12px 16px',
                        background: 'transparent',
                        border: '1px solid #e6e6f2',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        width: '100%',
                        color: '#666'
                    }}
                >
                    🚪 Log out
                </button>
            </nav>
        </aside>
    );
}



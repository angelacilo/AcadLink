import React, { useEffect } from 'react';

export default function SuccessNotification({ show, onClose, title, message, autoClose = true, duration = 3000, compact = false, smallCentered = false }) {
    useEffect(() => {
        if (show && autoClose) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [show, autoClose, duration, onClose]);

    if (!show) return null;

    // Compact (top-right toast) variant used by some settings notifications
    if (compact) {
        return (
            <div style={{ position: 'fixed', top: 18, right: 18, zIndex: 10000 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'white', padding: '12px 16px', borderRadius: 10, boxShadow: '0 8px 24px rgba(2,6,23,0.08)', border: '1px solid rgba(0,0,0,0.06)', minWidth: 260 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 999, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17l-5-5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 700, color: '#10B981' }}>{title}</div>
                        {message ? <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>{message}</div> : null}
                    </div>
                    <button onClick={onClose} aria-label="close" style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#6B7280' }}>×</button>
                </div>
            </div>
        );
    }

    // Small centered card variant (compact version of the Settings toast)
    if (smallCentered) {
        return (
            <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
                <div style={{ position: 'relative', border: '1px solid #e6e6f2', padding: '12px 18px', borderRadius: 10, textAlign: 'center', background: 'white', boxShadow: '0 8px 20px rgba(0,0,0,0.10)', minWidth: 240, maxWidth: '60%' }}>
                    <button
                        onClick={onClose}
                        style={{
                            position: 'absolute',
                            right: 8,
                            top: 6,
                            background: 'transparent',
                            border: 'none',
                            fontSize: 16,
                            cursor: 'pointer',
                            color: '#666'
                        }}
                        aria-label="Close"
                    >
                        ×
                    </button>
                    <div style={{ fontSize: 28, color: '#10B981', marginBottom: 4 }}>✓</div>
                    <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4, color: '#10B981' }}>{title || 'Successfully'}</div>
                    {message ? <div style={{ fontSize: 13, color: '#6B7280' }}>{message}</div> : null}
                </div>
            </div>
        );
    }

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            animation: 'fadeIn 0.25s ease-in-out'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '10px',
                padding: '56px 48px',
                maxWidth: '900px',
                width: '92%',
                textAlign: 'center',
                position: 'relative',
                boxShadow: '0 24px 50px rgba(2,6,23,0.12)',
                border: '1px solid rgba(0,0,0,0.06)',
                animation: 'slideIn 0.28s ease-out'
            }}>
                {/* Close Button */}
                <button
                    onClick={onClose}
                    aria-label="close"
                    style={{
                        position: 'absolute',
                        top: '18px',
                        right: '18px',
                        background: 'transparent',
                        border: 'none',
                        fontSize: '20px',
                        cursor: 'pointer',
                        color: '#374151',
                        width: '36px',
                        height: '36px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#F3F4F6'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                >
                    ×
                </button>

                {/* Checkmark Icon (SVG) */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '18px' }}>
                    <svg width="86" height="86" viewBox="0 0 86 86" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
                        <circle cx="43" cy="43" r="42" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
                        <path d="M26 44l12 12 22-28" stroke="#10B981" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                </div>

                {/* Title */}
                <h2 style={{
                    fontSize: '28px',
                    fontWeight: 700,
                    color: '#10B981',
                    margin: '6px 0 8px 0'
                }}>
                    {title}
                </h2>

                {/* Message */}
                <p style={{
                    fontSize: '15px',
                    color: '#6B7280',
                    margin: '0 0 6px 0',
                    lineHeight: '1.6'
                }}>
                    {message}
                </p>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes slideIn {
                    from { 
                        opacity: 0;
                        transform: translateY(-8px) scale(0.995);
                    }
                    to { 
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
            `}</style>
        </div>
    );
}

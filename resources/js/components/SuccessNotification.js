import React, { useEffect } from 'react';

export default function SuccessNotification({ show, onClose, title, message, autoClose = true, duration = 3000 }) {
    useEffect(() => {
        if (show && autoClose) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            
            return () => clearTimeout(timer);
        }
    }, [show, autoClose, duration, onClose]);

    if (!show) return null;

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            animation: 'fadeIn 0.3s ease-in-out'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '40px',
                maxWidth: '400px',
                width: '90%',
                textAlign: 'center',
                position: 'relative',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                animation: 'slideIn 0.3s ease-out'
            }}>
                {/* Close Button */}
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '16px',
                        right: '16px',
                        background: 'transparent',
                        border: 'none',
                        fontSize: '20px',
                        cursor: 'pointer',
                        color: '#6B7280',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '50%',
                        transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#F3F4F6'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                >
                    ×
                </button>

                {/* Checkmark Icon */}
                <div style={{
                    fontSize: '48px',
                    color: '#10B981',
                    marginBottom: '20px',
                    animation: 'checkmark 0.6s ease-in-out'
                }}>
                    ✓
                </div>

                {/* Title */}
                <h2 style={{
                    fontSize: '24px',
                    fontWeight: '600',
                    color: '#10B981',
                    margin: '0 0 8px 0'
                }}>
                    {title}
                </h2>

                {/* Message */}
                <p style={{
                    fontSize: '14px',
                    color: '#6B7280',
                    margin: 0,
                    lineHeight: '1.5'
                }}>
                    {message}
                </p>
            </div>

            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes slideIn {
                    from { 
                        opacity: 0;
                        transform: translateY(-20px) scale(0.95);
                    }
                    to { 
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
                
                @keyframes checkmark {
                    0% { 
                        opacity: 0;
                        transform: scale(0.3);
                    }
                    50% { 
                        opacity: 1;
                        transform: scale(1.1);
                    }
                    100% { 
                        opacity: 1;
                        transform: scale(1);
                    }
                }
            `}</style>
        </div>
    );
}

import React, { useMemo, useState, useEffect } from 'react';
import AddFaculty from './AddFaculty';
import SuccessNotification from '../SuccessNotification';

export default function Faculty() {
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('All Department');
    const [faculty, setFaculty] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Fetch faculty data
    useEffect(() => {
        fetchFaculty();
        fetchDepartments();
        // Listen for settings updates to keep department list in sync
        const handler = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.departments)) setDepartments(['All Department', ...detail.departments.filter(d=>!d.archived).map(d=>d.name)]);
        };
        window.addEventListener('settings-updated', handler);
        // Prime from localStorage
        try {
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(savedDepartments)) setDepartments(['All Department', ...savedDepartments.filter(d=>!d.archived).map(d=>d.name)]);
        } catch(_) {}
        return () => window.removeEventListener('settings-updated', handler);
    }, []);

    const fetchFaculty = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/faculty', {
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to fetch faculty');
            
            const data = await response.json();
            
            // If no data, show sample data for demo
            if (data.length === 0) {
                setFaculty([
                    {
                        faculty_id: 1,
                        first_name: 'Joemer',
                        middle_name: 'G.',
                        last_name: 'Madelo',
                        suffix: '',
                        sex: 'Male',
                        email_address: 'joemer.madelo@urios.edu.ph',
                        department_name: 'Teacher Education Program',
                        status: 'active'
                    },
                    {
                        faculty_id: 2,
                        first_name: 'John Ray',
                        middle_name: 'S.',
                        last_name: 'Subrastas',
                        suffix: '',
                        sex: 'Male',
                        email_address: 'john.subrastas@urios.edu.ph',
                        department_name: 'Computer Studies Program',
                        status: 'active'
                    },
                    {
                        faculty_id: 3,
                        first_name: 'Mayjoy',
                        middle_name: 'B.',
                        last_name: 'Cillo',
                        suffix: '',
                        sex: 'Female',
                        email_address: 'mayjoy.cillo@urios.edu.ph',
                        department_name: 'Computer Studies Program',
                        status: 'active'
                    },
                    {
                        faculty_id: 4,
                        first_name: 'Jerry',
                        middle_name: '',
                        last_name: 'Herskovitz',
                        suffix: '',
                        sex: 'Male',
                        email_address: 'jerry.herskovitz@urios.edu.ph',
                        department_name: 'Arts & Science Program',
                        status: 'archived'
                    },
                    {
                        faculty_id: 5,
                        first_name: 'Jose',
                        middle_name: 'Z.',
                        last_name: 'Madelo',
                        suffix: '',
                        sex: 'Male',
                        email_address: 'jose.madelo@urios.edu.ph',
                        department_name: 'Computer Studies Program',
                        status: 'archived'
                    }
                ]);
            } else {
                setFaculty(data);
            }
        } catch (err) {
            setError(err.message);
            console.error('Error fetching faculty:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await fetch('/api/departments', {
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to fetch departments');
            
            const data = await response.json();
            setDepartments(['All Department', ...data.map(d => d.department_name)]);
        } catch (err) {
            console.error('Error fetching departments:', err);
        }
    };

    const handleArchive = async (id) => {
        try {
            const response = await fetch(`/api/faculty/${id}/archive`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to archive faculty');
            
            // Refresh faculty list
            fetchFaculty();
        } catch (err) {
            console.error('Error archiving faculty:', err);
            alert('Failed to archive faculty member');
        }
    };

    const handleAddSuccess = () => {
        setShowAddForm(false);
        setShowSuccess(true);
        fetchFaculty(); // Refresh the list
    };

    const handleBackFromAdd = () => {
        setShowAddForm(false);
    };

    const filtered = useMemo(() => {
        return faculty.filter(r =>
            (department === 'All Department' || r.department_name === department) &&
            (query.trim() === '' || 
             `${r.first_name} ${r.middle_name || ''} ${r.last_name}`.toLowerCase().includes(query.toLowerCase()) ||
             r.email_address.toLowerCase().includes(query.toLowerCase()))
        );
    }, [query, department, faculty]);

    // Pagination
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedFaculty = filtered.slice(startIndex, startIndex + itemsPerPage);

    const StatusPill = ({ value }) => {
        const isActive = value === 'active';
        return (
            <span style={{
                color: isActive ? '#10B981' : '#F59E0B',
                fontWeight: 600,
                fontSize: '14px'
            }}>
                {isActive ? 'Active' : 'On Leave'}
            </span>
        );
    };

    const formatName = (faculty) => {
        const title = faculty.sex === 'Male' ? 'Mr.' : 'Ms.';
        const name = `${faculty.first_name} ${faculty.middle_name || ''} ${faculty.last_name}`.trim();
        const suffix = faculty.suffix ? ` ${faculty.suffix}` : '';
        return `${title} ${name}${suffix}`;
    };

    if (showAddForm) {
        return (
            <AddFaculty 
                onBack={handleBackFromAdd} 
                onSuccess={handleAddSuccess}
            />
        );
    }

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '400px',
                background: 'white',
                padding: '32px'
            }}>
                <div style={{ fontSize: '18px', color: '#6B7280' }}>Loading faculty data...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '400px',
                background: 'white',
                padding: '32px'
            }}>
                <div style={{ color: '#EF4444', fontSize: '18px' }}>Error: {error}</div>
            </div>
        );
    }

    return (
        <div style={{ background: 'white', minHeight: '100vh', padding: '24px' }}>
            {/* Success Notification */}
            <SuccessNotification
                show={showSuccess}
                onClose={() => setShowSuccess(false)}
                title="New Faculty Added"
                message="You will be directed to the list of faculty."
            />

            {/* Page Header */}
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ 
                    fontSize: '32px', 
                    fontWeight: '700', 
                    color: '#4C1D95', 
                    margin: '0 0 8px 0' 
                }}>
                    Faculty
                </h1>
                <p style={{ 
                    fontSize: '16px', 
                    color: '#6B7280', 
                    margin: 0 
                }}>
                    Manage faculty record and informations
                </p>
            </div>

            {/* Search and Filter Section */}
            <div style={{ 
                display: 'flex', 
                gap: '16px', 
                marginBottom: '24px',
                alignItems: 'center'
            }}>
                {/* Search Bar */}
                <div style={{ 
                    flex: '0 0 60%',
                    position: 'relative'
                }}>
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center'
                    }}>
                        <div style={{
                            position: 'absolute',
                            left: '12px',
                            color: '#9CA3AF',
                            fontSize: '16px'
                        }}>
                            🔍
                        </div>
                        <input
                            type="text"
                            placeholder="Search by name or email"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 16px 10px 40px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '8px',
                                fontSize: '14px',
                                background: 'white',
                                outline: 'none',
                                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                            }}
                        />
                    </div>
                </div>

                {/* Department Filter */}
                <div style={{ flex: '0 0 auto' }}>
                    <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        style={{
                            padding: '10px 16px',
                            border: '1px solid #D1D5DB',
                            borderRadius: '8px',
                            fontSize: '14px',
                            background: 'white',
                            minWidth: '180px',
                            outline: 'none',
                            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                            cursor: 'pointer'
                        }}
                    >
                        {departments.map(d => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                </div>

                {/* Add Faculty Button */}
                <button
                    onClick={() => setShowAddForm(true)}
                    style={{
                        padding: '10px 20px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '500',
                        background: 'white',
                        color: '#374151',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                    }}
                    onMouseEnter={(e) => {
                        e.target.style.background = '#F3F4F6';
                        e.target.style.borderColor = '#9CA3AF';
                    }}
                    onMouseLeave={(e) => {
                        e.target.style.background = 'white';
                        e.target.style.borderColor = '#D1D5DB';
                    }}
                >
                    <span style={{ fontSize: '16px' }}>+</span> Add Faculty
                </button>
            </div>

            {/* Faculty Table */}
            <div style={{
                background: 'white',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
            }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ 
                            background: '#F9FAFB',
                            borderBottom: '1px solid #E5E7EB'
                        }}>
                            <th style={{ 
                                padding: '16px 20px', 
                                textAlign: 'left', 
                                color: '#374151', 
                                fontWeight: '600',
                                fontSize: '14px'
                            }}>
                                Faculty
                            </th>
                            <th style={{ 
                                padding: '16px 20px', 
                                textAlign: 'left', 
                                color: '#374151', 
                                fontWeight: '600',
                                fontSize: '14px'
                            }}>
                                Department Name
                            </th>
                            <th style={{ 
                                padding: '16px 20px', 
                                textAlign: 'left', 
                                color: '#374151', 
                                fontWeight: '600',
                                fontSize: '14px'
                            }}>
                                Status
                            </th>
                            <th style={{ 
                                padding: '16px 20px', 
                                textAlign: 'left', 
                                color: '#374151', 
                                fontWeight: '600',
                                fontSize: '14px'
                            }}>
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedFaculty.map(row => (
                            <tr 
                                key={row.faculty_id} 
                                style={{ 
                                    borderBottom: '1px solid #F3F4F6',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseEnter={(e) => e.target.style.background = '#F9FAFB'}
                                onMouseLeave={(e) => e.target.style.background = 'white'}
                            >
                                <td style={{ padding: '16px 20px' }}>
                                    <div style={{ 
                                        fontWeight: '500', 
                                        fontSize: '14px',
                                        color: '#111827'
                                    }}>
                                        {formatName(row)}
                                    </div>
                                </td>
                                <td style={{ 
                                    padding: '16px 20px',
                                    fontSize: '14px',
                                    color: '#374151'
                                }}>
                                    {row.department_name}
                                </td>
                                <td style={{ padding: '16px 20px' }}>
                                    <StatusPill value={row.status} />
                                </td>
                                <td style={{ padding: '16px 20px' }}>
                                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                        <button 
                                            style={{
                                                padding: '6px 12px',
                                                border: '1px solid #D1D5DB',
                                                borderRadius: '6px',
                                                fontSize: '12px',
                                                fontWeight: '500',
                                                background: 'white',
                                                color: '#374151',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.target.style.background = '#F3F4F6';
                                                e.target.style.borderColor = '#9CA3AF';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.background = 'white';
                                                e.target.style.borderColor = '#D1D5DB';
                                            }}
                                        >
                                            Edit
                                        </button>
                                        <span 
                                            onClick={() => handleArchive(row.faculty_id)}
                                            style={{
                                                fontSize: '12px',
                                                fontWeight: '500',
                                                color: '#6B7280',
                                                cursor: 'pointer',
                                                transition: 'color 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.target.style.color = '#374151'}
                                            onMouseLeave={(e) => e.target.style.color = '#6B7280'}
                                        >
                                            Archived
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {paginatedFaculty.length === 0 && (
                            <tr>
                                <td 
                                    colSpan="4" 
                                    style={{ 
                                        padding: '48px 20px', 
                                        textAlign: 'center', 
                                        color: '#6B7280',
                                        fontSize: '16px'
                                    }}
                                >
                                    No faculty found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {filtered.length > 0 && (
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end', 
                    alignItems: 'center', 
                    marginTop: '20px'
                }}>
                    {totalPages > 1 && (
                        <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px' 
                        }}>
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                style={{
                                    padding: '8px 12px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    color: currentPage === 1 ? '#9CA3AF' : '#374151',
                                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '500',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    if (currentPage !== 1) {
                                        e.target.style.background = '#F9FAFB';
                                        e.target.style.borderColor = '#9CA3AF';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (currentPage !== 1) {
                                        e.target.style.background = 'white';
                                        e.target.style.borderColor = '#D1D5DB';
                                    }
                                }}
                            >
                                &lt;
                            </button>
                            
                            <span style={{ 
                                padding: '8px 12px',
                                fontSize: '14px',
                                color: '#374151',
                                fontWeight: '500'
                            }}>
                                {currentPage}/{totalPages}
                            </span>
                            
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                style={{
                                    padding: '8px 12px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    color: currentPage === totalPages ? '#9CA3AF' : '#374151',
                                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '500',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    if (currentPage !== totalPages) {
                                        e.target.style.background = '#F9FAFB';
                                        e.target.style.borderColor = '#9CA3AF';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (currentPage !== totalPages) {
                                        e.target.style.background = 'white';
                                        e.target.style.borderColor = '#D1D5DB';
                                    }
                                }}
                            >
                                &gt;
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}



import React, { useMemo, useState, useEffect } from 'react';
import AddFaculty from './AddFaculty';
import EditFaculty from './EditFaculty';
import SuccessNotification from '../SuccessNotification';

export default function Faculty() {
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('All Department');
    const [faculty, setFaculty] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [showEditForm, setShowEditForm] = useState(false);
    const [selectedFaculty, setSelectedFaculty] = useState(null);
    const [showSuccess, setShowSuccess] = useState(false);
    const [successTitle, setSuccessTitle] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [showArchived, setShowArchived] = useState(false);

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

    // Back to active list from Archive
    const goBackToActive = () => {
        setShowArchived(false);
        setDepartment('All Department');
        setCurrentPage(1);
    };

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
                const rows = Array.isArray(data) ? data : [];
                setFaculty(rows);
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
            const list = Array.isArray(data) ? data : [];
            const names = list
                .map(d => d.department_name || d.name || d.code || '')
                .filter(Boolean);
            const unique = Array.from(new Set(names));
            if (unique.length) {
                setDepartments(['All Department', ...unique]);
            } else {
                // fallback to settings in localStorage
                try {
                    const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                    if (Array.isArray(saved)) {
                        const fromSaved = saved
                            .filter(d => !d.archived)
                            .map(d => d.name || d.department_name || d.code || '')
                            .filter(Boolean);
                        const uniqSaved = Array.from(new Set(fromSaved));
                        if (uniqSaved.length) setDepartments(['All Department', ...uniqSaved]);
                    }
                } catch(_) {}
            }
        } catch (err) {
            console.error('Error fetching departments:', err);
            // Try localStorage fallback on network or parse error
            try {
                const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(saved)) {
                    const fromSaved = saved
                        .filter(d => !d.archived)
                        .map(d => d.name || d.department_name || d.code || '')
                        .filter(Boolean);
                    const uniqSaved = Array.from(new Set(fromSaved));
                    if (uniqSaved.length) setDepartments(['All Department', ...uniqSaved]);
                }
            } catch(_) {}
        }
    };

    const handleArchive = async (id) => {
        try {
            const response = await fetch(`/api/faculty/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to archive faculty');
            // Optimistically update local state
            setFaculty(prev => prev.map(r => r.faculty_id === id ? { ...r, status: 'archived', archived_at: new Date().toISOString() } : r));
            // Show success, but stay on current (Active) view
            setSuccessTitle('Archived Added');
            setSuccessMessage('The faculty has been moved to the Archived List.');
            setShowSuccess(true);
            // Fallback refresh
            await fetchFaculty();
        } catch (err) {
            console.error('Error archiving faculty:', err);
            alert('Failed to archive faculty member');
        }
    };

    const handleRestore = async (id) => {
        try {
            const response = await fetch(`/api/faculty/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({ status: 'active', archived_at: null })
            });
            if (!response.ok) throw new Error('Failed to restore faculty');
            // Optimistically update local state
            setFaculty(prev => prev.map(r => r.faculty_id === id ? { ...r, status: 'active', archived_at: null } : r));
            // Fallback refresh
            fetchFaculty();
        } catch (err) {
            console.error('Error restoring faculty:', err);
            alert('Failed to restore faculty member');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this archived faculty permanently?')) return;
        try {
            const response = await fetch(`/api/faculty/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            if (!response.ok) throw new Error('Failed to delete faculty');
            // Remove from UI immediately
            setFaculty(prev => prev.filter(r => r.faculty_id !== id));
            // Fallback refresh (handles true deletes if backend supports it)
            fetchFaculty();
        } catch (err) {
            console.error('Error deleting faculty:', err);
            alert('Failed to delete faculty member');
        }
    };

    const handleAddSuccess = () => {
        setShowAddForm(false);
        setSuccessTitle('New Faculty Added');
        setSuccessMessage('You will be directed to the list of faculty.');
        setShowSuccess(true);
        fetchFaculty(); // Refresh the list
    };

    const handleBackFromAdd = () => {
        setShowAddForm(false);
    };

    const handleBackFromEdit = () => {
        setShowEditForm(false);
        setSelectedFaculty(null);
    };

    const handleEditSuccess = () => {
        setShowEditForm(false);
        setSelectedFaculty(null);
        fetchFaculty();
    };

    const filtered = useMemo(() => {
        return faculty.filter(r =>
            (department === 'All Department' || r.department_name === department) &&
            (showArchived ? (r.status === 'archived') : (r.status !== 'archived')) &&
            (query.trim() === '' || 
             `${r.first_name} ${r.middle_name || ''} ${r.last_name}`.toLowerCase().includes(query.toLowerCase()) ||
             r.email_address.toLowerCase().includes(query.toLowerCase()))
        );
    }, [query, department, faculty, showArchived]);

    // Pagination
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedFaculty = filtered.slice(startIndex, startIndex + itemsPerPage);

    const StatusPill = ({ value }) => {
        const isActive = value === 'active';
        const isArchived = value === 'archived';
        return (
            <span style={{
                color: isArchived ? '#9CA3AF' : isActive ? '#10B981' : '#F59E0B',
                fontWeight: 600,
                fontSize: '14px'
            }}>
                {isArchived ? 'Archived' : isActive ? 'Active' : 'On Leave'}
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

    if (showEditForm && selectedFaculty) {
        return (
            <EditFaculty
                record={selectedFaculty}
                onBack={handleBackFromEdit}
                onSuccess={handleEditSuccess}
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
                title={successTitle}
                message={successMessage}
            />

            {/* Page Header */}
            <div style={{ marginBottom: '16px' }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                    {showArchived && (
                        <button
                            onClick={goBackToActive}
                            aria-label="Back"
                            style={{
                                width: 32,
                                height: 32,
                                display:'inline-flex',
                                alignItems:'center',
                                justifyContent:'center',
                                border:'1px solid #C4B5FD',
                                background:'white',
                                color:'#4C1D95',
                                borderRadius: '9999px',
                                cursor:'pointer'
                            }}
                        >
                            ←
                        </button>
                    )}
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#4C1D95', margin: 0 }}>{showArchived ? 'Archive' : 'Faculty'}</h1>
                        <div className="muted" style={{ marginTop: 4 }}>Manage faculty record and informations</div>
                    </div>
                    {/* Add Faculty on top-right */}
                    <button
                        onClick={() => setShowAddForm(true)}
                        style={{
                            padding: '10px 16px',
                            border: '1px solid #D1D5DB',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: 500,
                            background: 'white',
                            color: '#374151',
                            cursor: 'pointer',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                    >
                        + Add Faculty
                    </button>
                </div>
            </div>

            {/* Search + Actions Row */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                {/* Search Bar */}
                <div style={{ flex: '1 1 420px', position: 'relative' }}>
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
                            placeholder="Search"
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
                {/* Archived List */}
                <button
                    disabled={showArchived}
                    onClick={() => { if (!showArchived) setShowArchived(true); }}
                    style={{
                        padding: '10px 16px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 500,
                        background: showArchived ? '#F3F4F6' : 'white',
                        color: showArchived ? '#9CA3AF' : '#374151',
                        cursor: showArchived ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}
                >
                    Archived List
                </button>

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
                            minWidth: 180,
                            outline: 'none',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            cursor: 'pointer'
                        }}
                    >
                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
            </div>

            {/* Faculty Table */}
            <div style={{ background: 'white', borderRadius: 8, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14 }}>Faculty</th>
                            <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14 }}>Department Name</th>
                            <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14 }}>Status</th>
                            <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14 }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedFaculty.map(row => (
                            <tr 
                                key={row.faculty_id} 
                                style={{ borderTop: '2px solid #E5E7EB' }}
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
                                        {!showArchived && (
                                            <button 
                                                style={{
                                                    padding: '6px 14px',
                                                    border: '1px solid #D1D5DB',
                                                    borderRadius: '9999px',
                                                    fontSize: '12px',
                                                    fontWeight: 500,
                                                    background: 'white',
                                                    color: '#374151',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s'
                                                }}
                                                onClick={() => { setSelectedFaculty(row); setShowEditForm(true); }}
                                                onMouseEnter={(e) => {
                                                    e.target.style.background = '#F3F4F6';
                                                    e.target.style.borderColor = '#9CA3AF';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.target.style.background = 'white';
                                                    e.target.style.borderColor = '#D1D5DB';
                                                }}
                                            >Edit</button>
                                        )}
                                        {showArchived ? (
                                            <button onClick={() => handleRestore(row.faculty_id)}
                                                style={{ padding: '6px 14px', border: '1px solid #D1D5DB', borderRadius: '9999px', fontSize: 12, background: 'white', color: '#374151' }}
                                            >Restore</button>
                                        ) : (
                                            <button onClick={() => handleArchive(row.faculty_id)}
                                                style={{ padding: '0', border: 'none', background: 'transparent', color: '#6B7280', fontSize: 12, cursor: 'pointer' }}
                                            >Archived</button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {paginatedFaculty.length === 0 && (
                            <tr>
                                <td 
                                    colSpan="5" 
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
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: 12, gap: 10 }}>
                    <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        style={{ background: 'transparent', border: 'none', color: currentPage === 1 ? '#D1D5DB' : '#374151', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>‹</button>
                    <span className="muted" style={{ minWidth: 48, textAlign: 'center' }}>{currentPage}/{Math.max(totalPages,1)}</span>
                    <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        style={{ background: 'transparent', border: 'none', color: currentPage === totalPages ? '#D1D5DB' : '#374151', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>›</button>
                </div>
            )}
        </div>
    );
}



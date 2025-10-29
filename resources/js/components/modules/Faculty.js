import React, { useMemo, useState, useEffect } from 'react';
import AddFaculty from './AddFaculty';
import EditFaculty from './EditFaculty';
import SuccessNotification from '../SuccessNotification';

export default function Faculty() {
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('All Department');
    const [faculty, setFaculty] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [deptOptions, setDeptOptions] = useState([]); // [{id,name}]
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
    const [selectedActiveIds, setSelectedActiveIds] = useState(new Set());
    const [selectedArchivedIds, setSelectedArchivedIds] = useState(new Set());

    const pickDepartmentNames = (list) => {
        const map = new Map(); // key: normalized lowercased trimmed, value: original label
        for (const d of (Array.isArray(list) ? list : [])) {
            if (d && (d.archived || d.archived_at)) continue;
            const raw = (d.name || d.department_name || d.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = label.toLowerCase();
            if (!map.has(key)) map.set(key, label);
        }
        const uniq = Array.from(map.values());
        return ['All Department', ...uniq];
    };

    // Fetch faculty data
    useEffect(() => {
        fetchFaculty();
        fetchDepartments();
        // Listen for settings updates to keep department list in sync
        const handler = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.departments)) setDepartments(pickDepartmentNames(detail.departments));
        };
        window.addEventListener('settings-updated', handler);
        // Also refresh on storage changes and when window regains focus
        const onStorage = (e) => {
            if (e && e.key === 'settings_departments') {
                try {
                    const val = JSON.parse(e.newValue || 'null');
                    if (Array.isArray(val)) setDepartments(pickDepartmentNames(val));
                } catch(_) {}
            } else if (e && e.key === 'faculty_local') {
                // Another tab or module updated local faculty cache
                fetchFaculty();
            }
        };
        const onFocus = () => {
            try {
                const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(saved)) setDepartments(pickDepartmentNames(saved));
            } catch(_) {}
            // Re-sync faculty from local cache/API when window regains focus
            fetchFaculty();
        };
        const onFaculty = () => { fetchFaculty(); };
        window.addEventListener('storage', onStorage);
        window.addEventListener('focus', onFocus);
        window.addEventListener('faculty-updated', onFaculty);
        // Prime from localStorage
        try {
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(savedDepartments)) setDepartments(pickDepartmentNames(savedDepartments));
            // Build id/name options for selects
            if (Array.isArray(savedDepartments)) {
                const opts = savedDepartments.filter(Boolean).map((d, idx) => ({ id: d.id ?? d.department_id ?? idx+1, name: (d.name || d.department_name || d.code || '').toString() })).filter(o => o.name);
                setDeptOptions(opts);
            }
        } catch(_) {}
        return () => {
            window.removeEventListener('settings-updated', handler);
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('faculty-updated', onFaculty);
        };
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
            let rows = [];
            if (Array.isArray(data)) rows = data;
            else if (Array.isArray(data?.data)) rows = data.data;
            else if (Array.isArray(data?.records)) rows = data.records;
            // Map department name using Settings when missing
            let nameById = {};
            try {
                const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(saved)) {
                    for (const d of saved) {
                        if (d && (d.id != null || d.department_id != null)) {
                            const id = String(d.id ?? d.department_id);
                            const nm = d.name || d.department_name || d.code || '';
                            if (id && nm) nameById[id] = nm;
                        }
                    }
                }
            } catch(_) {}
            const fromApi = rows.map(r => ({
                ...r,
                status: (r.status || '').toString().toLowerCase(),
                department_name: r.department_name || r.department || r.departmentName || (r.department_id != null ? nameById[String(r.department_id)] : '')
            }));
            // Merge with local cache for persistence across refreshes
            let fromLocal = [];
            try {
                const saved = JSON.parse(localStorage.getItem('faculty_local') || '[]');
                if (Array.isArray(saved)) {
                    fromLocal = saved.map(r => ({
                        ...r,
                        status: (r.status || '').toString().toLowerCase(),
                        department_name: r.department_name || r.department || r.departmentName || (r.department_id != null ? nameById[String(r.department_id)] : '')
                    }));
                }
            } catch(_) {}
            const keyFn = (r) => (r && (r.faculty_id != null ? `id:${r.faculty_id}` : (r.email_address ? `email:${String(r.email_address).toLowerCase()}` : `name:${(r.first_name||'')}${(r.last_name||'')}`)));
            const map = new Map([...fromApi, ...fromLocal].map(r => [keyFn(r), r]));
            const combined = Array.from(map.values());
            setFaculty(combined);
        } catch (err) {
            setError(err.message);
            console.error('Error fetching faculty:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(saved) && saved.length) {
                setDepartments(pickDepartmentNames(saved));
            } else {
                setDepartments(['All Department']);
            }
        } catch (_) {
            setDepartments(['All Department']);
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
            // Sync local cache and notify
            try {
                const list = (()=>{ try { return JSON.parse(localStorage.getItem('faculty_local')||'[]'); } catch { return []; } })();
                const next = (Array.isArray(list)? list: []).map(r => r.faculty_id === id ? { ...r, status: 'archived', archived_at: new Date().toISOString() } : r);
                localStorage.setItem('faculty_local', JSON.stringify(next));
                window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { id, action: 'archive' } }));
            } catch(_) {}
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
            // Sync local cache and notify
            try {
                const list = (()=>{ try { return JSON.parse(localStorage.getItem('faculty_local')||'[]'); } catch { return []; } })();
                const next = (Array.isArray(list)? list: []).map(r => r.faculty_id === id ? { ...r, status: 'active', archived_at: null } : r);
                localStorage.setItem('faculty_local', JSON.stringify(next));
                window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { id, action: 'restore' } }));
            } catch(_) {}
            setSuccessTitle('Faculty Restored');
            setSuccessMessage('Successfully restored to active list.');
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 1600);
            // Fallback refresh
            fetchFaculty();
        } catch (err) {
            console.error('Error restoring faculty:', err);
            alert('Failed to restore faculty member');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this faculty permanently?')) return;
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
            // Remove from local cache and notify
            try {
                const list = (()=>{ try { return JSON.parse(localStorage.getItem('faculty_local')||'[]'); } catch { return []; } })();
                const next = (Array.isArray(list)? list: []).filter(r => r.faculty_id !== id);
                localStorage.setItem('faculty_local', JSON.stringify(next));
                window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { id, action: 'delete' } }));
            } catch(_) {}
            // Fallback refresh (handles true deletes if backend supports it)
            fetchFaculty();
        } catch (err) {
            console.error('Error deleting faculty:', err);
            alert('Failed to delete faculty member');
        }
    };

    // Multi-select helpers
    const toggleSelectActive = (id) => setSelectedActiveIds(prev => { const n=new Set(prev); n.has(id)? n.delete(id): n.add(id); return n; });
    const selectAllActive = (rows) => setSelectedActiveIds(prev=>{ const n=new Set(prev); for (const r of rows) n.add(r.faculty_id); return n; });
    const clearActiveSelection = () => setSelectedActiveIds(new Set());
    const toggleSelectArchived = (id) => setSelectedArchivedIds(prev => { const n=new Set(prev); n.has(id)? n.delete(id): n.add(id); return n; });
    const selectAllArchived = (rows) => setSelectedArchivedIds(prev=>{ const n=new Set(prev); for (const r of rows) n.add(r.faculty_id); return n; });
    const clearArchivedSelection = () => setSelectedArchivedIds(new Set());

    const bulkArchiveSelected = async (ids) => {
        const arr = Array.from(ids||selectedActiveIds);
        if (!arr.length) return;
        for (const id of arr) { // sequential
            // eslint-disable-next-line no-await-in-loop
            await handleArchive(id);
        }
        setSelectedActiveIds(new Set());
    };
    const bulkRestoreSelected = async (ids) => {
        const arr = Array.from(ids||selectedArchivedIds);
        if (!arr.length) return;
        for (const id of arr) {
            // eslint-disable-next-line no-await-in-loop
            await handleRestore(id);
        }
        setSelectedArchivedIds(new Set());
    };
    const bulkDeleteSelectedActive = async () => {
        const arr = Array.from(selectedActiveIds);
        if (!arr.length) return;
        for (const id of arr) {
            // eslint-disable-next-line no-await-in-loop
            await handleDelete(id);
        }
        setSelectedActiveIds(new Set());
    };
    const bulkDeleteSelectedArchived = async () => {
        const arr = Array.from(selectedArchivedIds);
        if (!arr.length) return;
        for (const id of arr) {
            // eslint-disable-next-line no-await-in-loop
            await handleDelete(id);
        }
        setSelectedArchivedIds(new Set());
    };

    const normalizeFacultyRow = (r) => {
        const id = r?.faculty_id ?? r?.id ?? r?.facultyId;
        const depName = r?.department_name || r?.department || r?.departmentName || '';
        return {
            faculty_id: id,
            first_name: r?.first_name ?? r?.firstName ?? '',
            middle_name: r?.middle_name ?? r?.middleName ?? '',
            last_name: r?.last_name ?? r?.lastName ?? '',
            suffix: r?.suffix ?? '',
            sex: r?.sex ?? '',
            email_address: r?.email_address ?? r?.email ?? '',
            department_name: depName,
            status: (r?.status || 'active').toString().toLowerCase(),
            archived_at: r?.archived_at ?? null,
        };
    };

    const handleAddSuccess = (created) => {
        setShowAddForm(false);
        setSuccessTitle('New Faculty Added');
        setSuccessMessage('You will be directed to the list of faculty.');
        setShowSuccess(true);
        if (created && typeof created === 'object') {
            try {
                const norm = normalizeFacultyRow(created);
                if (norm && norm.faculty_id != null) {
                    setFaculty(prev => [norm, ...prev]);
                }
            } catch(_) {}
        } else {
            // Only refresh if we don't have a created record to show now
            fetchFaculty();
        }
        // notify other modules (dashboard) that faculty changed
        try { window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { action: 'add' } })); } catch(_) {}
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
        setSuccessTitle('Successfully Updated');
        setSuccessMessage('Your information has been updated!');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 1600);
        fetchFaculty();
        // notify other modules (dashboard) that faculty changed
        try { window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { action: 'edit' } })); } catch(_) {}
    };

    const filtered = useMemo(() => {
        const depKey = department.toLowerCase().trim();
        return faculty.filter(r =>
            (department === 'All Department' || (r.department_name || '').toLowerCase().trim() === depKey) &&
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
    const archivedList = useMemo(() => faculty.filter(r => r.status === 'archived'), [faculty]);
    const archivedFiltered = useMemo(() => {
        const depKey = department.toLowerCase().trim();
        return archivedList.filter(r => (
            department === 'All Department' || (r.department_name || '').toLowerCase().trim() === depKey
        ));
    }, [archivedList, department]);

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

    // Shared layout & style tokens for consistent spacing and colors
    const layout = {
        container: { maxWidth: 1200, margin: '0 auto', padding: '0 20px' },
    pagePadding: { background: '#ffffff', padding: '48px 0' },
        card: { background: 'white', borderRadius: 12, border: '1px solid #E6E6F2', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' },
    headerTitle: { fontSize: 28, fontWeight: 700, color: '#4C1D95', margin: 0 },
        subtitle: { color: '#6B7280', marginTop: 6 },
        controlRow: { display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' },
        input: { height: 42, padding: '10px 14px', border: '1px solid #D1D5DB', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' },
        actionBtn: { height: 42, padding: '8px 14px', borderRadius: 10, border: '1px solid #D1D5DB', background: 'white', cursor: 'pointer', fontSize: 14, transition: 'all 0.12s ease' },
        primaryBtn: { height: 42, padding: '8px 14px', borderRadius: 10, border: 'none', background: '#4C1D95', color: '#fff', cursor: 'pointer', fontSize: 14, transition: 'all 0.12s ease' },
        tableCell: { padding: '18px 20px', verticalAlign: 'middle' }
    };

    // monochrome SVG icons (simple design)
    const IconSearch = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{display:'block'}}>
            <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );
    const IconPencil = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 21v-3.75L15.81 4.44a1 1 0 0 1 1.41 0l2.34 2.34a1 1 0 0 1 0 1.41L6.75 21H3z" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16 5l3 3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
    );
    const IconArchive = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 7h18" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <rect x="3" y="7" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 11h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );
    const IconTrash = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 6h18" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8 6v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M10 11v6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 11v6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );
    const IconRestore = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M21 12a9 9 0 1 0-2.64 6.02" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M21 7v5h-5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
    );

    const IconChevronLeft = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
    );

    const IconChevronDown = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
    );

    const IconDownload = ({ size = 48 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="3" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1" fill="none"/>
            <path d="M12 17V8" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 14l3 3 3-3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M3 20h18" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
    );


    const formatName = (faculty) => {
        if (!faculty || typeof faculty !== 'object') return '';
        const first = faculty.first_name || faculty.firstName || faculty.firstname || '';
        const middle = faculty.middle_name || faculty.middleName || faculty.middlename || '';
        const last = faculty.last_name || faculty.lastName || faculty.lastname || '';
        const parts = [first, middle, last].filter(p => (p || '').toString().trim() !== '').map(p => p.toString().trim());
        const suffix = faculty.suffix || '';
        return (parts.join(' ') + (suffix ? ` ${suffix}` : '')).trim();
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

    if (showArchived) {
        return (
            <div style={{ width: '100%', minHeight: '100vh', background: 'white' }}>
                <div style={{
                    background: '#C8B6E2',
                    padding: '20px 40px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    width: '100%',
                    boxSizing: 'border-box'
                }}>
                    <button 
                        onClick={goBackToActive}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            fontSize: '24px',
                            cursor: 'pointer',
                            color: 'white',
                            padding: '4px'
                        }}
                    >
                        ←
                    </button>
                    <h1 style={{ color: 'white', margin: 0, fontSize: '28px', fontWeight: '600' }}>
                        Archive
                    </h1>
                </div>

                <div style={{ 
                    background: 'white', 
                    padding: '24px 40px 40px 40px',
                    width: '100%',
                    boxSizing: 'border-box',
                    minHeight: 'calc(100vh - 72px)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '16px', 
                        marginBottom: '40px'
                    }}>
                        <div style={{ fontSize: '20px', color: '#666' }}>🔽</div>
                        <select 
                            value={department} 
                            onChange={e => setDepartment(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                background: 'white',
                                fontSize: '14px',
                                minWidth: '180px'
                            }}
                        >
                            { (deptOptions.length ? deptOptions : departments.map(d => ({ id: d, name: d }))).map(d => (
                                    <option key={d.id} value={d.name}>{d.name}</option>
                                ))}
                        </select>
                    </div>

                    {!archivedFiltered.length ? (
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minHeight: 'calc(100vh - 200px)',
                            textAlign: 'center'
                        }}>
                            <div style={{
                                width: '120px',
                                height: '100px',
                                border: '3px solid #C8B6E2',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '24px',
                                background: 'white'
                            }}>
                                <div style={{
                                    fontSize: '48px',
                                    color: '#C8B6E2'
                                }}>
                                    ↓
                                </div>
                            </div>
                            <h2 style={{
                                fontSize: '28px',
                                fontWeight: '600',
                                color: '#4C1D95',
                                margin: '0 0 12px 0'
                            }}>
                                Welcome to your Archive!
                            </h2>
                            <p style={{
                                color: '#6B7280',
                                margin: 0,
                                fontSize: '16px',
                                fontWeight: '400',
                                maxWidth: '600px',
                                lineHeight: '1.5'
                            }}>
                                No archived items yet. Start archiving to keep your important files organized.
                            </p>
                        </div>
                    ) : (
                        <div style={{ background: 'white' }}>
                            <table style={{ width: '100%', borderCollapse: 'separate', tableLayout: 'fixed' }}>
                                <thead>
                                    <tr style={{ background: '#f8f9fa' }}>
                                        <th style={{ padding: '12px 16px', textAlign: 'left', color: '#666', fontWeight: '600', width: 220 }}>
                                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                                                <input type="checkbox"
                                                    checked={archivedFiltered.length>0 && archivedFiltered.every(r=>selectedArchivedIds.has(r.faculty_id))}
                                                    onChange={(e)=>{
                                                        if (e.target.checked) selectAllArchived(archivedFiltered); else clearArchivedSelection();
                                                    }}
                                                    aria-label="Toggle select all"
                                                />
                                                <button onClick={()=>selectAllArchived(archivedFiltered)} style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background:'white', cursor:'pointer', fontSize:12 }}>Select All</button>
                                                <button onClick={clearArchivedSelection} disabled={selectedArchivedIds.size===0} style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background: selectedArchivedIds.size? 'white':'#F3F4F6', color: selectedArchivedIds.size? '#374151':'#9CA3AF', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}>Clear</button>
                                                <button onClick={()=>bulkRestoreSelected()} disabled={selectedArchivedIds.size===0} title="Restore Selected" style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedArchivedIds.size? '#22c55e':'#9CA3AF', color:'#fff', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconRestore size={14} /></button>
                                                <button onClick={bulkDeleteSelectedArchived} disabled={selectedArchivedIds.size===0} title="Delete Selected" style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedArchivedIds.size? '#ef4444':'#9CA3AF', color:'#fff', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconTrash size={14} /></button>
                                            </div>
                                        </th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600', width:'38%' }}>Faculty</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600', width:'36%' }}>Department Name</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600', width:'16%' }}>Status</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600', width:'16%' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {archivedFiltered.map(row => (
                                        <tr key={row.faculty_id} style={{ borderTop: '1px solid #e6e6ef' }}>
                                            <td style={{ padding: '18px 20px', verticalAlign:'middle', width:72 }}>
                                                <input type="checkbox" checked={selectedArchivedIds.has(row.faculty_id)} onChange={()=>toggleSelectArchived(row.faculty_id)} />
                                            </td>
                                            <td style={{ padding: '18px 20px', verticalAlign:'middle' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                                    <div style={{ fontWeight: 600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', fontSize: '14px', color: '#111827' }}>{formatName(row)}</div>
                                                    {row.email_address && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.email_address}</div>}
                                                </div>
                                            </td>
                                            <td style={{ padding: '18px 20px' }}>{row.department_name}</td>
                                            <td style={{ padding: '18px 20px' }}><StatusPill value={row.status} /></td>
                                            <td style={{ padding: '18px 20px' }}>
                                                <button onClick={() => handleRestore(row.faculty_id)} title="Restore" style={{ padding:0, border:'none', background:'transparent', color:'#22c55e', fontSize:16, cursor:'pointer' }}><IconRestore size={14} /></button>
                                                <button onClick={() => handleDelete(row.faculty_id)} title="Delete" style={{ padding:0, border:'none', background:'transparent', color:'#ef4444', fontSize:16, cursor:'pointer', marginLeft:8 }}><IconTrash size={14} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div style={{ background: layout.pagePadding.background, padding: '24px 0' }}>
            <div style={layout.container}>
                {/* Success Notification */}
                <SuccessNotification
                    show={showSuccess}
                    onClose={() => setShowSuccess(false)}
                    title={successTitle}
                    message={successMessage}
                    smallCentered={true}
                />

                {/* Page Header (adjusted spacing and sizes to match Student page) */}
                <div style={{ marginBottom: '8px' }}>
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
                            <div className="muted" style={{ marginTop: 6, color:'#6B7280' }}>Manage faculty record and informations</div>
                        </div>
                        {/* Add Faculty on top-right */}
                        {!showArchived && (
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
                    )}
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
                        <div style={{ position: 'absolute', left: '12px', color: '#9CA3AF', fontSize: 14, display:'flex', alignItems:'center' }}>
                            <IconSearch size={16} />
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
                <div style={{ flex: '0 0 auto', display:'flex', gap: 12 }}>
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
                        {(() => {
                            if (Array.isArray(deptOptions) && deptOptions.length) return deptOptions.map(d => <option key={d.id} value={d.name}>{d.name}</option>);
                            return (Array.isArray(departments) ? departments : []).map(d => <option key={d} value={d}>{d}</option>);
                        })()}
                    </select>
                    {showArchived && (
                        <select disabled style={{
                            padding: '10px 16px',
                            border: '1px solid #D1D5DB',
                            borderRadius: '8px',
                            fontSize: '14px',
                            background: 'white',
                            minWidth: 140,
                            outline: 'none',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}>
                            <option>Faculty</option>
                        </select>
                    )}
                </div>
                {/* Move select-all and bulk action controls here (outside the table) */}
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                    <button onClick={()=>selectAllActive(filtered)} style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background:'white', cursor:'pointer', fontSize:12 }}>Select All</button>
                    <button onClick={clearActiveSelection} disabled={selectedActiveIds.size===0} style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background: selectedActiveIds.size? 'white':'#F3F4F6', color: selectedActiveIds.size? '#374151':'#9CA3AF', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}>Clear</button>
                    <button onClick={()=>bulkArchiveSelected()} disabled={selectedActiveIds.size===0} title="Archive Selected" style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedActiveIds.size? '#f97316':'#9CA3AF', color:'#fff', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconArchive size={14} /></button>
                    <button onClick={bulkDeleteSelectedActive} disabled={selectedActiveIds.size===0} title="Delete Selected" style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedActiveIds.size? '#ef4444':'#9CA3AF', color:'#fff', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconTrash size={14} /></button>
                </div>
            </div>

            {/* Faculty Table or Archive Empty State */}
            {showArchived && paginatedFaculty.length === 0 ? (
                <div style={{
                    background: 'white',
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    padding: 48,
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: 72 }}>⬇️</div>
                    <div style={{ marginTop: 12, fontWeight: 700, fontSize: 20, color: '#4C1D95' }}>Welcome to your Archive!</div>
                    <div className="muted" style={{ marginTop: 8 }}>No archived items yet. Start archiving to keep your important files organized.</div>
                </div>
            ) : (
                <div style={{ background: 'white', borderRadius: 8, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed' }}>
                        <thead>
                            <tr>
                                <th style={{ padding: '12px 16px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14, width: 72 }}>
                                    <div>
                                        <input type="checkbox"
                                            checked={paginatedFaculty.length>0 && paginatedFaculty.every(r=>selectedActiveIds.has(r.faculty_id))}
                                            onChange={(e)=>{ if (e.target.checked) selectAllActive(paginatedFaculty); else clearActiveSelection(); }}
                                            aria-label="Toggle select page"
                                        />
                                    </div>
                                </th>
                                <th style={{ padding: '16px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14, width: '38%' }}>Faculty</th>
                                <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14, width: '36%' }}>Department Name</th>
                                <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14, width: '12%' }}>Status</th>
                                <th style={{ padding: '14px 20px', textAlign: 'left', color: '#374151', fontWeight: 600, fontSize: 14, width: '14%' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedFaculty.map(row => (
                                <tr 
                                    key={row.faculty_id} 
                                    style={{ borderTop: '2px solid #E5E7EB' }}
                                >
                                    <td style={{ padding: '16px 20px', verticalAlign: 'middle', width:72 }}>
                                        <input type="checkbox" checked={selectedActiveIds.has(row.faculty_id)} onChange={()=>toggleSelectActive(row.faculty_id)} />
                                    </td>
                                    <td style={{ padding: '16px 20px', verticalAlign: 'middle' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                            <div style={{ fontWeight: '500', fontSize: '14px', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{formatName(row)}</div>
                                            {row.email_address && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.email_address}</div>}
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
                                                    title="Edit"
                                                    aria-label="Edit"
                                                    style={{ padding:4, border:'none', background:'transparent', color:'#374151', fontSize:14, cursor:'pointer' }}
                                                    onClick={() => { setSelectedFaculty(row); setShowEditForm(true); }}
                                                ><IconPencil size={14} /></button>
                                            )}
                                            {showArchived ? (
                                                <button onClick={() => handleRestore(row.faculty_id)} title="Restore" aria-label="Restore" style={{ padding:4, border:'none', background:'transparent', color:'#22c55e', fontSize:14, cursor:'pointer' }}><IconRestore size={14} /></button>
                                            ) : (
                                                <button onClick={() => handleArchive(row.faculty_id)} title="Archive" aria-label="Archive" style={{ padding:4, border:'none', background:'transparent', color:'#6B7280', fontSize:14, cursor:'pointer' }}><IconArchive size={14} /></button>
                                            )}
                                            <button onClick={() => handleDelete(row.faculty_id)} title="Delete" aria-label="Delete" style={{ padding:4, border:'none', background:'transparent', color:'#ef4444', fontSize:14, cursor:'pointer' }}><IconTrash size={14} /></button>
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
            )}

            {/* Pagination */}
            {filtered.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: 12, gap: 10 }}>
                    <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        style={{ background: 'transparent', border: 'none', color: currentPage === 1 ? '#D1D5DB' : '#374151', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>‹</button>
                    <span className="muted" style={{ minWidth: 200, textAlign: 'center' }}>Showing {paginatedFaculty.length} of {filtered.length} faculty</span>
                    <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        style={{ background: 'transparent', border: 'none', color: currentPage === totalPages ? '#D1D5DB' : '#374151', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>›</button>
                </div>
            )}
                </div>
        </div>
    );
}



import React, { useState, useEffect } from 'react';
import DashboardHome from './modules/DashboardHome';
import Navigation from './Navigation';
import Faculty from './modules/Faculty';
import Students from './modules/Students';
import Reporting from './modules/Reporting';
import Settings from './modules/Settings';
import Archive from './modules/Archive';
import Profile from './modules/Profile';

export default function Dashboard() {
    // Function to get active module from URL
    const getActiveFromURL = () => {
        const path = window.location.pathname;
        if (path.startsWith('/faculty')) return 'faculty';
        if (path.startsWith('/students')) return 'students';
        if (path.startsWith('/reporting')) return 'reporting';
        if (path.startsWith('/settings')) return 'settings';
        if (path.startsWith('/archive')) return 'archive';
        if (path.startsWith('/profile')) return 'profile';
        if (path === '/dashboard' || path === '/') return 'home';
        return 'home';
    };

    const [active, setActive] = useState(getActiveFromURL());
    const [showArchive, setShowArchive] = useState(false);

    // Listen for URL changes
    useEffect(() => {
        const handlePopState = () => {
            const newActive = getActiveFromURL();
            setActive(newActive);
            setShowArchive(newActive === 'archive');
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    // Settings-powered lists for Archive
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);

    // Load from localStorage and listen for Settings updates
    useEffect(() => {
        const load = () => {
            try { const v = JSON.parse(localStorage.getItem('settings_courses') || '[]'); if (Array.isArray(v)) setCourses(v); } catch(_) {}
            try { const v = JSON.parse(localStorage.getItem('settings_departments') || '[]'); if (Array.isArray(v)) setDepartments(v); } catch(_) {}
            try { const v = JSON.parse(localStorage.getItem('settings_academicYears') || '[]'); if (Array.isArray(v)) setAcademicYears(v); } catch(_) {}
        };
        load();
        const onUpdate = (e) => {
            const d = e?.detail || {};
            if (Array.isArray(d.courses)) setCourses(d.courses);
            if (Array.isArray(d.departments)) setDepartments(d.departments);
            if (Array.isArray(d.academicYears)) setAcademicYears(d.academicYears);
        };
        const onStorage = (ev) => {
            if (!ev) return;
            if (ev.key === 'settings_courses') { try { const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setCourses(v); } catch(_) {} }
            if (ev.key === 'settings_departments') { try { const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setDepartments(v); } catch(_) {} }
            if (ev.key === 'settings_academicYears') { try { const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setAcademicYears(v); } catch(_) {} }
        };
        window.addEventListener('settings-updated', onUpdate);
        window.addEventListener('storage', onStorage);
        return () => { window.removeEventListener('settings-updated', onUpdate); window.removeEventListener('storage', onStorage); };
    }, []);

    const [archiveType, setArchiveType] = useState('department');

    const handleNavigateToArchive = (type = 'department') => {
        setShowArchive(true);
        setArchiveType(type);
    };

    const handleBackFromArchive = () => {
        setShowArchive(false);
    };

    const handleRestore = (type, id) => {
        if (type === 'course') {
            setCourses(prev => {
                const next = prev.map(c => c.id === id ? { ...c, archived: false } : c);
                try { localStorage.setItem('settings_courses', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { courses: next } }));
                return next;
            });
        } else if (type === 'department') {
            setDepartments(prev => {
                const next = prev.map(d => d.id === id ? { ...d, archived: false } : d);
                try { localStorage.setItem('settings_departments', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { departments: next } }));
                return next;
            });
        } else if (type === 'academic-year') {
            setAcademicYears(prev => {
                const next = prev.map(a => a.id === id ? { ...a, archived: false } : a);
                try { localStorage.setItem('settings_academicYears', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { academicYears: next } }));
                return next;
            });
        }
    };

    const handleDelete = (type, id) => {
        if (type === 'course') {
            setCourses(prev => {
                const next = prev.filter(c => c.id !== id);
                try { localStorage.setItem('settings_courses', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { courses: next } }));
                return next;
            });
        } else if (type === 'department') {
            setDepartments(prev => {
                const next = prev.filter(d => d.id !== id);
                try { localStorage.setItem('settings_departments', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { departments: next } }));
                return next;
            });
        } else if (type === 'academic-year') {
            setAcademicYears(prev => {
                const next = prev.filter(a => a.id !== id);
                try { localStorage.setItem('settings_academicYears', JSON.stringify(next)); } catch(_) {}
                window.dispatchEvent(new CustomEvent('settings-updated', { detail: { academicYears: next } }));
                return next;
            });
        }
    };

    // Totals
    const [totals, setTotals] = useState({ students: '—', faculty: '—', courses: '—', departments: '—' });
    useEffect(() => {
        // move the totals refresh logic to a named function so we can call it from events
        const refreshTotals = async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const safeFetch = async (url) => {
                try {
                    const res = await fetch(url, { credentials: 'include', headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) } });
                    if (!res.ok) throw new Error('bad');
                    const data = await res.json().catch(() => []);

                    // helper: count array entries; filter out archived items when possible
                    const countArray = (arr) => {
                        if (!Array.isArray(arr)) return 0;
                        return arr.filter(it => {
                            if (it && typeof it === 'object') {
                                if ('archived' in it) return !it.archived;
                                if ('status' in it) return String(it.status).toLowerCase() !== 'archived';
                            }
                            return true;
                        }).length;
                    };

                    if (Array.isArray(data)) return countArray(data);
                    if (Array.isArray(data?.data)) return countArray(data.data);
                    if (Array.isArray(data?.items)) return countArray(data.items);
                    if (Array.isArray(data?.records)) return countArray(data.records);
                    if (Array.isArray(data?.students)) return countArray(data.students);
                    if (Array.isArray(data?.faculty)) return countArray(data.faculty);
                    if (Array.isArray(data?.courses)) return countArray(data.courses);
                    if (Array.isArray(data?.departments)) return countArray(data.departments);
                    if (typeof data?.meta?.total === 'number') return data.meta.total;
                    if (typeof data?.total === 'number') return data.total;
                    if (typeof data?.count === 'number') return data.count;
                    return 0;
                } catch(_) { return null; }
            };
            const tryMany = async (urls) => {
                for (const u of urls) {
                    const n = await safeFetch(u);
                    if (n != null) return n;
                }
                return null;
            };
            // fetch students/courses/departments counts normally, but compute faculty by merging API + local
            const facultyCountPromise = (async () => {
                try {
                    // try to fetch array of faculty from API
                    const tryFetchArray = async (urls) => {
                        for (const u of urls) {
                            try {
                                const res = await fetch(u, { credentials: 'include', headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) } });
                                if (!res.ok) continue;
                                const data = await res.json().catch(() => null);
                                if (!data) continue;
                                if (Array.isArray(data)) return data;
                                if (Array.isArray(data?.data)) return data.data;
                                if (Array.isArray(data?.records)) return data.records;
                                if (Array.isArray(data?.faculty)) return data.faculty;
                            } catch(_) { /* try next */ }
                        }
                        return null;
                    };

                    const apiRows = await tryFetchArray(['/api/faculty','/faculty','/api/teachers','/api/instructors']) || [];
                    // load local cache
                    let localRows = [];
                    try { const saved = JSON.parse(localStorage.getItem('faculty_local')||'[]'); if (Array.isArray(saved)) localRows = saved; } catch(_) { localRows = []; }

                    const keyFn = (r) => (r && (r.faculty_id != null ? `id:${r.faculty_id}` : (r.email_address ? `email:${String(r.email_address).toLowerCase()}` : `name:${(r.first_name||'')}${(r.last_name||'')}`)));
                    const nameById = {}; // not used here but kept for compatibility if needed
                    const map = new Map([...apiRows, ...localRows].map(r => [keyFn(r), r]));
                    const combined = Array.from(map.values());
                    // count non-archived
                    const activeCount = combined.filter(it => {
                        if (it && typeof it === 'object') {
                            if ('archived' in it) return !it.archived;
                            if ('status' in it) return String(it.status).toLowerCase() !== 'archived';
                            // tolerate archived_at
                            if ('archived_at' in it && it.archived_at) return false;
                        }
                        return true;
                    }).length;
                    return activeCount;
                } catch(_) { return null; }
            })();

            // Read local faculty cache first so UI can reflect local changes instantly
            let localFacultyCount = null;
            try {
                const saved = JSON.parse(localStorage.getItem('faculty_local') || '[]');
                if (Array.isArray(saved) && saved.length) {
                    localFacultyCount = saved.filter(it => {
                        if (it && typeof it === 'object') {
                            if ('archived' in it) return !it.archived;
                            if ('status' in it) return String(it.status).toLowerCase() !== 'archived';
                            if ('archived_at' in it && it.archived_at) return false;
                        }
                        return true;
                    }).length;
                }
            } catch(_) { localFacultyCount = null; }

            const [sN, fN_from_other, cN, dN] = await Promise.all([
                tryMany(['/api/students','/students','/api/student']),
                facultyCountPromise,
                tryMany(['/api/courses','/courses','/api/course']),
                tryMany(['/api/departments','/departments','/api/department'])
            ]);
            // prefer merged API result when available; otherwise fall back to local cache
            const fN = (fN_from_other != null ? fN_from_other : localFacultyCount);

            // debug: show why totals might differ (API merged vs local cache)
            try { console.debug('[Dashboard] faculty counts — apiMerged:', fN_from_other, 'localCache:', localFacultyCount); } catch(_) {}
            // Fallbacks from localStorage if API not available
            const fromLS = (key) => {
                try {
                    const raw = JSON.parse(localStorage.getItem(key) || '[]');
                    if (!Array.isArray(raw)) return 0;
                    if (key === 'faculty_local' || key === 'students_local' || key === 'settings_courses' || key === 'settings_departments') {
                        return raw.filter(it => {
                            if (it && typeof it === 'object') {
                                if ('archived' in it) return !it.archived;
                                if ('archived_at' in it && it.archived_at) return false;
                                if ('status' in it) return String(it.status).toLowerCase() !== 'archived';
                            }
                            return true;
                        }).length;
                    }
                    return raw.length;
                } catch { return 0; }
            };
            setTotals({
                students: (sN ?? fromLS('students_local')),
                // prefer server count; if unavailable fall back to faculty_local stored copy
                faculty: (fN ?? fromLS('faculty_local')),
                courses: (cN ?? fromLS('settings_courses')),
                departments: (dN ?? fromLS('settings_departments'))
            });
        };

        // initial load
        refreshTotals();

        // refresh when settings, students, or faculty change in other modules
        const onSettings = () => refreshTotals();
        const onStudents = (e) => {
            // allow event to carry count, but refresh from server for authoritative totals
            refreshTotals();
        };
        const onFaculty = () => refreshTotals();
        window.addEventListener('settings-updated', onSettings);
        window.addEventListener('students-updated', onStudents);
        window.addEventListener('faculty-updated', onFaculty);
        const onStorageTotals = (ev) => { try { if (ev && (ev.key === 'faculty_local' || ev.key === 'students_local')) refreshTotals(); } catch(_) {} };
        window.addEventListener('storage', onStorageTotals);

        // polling fallback: update every 30s
        const tid = setInterval(refreshTotals, 30000);

        return () => {
            clearInterval(tid);
            window.removeEventListener('settings-updated', onSettings);
            window.removeEventListener('students-updated', onStudents);
            window.removeEventListener('faculty-updated', onFaculty);
            window.removeEventListener('storage', onStorageTotals);
        };
    }, []);

    const renderModule = () => {
        if (showArchive || active === 'archive') {
            return (
                <Archive
                    onBack={handleBackFromArchive}
                    courses={courses}
                    departments={departments}
                    academicYears={academicYears}
                    onRestore={handleRestore}
                    onDelete={handleDelete}
                    archiveType={archiveType}
                />
            );
        }

        switch (active) {
            case 'faculty': return <Faculty/>;
            case 'students': return <Students/>;
            case 'reporting': return <Reporting/>;
            case 'settings': return <Settings onNavigateToArchive={handleNavigateToArchive} />;
            case 'profile': return <Profile/>;
            default: return <DashboardHome totals={totals}/>;
        }
    };

    return (
        <div className="layout" style={{ background: '#FFFFFF' }}>
            {!showArchive && active !== 'archive' && <Navigation active={active} onChange={setActive} />}
            <main className="content" style={{ background: '#FFFFFF', minHeight: '100vh', borderLeft: 'none' }}>{renderModule()}</main>
        </div>
    );
}



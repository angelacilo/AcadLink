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

    // Sample data for archive functionality
    const [courses, setCourses] = useState([
        { id: 1, code: 'CS 101', name: 'Introduction to Computer Science', department: 'Computer Studies Program', credits: 3, archived: false },
        { id: 2, code: 'CS 102', name: 'Data Structures', department: 'Computer Studies Program', credits: 3, archived: true },
    ]);
    const [departments, setDepartments] = useState([
        { id: 1, code: 'CSP', name: 'Computer Studies Program', head: 'Mr. Lamberto S. Boligor', archived: false },
        { id: 2, code: 'ENG', name: 'English Department', head: 'Ms. Jane Smith', archived: true },
    ]);
    const [academicYears, setAcademicYears] = useState([
        { id: 1, label: '2025 - 2026', start: '8/15/2025', end: '6/15/2026', status: 'Inactive', archived: false },
        { id: 2, label: '2024 - 2025', start: '8/15/2024', end: '6/15/2025', status: 'Inactive', archived: true },
    ]);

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
            setCourses(prev => prev.map(c => c.id === id ? { ...c, archived: false } : c));
        } else if (type === 'department') {
            setDepartments(prev => prev.map(d => d.id === id ? { ...d, archived: false } : d));
        } else if (type === 'academic-year') {
            setAcademicYears(prev => prev.map(a => a.id === id ? { ...a, archived: false } : a));
        }
    };

    const handleDelete = (type, id) => {
        if (type === 'course') {
            setCourses(prev => prev.filter(c => c.id !== id));
        } else if (type === 'department') {
            setDepartments(prev => prev.filter(d => d.id !== id));
        } else if (type === 'academic-year') {
            setAcademicYears(prev => prev.filter(a => a.id !== id));
        }
    };

    // Totals
    const [totals, setTotals] = useState({ students: '—', faculty: '—', courses: '—', departments: '—' });
    useEffect(() => {
        (async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const safeFetch = async (url) => {
                try {
                    const res = await fetch(url, { credentials: 'include', headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) } });
                    if (!res.ok) throw new Error('bad');
                    const data = await res.json().catch(() => []);
                    if (Array.isArray(data)) return data.length;
                    if (Array.isArray(data?.data)) return data.data.length;
                    if (Array.isArray(data?.items)) return data.items.length;
                    if (Array.isArray(data?.records)) return data.records.length;
                    if (Array.isArray(data?.students)) return data.students.length;
                    if (Array.isArray(data?.faculty)) return data.faculty.length;
                    if (Array.isArray(data?.courses)) return data.courses.length;
                    if (Array.isArray(data?.departments)) return data.departments.length;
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
            const [sN, fN, cN, dN] = await Promise.all([
                tryMany(['/api/students','/students','/api/student']),
                tryMany(['/api/faculty','/faculty','/api/teachers','/api/instructors']),
                tryMany(['/api/courses','/courses','/api/course']),
                tryMany(['/api/departments','/departments','/api/department'])
            ]);
            // Fallbacks from localStorage if API not available
            const fromLS = (key) => {
                try { const raw = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(raw) ? raw.length : 0; } catch { return 0; }
            };
            setTotals({
                students: (sN ?? fromLS('students_local')),
                faculty: (fN ?? 0),
                courses: (cN ?? fromLS('settings_courses')),
                departments: (dN ?? fromLS('settings_departments'))
            });
        })();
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



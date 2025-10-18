import React, { useState, useEffect } from 'react';
import DashboardHome from './modules/DashboardHome';
import Navigation from './Navigation';
import Faculty from './modules/Faculty';
import Students from './modules/Students';
import Reporting from './modules/Reporting';
import Profile from './modules/Profile';
import Settings from './modules/Settings';
import Archive from './modules/Archive';

export default function Dashboard() {
    // Function to get active module from URL
    const getActiveFromURL = () => {
        const path = window.location.pathname;
        if (path.startsWith('/faculty')) return 'faculty';
        if (path.startsWith('/students')) return 'students';
        if (path.startsWith('/reporting')) return 'reporting';
        if (path.startsWith('/profile')) return 'profile';
        if (path.startsWith('/settings')) return 'settings';
        if (path.startsWith('/archive')) return 'archive';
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
            case 'profile': return <Profile/>;
            case 'settings': return <Settings onNavigateToArchive={handleNavigateToArchive} />;
            default: return <DashboardHome totals={{}}/>;
        }
    };

    return (
        <div className="layout">
            {!showArchive && active !== 'archive' && <Navigation active={active} onChange={setActive} />}
            <main className="content">{renderModule()}</main>
        </div>
    );
}



import React, { useMemo, useState, useEffect } from 'react';
import Archive from './Archive'; // Added import for Archive component

function Modal({ open, onClose, children, width=720 }) {
    if (!open) return null;
    return (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.25)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:50}}>
            <div style={{background:'#dcc8f6',border:'3px solid #6b5ca5',borderRadius:12,padding:24,width,boxShadow:'0 10px 30px rgba(0,0,0,.2)',position:'relative',maxWidth:'90vw',maxHeight:'90vh',overflow:'auto'}}>
                <button onClick={onClose} aria-label="Close" style={{position:'absolute',right:12,top:10,background:'transparent',border:0,fontSize:18,cursor:'pointer'}}>×</button>
                {children}
            </div>
        </div>
    );
}

function Toast({ show, message, onClose }) {
    if (!show) return null;
    return (
        <div style={{position:'fixed',inset:0,display:'flex',alignItems:'center',justifyContent:'center',zIndex:100,background:'rgba(0,0,0,0.1)'}}>
            <div style={{position:'relative',border:'1px solid #e6e6f2',padding:'32px 48px',borderRadius:12,textAlign:'center',background:'#fff',boxShadow:'0 10px 30px rgba(0,0,0,0.2)'}}>
                <button 
                    onClick={onClose}
                    style={{
                        position:'absolute',
                        right:12,
                        top:12,
                        background:'transparent',
                        border:'none',
                        fontSize:18,
                        cursor:'pointer',
                        color:'#666'
                    }}
                >
                    ×
                </button>
                <div style={{fontSize:42,color:'#4CAF50'}}>✓</div>
                <div style={{fontSize:20,fontWeight:600,marginTop:8,color:'#4CAF50'}}>Successfully</div>
                <div style={{marginTop:4,color:'#666'}}>{message}</div>
            </div>
        </div>
    );
}

export default function Settings({ onNavigateToArchive }) {
    const CODE_NAME_MAP = {
        'BSIT': 'Bachelor Of Science In Information Technology',
    };
    const DEFAULT_DEPARTMENTS = [
        { code: 'THMP', name: 'TOURISM HOSPITALITY MANAGEMENT PROGRAM', head: '', archived: false },
        { code: 'CSP',  name: 'COMPUTER STUDIES PROGRAM',              head: '', archived: false },
        { code: 'AP',   name: 'ACCOUNTANCY PROGRAM',                   head: '', archived: false },
        { code: 'ASP',  name: 'ARTS AND SCIENCES PROGRAM',             head: '', archived: false },
        { code: 'TEP',  name: 'TEACHER EDUCATION PROGRAM',             head: '', archived: false },
        { code: 'ETP',  name: 'ENGINEERING PROGRAM',                   head: '', archived: false },
        { code: 'NP',   name: 'NURSING PROGRAM',                       head: '', archived: false },
        { code: 'BAP',  name: 'BUSINESS ADMINISTRATION PROGRAM',       head: '', archived: false },
        { code: 'CJEP', name: 'CRIMINAL JUSTICE EDUCATION PROGRAM',    head: '', archived: false },
    ].map((d, idx) => ({ id: idx + 1, ...d }));
    const [activeTab, setActiveTab] = useState('course');
    const [search, setSearch] = useState('');

    const [courses, setCourses] = useState([
        { id: 1, code: 'BSIT', name: 'Bachelor Of Science In Information Technology', department: 'Computer Studies Program', credits: 3, archived: false },
    ]);
    const [departments, setDepartments] = useState([
        { id: 1, code: 'CSP', name: 'Computer Studies Program', head: 'Mr. Lamberto S. Boligor', archived: false },
    ]);
    const [academicYears, setAcademicYears] = useState([
        { id: 1, label: '2025 - 2026', start: '8/15/2025', end: '6/15/2026', status: 'Inactive', archived: false },
    ]);

    const [showCourseModal, setShowCourseModal] = useState(false);
    const [showDepartmentModal, setShowDepartmentModal] = useState(false);
    const [showAYModal, setShowAYModal] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    // Ensure UI lists reflect the latest persisted values
    const refreshFromStorage = () => {
        try {
            const sc = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            if (Array.isArray(sc)) {
                setCourses(sc);
                // build courseOptions for forms
                try {
                    const opts = sc.filter(Boolean).map((c, idx) => ({ id: c.id ?? c.course_id ?? null, name: (c.name || c.course_name || c.code || '').toString(), departmentName: (c.department || c.department_name || '').toString(), __key: `sc::${idx}` })).filter(o => o.name);
                    if (opts.length) setCourseOptions(opts);
                } catch(_) {}
            }
        } catch(_) {}
        try {
            const sd = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(sd)) {
                setDepartments(sd);
                try {
                    const opts = sd.filter(Boolean).map((d, idx) => ({ id: d.id ?? d.department_id ?? (idx + 1), name: (d.name || d.department_name || d.code || '').toString() })).filter(o => o.name);
                    if (opts.length) setDeptOptions(opts);
                } catch(_) {}
            }
        } catch(_) {}
        try {
            const sa = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
            if (Array.isArray(sa)) {
                setAcademicYears(sa);
                try {
                    const opts = sa.filter(Boolean).map((a, idx) => ({ id: a.id ?? a.academic_year_id ?? (idx + 1), name: (a.label || a.name || '').toString() })).filter(o => o.name);
                    if (opts.length) setYearOptions(opts);
                } catch(_) {}
            }
        } catch(_) {}
    };

    // Refetch from API and merge with current/local to keep UI authoritative
    const refetchFromServer = async () => {
        try {
            const [depsRes, coursesRes, ayRes] = await Promise.allSettled([
                fetch('/api/departments', { credentials: 'include' }),
                fetch('/api/courses', { credentials: 'include' }),
                fetch('/api/academic-years', { credentials: 'include' })
            ]);

            // Departments (update by name, do not add remote-only extras)
            if (depsRes.status === 'fulfilled' && depsRes.value.ok) {
                const list = await depsRes.value.json().catch(() => []);
                const api = (Array.isArray(list) ? list : []).map(d => ({
                    id: d.department_id ?? d.id ?? Date.now(),
                    code: d.code || '',
                    name: d.department_name ?? d.name ?? '',
                    head: d.department_head ?? d.head ?? '',
                    archived: !!d.archived_at
                })).filter(x => x.name);
                setDepartments(prev => {
                    const byName = new Map((prev||[]).map(x => [x.name, x]));
                    for (const d of api) {
                        if (byName.has(d.name)) {
                            const exist = byName.get(d.name);
                            byName.set(d.name, {
                                ...exist,
                                id: exist.id ?? d.id,
                                code: exist.code || d.code,
                                head: exist.head || d.head,
                                archived: exist.archived || d.archived
                            });
                        }
                    }
                    const merged = Array.from(byName.values());
                    if (hydrated) {
                        try { localStorage.setItem('settings_departments', JSON.stringify(merged)); } catch(_) {}
                    }
                    return merged;
                });
            }

            // Courses (update by name, do not add remote-only extras)
            if (coursesRes.status === 'fulfilled' && coursesRes.value.ok) {
                const list = await coursesRes.value.json().catch(() => []);
                const api = (Array.isArray(list) ? list : []).map(c => ({
                    id: c.course_id ?? c.id ?? Date.now(),
                    code: c.code || c.course_code || '',
                    name: c.course_name ?? c.name ?? c.code ?? '',
                    department: c.department_name ?? c.department ?? '',
                    credits: c.credits ?? c.units ?? 3,
                    archived: !!c.archived_at
                })).filter(x => x.name);
                // Merge API results with persisted/local courses so local edits (including user edits) persist
                try {
                    let persisted = [];
                    try { persisted = JSON.parse(localStorage.getItem('settings_courses') || 'null') || []; } catch(_) { persisted = []; }

                    const merged = api.map(a => {
                        const aName = (a.name || '').toString().trim().toLowerCase();
                        const match = (Array.isArray(persisted) ? persisted : []).find(p => {
                            const pId = p.id ?? p.course_id ?? null;
                            if (pId && a.id && String(pId) === String(a.id)) return true;
                            const pName = (p.name || p.course_name || '').toString().trim().toLowerCase();
                            return pName && aName && pName === aName;
                        });
                        if (match) {
                            return {
                                id: match.id ?? a.id,
                                code: match.code ?? a.code,
                                name: match.name ?? a.name,
                                department: match.department ?? a.department,
                                credits: match.credits ?? a.credits,
                                archived: !!(match.archived || a.archived)
                            };
                        }
                        return {
                            id: a.id,
                            code: a.code,
                            name: a.name,
                            department: a.department,
                            credits: a.credits,
                            archived: !!a.archived
                        };
                    });

                    // Include any persisted-only courses that the API doesn't return
                    const mergedNames = new Set(merged.map(m => (m.name || '').toString().trim().toLowerCase()));
                    const extras = (Array.isArray(persisted) ? persisted : []).filter(p => {
                        const n = (p.name || p.course_name || '').toString().trim().toLowerCase();
                        return n && !mergedNames.has(n);
                    }).map(p => ({
                        id: p.id ?? p.course_id ?? Date.now(),
                        code: p.code || p.course_code || '',
                        name: p.name || p.course_name || '',
                        department: p.department || p.department_name || '',
                        credits: p.credits ?? p.units ?? 3,
                        archived: !!p.archived
                    }));

                    const final = [...merged, ...extras];
                    if (hydrated) {
                        try { localStorage.setItem('settings_courses', JSON.stringify(final)); } catch(_) {}
                    }
                    setCourses(final);
                } catch(_) {
                    // fallback: keep previous state
                }
            }

            // Academic Years: merge API results with persisted/local so we preserve
            // optimistic or locally-edited entries. Match by id or normalized label.
            if (ayRes.status === 'fulfilled' && ayRes.value.ok) {
                const list = await ayRes.value.json().catch(() => []);
                const api = (Array.isArray(list) ? list : []).map(a => ({
                    id: a.academic_year_id ?? a.id ?? Date.now(),
                    label: a.school_year ?? a.academic_year ?? a.label ?? a.name ?? '',
                    start: a.start ?? '',
                    end: a.end ?? '',
                    status: a.status ?? 'Inactive',
                    archived: !!a.archived_at
                })).filter(x => x.label);
                try {
                    let persisted = [];
                    try { persisted = JSON.parse(localStorage.getItem('settings_academicYears') || 'null') || []; } catch(_) { persisted = []; }

                    const merged = api.map(a => {
                        const aLabel = (a.label || '').toString().trim().toLowerCase();
                        const match = (Array.isArray(persisted) ? persisted : []).find(p => {
                            const pId = p.id ?? p.academic_year_id ?? null;
                            if (pId && a.id && String(pId) === String(a.id)) return true;
                            const pLabel = (p.label || p.name || '').toString().trim().toLowerCase();
                            return pLabel && aLabel && pLabel === aLabel;
                        });
                        if (match) {
                            return {
                                id: match.id ?? a.id,
                                label: match.label ?? a.label,
                                start: match.start ?? a.start,
                                end: match.end ?? a.end,
                                status: match.status ?? a.status,
                                archived: !!(match.archived || a.archived)
                            };
                        }
                        return {
                            id: a.id,
                            label: a.label,
                            start: a.start,
                            end: a.end,
                            status: a.status,
                            archived: !!a.archived
                        };
                    });

                    // Include persisted-only academic years that API didn't return
                    const mergedLabels = new Set(merged.map(m => (m.label || '').toString().trim().toLowerCase()));
                    const extras = (Array.isArray(persisted) ? persisted : []).filter(p => {
                        const n = (p.label || p.name || '').toString().trim().toLowerCase();
                        return n && !mergedLabels.has(n);
                    }).map(p => ({
                        id: p.id ?? p.academic_year_id ?? Date.now(),
                        label: p.label || p.name || '',
                        start: p.start || '',
                        end: p.end || '',
                        status: p.status || 'Inactive',
                        archived: !!p.archived
                    }));

                    const final = [...merged, ...extras];
                    try { localStorage.setItem('settings_academicYears', JSON.stringify(final)); } catch(_) {}
                    setAcademicYears(final);
                } catch (_) {
                    // fallback: do nothing
                }
            }

            // Do not dispatch here with potentially stale closures; state/localStorage already updated above.
        } catch(_) {}
    };

    // Edit states
    const [editingCourse, setEditingCourse] = useState(null);
    const [editingDepartment, setEditingDepartment] = useState(null);
    const [editingAY, setEditingAY] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [hydrated, setHydrated] = useState(false);

    // Added states for showing the Archive view
    const [showArchive, setShowArchive] = useState(false);
    const [currentArchiveType, setCurrentArchiveType] = useState('department');

    // Helper to safely render values that might be objects returned from APIs
    const safeText = (v) => {
        if (v === null || v === undefined) return '';
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
        // v is an object — try common properties, fallback to JSON
        try {
            return v.department_name || v.name || v.label || v.course_name || v.code || JSON.stringify(v);
        } catch (_) {
            return '';
        }
    };

    const filteredCourses = useMemo(() => (
        courses.filter(c => !c.archived && (
            search === '' ||
            String(c.name || '').toLowerCase().includes(search.toLowerCase()) ||
            String(c.code || '').toLowerCase().includes(search.toLowerCase())
        ))
    ), [courses, search]);
    const filteredDepartments = useMemo(() => (
        departments.filter(d => !d.archived && (
            search === '' ||
            String(d.name || '').toLowerCase().includes(search.toLowerCase()) ||
            String(d.code || '').toLowerCase().includes(search.toLowerCase())
        ))
    ), [departments, search]);
    const filteredAY = useMemo(() => (
        academicYears.filter(a => !a.archived && (
            search === '' ||
            String(a.label || a.name || '').toLowerCase().includes(search.toLowerCase())
        ))
    ), [academicYears, search]);

    // Sync helpers: persist to localStorage and notify other modules (added academicYears)
    function syncAndNotify(nextCourses, nextDepartments, nextAcademicYears) {
        try {
            // Persist canonical lists to localStorage
            if (Array.isArray(nextCourses)) localStorage.setItem('settings_courses', JSON.stringify(nextCourses));
            if (Array.isArray(nextDepartments)) localStorage.setItem('settings_departments', JSON.stringify(nextDepartments));
            if (Array.isArray(nextAcademicYears)) localStorage.setItem('settings_academicYears', JSON.stringify(nextAcademicYears));
            // Keep legacy keys for backward compatibility
            try { localStorage.setItem('courses', JSON.stringify(nextCourses)); } catch(_) {}
            try { localStorage.setItem('departments', JSON.stringify(nextDepartments)); } catch(_) {}
            try { localStorage.setItem('academicYears', JSON.stringify(nextAcademicYears)); } catch(_) {}

            // Update derived option lists used by forms and selects
            try {
                if (Array.isArray(nextDepartments)) {
                    const opts = nextDepartments.filter(Boolean).map((d, idx) => ({ id: d.id ?? d.department_id ?? (idx + 1), name: (d.name || d.department_name || d.code || '').toString() })).filter(o => o.name);
                    if (opts.length) setDeptOptions(opts);
                }
            } catch(_) {}
            try {
                if (Array.isArray(nextCourses)) {
                    const opts = nextCourses.filter(Boolean).map((c, idx) => ({ id: c.id ?? c.course_id ?? null, name: (c.name || c.course_name || c.code || '').toString(), departmentName: (c.department || c.department_name || '').toString(), __key: `sc::${idx}` })).filter(o => o.name);
                    if (opts.length) setCourseOptions(opts);
                }
            } catch(_) {}
            try {
                if (Array.isArray(nextAcademicYears)) {
                    const opts = nextAcademicYears.filter(Boolean).map((a, idx) => ({ id: a.id ?? a.academic_year_id ?? (idx + 1), name: (a.label || a.name || '').toString() })).filter(o => o.name);
                    if (opts.length) setYearOptions(opts);
                }
            } catch(_) {}

            // Broadcast an in-page event for immediate realtime updates
            try {
                const detail = {
                    courses: Array.isArray(nextCourses) ? nextCourses : (Array.isArray(courses) ? courses : []),
                    departments: Array.isArray(nextDepartments) ? nextDepartments : (Array.isArray(departments) ? departments : []),
                    academicYears: Array.isArray(nextAcademicYears) ? nextAcademicYears : (Array.isArray(academicYears) ? academicYears : [])
                };
                window.dispatchEvent(new CustomEvent('settings-updated', { detail }));
            } catch(_) {}
        } catch (_) {}
    }

    useEffect(() => {
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            const savedAcademicYears = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');

            // Courses: prefer settings_courses, else migrate from legacy 'courses'
            if (Array.isArray(savedCourses)) {
                const migrated = savedCourses.map(c => {
                    if (c.code === 'CS 101') {
                        return { ...c, code: 'BSIT', name: CODE_NAME_MAP['BSIT'] };
                    }
                    if ((!c.name || String(c.name).trim() === '') && CODE_NAME_MAP[c.code]) {
                        return { ...c, name: CODE_NAME_MAP[c.code] };
                    }
                    return c;
                });
                setCourses(migrated);
            } else {
                try {
                    const legacy = JSON.parse(localStorage.getItem('courses') || 'null');
                    if (Array.isArray(legacy) && legacy.length) {
                        const migratedLegacy = legacy.map((c, idx) => ({
                            id: c.id ?? idx + 1,
                            code: c.code || c.course_code || '',
                            name: c.name || c.course_name || '',
                            department: c.department || c.department_name || '',
                            credits: c.credits ?? c.units ?? 3,
                            archived: !!c.archived
                        }));
                        setCourses(migratedLegacy);
                        try { localStorage.setItem('settings_courses', JSON.stringify(migratedLegacy)); } catch(_) {}
                    }
                } catch(_) {}
            }

            // Departments: prefer settings_departments, else migrate from legacy 'departments'
            if (Array.isArray(savedDepartments)) {
                // Deduplicate persisted departments by id or normalized name and persist cleaned list.
                try {
                    const dedup = [];
                    const seen = new Set();
                    for (const d of savedDepartments) {
                        if (!d) continue;
                        const idKey = d.id != null ? `id:${String(d.id)}` : null;
                        const nameKey = String(d.name || d.department_name || '').trim().toLowerCase();
                        const key = idKey || (nameKey ? `name:${nameKey}` : null);
                        if (!key) continue;
                        if (seen.has(key)) continue;
                        seen.add(key);
                        dedup.push(d);
                    }
                    setDepartments(dedup);
                    try { localStorage.setItem('settings_departments', JSON.stringify(dedup)); } catch(_) {}
                } catch (_) {
                    setDepartments(savedDepartments);
                }
            } else {
                // If no saved departments, attempt legacy migration first; if still none, seed defaults
                let seeded = false;
                try {
                    const legacy = JSON.parse(localStorage.getItem('departments') || 'null');
                    if (Array.isArray(legacy) && legacy.length) {
                        const migratedLegacy = legacy.map((d, idx) => ({
                            id: d.id ?? d.department_id ?? idx + 1,
                            code: d.code || '',
                            name: d.name || d.department_name || '',
                            head: d.head || d.department_head || '',
                            archived: !!(d.archived || d.archived_at)
                        }));
                        setDepartments(migratedLegacy);
                        try { localStorage.setItem('settings_departments', JSON.stringify(migratedLegacy)); } catch(_) {}
                        seeded = true;
                    }
                } catch(_) {}
                if (!seeded) {
                    setDepartments(DEFAULT_DEPARTMENTS);
                    try { localStorage.setItem('settings_departments', JSON.stringify(DEFAULT_DEPARTMENTS)); } catch(_) {}
                    window.dispatchEvent(new CustomEvent('settings-updated', { detail: { departments: DEFAULT_DEPARTMENTS } }));
                }
            }

            // Academic Years: prefer settings_academicYears, else migrate from legacy 'academicYears'
            if (Array.isArray(savedAcademicYears)) {
                setAcademicYears(savedAcademicYears);
            } else {
                try {
                    const legacy = JSON.parse(localStorage.getItem('academicYears') || 'null');
                    if (Array.isArray(legacy) && legacy.length) {
                        const migratedLegacy = legacy.map((a, idx) => ({
                            id: a.id ?? idx + 1,
                            label: a.label || a.name || a.school_year || a.academic_year || '',
                            start: a.start || '',
                            end: a.end || '',
                            status: a.status || 'Inactive',
                            archived: !!a.archived
                        }));
                        setAcademicYears(migratedLegacy);
                        try { localStorage.setItem('settings_academicYears', JSON.stringify(migratedLegacy)); } catch(_) {}
                    }
                } catch(_) {}
            }

            // Notify listeners with whatever we currently have in state
            try { window.dispatchEvent(new CustomEvent('settings-updated', { detail: { courses, departments, academicYears } })); } catch (_) {}
            setHydrated(true);
        } catch (_) {}
    }, []);

    // Also fetch canonical departments from backend and merge into settings list
    useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/departments', { headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') }, credentials: 'include' });
                if (!res.ok) return;
                const data = await res.json();
                const apiDepartments = (Array.isArray(data) ? data : []).map(d => ({
                    id: d.department_id,
                    code: d.code || '',
                    name: d.department_name,
                    head: d.department_head || '',
                    archived: !!d.archived_at,
                }));
                // Merge API results with persisted/local departments so we preserve local flags (archived, edits)
                try {
                    let persisted = [];
                    try { persisted = JSON.parse(localStorage.getItem('settings_departments') || 'null') || []; } catch(_) { persisted = []; }

                    const merged = apiDepartments.map(api => {
                        const apiName = (api.name || api.department_name || '').toString().trim().toLowerCase();
                        const match = (Array.isArray(persisted) ? persisted : []).find(p => {
                            const pName = (p.name || p.department_name || '').toString().trim().toLowerCase();
                            return pName && apiName && pName === apiName;
                        });
                        return {
                            id: api.id ?? api.department_id ?? (match && match.id) ?? Date.now(),
                            code: api.code || (match && match.code) || '',
                            name: api.name || api.department_name || (match && match.name) || '',
                            head: api.head || api.department_head || (match && match.head) || '',
                            archived: !!(match?.archived || api.archived)
                        };
                    });

                    // Preserve any persisted departments that do not exist in API (local-only entries)
                    const apiNames = new Set(merged.map(m => (m.name || '').toString().trim().toLowerCase()));
                    const extras = (Array.isArray(persisted) ? persisted : []).filter(p => {
                        const n = (p.name || p.department_name || '').toString().trim().toLowerCase();
                        return n && !apiNames.has(n);
                    });

                    const final = [...merged, ...extras];
                    localStorage.setItem('settings_departments', JSON.stringify(final));
                    window.dispatchEvent(new CustomEvent('settings-updated', { detail: { departments: final } }));
                    setDepartments(final);
                } catch (_) {
                    // keep previous state if persistence fails
                }
            } catch (_) {}
        })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Fetch canonical courses and academic years and sync
    useEffect(() => {
        (async () => {
            // Courses (update-only by name; do not add remote-only extras)
            try {
                const res = await fetch('/api/courses', { credentials: 'include' });
                if (res.ok) {
                    const data = await res.json();
                    const apiCourses = (Array.isArray(data) ? data : []).map(c => ({
                        id: c.course_id ?? c.id ?? Date.now(),
                        code: c.code || c.course_code || '',
                        name: c.course_name ?? c.name ?? c.code ?? '',
                        department: c.department_name ?? c.department ?? '',
                        credits: c.credits ?? c.units ?? 3,
                        archived: !!c.archived_at
                    }));
                    setCourses(prev => {
                        const byName = new Map(prev.map(x => [x.name, x]));
                        for (const c of apiCourses) {
                            if (byName.has(c.name)) {
                                const exist = byName.get(c.name);
                                byName.set(c.name, {
                                    ...exist,
                                    id: exist.id ?? c.id,
                                    code: exist.code || c.code,
                                    department: exist.department || c.department,
                                    credits: exist.credits || c.credits,
                                    archived: exist.archived || c.archived
                                });
                            }
                        }
                        const merged = Array.from(byName.values());
                        try {
                            localStorage.setItem('settings_courses', JSON.stringify(merged));
                            const detail = { courses: merged };
                            window.dispatchEvent(new CustomEvent('settings-updated', { detail }));
                        } catch(_) {}
                        return merged;
                    });
                }
            } catch(_) {}

            // Academic Years (update-only by label; do not add remote-only extras)
            try {
                const res = await fetch('/api/academic-years', { credentials: 'include' });
                if (res.ok) {
                    const data = await res.json();
                    const apiAY = (Array.isArray(data) ? data : []).map(a => ({
                        id: a.academic_year_id ?? a.id ?? Date.now(),
                        label: a.school_year ?? a.academic_year ?? a.label ?? a.name ?? '',
                        start: a.start ?? '',
                        end: a.end ?? '',
                        status: a.status ?? 'Inactive',
                        archived: !!a.archived_at
                    }));
                    setAcademicYears(prev => {
                        const byLabel = new Map(prev.map(x => [x.label, x]));
                        for (const a of apiAY) {
                            if (byLabel.has(a.label)) {
                                const exist = byLabel.get(a.label);
                                byLabel.set(a.label, {
                                    ...exist,
                                    id: exist.id ?? a.id,
                                    start: exist.start || a.start,
                                    end: exist.end || a.end,
                                    status: exist.status || a.status,
                                    archived: exist.archived || a.archived
                                });
                            }
                        }
                        const merged = Array.from(byLabel.values());
                        try {
                            localStorage.setItem('settings_academicYears', JSON.stringify(merged));
                            const detail = { academicYears: merged };
                            window.dispatchEvent(new CustomEvent('settings-updated', { detail }));
                        } catch(_) {}
                        return merged;
                    });
                }
            } catch(_) {}
        })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Added event listener for 'settings-updated' to sync state if changed elsewhere
    useEffect(() => {
        const handleUpdate = (e) => {
            const { courses, departments, academicYears } = e.detail;
            if (Array.isArray(courses)) setCourses(courses);
            if (Array.isArray(departments)) setDepartments(departments);
            if (Array.isArray(academicYears)) setAcademicYears(academicYears);
        };
        window.addEventListener('settings-updated', handleUpdate);
        return () => window.removeEventListener('settings-updated', handleUpdate);
    }, []);

    function archiveItem(type, id) {
        let nextCourses = courses;
        let nextDepartments = departments;
        let nextAcademicYears = academicYears;
        if (type === 'course') {
            nextCourses = courses.map(i => i.id === id ? { ...i, archived: true } : i);
            setCourses(nextCourses);
        } else if (type === 'department') {
            nextDepartments = departments.map(i => i.id === id ? { ...i, archived: true } : i);
            setDepartments(nextDepartments);
            // Fire-and-forget API archive if id looks like a DB id
            try { fetch(`/api/departments/${id}/archive`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') } }); } catch(_) {}
        } else if (type === 'ay') {
            nextAcademicYears = academicYears.map(i => i.id === id ? { ...i, archived: true } : i);
            setAcademicYears(nextAcademicYears);
        }
        syncAndNotify(nextCourses, nextDepartments, nextAcademicYears);
        setToastMsg('Item archived.');
        setTimeout(() => setToastMsg(''), 1400);
    }

    async function addCourse(payload) {
        // Optimistic add
        let created = { id: Date.now(), archived: false, ...payload };
        try {
            const res = await fetch('/api/courses', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include',
                body: JSON.stringify({
                    course_name: payload.name,
                    course_code: payload.code,
                    department_name: payload.department,
                    credits: payload.credits ?? 3
                })
            });
            if (res.ok) {
                const d = await res.json().catch(() => null);
                const record = (d && (d.course || d.record || d.data)) ? (d.course || d.record || d.data) : d;
                if (record) {
                    created = {
                        id: record.course_id ?? record.id ?? created.id,
                        code: record.code || record.course_code || payload.code,
                        name: record.course_name || record.name || payload.name,
                        department: record.department_name || record.department || payload.department,
                        credits: record.credits ?? record.units ?? payload.credits ?? 3,
                        archived: !!record.archived_at
                    };
                }
            }
        } catch (_) {}
        const nextCourses = (()=>{
            const by = new Map([...(courses||[]), created].map(x => [String((x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setCourses(nextCourses);
        syncAndNotify(nextCourses, departments, academicYears);
        refreshFromStorage();
        refetchFromServer();
        setSearch('');
        setShowCourseModal(false);
        setToastMsg('New course is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    async function addDepartment(payload) {
        // Optimistic local add
        let created = { id: Date.now(), archived: false, ...payload };
        try {
            const res = await fetch('/api/departments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include',
                body: JSON.stringify({
                    department_name: payload.name,
                    department_head: payload.head
                })
            });
            if (res.ok) {
                const d = await res.json();
                created = { id: d.department_id, code: payload.code || '', name: d.department_name, head: d.department_head || '', archived: false };
            }
        } catch (_) {}
        const nextDepartments = (()=>{
            const by = new Map([...(departments||[]), created].map(x => [String((x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setDepartments(nextDepartments);
        syncAndNotify(courses, nextDepartments, academicYears);
        refreshFromStorage();
        refetchFromServer();
        setSearch('');
        setShowDepartmentModal(false);
        setToastMsg('New department is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    async function addAY(payload) {
        let created = { id: Date.now(), archived: false, status: 'Inactive', ...payload };
        try {
            const res = await fetch('/api/academic-years', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include',
                body: JSON.stringify({
                    school_year: payload.label,
                    academic_year: payload.label,
                    start: payload.start,
                    end: payload.end,
                    status: payload.status || 'Inactive',
                    semester: payload.semester || ''
                })
            });
            if (res.ok) {
                const d = await res.json().catch(() => null);
                const record = (d && (d.academic_year || d.record || d.data)) ? (d.academic_year || d.record || d.data) : d;
                if (record) {
                    created = {
                        id: record.academic_year_id ?? record.id ?? created.id,
                        label: record.school_year ?? record.academic_year ?? record.label ?? created.label,
                        start: record.start ?? created.start,
                        end: record.end ?? created.end,
                        status: record.status ?? created.status,
                        archived: !!record.archived_at
                    };
                }
            }
        } catch (_) {}
        const nextAcademicYears = (()=>{
            const by = new Map([...(academicYears||[]), created].map(x => [String((x.label||x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setAcademicYears(nextAcademicYears);
        syncAndNotify(courses, departments, nextAcademicYears);
    // Wait for server refetch to complete, then rehydrate from storage so
    // optimistic local additions are not lost if the API does not yet
    // include the new academic year.
    await refetchFromServer();
    refreshFromStorage();
        setSearch('');
        setShowAYModal(false);
        setToastMsg('New academic year is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    function editCourse(course) {
        setEditingCourse(course);
        setShowCourseModal(true);
    }

    function editDepartment(department) {
        setEditingDepartment(department);
        setShowDepartmentModal(true);
    }

    function editAY(ay) {
        setEditingAY(ay);
        setShowAYModal(true);
    }

    async function updateCourse(payload) {
        setIsLoading(true);
        try {
            if (editingCourse && editingCourse.id) {
                await fetch(`/api/courses/${editingCourse.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        course_name: payload.name,
                        course_code: payload.code,
                        department_name: payload.department,
                        credits: payload.credits ?? 3
                    })
                });
            }
        } catch(_) {}
        const dedup = courses.map(c => c.id === editingCourse.id ? { ...c, ...payload } : c);
        const nextCourses = (()=>{
            const by = new Map(dedup.map(x => [String((x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setCourses(nextCourses);
        syncAndNotify(nextCourses, departments, academicYears);
        refreshFromStorage();
        refetchFromServer();
        setEditingCourse(null);
        setShowCourseModal(false);
        setIsLoading(false);
        setToastMsg('Course is updated.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    async function updateDepartment(payload) {
        setIsLoading(true);
        try {
            if (editingDepartment && editingDepartment.id && !String(editingDepartment.id).startsWith('1')) {
                await fetch(`/api/departments/${editingDepartment.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        department_name: payload.name,
                        department_head: payload.head
                    })
                });
            }
        } catch (_) {}
        const dedup = departments.map(d => d.id === editingDepartment.id ? { ...d, ...payload } : d);
        const nextDepartments = (()=>{
            const by = new Map(dedup.map(x => [String((x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setDepartments(nextDepartments);
        syncAndNotify(courses, nextDepartments, academicYears);
        refreshFromStorage();
        refetchFromServer();
        setEditingDepartment(null);
        setShowDepartmentModal(false);
        setIsLoading(false);
        setToastMsg('Department is updated.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    async function updateAY(payload) {
        setIsLoading(true);
        try {
            if (editingAY && editingAY.id) {
                await fetch(`/api/academic-years/${editingAY.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        school_year: payload.label,
                        academic_year: payload.label,
                        start: payload.start,
                        end: payload.end,
                        status: payload.status ?? 'Inactive',
                        semester: payload.semester || ''
                    })
                });
            }
        } catch(_) {}
        const dedup = academicYears.map(a => a.id === editingAY.id ? { ...a, ...payload } : a);
        const nextAcademicYears = (()=>{
            const by = new Map(dedup.map(x => [String((x.label||x.name||'').toLowerCase()), x]));
            return Array.from(by.values());
        })();
        setAcademicYears(nextAcademicYears);
        syncAndNotify(courses, departments, nextAcademicYears);
    // Ensure server refetch completes before rehydrating to preserve
    // any optimistic local edits/additions.
    await refetchFromServer();
    refreshFromStorage();
        setEditingAY(null);
        setShowAYModal(false);
        setIsLoading(false);
        setToastMsg('Academic year is updated.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    function closeModals() {
        setShowCourseModal(false);
        setShowDepartmentModal(false);
        setShowAYModal(false);
        setEditingCourse(null);
        setEditingDepartment(null);
        setEditingAY(null);
    }

    // Added handler for restoring items
    const handleRestore = (type, id) => {
        let nextCourses = courses;
        let nextDepartments = departments;
        let nextAcademicYears = academicYears;
        if (type === 'course') {
            nextCourses = courses.map(i => i.id === id ? { ...i, archived: false } : i);
            setCourses(nextCourses);
        } else if (type === 'department') {
            nextDepartments = departments.map(i => i.id === id ? { ...i, archived: false } : i);
            setDepartments(nextDepartments);
            try { fetch(`/api/departments/${id}/restore`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') } }); } catch(_) {}
        } else if (type === 'academic-year') { // Adjusted for academic-year type
            nextAcademicYears = academicYears.map(i => i.id === id ? { ...i, archived: false } : i);
            setAcademicYears(nextAcademicYears);
        }
        syncAndNotify(nextCourses, nextDepartments, nextAcademicYears);
        setToastMsg('Item restored.');
        setTimeout(() => setToastMsg(''), 3000);
    };

    // Added handler for navigating to archive (replaces onNavigateToArchive prop usage)
    const navigateToArchive = () => {
        let at = activeTab;
        if (at === 'ay') at = 'academic-year';
        setCurrentArchiveType(at);
        setShowArchive(true);
    };

    return (
        <div>
            {!showArchive ? (
                <>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                        <div style={{fontSize:'1.5rem',fontWeight:600}}>Settings</div>
                    </div>

                    <div style={{display:'flex',gap:'1rem',margin:'1rem 0'}}>
                        <div className="card" style={{display:'flex',alignItems:'center',gap:8,padding:'.6rem 1rem',flex:1}}>
                            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" style={{border:0,outline:0,width:'100%'}} />
                        </div>
                        <button className="logout" onClick={navigateToArchive} style={{padding:'.6rem 1rem',borderRadius:10}}>Archived</button>
                        {activeTab==='course' && <button className="btn" onClick={()=>{setEditingCourse(null); setShowCourseModal(true);}} style={{width:180}}>+ Add Courses</button>}
                        {activeTab==='department' && <button className="btn" onClick={()=>{setEditingDepartment(null); setShowDepartmentModal(true);}} style={{width:190}}>+ Add Department</button>}
                        {activeTab==='ay' && <button className="btn" onClick={()=>{setEditingAY(null); setShowAYModal(true);}} style={{width:210}}>+ Add Academic Year</button>}
                    </div>

                    <div className="card" style={{padding:6, borderRadius:12, background:'#f5f1fe', border:'1px solid #e6e6f2'}}>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6}}>
                            <button className="logout" onClick={()=>setActiveTab('course')} style={{padding:'.6rem 1rem',borderRadius:8,background: activeTab==='course' ? '#cdb7fb' : '#fff'}}>Course</button>
                            <button className="logout" onClick={()=>setActiveTab('department')} style={{padding:'.6rem 1rem',borderRadius:8,background: activeTab==='department' ? '#cdb7fb' : '#fff'}}>Department</button>
                            <button className="logout" onClick={()=>setActiveTab('ay')} style={{padding:'.6rem 1rem',borderRadius:8,background: activeTab==='ay' ? '#cdb7fb' : '#fff'}}>Academic Year</button>
                        </div>
                    </div>

                    {activeTab==='course' && (
                        <div className="card" style={{padding:0,marginTop:16}}>
                            <table style={{width:'100%',borderCollapse:'collapse'}}>
                                <thead>
                                    <tr style={{textAlign:'left',color:'#777'}}>
                                        <th style={{padding:'14px 20px'}}>Course Code</th>
                                        <th style={{padding:'14px 20px'}}>Course Name</th>
                                        <th style={{padding:'14px 20px'}}>Department</th>
                                        <th style={{padding:'14px 20px'}}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCourses.map(row => (
                                        <tr key={row.id} style={{borderTop:'1px solid #e6e6ef'}}>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.code)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.name)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.department)}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button title="Edit" onClick={()=>editCourse(row)} style={{ padding:0, border:'none', background:'transparent', color:'#374151', fontSize:16, cursor:'pointer', marginRight:12 }}>✏️</button>
                                                <button title="Archive" onClick={()=>archiveItem('course', row.id)} style={{ padding:0, border:'none', background:'transparent', color:'#6B7280', fontSize:16, cursor:'pointer' }}>🗃️</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab==='department' && (
                        <div className="card" style={{padding:0,marginTop:16}}>
                            <table style={{width:'100%',borderCollapse:'collapse'}}>
                                <thead>
                                    <tr style={{textAlign:'left',color:'#777'}}>
                                        <th style={{padding:'14px 20px'}}>Department Code</th>
                                        <th style={{padding:'14px 20px'}}>Department Name</th>
                                        <th style={{padding:'14px 20px'}}>Department Head</th>
                                        <th style={{padding:'14px 20px'}}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDepartments.map(row => (
                                        <tr key={row.id} style={{borderTop:'1px solid #e6e6ef'}}>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.code)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.name)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.head)}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button title="Edit" onClick={()=>editDepartment(row)} style={{ padding:0, border:'none', background:'transparent', color:'#374151', fontSize:16, cursor:'pointer', marginRight:12 }}>✏️</button>
                                                <button title="Archive" onClick={()=>archiveItem('department', row.id)} style={{ padding:0, border:'none', background:'transparent', color:'#6B7280', fontSize:16, cursor:'pointer' }}>🗃️</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab==='ay' && (
                        <div className="card" style={{padding:0,marginTop:16}}>
                            <table style={{width:'100%',borderCollapse:'collapse'}}>
                                <thead>
                                    <tr style={{textAlign:'left',color:'#777'}}>
                                        <th style={{padding:'14px 20px'}}>Academic Year</th>
                                        <th style={{padding:'14px 20px'}}>Start Date</th>
                                        <th style={{padding:'14px 20px'}}>End Date</th>
                                        <th style={{padding:'14px 20px'}}>Status</th>
                                        <th style={{padding:'14px 20px'}}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredAY.map(row => (
                                        <tr key={row.id} style={{borderTop:'1px solid #e6e6ef'}}>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.label)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.start)}</td>
                                            <td style={{padding:'18px 20px'}}>{safeText(row.end)}</td>
                                            <td style={{padding:'18px 20px',color:'#22c55e'}}>{row.status === 'Active' ? 'Active' : 'Activate'}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button title="Edit" onClick={()=>editAY(row)} style={{ padding:0, border:'none', background:'transparent', color:'#374151', fontSize:16, cursor:'pointer', marginRight:12 }}>✏️</button>
                                                <button title="Archive" onClick={()=>archiveItem('ay', row.id)} style={{ padding:0, border:'none', background:'transparent', color:'#6B7280', fontSize:16, cursor:'pointer' }}>🗃️</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Modals */}
                    <Modal open={showCourseModal} onClose={closeModals}>
                        <div style={{fontWeight:600,marginBottom:8}}>
                            {editingCourse ? 'EDIT COURSE' : 'ADD COURSE'}
                        </div>
                        <div className="muted" style={{marginBottom:12}}>Enter course information</div>
                        <CourseForm 
                            onSubmit={editingCourse ? updateCourse : addCourse} 
                            departments={departments} 
                            editingCourse={editingCourse}
                            isLoading={isLoading}
                        />
                    </Modal>

                    <Modal open={showDepartmentModal} onClose={closeModals}>
                        <div style={{fontWeight:600,marginBottom:8}}>
                            {editingDepartment ? 'EDIT DEPARTMENT' : 'ADD DEPARTMENT'}
                        </div>
                        <div className="muted" style={{marginBottom:12}}>Enter department information</div>
                        <DepartmentForm 
                            onSubmit={editingDepartment ? updateDepartment : addDepartment} 
                            editingDepartment={editingDepartment}
                            isLoading={isLoading}
                        />
                    </Modal>

                    <Modal open={showAYModal} onClose={closeModals}>
                        <div style={{fontWeight:600,marginBottom:8}}>
                            {editingAY ? 'EDIT ACADEMIC YEAR' : 'ADD ACADEMIC YEAR'}
                        </div>
                        <div className="muted" style={{marginBottom:12}}>Enter academic year information</div>
                        <AcademicYearForm 
                            onSubmit={editingAY ? updateAY : addAY} 
                            editingAY={editingAY}
                            isLoading={isLoading}
                        />
                    </Modal>

                    <Toast show={!!toastMsg} message={toastMsg} onClose={() => setToastMsg('')} />
                </>
            ) : (
                <Archive
                    onBack={() => setShowArchive(false)}
                    courses={courses}
                    departments={departments}
                    academicYears={academicYears}
                    archiveType={currentArchiveType}
                    onRestore={handleRestore}
                    onDelete={() => {}} // Stub for onDelete if needed later
                />
            )}
        </div>
    );
}

function Field({ label, children }) {
    return (
        <div style={{marginBottom:16}}>
            <div className="muted" style={{marginBottom:8}}>{label}</div>
            {children}
        </div>
    );
}

function CourseForm({ onSubmit, departments, editingCourse, isLoading }) {
    const [code, setCode] = useState(editingCourse?.code || '');
    const [name, setName] = useState(editingCourse?.name || '');
    const [dept, setDept] = useState(editingCourse?.department || '');
    const [credits, setCredits] = useState(editingCourse?.credits || 3);

    React.useEffect(() => {
        if (editingCourse) {
            setCode(editingCourse.code);
            setName(editingCourse.name);
            setDept(editingCourse.department);
            setCredits(editingCourse.credits);
        } else {
            setCode('');
            setName('');
            setDept('');
            setCredits(3);
        }
    }, [editingCourse]);

    // Build the canonical department list for the dropdown.
    // Prefer `settings_departments` from localStorage (the Settings canonical list).
    // Fallback to the `departments` prop. Deduplicate and exclude archived entries.
    const sourceDepartments = (() => {
        try {
            const rawStored = localStorage.getItem('settings_departments');
            const raw = rawStored ? JSON.parse(rawStored) : departments;
            if (!Array.isArray(raw)) return [];

            const deduped = [];
            const seenById = new Set();
            const seenByName = new Set();
            for (const d of raw) {
                if (!d) continue;
                if (d.id != null) {
                    if (seenById.has(String(d.id))) continue;
                    seenById.add(String(d.id));
                    deduped.push(d);
                    continue;
                }
                const nameKey = String(d.name || d.department_name || '').trim().toLowerCase();
                if (!nameKey) continue;
                if (seenByName.has(nameKey)) continue;
                seenByName.add(nameKey);
                deduped.push(d);
            }
            return deduped.filter(x => !x.archived);
        } catch (_) {
            try { return (Array.isArray(departments) ? departments.filter(d => !d.archived) : []); } catch(_) { return []; }
        }
    })();

    return (
        <form onSubmit={e=>{e.preventDefault(); onSubmit({ code, name, department: dept, credits });}} style={{width:'100%'}}>
            <Field label="Course Code:">
                <input 
                    value={code} 
                    onChange={e=>setCode(e.target.value)} 
                    placeholder="e.g., CS101" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="Course Name:">
                <input 
                    value={name} 
                    onChange={e=>setName(e.target.value)} 
                    placeholder="e.g., Introduction to Computer Science" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="Department:">
                <select 
                    value={dept} 
                    onChange={e=>setDept(e.target.value)} 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}}
                >
                    <option value="">-- select department --</option>
                    {Array.isArray(sourceDepartments) && sourceDepartments
                        .map(d => <option key={d.id ?? d.name} value={d.name}>{d.name}</option>)}
                </select>
            </Field>
            <Field label="Credits:">
                <input 
                    type="number" 
                    value={credits} 
                    onChange={e=>setCredits(parseInt(e.target.value||'0',10))} 
                    required
                    min="1"
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:20}}>
                <button 
                    className="btn" 
                    type="submit" 
                    disabled={isLoading}
                    style={{opacity: isLoading ? 0.7 : 1, cursor: isLoading ? 'not-allowed' : 'pointer'}}
                >
                    {isLoading ? 'Saving...' : (editingCourse ? 'Save' : 'Add Course')}
                </button>
            </div>
        </form>
    );
}

function DepartmentForm({ onSubmit, editingDepartment, isLoading }) {
    const [code, setCode] = useState(editingDepartment?.code || '');
    const [name, setName] = useState(editingDepartment?.name || '');
    const [head, setHead] = useState(editingDepartment?.head || '');

    React.useEffect(() => {
        if (editingDepartment) {
            setCode(editingDepartment.code);
            setName(editingDepartment.name);
            setHead(editingDepartment.head);
        } else {
            setCode('');
            setName('');
            setHead('');
        }
    }, [editingDepartment]);

    return (
        <form onSubmit={e=>{e.preventDefault(); onSubmit({ code, name, head });}} style={{width:'100%'}}>
            <Field label="Department Code:">
                <input 
                    value={code} 
                    onChange={e=>setCode(e.target.value)} 
                    placeholder="e.g., CS" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="Department Name:">
                <input 
                    value={name} 
                    onChange={e=>setName(e.target.value)} 
                    placeholder="e.g., Computer Studies Program" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="Department Head:">
                <input 
                    value={head} 
                    onChange={e=>setHead(e.target.value)} 
                    placeholder="e.g., John Doe" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:20}}>
                <button 
                    className="btn" 
                    type="submit" 
                    disabled={isLoading}
                    style={{opacity: isLoading ? 0.7 : 1, cursor: isLoading ? 'not-allowed' : 'pointer'}}
                >
                    {isLoading ? 'Saving...' : (editingDepartment ? 'Save' : 'Add Department')}
                </button>
            </div>
        </form>
    );
}

function AcademicYearForm({ onSubmit, editingAY, isLoading }) {
    const [label, setLabel] = useState(editingAY?.label || '');
    const [semester, setSemester] = useState(editingAY?.semester || '');
    const [start, setStart] = useState(editingAY?.start || '');
    const [end, setEnd] = useState(editingAY?.end || '');

    React.useEffect(() => {
        if (editingAY) {
            setLabel(editingAY.label);
            setSemester(editingAY.semester);
            setStart(editingAY.start);
            setEnd(editingAY.end);
        } else {
            setLabel('');
            setSemester('');
            setStart('');
            setEnd('');
        }
    }, [editingAY]);

    return (
        <form onSubmit={e=>{e.preventDefault(); onSubmit({ label, start, end, semester });}} style={{width:'100%'}}>
            <Field label="Academic Year:">
                <input 
                    value={label} 
                    onChange={e=>setLabel(e.target.value)} 
                    placeholder="e.g., 2025-2026" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="Semester:">
                <select
                    value={semester}
                    onChange={e=>setSemester(e.target.value)}
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}}
                >
                    <option value="">-- select semester --</option>
                    <option value="First Semester">First Semester</option>
                    <option value="Second Semester">Second Semester</option>
                </select>
            </Field>
            <Field label="Start Date:">
                <input 
                    type="date"
                    value={start} 
                    onChange={e=>setStart(e.target.value)} 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <Field label="End Date:">
                <input 
                    type="date"
                    value={end} 
                    onChange={e=>setEnd(e.target.value)} 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
            </Field>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:20}}>
                <button 
                    className="btn" 
                    type="submit" 
                    disabled={isLoading}
                    style={{opacity: isLoading ? 0.7 : 1, cursor: isLoading ? 'not-allowed' : 'pointer'}}
                >
                    {isLoading ? 'Saving...' : (editingAY ? 'Save' : 'Add Academic Year')}
                </button>
            </div>
        </form>
    );
}
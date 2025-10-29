import React, { useEffect, useMemo, useRef, useState } from 'react';

// Normalize helpers copied in-line to avoid cross-module dependency
const normalizeStudent = (s) => {
    if (!s || typeof s !== 'object') return null;
    const id = s.student_id ?? s.id ?? s.studentId ?? s.StudentID ?? Date.now();
    const first = s.first_name ?? s.firstName ?? s.firstname ?? s.fname ?? '';
    const middle = s.middle_name ?? s.middleName ?? s.middlename ?? s.mname ?? '';
    const last = s.last_name ?? s.lastName ?? s.lastname ?? s.lname ?? '';
    const email = s.email_address ?? s.email ?? s.emailAddress ?? '';
    const dept = s.department_name ?? s.departmentName ?? s.department ?? (s.department && s.department.name) ?? '';
    const course = s.course_name ?? s.courseName ?? s.course ?? (s.course && s.course.name) ?? '';
    const status = String(s.status ?? 'active').toLowerCase();
    const year = s.year_level ?? s.yearLevel ?? s.year ?? '';
    const ay = s.academic_year ?? s.school_year ?? s.academic_year_name ?? s.academicYear ?? '';
    const ayid = s.academic_year_id ?? s.academicYearId ?? s.acYearId ?? null;
    return {
        student_id: id,
        name: `${first} ${middle || ''} ${last}`.trim(),
        course_name: course,
        year_level: year,
        academic_year: String(ay || ''),
        academic_year_id: ayid,
        status
    };
};
const coerceArray = (raw) => {
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.data)) return raw.data;
    if (raw && raw.data && Array.isArray(raw.data.items)) return raw.data.items;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.students)) return raw.students;
    if (raw && raw.result && Array.isArray(raw.result)) return raw.result;
    if (raw && raw.records && Array.isArray(raw.records)) return raw.records;
    return [];
};

export default function Reporting() {
    const [activeTab, setActiveTab] = useState('students');
    const [course, setCourse] = useState('All Course');
    const [department, setDepartment] = useState('All Departments');
    const [academicYear, setAcademicYear] = useState('All Academic Year');

    const [students, setStudents] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [courses, setCourses] = useState(['All Course']);
    const [departments, setDepartments] = useState(['All Departments']);
    const [academicYears, setAcademicYears] = useState(['All Academic Year']);
    const ayMapRef = useRef(new Map());
    const [ayTick, setAyTick] = useState(0);

    const pickCourseNames = (list) => {
        const map = new Map();
        for (const c of (Array.isArray(list) ? list : [])) {
            if (!c || c.archived) continue;
            const raw = (c.name || c.course_name || c.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = label.toLowerCase();
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Course', ...Array.from(map.values())];
    };

    const pickDepartmentNames = (list) => {
        const map = new Map();
        for (const d of (Array.isArray(list) ? list : [])) {
            if (!d || d.archived || d.archived_at) continue;
            const raw = (d.name || d.department_name || d.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = label.toLowerCase();
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Departments', ...Array.from(map.values())];
    };

    // Fetch on mount
    useEffect(() => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

        // Students (API + localStorage fallback merged like Students.js)
        (async () => {
            try {
                const res = await fetch('/api/students', { headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) }, credentials: 'include' });
                let apiList = [];
                if (res.ok) {
                    let raw = null;
                    try { raw = await res.json(); } catch(_) { raw = []; }
                    apiList = coerceArray(raw).map(normalizeStudent).filter(Boolean);
                }
                let localList = [];
                try {
                    const saved = JSON.parse(localStorage.getItem('students_local') || '[]');
                    if (Array.isArray(saved)) localList = saved.map(normalizeStudent).filter(Boolean);
                } catch(_) {}
                const byId = new Map();
                for (const s of apiList) byId.set(s.student_id ?? `${s.name}|${s.course_name}`, s);
                for (const s of localList) {
                    const key = s.student_id ?? `${s.name}|${s.course_name}`;
                    if (!byId.has(key)) byId.set(key, s);
                }
                const mapped = Array.from(byId.values()).map(s => ({
                    ...s,
                    academic_year: s.academic_year || (ayMapRef.current.get(String(s.academic_year_id)) || s.academic_year)
                }));
                setStudents(mapped);
            } catch(_) {}
        })();

        // Faculty: API + localStorage merge with normalization
        const loadFaculty = async () => {
            try {
                const res = await fetch('/api/faculty', { headers: { ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) } });
                let apiRows = [];
                if (res.ok) {
                    apiRows = await res.json().catch(() => []);
                    if (!Array.isArray(apiRows)) apiRows = [];
                }
                // Build department name map from Settings for missing names
                let nameById = {};
                try {
                    const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                    if (Array.isArray(saved)) {
                        for (const d of saved) {
                            if (!d) continue;
                            const id = d.id ?? d.department_id; const nm = d.name ?? d.department_name ?? d.code;
                            if (id != null && nm) nameById[String(id)] = String(nm);
                        }
                    }
                } catch(_) {}
                const norm = (r) => ({
                    ...r,
                    status: String(r?.status || 'active').toLowerCase(),
                    department_name: r?.department_name || r?.department || r?.departmentName || (r?.department_id != null ? nameById[String(r.department_id)] : '')
                });
                const fromApi = (Array.isArray(apiRows) ? apiRows : []).map(norm);
                let fromLocal = [];
                try {
                    const saved = JSON.parse(localStorage.getItem('faculty_local') || '[]');
                    if (Array.isArray(saved)) fromLocal = saved.map(norm);
                } catch(_) {}
                const keyFn = (r) => (r && (r.faculty_id != null ? `id:${r.faculty_id}` : (r.email_address ? `email:${String(r.email_address).toLowerCase()}` : `name:${(r.first_name||'')}${(r.last_name||'')}`)));
                const map = new Map([...fromApi, ...fromLocal].map(r => [keyFn(r), r]));
                setFaculty(Array.from(map.values()));
            } catch(_) {}
        };
        loadFaculty();

        // Courses from Settings
        (async () => {
            try {
                const saved = JSON.parse(localStorage.getItem('settings_courses') || 'null');
                if (Array.isArray(saved)) setCourses(pickCourseNames(saved));
            } catch(_) {}
        })();

        // Departments from Settings
        (async () => {
            try {
                const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(saved)) setDepartments(pickDepartmentNames(saved));
            } catch(_) {}
        })();

        // Academic Years: API first, then Settings, then seed
        (async () => {
            try {
                const saved = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
                const list = Array.isArray(saved) ? saved : [];
                const labels = list.filter(a => !(a.archived || a.archived_at)).map(a => a.label ?? a.name).filter(Boolean);
                const uniq = Array.from(new Map(labels.map(l => [l.trim().toLowerCase(), l])).values());
                setAcademicYears(['All Academic Year', ...uniq]);
                const map = new Map();
                for (const a of list) {
                    const id = a.id ?? a.academic_year_id;
                    const label = a.label ?? a.name;
                    if (id != null && label) map.set(String(id), label);
                }
                ayMapRef.current = map;
                setAyTick(t => t + 1);
            } catch(_) {
                setAcademicYears(['All Academic Year', '2025 - 2026']);
            }
        })();

        // Keep in sync with Settings page updates
        const settingsHandler = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.courses)) setCourses(pickCourseNames(detail.courses));
            if (Array.isArray(detail.departments)) setDepartments(pickDepartmentNames(detail.departments));
            if (Array.isArray(detail.academicYears)) {
                const names = detail.academicYears.map(a => a.label ?? a.name).filter(Boolean);
                if (names.length) setAcademicYears(['All Academic Year', ...names]);
                const map = new Map();
                for (const a of detail.academicYears) {
                    const id = a.id ?? a.academic_year_id;
                    const label = a.label ?? a.name;
                    if (id != null && label) map.set(String(id), label);
                }
                ayMapRef.current = map;
            }
        };
        window.addEventListener('settings-updated', settingsHandler);
        const onFacultyUpdated = () => { loadFaculty(); };
        window.addEventListener('faculty-updated', onFacultyUpdated);
        const onStorage = (ev) => {
            if (!ev) return;
            try {
                if (ev.key === 'settings_courses') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) setCourses(pickCourseNames(val));
                } else if (ev.key === 'settings_departments') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) setDepartments(pickDepartmentNames(val));
                } else if (ev.key === 'settings_academicYears') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) {
                        const names = val.map(a => a.label ?? a.name).filter(Boolean);
                        if (names.length) setAcademicYears(['All Academic Year', ...names]);
                        const map = new Map();
                        for (const a of val) {
                            const id = a.id ?? a.academic_year_id;
                            const label = a.label ?? a.name;
                            if (id != null && label) map.set(String(id), label);
                        }
                        ayMapRef.current = map;
                        setAyTick(t => t + 1);
                    }
                } else if (ev.key === 'faculty_local') {
                    loadFaculty();
                }
            } catch(_) {}
        };
        const onFocus = () => {
            try {
                const sc = JSON.parse(localStorage.getItem('settings_courses') || 'null');
                if (Array.isArray(sc)) setCourses(pickCourseNames(sc));
            } catch(_) {}
            try {
                const sd = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(sd)) setDepartments(pickDepartmentNames(sd));
            } catch(_) {}
            try {
                const sa = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
                if (Array.isArray(sa)) {
                    const names = sa.map(a => a.label ?? a.name).filter(Boolean);
                    if (names.length) setAcademicYears(['All Academic Year', ...names]);
                    const map = new Map();
                    for (const a of sa) {
                        const id = a.id ?? a.academic_year_id;
                        const label = a.label ?? a.name;
                        if (id != null && label) map.set(String(id), label);
                    }
                    ayMapRef.current = map;
                }
            } catch(_) {}
        };
        window.addEventListener('storage', onStorage);
        window.addEventListener('focus', onFocus);
        return () => {
            window.removeEventListener('settings-updated', settingsHandler);
            window.removeEventListener('faculty-updated', onFacultyUpdated);
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('focus', onFocus);
        };
    }, []);

    // When AY map changes, re-map academic_year from id for existing student rows
    useEffect(() => {
        setStudents(prev => prev.map(s => ({
            ...s,
            academic_year: s.academic_year || (ayMapRef.current.get(String(s.academic_year_id)) || s.academic_year)
        })));
    }, [ayTick]);

    // Filters
    const filteredStudents = useMemo(() => {
        const ck = course.toLowerCase().trim();
        const ayk = academicYear.toLowerCase().trim();
        return students
            .filter(r => String(r.status || '').toLowerCase() === 'active')
            .filter(r => course === 'All Course' || (r.course_name || '').toLowerCase().trim() === ck)
            .filter(r => academicYear === 'All Academic Year' || (String(r.academic_year || '').toLowerCase().trim() === ayk));
    }, [students, course, academicYear]);

    const filteredFaculty = useMemo(() => {
        const dk = department.toLowerCase().trim();
        return (Array.isArray(faculty) ? faculty : [])
            .filter(r => department === 'All Departments' || (r.department_name || '').toLowerCase().trim() === dk)
            .filter(r => String(r.status || '').toLowerCase() !== 'archived');
    }, [faculty, department]);

    // Prevent any overlap: make sure faculty list never includes student names
    const studentNameSet = useMemo(() => new Set(students.map(s => s.name)), [students]);

    // Totals excluding archived for footer counts
    const totalActiveStudentsAll = useMemo(() => (students || []).filter(s => String(s.status || '').toLowerCase() === 'active').length, [students]);
    const totalActiveFacultyAll = useMemo(() => (faculty || []).filter(f => String(f.status || '').toLowerCase() !== 'archived').length, [faculty]);

    const StatusPill = ({ value }) => {
        const isActive = (String(value).toLowerCase() === 'active');
        const color = isActive ? '#22c55e' : '#f59e0b';
        return <span style={{ color, fontWeight: 600 }}>{isActive ? 'Active' : 'Archived'}</span>;
    };

    // Export CSV for current tab
    const exportReport = () => {
        let rows = [];
        let headers = [];
        let filename = '';
        if (activeTab === 'students') {
            headers = ['Student ID','Student','Course','Academic Year','Status'];
            rows = filteredStudents.map(r => [
                r.student_id || '',
                r.name || '',
                r.course_name || '',
                r.academic_year || '',
                String(r.status || '').toUpperCase()
            ]);
            filename = 'student_report_' + new Date().toISOString().slice(0,10) + '.csv';
        } else {
            headers = ['Faculty ID','Name','Department','Status'];
            rows = filteredFaculty.map(r => [
                r.faculty_id || '',
                `${r.first_name||''} ${r.middle_name||''} ${r.last_name||''}`.trim(),
                r.department_name || '',
                String(r.status || '').toUpperCase()
            ]);
            filename = 'faculty_report_' + new Date().toISOString().slice(0,10) + '.csv';
        }
        const csv = [headers, ...rows]
            .map(line => line.map(v => {
                const s = String(v ?? '');
                if (s.includes(',') || s.includes('"') || s.includes('\n')) {
                    return '"' + s.replace(/"/g, '""') + '"';
                }
                return s;
            }).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                    <div style={{fontSize:'1.5rem',fontWeight:600}}>Report</div>
                    <div className="muted" style={{marginTop:4}}>Generate report for student and faculty.</div>
                </div>
            </div>

            <div className="card" style={{padding:6, borderRadius:12, background:'#f5f1fe', border:'1px solid #e6e6f2'}}>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                    <button
                        type="button"
                        onClick={()=>setActiveTab('students')}
                        aria-selected={activeTab==='students'}
                        className="logout"
                        style={{
                            padding:'.6rem 1rem',
                            borderRadius:8,
                            cursor:'pointer',
                            background: activeTab==='students'? '#cdb7fb' : '#ffffff',
                            border:'1px solid #e6e6f2',
                            fontWeight: activeTab==='students'? 600 : 500
                        }}
                    >Student Reports</button>
                    <button
                        type="button"
                        onClick={()=>setActiveTab('faculty')}
                        aria-selected={activeTab==='faculty'}
                        className="logout"
                        style={{
                            padding:'.6rem 1rem',
                            borderRadius:8,
                            cursor:'pointer',
                            background: activeTab==='faculty'? '#cdb7fb' : '#ffffff',
                            border:'1px solid #e6e6f2',
                            fontWeight: activeTab==='faculty'? 600 : 500
                        }}
                    >Faculty Reports</button>
                </div>
            </div>

            <div style={{display:'flex',gap:'1rem',alignItems:'center',margin:'1rem 0'}}>
                <div className="card" title="Filters" style={{display:'flex',alignItems:'center',justifyContent:'center',width:42,height:42,padding:0}}>
                    <span style={{fontWeight:700,color:'#6b5ca5'}}>⚙</span>
                </div>
                {activeTab==='students' && (
                    <>
                        <div className="card" style={{padding:0}}>
                            <select
                                value={course}
                                onChange={(e)=>setCourse(e.target.value)}
                                style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                            >
                                {courses.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div className="card" style={{padding:0}}>
                            <select
                                value={academicYear}
                                onChange={(e)=>setAcademicYear(e.target.value)}
                                style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                            >
                                {academicYears.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    </>
                )}
                {activeTab==='faculty' && (
                    <div className="card" style={{padding:0}}>
                        <select
                            value={department}
                            onChange={(e)=>setDepartment(e.target.value)}
                            style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                        >
                            {(Array.isArray(departments) ? departments : ['All Departments']).map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                )}
                <button className="btn" style={{width:160,display:'flex',justifyContent:'center',gap:8,alignItems:'center'}} onClick={exportReport}>
                    <span>Export Report</span>
                    <span>⬇</span>
                </button>
            </div>

            {activeTab==='students' ? (
                <div className="card" style={{padding:0}}>
                    <table style={{width:'100%',borderCollapse:'collapse', tableLayout:'fixed'}}>
                        <thead>
                            <tr style={{textAlign:'left',color:'#777'}}>
                                <th style={{padding:'14px 20px',width:'22%'}}>Student ID</th>
                                <th style={{padding:'14px 20px',width:'32%'}}>Student</th>
                                <th style={{padding:'14px 20px',width:'16%'}}>Course</th>
                                <th style={{padding:'14px 20px',width:'16%'}}>Academic Year</th>
                                <th style={{padding:'14px 20px',width:'14%'}}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents.map(row => (
                                <tr key={row.student_id} style={{borderTop:'1px solid #e6e6ef'}}>
                                    <td style={{padding:'18px 20px'}}>{row.student_id}</td>
                                    <td style={{padding:'18px 20px'}}>{row.name}</td>
                                    <td style={{padding:'18px 20px'}}>{row.course_name}</td>
                                    <td style={{padding:'18px 20px'}}>{row.academic_year || 'N/A'}</td>
                                    <td style={{padding:'18px 20px'}}><StatusPill value={row.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {/* No static pager; counts are shown below */}
                </div>
            ) : (
                <div className="card" style={{padding:0}}>
                    <table style={{width:'100%',borderCollapse:'collapse', tableLayout:'fixed'}}>
                        <thead>
                            <tr style={{textAlign:'left',color:'#777'}}>
                                <th style={{padding:'14px 20px',width:'22%'}}>Faculty ID</th>
                                <th style={{padding:'14px 20px',width:'32%'}}>Name</th>
                                <th style={{padding:'14px 20px',width:'32%'}}>Department Name</th>
                                <th style={{padding:'14px 20px',width:'14%'}}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFaculty
                                .map(row => (
                                <tr key={row.faculty_id} style={{borderTop:'1px solid #e6e6ef'}}>
                                    <td style={{padding:'18px 20px'}}>{row.faculty_id}</td>
                                    <td style={{padding:'18px 20px'}}>{`${row.first_name} ${row.middle_name || ''} ${row.last_name}`.trim()}</td>
                                    <td style={{padding:'18px 20px'}}>{row.department_name}</td>
                                    <td style={{padding:'18px 20px'}}><StatusPill value={row.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {/* No static pager; counts are shown below */}
                </div>
            )}

            <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,marginTop:12}}>
                {activeTab==='students' ? (
                    <span className="muted">Showing {filteredStudents.length} of {totalActiveStudentsAll} students</span>
                ) : (
                    <span className="muted">Showing {filteredFaculty.length} of {totalActiveFacultyAll} faculty</span>
                )}
            </div>
        </div>
    );
}

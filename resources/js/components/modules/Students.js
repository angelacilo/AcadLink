import React, { useMemo, useState, useEffect } from 'react';

export default function Students() {
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('All Department');
    const [course, setCourse] = useState('All Course');
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [addLoading, setAddLoading] = useState(false);
    const [addErrors, setAddErrors] = useState({});
    const [form, setForm] = useState({
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        sex: '',
        email: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        departmentName: '',
        courseName: '',
        status: '',
        yearLevel: ''
    });
    const [showSuccess, setShowSuccess] = useState(false);
    const [showArchive, setShowArchive] = useState(false);
    // Removed Add Course modal state

    // Helpers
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
        return {
            student_id: id,
            first_name: first,
            middle_name: middle,
            last_name: last,
            suffix: s.suffix ?? s.Suffix ?? null,
            sex: s.sex ?? s.gender ?? null,
            email_address: email,
            phone_number: s.phone_number ?? s.phoneNumber ?? s.contact ?? null,
            date_of_birth: s.date_of_birth ?? s.birthdate ?? s.dateOfBirth ?? null,
            address: s.address ?? null,
            department_name: dept,
            course_name: course,
            status: status,
            year_level: year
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
    };

    // Fetch data
    useEffect(() => {
        fetchStudents();
        fetchCourses();
        fetchDepartments();
        // Listen for settings updates (courses/departments)
        const handler = (e) => {
            const detail = e.detail || {};
            // Normalize courses from settings
            if (Array.isArray(detail.courses)) {
                const names = detail.courses
                    .filter(c => !c.archived)
                    .map(c => c.name || c.course_name || c.code || '')
                    .filter(Boolean);
                const unique = Array.from(new Set(names));
                setCourses(['All Course', ...unique]);
            }
            // Normalize departments from settings
            if (Array.isArray(detail.departments)) {
                const names = detail.departments
                    .filter(d => !d.archived)
                    .map(d => d.name || d.department_name || d.code || '')
                    .filter(Boolean);
                const unique = Array.from(new Set(names));
                setDepartments(['All Department', ...unique]);
            }
        };
        window.addEventListener('settings-updated', handler);
        // Prime from localStorage when available
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(savedCourses)) {
                const names = savedCourses
                    .filter(c => !c.archived)
                    .map(c => c.name || c.course_name || c.code || '')
                    .filter(Boolean);
                const unique = Array.from(new Set(names));
                if (unique.length) setCourses(['All Course', ...unique]);
            }
            if (Array.isArray(savedDepartments)) {
                const names = savedDepartments
                    .filter(d => !d.archived)
                    .map(d => d.name || d.department_name || d.code || '')
                    .filter(Boolean);
                const unique = Array.from(new Set(names));
                if (unique.length) setDepartments(['All Department', ...unique]);
            }
        } catch(_) {}
        return () => window.removeEventListener('settings-updated', handler);
    }, []);

    const fetchStudents = async () => {
        try {
            setLoading(true);
            let apiList = [];
            try {
                const response = await fetch('/api/students', {
                    headers: {
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    }
                });
                if (response.ok) {
                    let raw = null;
                    try { raw = await response.json(); } catch(_) { raw = []; }
                    const arr = coerceArray(raw);
                    apiList = arr.map(normalizeStudent).filter(Boolean);
                }
            } catch (_) {}

            // Local fallback
            let localList = [];
            try {
                const saved = JSON.parse(localStorage.getItem('students_local') || '[]');
                if (Array.isArray(saved)) localList = saved;
            } catch (_) {}

            // Merge API + local (prefer API items by id)
            const byId = new Map();
            for (const s of Array.isArray(apiList) ? apiList : []) {
                const key = s.student_id ?? `${s.first_name}|${s.email_address}`;
                byId.set(key, s);
            }
            for (const s of localList) {
                const norm = normalizeStudent(s) || s;
                const key = norm.student_id ?? `${norm.first_name}|${norm.email_address}`;
                if (!byId.has(key)) byId.set(key, norm);
            }
            setStudents(Array.from(byId.values()));
        } catch (err) {
            setError(err.message);
            console.error('Error fetching students:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCourses = async () => {
        try {
            const response = await fetch('/api/courses', {
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            if (!response.ok) throw new Error('Failed to fetch courses');
            const data = await response.json();
            const names = (Array.isArray(data) ? data : [])
                .map(c => c.course_name || c.name || c.code || '')
                .filter(Boolean);
            const unique = Array.from(new Set(names));
            if (unique.length) {
                setCourses(['All Course', ...unique]);
            } else {
                // fallback to settings in localStorage
                try {
                    const saved = JSON.parse(localStorage.getItem('settings_courses') || 'null');
                    if (Array.isArray(saved)) {
                        const fromSaved = saved.filter(c=>!c.archived).map(c=>c.name||c.course_name||c.code||'').filter(Boolean);
                        const uniqSaved = Array.from(new Set(fromSaved));
                        if (uniqSaved.length) setCourses(['All Course', ...uniqSaved]);
                    }
                } catch(_) {}
            }
        } catch (err) {
            console.error('Error fetching courses:', err);
            // Try localStorage fallback
            try {
                const saved = JSON.parse(localStorage.getItem('settings_courses') || 'null');
                if (Array.isArray(saved)) {
                    const fromSaved = saved.filter(c=>!c.archived).map(c=>c.name||c.course_name||c.code||'').filter(Boolean);
                    const uniqSaved = Array.from(new Set(fromSaved));
                    if (uniqSaved.length) setCourses(['All Course', ...uniqSaved]);
                }
            } catch(_) {}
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
            const names = (Array.isArray(data) ? data : [])
                .map(d => d.department_name || d.name || d.code || '')
                .filter(Boolean);
            const unique = Array.from(new Set(names));
            setDepartments(['All Department', ...unique]);
        } catch (err) {
            console.error('Error fetching departments:', err);
        }
    };

    const handleArchive = async (id) => {
        // Optimistic UI: move to archive immediately
        setStudents(prev => prev.map(s => s.student_id === id ? { ...s, status: 'archived' } : s));
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            const map = new Map(list.map(p => [p.student_id ?? `${p.first_name}|${p.email_address}`, p]));
            for (const [k, v] of map) { if ((v.student_id ?? null) === id) { map.set(k, { ...v, status: 'archived' }); break; } }
            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
        } catch(_) {}
        // Fire API in background; do not block UX
        try {
            const response = await fetch(`/api/students/${id}/archive`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            if (!response.ok) throw new Error('Failed to archive');
        } catch (err) {
            console.warn('Archive API failed; kept local archived state:', err);
        }
    };

    const handleRestore = async (id) => {
        // Optimistic UI: restore immediately
        setStudents(prev => prev.map(s => s.student_id === id ? { ...s, status: 'active' } : s));
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            const map = new Map(list.map(p => [p.student_id ?? `${p.first_name}|${p.email_address}`, p]));
            for (const [k, v] of map) { if ((v.student_id ?? null) === id) { map.set(k, { ...v, status: 'active' }); break; } }
            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
        } catch(_) {}
        setShowArchive(false);
        // Fire API in background
        try {
            const response = await fetch(`/api/students/${id}/restore`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            if (!response.ok) throw new Error('Failed to restore');
        } catch (err) {
            console.warn('Restore API failed; kept local restored state:', err);
        }
    };

    const filtered = useMemo(() => {
        return students.filter(r =>
            (r.status === 'active') &&
            (course === 'All Course' || r.course_name === course) &&
            (department === 'All Department' || r.department_name === department) &&
            (query.trim() === '' || 
             `${r.first_name} ${r.middle_name || ''} ${r.last_name}`.toLowerCase().includes(query.toLowerCase()) ||
             (r.email_address||'').toLowerCase().includes(query.toLowerCase()))
        );
    }, [query, course, department, students]);

    const archivedList = useMemo(() => students.filter(s => s.status === 'archived'), [students]);

    const StatusPill = ({ value }) => {
        const color = value === 'active' ? '#22c55e' : '#ef4444';
        return <span style={{ color, fontWeight: 600 }}>{value === 'active' ? 'Active' : 'Archived'}</span>;
    };

    const formatName = (student) => {
        const name = `${student.first_name} ${student.middle_name || ''} ${student.last_name}`.trim();
        const suffix = student.suffix ? ` ${student.suffix}` : '';
        return name + suffix;
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                <div>Loading students data...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                <div style={{ color: 'red' }}>Error: {error}</div>
            </div>
        );
    }

    return (
        <div style={{ padding: '24px' }}>
            {/* Header (purple band like Settings) */}
            <div style={{
                marginBottom: '12px',
                background: '#E9D5FF',
                border: '1px solid #D8B4FE',
                borderRadius: '8px',
                padding: '12px 16px'
            }}>
                <div style={{display:'flex', alignItems:'center', gap:12}}>
                    {showArchive && (
                        <button onClick={()=>setShowArchive(false)} style={{background:'transparent', border:0, color:'#4C1D95', fontSize:22, cursor:'pointer'}}>←</button>
                    )}
                    <div>
                        <div style={{fontSize:'32px',fontWeight:700,color:'#4C1D95',lineHeight:1}}>{showArchive ? 'Archive' : 'Student'}</div>
                        <div className="muted" style={{marginTop:4,color:'#4C1D95'}}>{showArchive ? 'View and manage archived students' : 'Father Saturnino Urios University - Student Records'}</div>
                    </div>
                </div>
            </div>
            {/* Header actions */}
            <div style={{display:'flex',justifyContent:'flex-end', alignItems:'center', marginBottom:'8px', gap:8}}>
                <button
                    disabled={showArchive}
                    onClick={()=>setShowArchive(true)}
                    style={{
                        padding:'10px 14px',
                        border:'1px solid #D1D5DB',
                        borderRadius:8,
                        background: showArchive ? '#E5E7EB' : 'white',
                        color:'#374151',
                        cursor: showArchive ? 'not-allowed' : 'pointer'
                    }}
                >Archived List</button>
                <button
                    onClick={() => setShowAddModal(true)}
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
                    <span style={{ fontSize: '16px' }}>+</span> Add Students
                </button>
            </div>

            {/* Filters */}
            <div style={{display:'flex',gap:'16px',margin:'16px 0 20px 0', alignItems:'center'}}>
                <div className="card" style={{display:'flex',alignItems:'center',gap:8,padding:'10px 16px',flex:1, border:'1px solid #E5E7EB', borderRadius: '8px', boxShadow:'0 1px 2px rgba(0,0,0,0.05)'}}>
                    <input
                        style={{border:0,outline:0,width:'100%'}}
                        placeholder="Search by name or email"
                        value={query}
                        onChange={(e)=>setQuery(e.target.value)}
                    />
                </div>
                <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 2px rgba(0,0,0,0.05)'}}>
                    <select
                        value={course}
                        onChange={(e)=>setCourse(e.target.value)}
                        style={{border:0,outline:0,background:'transparent',padding:'10px 16px', minWidth: 180}}
                    >
                        {courses.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
                <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 2px rgba(0,0,0,0.05)'}}>
                    <select
                        value={department}
                        onChange={(e)=>setDepartment(e.target.value)}
                        style={{border:0,outline:0,background:'transparent',padding:'10px 16px', minWidth: 200}}
                    >
                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
            </div>

            {/* When in Archive view, show archived students table */}
            {showArchive ? (
                <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 3px rgba(0,0,0,0.1)'}}>
                    <table style={{width:'100%',borderCollapse:'collapse'}}>
                        <thead>
                            <tr style={{textAlign:'left',color:'#374151'}}>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Student</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Department Name</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Course</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Status</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {archivedList.map(row => (
                                <tr key={row.student_id} style={{borderTop:'1px solid #E5E7EB'}}>
                                    <td style={{padding:'16px 20px'}}>
                                        <div>
                                            <div style={{fontWeight: 600}}>{formatName(row)}</div>
                                            <div style={{fontSize: '14px', color: '#666'}}>{row.email_address}</div>
                                        </div>
                                    </td>
                                    <td style={{padding:'16px 20px'}}>{row.department_name}</td>
                                    <td style={{padding:'16px 20px'}}>{row.course_name}</td>
                                    <td style={{padding:'16px 20px'}}>Archived</td>
                                    <td style={{padding:'16px 20px'}}>
                                        <button className="logout" style={{padding:'.35rem .8rem', border:'1px solid #D1D5DB', borderRadius:6, background:'#22c55e', color:'#fff'}} onClick={()=>handleRestore(row.student_id)}>Restore</button>
                                    </td>
                                </tr>
                            ))}
                            {archivedList.length === 0 && (
                                <tr>
                                    <td colSpan="5" style={{padding:'48px 20px',textAlign:'center',color:'#777'}}>No archived students</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
            /* Table */
            <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 3px rgba(0,0,0,0.1)'}}>
                <table style={{width:'100%',borderCollapse:'collapse'}}>
                    <thead>
                        <tr style={{textAlign:'left',color:'#374151'}}>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Student</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Department Name</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Course</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Year Level</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Status</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(row => (
                            <tr key={row.student_id} style={{borderTop:'1px solid #E5E7EB'}}>
                                <td style={{padding:'16px 20px'}}>
                                    <div>
                                        <div style={{fontWeight: 600}}>{formatName(row)}</div>
                                        <div style={{fontSize: '14px', color: '#666'}}>{row.email_address}</div>
                                    </div>
                                </td>
                                <td style={{padding:'16px 20px'}}>{row.department_name}</td>
                                <td style={{padding:'16px 20px'}}>{row.course_name}</td>
                                <td style={{padding:'16px 20px'}}>{row.year_level || 'N/A'}</td>
                                <td style={{padding:'16px 20px'}}><StatusPill value={row.status}/></td>
                                <td style={{padding:'16px 20px',display:'flex',gap:8}}>
                                    <button className="logout" style={{padding:'.35rem .8rem', border:'1px solid #D1D5DB', borderRadius:6, background:'white', color:'#374151'}}>Edit</button>
                                    <button 
                                        className="logout" 
                                        style={{padding:'.35rem .8rem', border:'1px solid #D1D5DB', borderRadius:6, background:'white', color:'#374151'}}
                                        onClick={() => handleArchive(row.student_id)}
                                    >
                                        Archive
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan="6" style={{padding:'48px 20px',textAlign:'center',color:'#777'}}>No students found</td>
                            </tr>
                        )}

            {/* Removed Add Course Modal */}
                    </tbody>
                </table>
            </div>
            )}

            <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,marginTop:12}}>
                <span className="muted">Showing {filtered.length} of {students.length} students</span>
            </div>

            {/* Add Student Modal (inline, simple) */}
            {showAddModal && (
                <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,0.2)', display:'flex', alignItems:'flex-start', justifyContent:'center', zIndex:50, overflowY:'auto'}}>
                    <div style={{background:'#fff', borderRadius:12, width:'min(1200px, 96vw)', margin:'32px 0', padding:'32px 40px', boxShadow:'0 10px 30px rgba(0,0,0,0.2)', border:'1px solid #E5E7EB', position:'relative'}}>
                        <button onClick={() => setShowAddModal(false)} aria-label="Close" style={{position:'absolute', right:12, top:10, background:'transparent', border:0, fontSize:20, cursor:'pointer'}}>×</button>
                        <div style={{marginBottom:20}}>
                            <div style={{
                                background:'#E9D5FF',
                                border:'1px solid #D8B4FE',
                                borderRadius:8,
                                padding:'12px 16px'
                            }}>
                                <div style={{fontSize:24, fontWeight:700, color:'#4C1D95'}}>Add New Student</div>
                                <div style={{color:'#4C1D95'}}>Enter student details to add them to the system</div>
                            </div>
                        </div>
                        <form onSubmit={async (e)=>{
                            e.preventDefault();
                            const errs = {};
                            if (!form.firstName.trim()) errs.firstName = 'First name is required';
                            if (!form.lastName.trim()) errs.lastName = 'Last name is required';
                            if (!form.email.trim()) errs.email = 'Email is required';
                            if (!form.departmentName) errs.departmentName = 'Department is required';
                            if (!form.yearLevel) errs.yearLevel = 'Year level is required';
                            setAddErrors(errs);
                            if (Object.keys(errs).length) return;
                            setAddLoading(true);
                            try {
                                const meta = document.querySelector('meta[name="csrf-token"]');
                                const csrf = meta ? meta.getAttribute('content') : undefined;
                                const payload = {
                                    first_name: form.firstName,
                                    middle_name: form.middleName,
                                    last_name: form.lastName,
                                    suffix: form.suffix || null,
                                    sex: form.sex || null,
                                    email_address: form.email,
                                    phone_number: form.phoneNumber || null,
                                    date_of_birth: form.dateOfBirth || null,
                                    address: form.address || null,
                                    department_name: form.departmentName || null,
                                    course_name: form.courseName || null,
                                    status: (form.status || 'Active').toLowerCase(),
                                    year_level: form.yearLevel
                                };
                                const resp = await fetch('/api/students', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {})
                                    },
                                    body: JSON.stringify(payload)
                                });
                                if (!resp.ok) throw new Error('Failed to add student');
                                // append created student immediately (normalize response)
                                try {
                                    let created = null;
                                    try {
                                        const createdRaw = await resp.json();
                                        created = Array.isArray(createdRaw) ? createdRaw[0] : (createdRaw?.data || createdRaw);
                                    } catch(_) { created = null; }
                                    const norm = normalizeStudent(created) || normalizeStudent(payload) || null;
                                    if (norm) {
                                        // Update UI
                                        setStudents(prev => {
                                            const byId = new Map(prev.map(p => [p.student_id ?? `${p.first_name}|${p.email_address}`, p]));
                                            const key = norm.student_id ?? `${norm.first_name}|${norm.email_address}`;
                                            byId.set(key, norm);
                                            return Array.from(byId.values());
                                        });
                                        // Persist to localStorage fallback as well
                                        try {
                                            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
                                            const list = Array.isArray(local) ? local : [];
                                            const key = norm.student_id ?? `${norm.first_name}|${norm.email_address}`;
                                            const map = new Map(list.map(p => [p.student_id ?? `${p.first_name}|${p.email_address}`, p]));
                                            map.set(key, norm);
                                            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
                                        } catch(_) {}
                                    }
                                } catch(_) {
                                    // fallback to fetching
                                    await fetchStudents();
                                }
                                setShowAddModal(false);
                                setShowSuccess(true);
                                setTimeout(()=>setShowSuccess(false), 1400);
                                // reset
                                setForm({
                                    firstName: '', middleName: '', lastName: '', suffix: '', sex: '', email: '', phoneNumber: '', dateOfBirth: '', address: '', departmentName: '', courseName: '', status: '', yearLevel: ''
                                });
                            } catch(err){
                                // Fallback: save to localStorage so it appears in UI immediately
                                try {
                                    const local = JSON.parse(localStorage.getItem('students_local') || '[]');
                                    const nextLocal = Array.isArray(local) ? local : [];
                                    const tmp = {
                                        student_id: Date.now(),
                                        first_name: form.firstName,
                                        middle_name: form.middleName,
                                        last_name: form.lastName,
                                        suffix: form.suffix || null,
                                        sex: form.sex || null,
                                        email_address: form.email,
                                        phone_number: form.phoneNumber || null,
                                        date_of_birth: form.dateOfBirth || null,
                                        address: form.address || null,
                                        department_name: form.departmentName || null,
                                        course_name: form.courseName || null,
                                        status: (form.status || 'Active').toLowerCase(),
                                        year_level: form.yearLevel
                                    };
                                    nextLocal.push(tmp);
                                    localStorage.setItem('students_local', JSON.stringify(nextLocal));
                                    setStudents(prev => [...prev, tmp]);
                                    setShowAddModal(false);
                                    setShowSuccess(true);
                                    setTimeout(()=>setShowSuccess(false), 1400);
                                    setForm({
                                        firstName: '', middleName: '', lastName: '', suffix: '', sex: '', email: '', phoneNumber: '', dateOfBirth: '', address: '', departmentName: '', courseName: '', status: '', yearLevel: ''
                                    });
                                } catch(_) {
                                    alert(err.message || 'Failed to add student');
                                }
                            } finally {
                                setAddLoading(false);
                            }
                        }}>
                            {/* Row 1: Department, Status, Year Level */}
                            <div style={{display:'flex', gap:28, flexWrap:'wrap'}}>
                                <div style={{minWidth:220, flex:'1 1 220px'}}>
                                    <label style={{display:'block', marginBottom:8, color:'#3b3561', fontWeight:500}}>Department:</label>
                                    <select value={form.departmentName} onChange={(e)=>setForm({...form, departmentName:e.target.value})} style={{width:'100%', padding:'10px', border:`1px solid ${addErrors.departmentName ? '#EF4444':'#ccc'}`, borderRadius:6, fontSize:14, marginBottom:24}}>
                                        <option value=""></option>
                                        {departments.filter(d=>d!=='All Department').map(d=> <option key={d} value={d}>{d}</option>)}
                                    </select>
                                    {addErrors.departmentName && <span style={{color:'#EF4444', fontSize:12}}>{addErrors.departmentName}</span>}
                                </div>
                                <div style={{minWidth:160}}>
                                    <label style={{display:'block', marginBottom:8, color:'#3b3561', fontWeight:500}}>Status:</label>
                                    <select value={form.status} onChange={(e)=>setForm({...form, status:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:24}}>
                                        <option value=""></option>
                                        <option value="Active">Active</option>
                                        <option value="Archived">Archived</option>
                                    </select>
                                </div>
                                <div style={{minWidth:160}}>
                                    <label style={{display:'block', marginBottom:8, color:'#3b3561', fontWeight:500}}>Year Level:</label>
                                    <select value={form.yearLevel} onChange={(e)=>setForm({...form, yearLevel:e.target.value})} style={{width:'100%', padding:'10px', border:`1px solid ${addErrors.yearLevel ? '#EF4444':'#ccc'}`, borderRadius:6, fontSize:14, marginBottom:24}}>
                                        <option value=""></option>
                                        <option value="1st Year">1st Year</option>
                                        <option value="2nd Year">2nd Year</option>
                                        <option value="3rd Year">3rd Year</option>
                                        <option value="4th Year">4th Year</option>
                                    </select>
                                    {addErrors.yearLevel && <span style={{color:'#EF4444', fontSize:12}}>{addErrors.yearLevel}</span>}
                                </div>
                            </div>
                            {/* Row 2: Names */}
                            <div style={{display:'flex', gap:28, flexWrap:'wrap'}}>
                                <div style={{minWidth:180, flex:'1 1 180px'}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>First Name:</label>
                                    <input value={form.firstName} onChange={(e)=>setForm({...form, firstName:e.target.value})} style={{width:'100%', padding:'10px', border:`1px solid ${addErrors.firstName ? '#EF4444':'#ccc'}`, borderRadius:6, fontSize:14, marginBottom:20}}/>
                                    {addErrors.firstName && <span style={{color:'#EF4444', fontSize:12}}>{addErrors.firstName}</span>}
                                </div>
                                <div style={{minWidth:180, flex:'1 1 180px'}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Middle Name:</label>
                                    <input value={form.middleName} onChange={(e)=>setForm({...form, middleName:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}/>
                                </div>
                                <div style={{minWidth:180, flex:'1 1 180px'}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Last Name:</label>
                                    <input value={form.lastName} onChange={(e)=>setForm({...form, lastName:e.target.value})} style={{width:'100%', padding:'10px', border:`1px solid ${addErrors.lastName ? '#EF4444':'#ccc'}`, borderRadius:6, fontSize:14, marginBottom:20}}/>
                                    {addErrors.lastName && <span style={{color:'#EF4444', fontSize:12}}>{addErrors.lastName}</span>}
                                </div>
                                <div style={{minWidth:120}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Suffix:</label>
                                    <input value={form.suffix} onChange={(e)=>setForm({...form, suffix:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}/>
                                </div>
                            </div>
                            {/* Row 3: Sex, Email, Phone, DOB */}
                            <div style={{display:'flex', gap:28, flexWrap:'wrap'}}>
                                <div style={{minWidth:140}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Sex:</label>
                                    <select value={form.sex} onChange={(e)=>setForm({...form, sex:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}>
                                        <option value=""></option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                    </select>
                                </div>
                                <div style={{minWidth:220, flex:'1 1 220px'}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Email Address:</label>
                                    <input type="email" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} style={{width:'100%', padding:'10px', border:`1px solid ${addErrors.email ? '#EF4444':'#ccc'}`, borderRadius:6, fontSize:14, marginBottom:20}}/>
                                    {addErrors.email && <span style={{color:'#EF4444', fontSize:12}}>{addErrors.email}</span>}
                                </div>
                                <div style={{minWidth:200}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Phone Number:</label>
                                    <input type="tel" value={form.phoneNumber} onChange={(e)=>setForm({...form, phoneNumber:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}/>
                                </div>
                                <div style={{minWidth:200}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Date of Birth:</label>
                                    <input type="date" value={form.dateOfBirth} onChange={(e)=>setForm({...form, dateOfBirth:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}/>
                                </div>
                            </div>
                            {/* Row 4: Course, Address */}
                            <div style={{display:'flex', gap:28, flexWrap:'wrap'}}>
                                <div style={{minWidth:220}}>
                                    <label style={{display:'block', marginBottom:8, color:'#3b3561', fontWeight:500}}>Course:</label>
                                    <select value={form.courseName} onChange={(e)=>setForm({...form, courseName:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}>
                                        <option value=""></option>
                                        {courses.filter(c=>c!=='All Course').map(c=> <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div style={{flex:'1 1 300px'}}>
                                    <label style={{display:'block', marginBottom:6, color:'#3b3561', fontWeight:500}}>Address:</label>
                                    <input value={form.address} onChange={(e)=>setForm({...form, address:e.target.value})} style={{width:'100%', padding:'10px', border:'1px solid #ccc', borderRadius:6, fontSize:14, marginBottom:20}}/>
                                </div>
                            </div>
                            <div style={{display:'flex', justifyContent:'flex-end', gap:12, marginTop:8}}>
                                <button type="button" onClick={() => setShowAddModal(false)} style={{padding:'10px 16px', border:'1px solid #D1D5DB', background:'white', color:'#374151', borderRadius:8}}>Cancel</button>
                                <button type="submit" disabled={addLoading} style={{padding:'10px 16px', border:'none', background: addLoading ? '#9CA3AF' : '#b8a2f0', color:'#fff', borderRadius:8, cursor:addLoading?'not-allowed':'pointer'}}>{addLoading ? 'Submitting...' : 'Submit'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {showSuccess && (
                <div style={{position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:60, background:'rgba(0,0,0,0.15)'}}>
                    <div style={{background:'#fff', padding:'28px 40px', borderRadius:12, border:'1px solid #E5E7EB', boxShadow:'0 10px 30px rgba(0,0,0,0.2)', textAlign:'center'}}>
                        <div style={{fontSize:42, color:'#22c55e', lineHeight:1}}>✓</div>
                        <div style={{fontSize:20, fontWeight:600, marginTop:8, color:'#22c55e'}}>New Student Added</div>
                        <div className="muted" style={{marginTop:4}}>You will be directed to the list of students.</div>
                    </div>
                </div>
            )}
        </div>
    );
}



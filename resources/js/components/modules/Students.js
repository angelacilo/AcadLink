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
            const response = await fetch('/api/students', {
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to fetch students');
            
            const data = await response.json();
            setStudents(data);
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
            setCourses(['All Course', ...unique]);
        } catch (err) {
            console.error('Error fetching courses:', err);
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
        try {
            const response = await fetch(`/api/students/${id}/archive`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to archive student');
            
            // Refresh students list
            fetchStudents();
        } catch (err) {
            console.error('Error archiving student:', err);
            alert('Failed to archive student');
        }
    };

    const filtered = useMemo(() => {
        return students.filter(r =>
            (course === 'All Course' || r.course_name === course) &&
            (department === 'All Department' || r.department_name === department) &&
            (query.trim() === '' || 
             `${r.first_name} ${r.middle_name || ''} ${r.last_name}`.toLowerCase().includes(query.toLowerCase()) ||
             r.email_address.toLowerCase().includes(query.toLowerCase()))
        );
    }, [query, course, department, students]);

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
            {/* Header */}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center', marginBottom: '16px'}}>
                <div>
                    <div style={{fontSize:'32px',fontWeight:700,color:'#4C1D95',lineHeight:1}}>Student</div>
                    <div className="muted" style={{marginTop:4,color:'#6B7280'}}>Father Saturnino Urios University - Student Records</div>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    style={{
                        padding: '10px 20px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '500',
                        background: '#E9D5FF',
                        color: '#111827',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                    }}
                    onMouseEnter={(e) => {
                        e.target.style.background = '#DDD6FE';
                        e.target.style.borderColor = '#9CA3AF';
                    }}
                    onMouseLeave={(e) => {
                        e.target.style.background = '#E9D5FF';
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

            {/* Table */}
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
                    </tbody>
                </table>
            </div>

            <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,marginTop:12}}>
                <span className="muted">Showing {filtered.length} of {students.length} students</span>
            </div>

            {/* Add Student Modal (inline, simple) */}
            {showAddModal && (
                <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,0.35)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:50}}>
                    <div style={{background:'#fff', borderRadius:12, width:'min(1000px, 92vw)', padding:'24px 28px', boxShadow:'0 10px 30px rgba(0,0,0,0.2)', border:'1px solid #E5E7EB', position:'relative'}}>
                        <button onClick={() => setShowAddModal(false)} aria-label="Close" style={{position:'absolute', right:12, top:10, background:'transparent', border:0, fontSize:20, cursor:'pointer'}}>×</button>
                        <div style={{marginBottom:16}}>
                            <div style={{fontSize:24, fontWeight:700, color:'#3b3561'}}>Add New Student</div>
                            <div style={{color:'#6B7280'}}>Enter student details to add them to the system</div>
                        </div>
                        {/* Placeholder content area for future Add Student form */}
                        <div style={{padding:'16px', border:'1px dashed #D1D5DB', borderRadius:8, color:'#6B7280'}}>Add Student form goes here.</div>
                        <div style={{display:'flex', justifyContent:'flex-end', gap:12, marginTop:16}}>
                            <button onClick={() => setShowAddModal(false)} style={{padding:'10px 16px', border:'1px solid #D1D5DB', background:'white', color:'#374151', borderRadius:8}}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}



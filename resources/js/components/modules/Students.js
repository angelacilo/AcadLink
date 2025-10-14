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

    // Fetch data
    useEffect(() => {
        fetchStudents();
        fetchCourses();
        fetchDepartments();
        // Listen for settings updates (courses/departments)
        const handler = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.courses)) setCourses(['All Course', ...detail.courses.filter(c=>!c.archived).map(c=>c.name)]);
            if (Array.isArray(detail.departments)) setDepartments(['All Department', ...detail.departments.filter(d=>!d.archived).map(d=>d.name)]);
        };
        window.addEventListener('settings-updated', handler);
        // Prime from localStorage when available
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(savedCourses)) setCourses(['All Course', ...savedCourses.filter(c=>!c.archived).map(c=>c.name)]);
            if (Array.isArray(savedDepartments)) setDepartments(['All Department', ...savedDepartments.filter(d=>!d.archived).map(d=>d.name)]);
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
            setCourses(['All Course', ...data.map(c => c.course_name)]);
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
            setDepartments(['All Department', ...data.map(d => d.department_name)]);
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
        <div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                    <div style={{fontSize:'1.5rem',fontWeight:600}}>Student</div>
                    <div className="muted" style={{marginTop:4}}>Father Saturnino Urios University - Student Records</div>
                </div>
                <button className="btn" style={{width:160}}>+ Add Students</button>
            </div>

            <div style={{display:'flex',gap:'1rem',margin:'1rem 0'}}>
                <div className="card" style={{display:'flex',alignItems:'center',gap:8,padding:'.6rem 1rem',flex:1}}>
                    <input
                        style={{border:0,outline:0,width:'100%'}}
                        placeholder="Search by name or email"
                        value={query}
                        onChange={(e)=>setQuery(e.target.value)}
                    />
                </div>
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
                        value={department}
                        onChange={(e)=>setDepartment(e.target.value)}
                        style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                    >
                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
            </div>

            <div className="card" style={{padding:0}}>
                <table style={{width:'100%',borderCollapse:'collapse'}}>
                    <thead>
                        <tr style={{textAlign:'left',color:'#777'}}>
                            <th style={{padding:'12px 16px'}}>Student</th>
                            <th style={{padding:'12px 16px'}}>Department Name</th>
                            <th style={{padding:'12px 16px'}}>Course</th>
                            <th style={{padding:'12px 16px'}}>Year Level</th>
                            <th style={{padding:'12px 16px'}}>Status</th>
                            <th style={{padding:'12px 16px'}}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(row => (
                            <tr key={row.student_id} style={{borderTop:'1px solid #eee'}}>
                                <td style={{padding:'16px'}}>
                                    <div>
                                        <div style={{fontWeight: 600}}>{formatName(row)}</div>
                                        <div style={{fontSize: '14px', color: '#666'}}>{row.email_address}</div>
                                    </div>
                                </td>
                                <td style={{padding:'16px'}}>{row.department_name}</td>
                                <td style={{padding:'16px'}}>{row.course_name}</td>
                                <td style={{padding:'16px'}}>{row.year_level || 'N/A'}</td>
                                <td style={{padding:'16px'}}><StatusPill value={row.status}/></td>
                                <td style={{padding:'16px',display:'flex',gap:8}}>
                                    <button className="logout" style={{padding:'.35rem .8rem'}}>Edit</button>
                                    <button 
                                        className="logout" 
                                        style={{padding:'.35rem .8rem'}}
                                        onClick={() => handleArchive(row.student_id)}
                                    >
                                        Archive
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan="6" style={{padding:'24px',textAlign:'center',color:'#777'}}>No students found</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,marginTop:12}}>
                <span className="muted">Showing {filtered.length} of {students.length} students</span>
            </div>
        </div>
    );
}



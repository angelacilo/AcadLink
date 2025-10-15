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

    // Edit states
    const [editingCourse, setEditingCourse] = useState(null);
    const [editingDepartment, setEditingDepartment] = useState(null);
    const [editingAY, setEditingAY] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    // Added states for showing the Archive view
    const [showArchive, setShowArchive] = useState(false);
    const [currentArchiveType, setCurrentArchiveType] = useState('department');

    const filteredCourses = useMemo(() => courses.filter(c => !c.archived && (search === '' || c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()))), [courses, search]);
    const filteredDepartments = useMemo(() => departments.filter(d => !d.archived && (search === '' || d.name.toLowerCase().includes(search.toLowerCase()) || d.code.toLowerCase().includes(search.toLowerCase()))), [departments, search]);
    const filteredAY = useMemo(() => academicYears.filter(a => !a.archived && (search === '' || a.label.toLowerCase().includes(search.toLowerCase()))), [academicYears, search]);

    // Sync helpers: persist to localStorage and notify other modules (added academicYears)
    function syncAndNotify(nextCourses, nextDepartments, nextAcademicYears) {
        try {
            localStorage.setItem('settings_courses', JSON.stringify(nextCourses));
            localStorage.setItem('settings_departments', JSON.stringify(nextDepartments));
            localStorage.setItem('settings_academicYears', JSON.stringify(nextAcademicYears));
            window.dispatchEvent(new CustomEvent('settings-updated', { detail: { courses: nextCourses, departments: nextDepartments, academicYears: nextAcademicYears } }));
        } catch (_) {}
    }

    // Load initial data from localStorage (added academicYears)
    useEffect(() => {
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            const savedAcademicYears = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
            if (Array.isArray(savedCourses)) {
                // One-time migration: replace legacy 'CS 101' seed with BSIT + full name
                const migrated = savedCourses.map(c => {
                    if (c.code === 'CS 101') {
                        return { ...c, code: 'BSIT', name: CODE_NAME_MAP['BSIT'] };
                    }
                    // normalize by mapping if name empty and code known
                    if ((!c.name || String(c.name).trim() === '') && CODE_NAME_MAP[c.code]) {
                        return { ...c, name: CODE_NAME_MAP[c.code] };
                    }
                    return c;
                });
                setCourses(migrated);
                // persist migration
                try { localStorage.setItem('settings_courses', JSON.stringify(migrated)); } catch (_) {}
            }
            if (Array.isArray(savedDepartments)) setDepartments(savedDepartments);
            if (Array.isArray(savedAcademicYears)) setAcademicYears(savedAcademicYears);
        } catch (_) {}
    }, []);

    // Also fetch canonical departments from backend and merge into settings list
    useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/departments', { headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') } });
                if (!res.ok) return;
                const data = await res.json();
                const apiDepartments = (Array.isArray(data) ? data : []).map(d => ({
                    id: d.department_id,
                    code: d.code || '',
                    name: d.department_name,
                    head: d.department_head || '',
                    archived: !!d.archived_at,
                }));
                // Merge by name to avoid duplicates if local has same items
                setDepartments(prev => {
                    const byName = new Map(prev.map(x => [x.name, x]));
                    for (const d of apiDepartments) {
                        if (!byName.has(d.name)) byName.set(d.name, d);
                    }
                    const merged = Array.from(byName.values());
                    // Persist ONLY departments to avoid clobbering courses loaded from localStorage
                    try {
                        localStorage.setItem('settings_departments', JSON.stringify(merged));
                        window.dispatchEvent(new CustomEvent('settings-updated', { detail: { departments: merged } }));
                    } catch (_) {}
                    return merged;
                });
            } catch (_) {}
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
            try { fetch(`/api/departments/${id}/archive`, { method: 'POST', headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') } }); } catch(_) {}
        } else if (type === 'ay') {
            nextAcademicYears = academicYears.map(i => i.id === id ? { ...i, archived: true } : i);
            setAcademicYears(nextAcademicYears);
        }
        syncAndNotify(nextCourses, nextDepartments, nextAcademicYears);
        setToastMsg('Item archived.');
        setTimeout(() => setToastMsg(''), 1400);
    }

    function addCourse(payload) {
        const nextCourses = [...courses, { id: Date.now(), archived: false, ...payload }];
        setCourses(nextCourses);
        syncAndNotify(nextCourses, departments, academicYears);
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
        const nextDepartments = [...departments, created];
        setDepartments(nextDepartments);
        syncAndNotify(courses, nextDepartments, academicYears);
        setShowDepartmentModal(false);
        setToastMsg('New department is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    function addAY(payload) {
        const nextAcademicYears = [...academicYears, { id: Date.now(), archived: false, status: 'Inactive', ...payload }];
        setAcademicYears(nextAcademicYears);
        syncAndNotify(courses, departments, nextAcademicYears);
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

    function updateCourse(payload) {
        setIsLoading(true);
        setTimeout(() => {
            const nextCourses = courses.map(c => c.id === editingCourse.id ? { ...c, ...payload } : c);
            setCourses(nextCourses);
            syncAndNotify(nextCourses, departments, academicYears);
            setEditingCourse(null);
            setShowCourseModal(false);
            setIsLoading(false);
            setToastMsg('Course is updated.');
            setTimeout(() => setToastMsg(''), 3000);
        }, 1000);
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
                    body: JSON.stringify({
                        department_name: payload.name,
                        department_head: payload.head
                    })
                });
            }
        } catch (_) {}
        const nextDepartments = departments.map(d => d.id === editingDepartment.id ? { ...d, ...payload } : d);
        setDepartments(nextDepartments);
        syncAndNotify(courses, nextDepartments, academicYears);
        setEditingDepartment(null);
        setShowDepartmentModal(false);
        setIsLoading(false);
        setToastMsg('Department is updated.');
        setTimeout(() => setToastMsg(''), 3000);
    }

    function updateAY(payload) {
        setIsLoading(true);
        setTimeout(() => {
            const nextAcademicYears = academicYears.map(a => a.id === editingAY.id ? { ...a, ...payload } : a);
            setAcademicYears(nextAcademicYears);
            syncAndNotify(courses, departments, nextAcademicYears);
            setEditingAY(null);
            setShowAYModal(false);
            setIsLoading(false);
            setToastMsg('Academic year is updated.');
            setTimeout(() => setToastMsg(''), 3000);
        }, 1000);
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
            try { fetch(`/api/departments/${id}/restore`, { method: 'POST', headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') } }); } catch(_) {}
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
                                            <td style={{padding:'18px 20px'}}>{row.code}</td>
                                            <td style={{padding:'18px 20px'}}>{row.name}</td>
                                            <td style={{padding:'18px 20px'}}>{row.department}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button className="logout" style={{padding:'.35rem .8rem',marginRight:8}} onClick={()=>editCourse(row)}>Edit</button>
                                                <button className="logout" style={{padding:'.35rem .8rem'}} onClick={()=>archiveItem('course', row.id)}>Archive</button>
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
                                            <td style={{padding:'18px 20px'}}>{row.code}</td>
                                            <td style={{padding:'18px 20px'}}>{row.name}</td>
                                            <td style={{padding:'18px 20px'}}>{row.head}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button className="logout" style={{padding:'.35rem .8rem',marginRight:8}} onClick={()=>editDepartment(row)}>Edit</button>
                                                <button className="logout" style={{padding:'.35rem .8rem'}} onClick={()=>archiveItem('department', row.id)}>Archive</button>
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
                                            <td style={{padding:'18px 20px'}}>{row.label}</td>
                                            <td style={{padding:'18px 20px'}}>{row.start}</td>
                                            <td style={{padding:'18px 20px'}}>{row.end}</td>
                                            <td style={{padding:'18px 20px',color:'#22c55e'}}>{row.status === 'Active' ? 'Active' : 'Activate'}</td>
                                            <td style={{padding:'18px 20px'}}>
                                                <button className="logout" style={{padding:'.35rem .8rem',marginRight:8}} onClick={()=>editAY(row)}>Edit</button>
                                                <button className="logout" style={{padding:'.35rem .8rem'}} onClick={()=>archiveItem('ay', row.id)}>Archive</button>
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
                    {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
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
                <input 
                    value={semester} 
                    onChange={e=>setSemester(e.target.value)} 
                    placeholder="e.g., First Semester" 
                    required
                    style={{width:'100%',padding:12,border:'1px solid #e6e6f2',borderRadius:8,boxSizing:'border-box'}} 
                />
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
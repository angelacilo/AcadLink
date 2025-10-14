import React, { useMemo, useState, useEffect } from 'react';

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
    const [activeTab, setActiveTab] = useState('course');
    const [search, setSearch] = useState('');

    const [courses, setCourses] = useState([
        { id: 1, code: 'CS 101', name: 'Introduction to Computer Science', department: 'Computer Studies Program', credits: 3, archived: false },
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

    const filteredCourses = useMemo(() => courses.filter(c => !c.archived && (search === '' || c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()))), [courses, search]);
    const filteredDepartments = useMemo(() => departments.filter(d => !d.archived && (search === '' || d.name.toLowerCase().includes(search.toLowerCase()) || d.code.toLowerCase().includes(search.toLowerCase()))), [departments, search]);
    const filteredAY = useMemo(() => academicYears.filter(a => !a.archived && (search === '' || a.label.toLowerCase().includes(search.toLowerCase()))), [academicYears, search]);

    // Sync helpers: persist to localStorage and notify other modules
    function syncAndNotify(nextCourses, nextDepartments) {
        try {
            localStorage.setItem('settings_courses', JSON.stringify(nextCourses));
            localStorage.setItem('settings_departments', JSON.stringify(nextDepartments));
            window.dispatchEvent(new CustomEvent('settings-updated', { detail: { courses: nextCourses, departments: nextDepartments } }));
        } catch (_) {}
    }

    // Load initial data from localStorage (if exists)
    useEffect(() => {
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(savedCourses)) setCourses(savedCourses);
            if (Array.isArray(savedDepartments)) setDepartments(savedDepartments);
        } catch (_) {}
    }, []);

    function archiveItem(type, id) {
        if (type === 'course') setCourses(prev => prev.map(i => i.id === id ? { ...i, archived: true } : i));
        if (type === 'department') setDepartments(prev => prev.map(i => i.id === id ? { ...i, archived: true } : i));
        if (type === 'ay') setAcademicYears(prev => prev.map(i => i.id === id ? { ...i, archived: true } : i));
        setToastMsg('Item archived.');
        setTimeout(() => setToastMsg(''), 1400);
        // Persist after state settles
        setTimeout(() => syncAndNotify(courses, departments), 0);
    }

    function addCourse(payload) {
        setCourses(prev => {
            const next = [...prev, { id: Date.now(), archived: false, ...payload }];
            syncAndNotify(next, departments);
            return next;
        });
        setShowCourseModal(false);
        setToastMsg('New course is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }
    function addDepartment(payload) {
        setDepartments(prev => {
            const next = [...prev, { id: Date.now(), archived: false, ...payload }];
            syncAndNotify(courses, next);
            return next;
        });
        setShowDepartmentModal(false);
        setToastMsg('New department is added.');
        setTimeout(() => setToastMsg(''), 3000);
    }
    function addAY(payload) {
        setAcademicYears(prev => [...prev, { id: Date.now(), archived: false, status: 'Inactive', ...payload }]);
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
            setCourses(prev => {
                const next = prev.map(c => c.id === editingCourse.id ? { ...c, ...payload } : c);
                syncAndNotify(next, departments);
                return next;
            });
            setEditingCourse(null);
            setShowCourseModal(false);
            setIsLoading(false);
            setToastMsg('Course is updated.');
            setTimeout(() => setToastMsg(''), 3000);
        }, 1000);
    }

    function updateDepartment(payload) {
        setIsLoading(true);
        setTimeout(() => {
            setDepartments(prev => {
                const next = prev.map(d => d.id === editingDepartment.id ? { ...d, ...payload } : d);
                syncAndNotify(courses, next);
                return next;
            });
            setEditingDepartment(null);
            setShowDepartmentModal(false);
            setIsLoading(false);
            setToastMsg('Department is updated.');
            setTimeout(() => setToastMsg(''), 3000);
        }, 1000);
    }

    function updateAY(payload) {
        setIsLoading(true);
        setTimeout(() => {
            setAcademicYears(prev => prev.map(a => a.id === editingAY.id ? { ...a, ...payload } : a));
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

    return (
        <div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:'1.5rem',fontWeight:600}}>Settings</div>
            </div>

            <div style={{display:'flex',gap:'1rem',margin:'1rem 0'}}>
                <div className="card" style={{display:'flex',alignItems:'center',gap:8,padding:'.6rem 1rem',flex:1}}>
                    <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" style={{border:0,outline:0,width:'100%'}} />
                </div>
                <button className="logout" onClick={()=>onNavigateToArchive && onNavigateToArchive(activeTab)} style={{padding:'.6rem 1rem',borderRadius:10}}>Archived</button>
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




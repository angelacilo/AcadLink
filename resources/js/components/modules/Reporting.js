import React, { useMemo, useState } from 'react';

const studentRows = [
    
];

const facultyRows = [
   
];

export default function Reporting() {
    const [activeTab, setActiveTab] = useState('students');
    const [course, setCourse] = useState('All Courses');
    const [department, setDepartment] = useState('All Departments');

    const courses = useMemo(() => ['All Courses','BSIT','BSCS','BSA','BSN'], []);
    const departments = useMemo(() => ['All Departments','Teacher Education Program','Computer Studies Program','Arts & Science Program'], []);

    // Prevent any overlap: make sure faculty list never includes student names
    const studentNameSet = useMemo(() => new Set(studentRows.map(s => s.name)), []);

    const StatusPill = ({ value }) => {
        const color = value === 'Active' ? '#22c55e' : '#f59e0b';
        return <span style={{ color, fontWeight: 600 }}>{value}</span>;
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
                    <div className="card" style={{padding:0}}>
                        <select
                            value={course}
                            onChange={(e)=>setCourse(e.target.value)}
                            style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                        >
                            {courses.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                )}
                {activeTab==='faculty' && (
                    <div className="card" style={{padding:0}}>
                        <select
                            value={department}
                            onChange={(e)=>setDepartment(e.target.value)}
                            style={{border:0,outline:0,background:'transparent',padding:'.7rem 1rem'}}
                        >
                            {departments.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                )}
                <button className="btn" style={{width:160,display:'flex',justifyContent:'center',gap:8,alignItems:'center'}}>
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
                                <th style={{padding:'14px 20px',width:'16%'}}>Year</th>
                                <th style={{padding:'14px 20px',width:'14%'}}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {studentRows.map(row => (
                                <tr key={row.id} style={{borderTop:'1px solid #e6e6ef'}}>
                                    <td style={{padding:'18px 20px'}}>{row.id}</td>
                                    <td style={{padding:'18px 20px'}}>{row.name}</td>
                                    <td style={{padding:'18px 20px'}}>{row.course}</td>
                                    <td style={{padding:'18px 20px'}}>{row.year}</td>
                                    <td style={{padding:'18px 20px'}}><StatusPill value={row.status}/></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,padding:'12px 16px'}}>
                        <span style={{cursor:'pointer'}}>{'‹'}</span>
                        <span className="muted">1/10</span>
                        <span style={{cursor:'pointer'}}>{'›'}</span>
                    </div>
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
                            {facultyRows
                                .filter(r => !studentNameSet.has(r.name))
                                .filter(r => department==='All Departments' || r.department===department)
                                .map(row => (
                                <tr key={row.id} style={{borderTop:'1px solid #e6e6ef'}}>
                                    <td style={{padding:'18px 20px'}}>{row.facultyId}</td>
                                    <td style={{padding:'18px 20px'}}>{row.name}</td>
                                    <td style={{padding:'18px 20px'}}>{row.department}</td>
                                    <td style={{padding:'18px 20px'}}><StatusPill value={row.status}/></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,padding:'12px 16px'}}>
                        <span style={{cursor:'pointer'}}>{'‹'}</span>
                        <span className="muted">1/10</span>
                        <span style={{cursor:'pointer'}}>{'›'}</span>
                    </div>
                </div>
            )}

            <div style={{display:'flex',justifyContent:'flex-end',alignItems:'center',gap:16,marginTop:12}}>
                <span className="muted">1/10</span>
            </div>
        </div>
    );
}



import React from 'react';

export default function DashboardHome({ totals }) {
    return (
        <div>
            <h2 style={{marginTop:0}}>Welcome Back, Admin</h2>
            <div className="cards">
                <div className="card">
                    <div className="muted">Total Students</div>
                    <div style={{fontSize:'2rem',fontWeight:600}}>{totals?.students ?? '—'}</div>
                </div>
                <div className="card">
                    <div className="muted">Total Faculty</div>
                    <div style={{fontSize:'2rem',fontWeight:600}}>{totals?.faculty ?? '—'}</div>
                </div>
                <div className="card">
                    <div className="muted">Department</div>
                    <div style={{fontSize:'2rem',fontWeight:600}}>{totals?.departments ?? '—'}</div>
                </div>
                <div className="card">
                    <div className="muted">Courses</div>
                    <div style={{fontSize:'2rem',fontWeight:600}}>{totals?.courses ?? '—'}</div>
                </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1rem'}}>
                <div className="card">
                    <div className="muted">NUMBER OF STUDENTS PER COURSE</div>
                    <div style={{height:300,display:'flex',alignItems:'center',justifyContent:'center',color:'#999'}}>
                        Chart placeholder
                    </div>
                </div>
                <div className="card">
                    <div className="muted">NUMBER OF FACULTY PER DEPARTMENT</div>
                    <div style={{height:300,display:'flex',alignItems:'center',justifyContent:'center',color:'#999'}}>
                        Chart placeholder
                    </div>
                </div>
            </div>
        </div>
    );
}



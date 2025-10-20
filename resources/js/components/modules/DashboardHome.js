import React, { useEffect, useMemo, useState } from 'react';

export default function DashboardHome({ totals }) {
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const [studentsByCourse, setStudentsByCourse] = useState([]); // [{name,count}]
    const [facultyByDept, setFacultyByDept] = useState([]); // [{name,count}]

    useEffect(() => {
        (async () => {
            // Students per course
            let list = [];
            try {
                const res = await fetch('/api/students', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) } });
                if (res.ok) {
                    const data = await res.json().catch(()=>[]);
                    list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
                }
            } catch(_) {}
            if (!list.length) {
                try { const ls = JSON.parse(localStorage.getItem('students_local') || '[]'); if (Array.isArray(ls)) list = ls; } catch(_) {}
            }
            const map = new Map();
            for (const s of (Array.isArray(list)? list: [])) {
                const name = (s.course_name || s.course || (s.course && s.course.name) || '').toString().trim();
                if (!name) continue; map.set(name, (map.get(name)||0)+1);
            }
            setStudentsByCourse(Array.from(map.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,5));

            // Faculty per department
            let fList = [];
            try {
                const res = await fetch('/api/faculty', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) } });
                if (res.ok) { fList = await res.json().catch(()=>[]); if (!Array.isArray(fList)) fList = []; }
            } catch(_) {}
            const fmap = new Map();
            for (const f of (Array.isArray(fList)? fList: [])) {
                const d = (f.department_name || f.department || '').toString().trim();
                if (!d) continue; fmap.set(d, (fmap.get(d)||0)+1);
            }
            setFacultyByDept(Array.from(fmap.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,6));
        })();
    }, []);

    const barMax = useMemo(() => studentsByCourse.reduce((m, r) => Math.max(m, r.count||0), 0) || 1, [studentsByCourse]);
    const donutTotal = useMemo(() => facultyByDept.reduce((s, r) => s + (r.count||0), 0) || 1, [facultyByDept]);
    const donutColors = ['#6f3ef4','#8a5cf7','#a77cf9','#c49cfb','#e2bcfd','#4b2dbd'];

    return (
        <div style={{ background:'#fff' }}>
            <div style={{marginTop:0, fontSize:'1.6rem', fontWeight:700, color:'#1E1E1E'}}>Welcome Back, Admin</div>
            <div className="muted" style={{marginTop:4, marginBottom:16}}>Here’s what’s happening in your academic institution today</div>

            {/* Stats */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'16px', marginBottom:16}}>
                {[{label:'Total Students', value: totals?.students ?? '—'}, {label:'Total Faculty', value: totals?.faculty ?? '—'}, {label:'Department', value: totals?.departments ?? '—'}, {label:'Courses', value: totals?.courses ?? '—'}].map((c, idx) => (
                    <div key={c.label} className="card" style={{ padding:'18px 20px', borderRadius:12, background: `linear-gradient(135deg, ${['#bfa7ff','#b399ff','#9b7bff','#7a58f5'][idx%4]} 0%, ${['#cdb7fb','#a682ff','#7d65ff','#4b2dbd'][idx%4]} 100%)`, color:'#fff' }}>
                        <div style={{ opacity:.85 }}>{c.label}</div>
                        <div style={{fontSize:'2.2rem', fontWeight:700, lineHeight:1.1}}>{c.value}</div>
                    </div>
                ))}
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'16px'}}>
                {/* Students per course (horizontal bar) */}
                <div className="card" style={{padding:16, border:'1px solid #d5d0ea', borderRadius:12, background:'#fff'}}>
                    <div style={{color:'#6b5ca5', fontWeight:700, marginBottom:12}}>NUMBER OF STUDENTS PER COURSE</div>
                    <div style={{display:'grid', gap:10}}>
                        {studentsByCourse.map((r, i) => (
                            <div key={r.name+i}>
                                <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:'#555', marginBottom:4}}>
                                    <span>{r.name}</span>
                                    <span>{r.count}</span>
                                </div>
                                <div style={{height:16, background:'#eee7ff', borderRadius:8, overflow:'hidden'}}>
                                    <div style={{width: `${Math.max(6, (r.count/barMax)*100)}%`, height:'100%', background: '#4b2dbd'}} />
                                </div>
                            </div>
                        ))}
                        {!studentsByCourse.length && (
                            <div style={{height:300,display:'flex',alignItems:'center',justifyContent:'center',color:'#999'}}>No data</div>
                        )}
                    </div>
                </div>

                {/* Faculty per department (donut) */}
                <div className="card" style={{padding:16, border:'1px solid #d5d0ea', borderRadius:12, background:'#fff'}}>
                    <div style={{color:'#6b5ca5', fontWeight:700, marginBottom:12}}>NUMBER OF FACULTY PER DEPARTMENT</div>
                    <div style={{display:'grid', gridTemplateColumns:'280px 1fr', alignItems:'center', gap:12}}>
                        <svg width="260" height="260" viewBox="0 0 200 200">
                            <g transform="translate(100,100)">
                                {(() => {
                                    let acc = 0;
                                    const rOuter = 90; const rInner = 55;
                                    return facultyByDept.map((r, idx) => {
                                        const frac = (r.count||0) / donutTotal;
                                        const from = acc;
                                        const to = acc + frac * Math.PI * 2;
                                        acc = to;
                                        const large = (to - from) > Math.PI ? 1 : 0;
                                        const x1 = Math.cos(from) * rOuter, y1 = Math.sin(from) * rOuter;
                                        const x2 = Math.cos(to) * rOuter, y2 = Math.sin(to) * rOuter;
                                        const path = `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${large} 1 ${x2} ${y2} L ${Math.cos(to)*rInner} ${Math.sin(to)*rInner} A ${rInner} ${rInner} 0 ${large} 0 ${Math.cos(from)*rInner} ${Math.sin(from)*rInner} Z`;
                                        return <path key={`s${idx}`} d={path} fill={donutColors[idx%donutColors.length]} />;
                                    });
                                })()}
                                {/* When no data, show ring */}
                                {(!facultyByDept.length) && (<circle r="70" cx="0" cy="0" fill="none" stroke="#eee7ff" strokeWidth="34" />)}
                            </g>
                        </svg>
                        <div>
                            {facultyByDept.map((r, idx) => (
                                <div key={r.name+idx} style={{display:'flex', alignItems:'center', gap:8, marginBottom:8}}>
                                    <span style={{width:12, height:12, background:donutColors[idx%donutColors.length], borderRadius:2, display:'inline-block'}} />
                                    <span style={{fontSize:13}}>{r.name}</span>
                                    <span style={{marginLeft:'auto', fontWeight:600}}>{r.count}</span>
                                </div>
                            ))}
                            {!facultyByDept.length && <div style={{color:'#999'}}>No data</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}



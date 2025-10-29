import React, { useEffect, useMemo, useRef, useState } from 'react';

export default function DashboardHome({ totals }) {
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const [studentsByCourse, setStudentsByCourse] = useState([]); // [{name,count}]
    const [facultyByDept, setFacultyByDept] = useState([]); // [{name,count}]
    const [totalsLocal, setTotalsLocal] = useState(() => {
        const dedupCount = (arr, pick, archivedKeyA='archived', archivedKeyB='archived_at') => {
            const set = new Map();
            for (const x of (Array.isArray(arr) ? arr : [])) {
                if (x && !(x[archivedKeyA] || x[archivedKeyB])) {
                    const name = pick(x);
                    if (name) set.set(String(name).trim().toLowerCase(), true);
                }
            }
            return set.size;
        };
        const get = (key) => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
        const studentsLS = get('students_local');
        const departmentsLS = get('settings_departments');
        const coursesLS = get('settings_courses');
        const activeStudents = studentsLS.filter(r => String(r?.status||'active').toLowerCase() !== 'archived').length;
        const deptCount = dedupCount(departmentsLS, d => d.name || d.department_name || d.code || '');
        const courseCount = dedupCount(coursesLS, c => c.name || c.course_name || c.code || '');
        return {
            students: activeStudents || (totals?.students ?? 0),
            faculty: totals?.faculty ?? 0,
            departments: deptCount || (totals?.departments ?? 0),
            courses: courseCount || (totals?.courses ?? 0)
        };
    });
    const mounted = useRef(true);
    const intervalRef = useRef(null);
    const abortRef = useRef(null);

    const safeJson = async (res) => { try { return await res.json(); } catch(_) { return []; } };
    const asArray = (raw) => (
        Array.isArray(raw) ? raw : (
            Array.isArray(raw?.data) ? raw.data : (
                Array.isArray(raw?.items) ? raw.items : (
                    Array.isArray(raw?.records) ? raw.records : (
                        Array.isArray(raw?.result) ? raw.result : (
                            Array.isArray(raw?.students) ? raw.students : (
                                Array.isArray(raw?.faculty) ? raw.faculty : (
                                    Array.isArray(raw?.courses) ? raw.courses : (
                                        Array.isArray(raw?.departments) ? raw.departments : []
                                    )
                                )
                            )
                        )
                    )
                )
            )
        )
    );
    const isActive = (status) => String(status || 'active').toLowerCase() !== 'archived';

    const refreshStudents = async (signal) => {
        let list = [];
        try {
            const res = await fetch('/api/students', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) }, signal });
            if (res.ok) {
                const data = await safeJson(res);
                list = asArray(data);
            }
        } catch(_) {}
        if (!list.length) {
            try { const ls = JSON.parse(localStorage.getItem('students_local') || '[]'); if (Array.isArray(ls)) list = ls; } catch(_) {}
        }
        const map = new Map();
        for (const s of (Array.isArray(list) ? list : [])) {
            if (!isActive(s?.status)) continue;
            const name = (s.course_name || s.course || (s.course && s.course.name) || '').toString().trim();
            if (!name) continue; map.set(name, (map.get(name)||0)+1);
        }
        const activeCount = (Array.isArray(list) ? list : []).filter(r => isActive(r?.status)).length;
        if (mounted.current) {
            setStudentsByCourse(Array.from(map.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,5));
            setTotalsLocal(prev => ({ ...prev, students: activeCount }));
        }
    };

    const refreshFaculty = async (signal) => {
        let fList = [];
        try {
            const res = await fetch('/api/faculty', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) }, signal });
            if (res.ok) {
                const data = await safeJson(res);
                fList = asArray(data);
            }
        } catch(_) {}
        // Merge with local cached faculty so refreshes retain newly added rows
        try {
            const saved = JSON.parse(localStorage.getItem('faculty_local') || '[]');
            if (Array.isArray(saved) && saved.length) {
                const keyFn = (r) => (r && (r.faculty_id != null ? `id:${r.faculty_id}` : (r.email_address ? `email:${String(r.email_address).toLowerCase()}` : `name:${(r.first_name||'')}${(r.last_name||'')}`)));
                const map = new Map((Array.isArray(fList)? fList: []).map(r => [keyFn(r), r]));
                for (const r of saved) map.set(keyFn(r), r);
                fList = Array.from(map.values());
            }
        } catch(_) {}
        // Allowed departments from Settings
        let allowed = null;
        try {
            const saved = JSON.parse(localStorage.getItem('settings_departments') || '[]');
            if (Array.isArray(saved) && saved.length) {
                allowed = new Set(saved.filter(x => !(x.archived || x.archived_at)).map(x => String((x.name || x.department_name || '').trim().toLowerCase())).filter(Boolean));
            }
        } catch(_) {}
        const act = (Array.isArray(fList)? fList: []).filter(r => isActive(r?.status));
        const fmap = new Map();
        for (const f of act) {
            const dRaw = (f.department_name || f.department || '').toString().trim();
            if (!dRaw) continue;
            const key = dRaw.toLowerCase();
            if (allowed && allowed.size && !allowed.has(key)) continue;
            fmap.set(dRaw, (fmap.get(dRaw)||0)+1);
        }
        if (mounted.current) {
            setFacultyByDept(Array.from(fmap.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,6));
            setTotalsLocal(prev => ({ ...prev, faculty: act.filter(f => {
                const dRaw = (f.department_name || f.department || '').toString().trim().toLowerCase();
                return !allowed || !allowed.size || allowed.has(dRaw);
            }).length }));
        }
    };

    const refreshDepartments = async (signal) => {
        let dList = [];
        // Prefer local settings first to match Settings UI exactly
        try { const saved = JSON.parse(localStorage.getItem('settings_departments') || '[]'); if (Array.isArray(saved)) dList = saved; } catch(_) {}
        // Fallback to API only if local is empty
        if (!Array.isArray(dList) || dList.length === 0) {
            try {
                const res = await fetch('/api/departments', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) }, signal });
                if (res.ok) {
                    const data = await safeJson(res);
                    dList = asArray(data);
                }
            } catch(_) {}
        }
        // Count unique non-archived by name
        const uniq = new Map();
        for (const d of (Array.isArray(dList) ? dList : [])) {
            if (d && !(d.archived || d.archived_at)) {
                const name = (d.name || d.department_name || d.code || '').toString().trim();
                if (name) uniq.set(name.toLowerCase(), true);
            }
        }
        if (mounted.current) setTotalsLocal(prev => ({ ...prev, departments: uniq.size }));
    };

    const refreshCourses = async (signal) => {
        let cList = [];
        // Prefer local settings first to match Settings UI exactly
        try { const saved = JSON.parse(localStorage.getItem('settings_courses') || '[]'); if (Array.isArray(saved)) cList = saved; } catch(_) {}
        // Fallback to API only if local is empty
        if (!Array.isArray(cList) || cList.length === 0) {
            try {
                const res = await fetch('/api/courses', { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) }, signal });
                if (res.ok) {
                    const data = await safeJson(res);
                    cList = asArray(data);
                }
            } catch(_) {}
        }
        // Count unique non-archived by name
        const uniq = new Map();
        for (const c of (Array.isArray(cList) ? cList : [])) {
            if (c && !(c.archived || c.archived_at)) {
                const name = (c.name || c.course_name || c.code || '').toString().trim();
                if (name) uniq.set(name.toLowerCase(), true);
            }
        }
        if (mounted.current) setTotalsLocal(prev => ({ ...prev, courses: uniq.size }));
    };

    const refreshAll = (signal) => {
        refreshStudents(signal);
        refreshFaculty(signal);
        refreshDepartments(signal);
        refreshCourses(signal);
    };

    useEffect(() => {
        mounted.current = true;
        abortRef.current = new AbortController();
        refreshAll(abortRef.current.signal);

        const onFocus = () => { abortRef.current = new AbortController(); refreshAll(abortRef.current.signal); };
        const onVisible = () => { if (document.visibilityState === 'visible') { abortRef.current = new AbortController(); refreshAll(abortRef.current.signal); } };
        const onSettings = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.departments)) {
                const count = detail.departments.filter(x => !(x.archived || x.archived_at)).length;
                setTotalsLocal(prev => ({ ...prev, departments: count }));
                abortRef.current = new AbortController();
                refreshFaculty(abortRef.current.signal);
            }
            if (Array.isArray(detail.courses)) {
                const count = detail.courses.filter(x => !(x.archived || x.archived_at)).length;
                setTotalsLocal(prev => ({ ...prev, courses: count }));
            }
        };
        const onStorage = (ev) => {
            if (!ev) return;
            try {
                if (ev.key === 'settings_courses') {
                    const v = JSON.parse(ev.newValue || '[]');
                    if (Array.isArray(v)) setTotalsLocal(p => ({ ...p, courses: v.filter(x => !(x.archived || x.archived_at)).length }));
                } else if (ev.key === 'settings_departments') {
                    const v = JSON.parse(ev.newValue || '[]');
                    if (Array.isArray(v)) setTotalsLocal(p => ({ ...p, departments: v.filter(x => !(x.archived || x.archived_at)).length }));
                    abortRef.current = new AbortController();
                    refreshFaculty(abortRef.current.signal);
                } else if (ev.key === 'faculty_local') {
                    abortRef.current = new AbortController();
                    refreshFaculty(abortRef.current.signal);
                } else if (ev.key === 'students_local') {
                    const v = JSON.parse(ev.newValue || '[]');
                    if (Array.isArray(v)) {
                        const act = v.filter(r => isActive(r?.status));
                        const map = new Map();
                        for (const s of act) {
                            const name = (s.course_name || s.course || (s.course && s.course.name) || '').toString().trim();
                            if (!name) continue; map.set(name, (map.get(name)||0)+1);
                        }
                        setStudentsByCourse(Array.from(map.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,5));
                        setTotalsLocal(prev => ({ ...prev, students: act.length }));
                    }
                }
            } catch(_) {}
        };
        const onFaculty = () => { abortRef.current = new AbortController(); refreshFaculty(abortRef.current.signal); };

        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('settings-updated', onSettings);
        window.addEventListener('faculty-updated', onFaculty);
        window.addEventListener('storage', onStorage);

        intervalRef.current = setInterval(() => {
            abortRef.current = new AbortController();
            refreshAll(abortRef.current.signal);
        }, 15000);

        return () => {
            mounted.current = false;
            try { if (intervalRef.current) clearInterval(intervalRef.current); } catch(_) {}
            try { if (abortRef.current) abortRef.current.abort(); } catch(_) {}
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('settings-updated', onSettings);
            window.removeEventListener('faculty-updated', onFaculty);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    // use authoritative totals (from totalsLocal) as denominators so percentages represent share of all data
    const totalStudents = Math.max(1, Number(totalsLocal?.students ?? totals?.students ?? 0));
    const donutTotal = Math.max(1, Number(totalsLocal?.faculty ?? totals?.faculty ?? 0));
    const donutColors = ['#6f3ef4','#8a5cf7','#a77cf9','#c49cfb','#e2bcfd','#4b2dbd'];

    // Helper: compute integer percentages that sum to exactly 100 by distributing remainder
    const computeIntegerPercentages = (items, total) => {
        try {
            if (!Array.isArray(items) || items.length === 0) return [];
            const tot = Math.max(1, Number(total) || 0);
            const exact = items.map(it => ((it?.count || 0) / tot) * 100);
            const floored = exact.map(v => Math.floor(v));
            let sum = floored.reduce((s, n) => s + n, 0);
            let remainder = 100 - sum;
            if (remainder > 0) {
                // sort by largest fractional part
                const fracs = exact.map((v, i) => ({ frac: v - Math.floor(v), i }));
                fracs.sort((a, b) => b.frac - a.frac);
                for (let k = 0; k < remainder && k < fracs.length; k++) {
                    floored[fracs[k].i] += 1;
                }
            } else if (remainder < 0) {
                // unlikely, but if sum exceeds 100, remove from smallest fractional parts
                const fracs = exact.map((v, i) => ({ frac: v - Math.floor(v), i }));
                fracs.sort((a, b) => a.frac - b.frac);
                let over = -remainder;
                for (let k = 0; k < over && k < fracs.length; k++) {
                    floored[fracs[k].i] = Math.max(0, floored[fracs[k].i] - 1);
                }
            }
            return floored;
        } catch (_) { return items.map(() => 0); }
    };

    // include an explicit "Other" bucket so displayed slices/bars + Other sum to 100
    const augmentedStudents = React.useMemo(() => {
        const sum = (studentsByCourse || []).reduce((s, x) => s + (x.count || 0), 0);
        const other = Math.max(0, totalStudents - sum);
        if (other > 0) return [...studentsByCourse, { name: 'Other', count: other }];
        return studentsByCourse;
    }, [studentsByCourse, totalStudents]);

    const augmentedFaculty = React.useMemo(() => {
        const sum = (facultyByDept || []).reduce((s, x) => s + (x.count || 0), 0);
        const other = Math.max(0, donutTotal - sum);
        if (other > 0) return [...facultyByDept, { name: 'Other', count: other }];
        return facultyByDept;
    }, [facultyByDept, donutTotal]);

    const studentsPercents = React.useMemo(() => computeIntegerPercentages(augmentedStudents, totalStudents), [augmentedStudents, totalStudents]);
    const facultyPercents = React.useMemo(() => computeIntegerPercentages(augmentedFaculty, donutTotal), [augmentedFaculty, donutTotal]);

    return (
        <div style={{ background:'#fff' }}>
            <div style={{marginTop:0, fontSize:'1.6rem', fontWeight:700, color:'#1E1E1E'}}>Welcome Back, Admin</div>
            <div className="muted" style={{marginTop:4, marginBottom:16}}>Here’s what’s happening in your academic institution today</div>

            {/* Stats */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'16px', marginBottom:16}}>
                {[{label:'Total Students', value: totalsLocal.students}, {label:'Total Faculty', value: totalsLocal.faculty}, {label:'Department', value: totalsLocal.departments}, {label:'Courses', value: totalsLocal.courses}].map((c, idx) => (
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
                        {augmentedStudents.map((r, i) => (
                            <div key={r.name+i}>
                                <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:'#555', marginBottom:4}}>
                                    <span>{r.name}</span>
                                    {/* show percentage only (adjusted integers that sum to 100) */}
                                    <span>{(studentsPercents[i] ?? 0)}%</span>
                                </div>
                                    <div style={{height:16, background:'#eee7ff', borderRadius:8, overflow:'hidden'}}>
                                    {/* width is percentage of total students */}
                                    <div style={{width: `${Math.max(6, (r.count/totalStudents)*100)}%`, height:'100%', background: '#4b2dbd'}} />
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
                                    const rLabel = (rOuter + rInner) / 2;
                                    const pickTextColor = (hex) => {
                                        try {
                                            const c = hex.replace('#','');
                                            const r = parseInt(c.substring(0,2),16);
                                            const g = parseInt(c.substring(2,4),16);
                                            const b = parseInt(c.substring(4,6),16);
                                            // perceptive luminance
                                            const lum = 0.299*r + 0.587*g + 0.114*b;
                                            return lum > 160 ? '#111' : '#fff';
                                        } catch(_) { return '#fff'; }
                                    };
                            return augmentedFaculty.map((r, idx) => {
                                        const frac = (r.count||0) / donutTotal;
                                        if (!frac || frac <= 0) return null;
                                        const from = acc;
                                        const to = acc + frac * Math.PI * 2;
                                        acc = to;
                                        const large = (to - from) > Math.PI ? 1 : 0;
                                        const x1 = Math.cos(from) * rOuter, y1 = Math.sin(from) * rOuter;
                                        const x2 = Math.cos(to) * rOuter, y2 = Math.sin(to) * rOuter;
                                        const path = `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${large} 1 ${x2} ${y2} L ${Math.cos(to)*rInner} ${Math.sin(to)*rInner} A ${rInner} ${rInner} 0 ${large} 0 ${Math.cos(from)*rInner} ${Math.sin(from)*rInner} Z`;
                                        const mid = (from + to) / 2;
                                        const tx = Math.cos(mid) * rLabel;
                                        const ty = Math.sin(mid) * rLabel;
                                        const pctRounded = (facultyPercents[idx] ?? 0);
                                        const color = (r.name === 'Other') ? '#e6e6e6' : donutColors[idx%donutColors.length];
                                        const textColor = pickTextColor(color);
                                        return (
                                            <g key={`s${idx}`}>
                                                <path d={path} fill={color} />
                                                <text x={tx} y={ty} textAnchor="middle" dominantBaseline="central" style={{fontSize:9, fontWeight:700, fill: textColor}}>{pctRounded}%</text>
                                            </g>
                                        );
                                    });
                                })()}
                                {/* When no data, show ring */}
                                {(!facultyByDept.length) && (<circle r="70" cx="0" cy="0" fill="none" stroke="#eee7ff" strokeWidth="34" />)}
                            </g>
                        </svg>
                        <div>
                            {augmentedFaculty.map((r, idx) => {
                                return (
                                    <div key={r.name+idx} style={{display:'flex', alignItems:'center', gap:8, marginBottom:8}}>
                                        <span style={{width:12, height:12, background:(r.name === 'Other' ? '#e6e6e6' : donutColors[idx%donutColors.length]), borderRadius:2, display:'inline-block'}} />
                                        <span style={{fontSize:13}}>{r.name}</span>
                                    </div>
                                );
                            })}
                            {!facultyByDept.length && <div style={{color:'#999'}}>No data</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}



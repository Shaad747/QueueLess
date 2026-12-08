import { useEffect, useState } from 'react'
import App from './App.jsx'
import { activeTokens, cleanName, DEMO_KEY, demoAction, newDemo, readDemo } from './demo-model.js'
import './experience.css'

function restoredDemo() { try { return readDemo(window.sessionStorage) } catch { return null } }
function initialTheme() { try { return localStorage.getItem('queueless-theme') === 'dark' ? 'dark' : 'light' } catch { return 'light' } }

export default function Experience() {
  const [demo, setDemo] = useState(restoredDemo)
  const [mode, setMode] = useState(() => {
    const query = new URLSearchParams(location.search)
    if (query.get('mode') === 'live' || location.hash) return 'live'
    return restoredDemo() ? 'demo' : 'welcome'
  })
  const [name, setName] = useState(() => cleanName(new URLSearchParams(location.search).get('name')))
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(initialTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('queueless-theme', theme) } catch { /* Storage is optional. */ }
  }, [theme])
  useEffect(() => {
    try { if (demo) sessionStorage.setItem(DEMO_KEY, JSON.stringify(demo)); else sessionStorage.removeItem(DEMO_KEY) } catch { /* In-memory demo still works. */ }
  }, [demo])
  function start(event) {
    event.preventDefault()
    const valid = cleanName(name)
    if (!valid) { setError('Use a respectful name with 2–40 letters, spaces, apostrophes or hyphens.'); return }
    setDemo(newDemo(valid)); setMode('demo'); setError('')
  }
  function live() { setMode('live'); history.replaceState(null, '', `${location.pathname}?mode=live#account`) }
  function preview() { setMode(demo ? 'demo' : 'welcome'); history.replaceState(null, '', location.pathname) }
  const dispatch = action => setDemo(current => demoAction(current, action))

  return <>
    <div className="hub-bar">
      <a href="https://punithhub.onrender.com/" className="hub-signature">By <strong>PunithHub</strong> <span aria-hidden="true">↗</span></a>
      <div className="hub-tools">
        <span className="mode-label">{mode === 'live' ? 'Live campus' : 'Demo experience'}</span>
        <label className="theme-control">Theme <select aria-label="Theme" value={theme} onChange={e => setTheme(e.target.value)}><option value="light">Daylight</option><option value="dark">Midnight</option></select></label>
        <button onClick={mode === 'live' ? preview : live}>{mode === 'live' ? 'Try the demo' : 'Real account →'}</button>
      </div>
    </div>
    {mode === 'live' ? <App /> : <>
      <header className="site-header demo-header"><a className="brand" href="/" aria-label="QueueLess home"><span className="brand-mark">Q</span><span>QueueLess<small>By PunithHub</small></span></a><span className="header-label">LESS WAITING. MORE LIVING.</span></header>
      {mode === 'welcome' ? <main className="page-shell demo-welcome">
        <section className="welcome-copy"><p className="eyebrow">A PUNITHHUB EXPERIENCE · QUEUELESS</p><h1>Your time.<br />Back in your hands.</h1><p>Hey{name ? `, ${name}` : ', explorer'}. Welcome to a campus that moves with you. Try the whole queue journey, from getting a token to running the desk.</p><div className="demo-pills"><span>No email needed</span><span>Visitor, operator & admin</span><span>Your own sandbox</span></div><p className="creator-credit">Created and maintained by Shaad · In collaboration with PunithHub</p></section>
        <section className="welcome-card" aria-labelledby="welcome-title"><div className="ticket-decoration" aria-hidden="true">Q<span>YOUR NEXT TURN</span></div><p className="eyebrow">STEP INSIDE</p><h2 id="welcome-title">What should we call you?</h2><p>Demo is the default. Everything here is sample data, so you can explore freely.</p><form onSubmit={start}><label htmlFor="demo-name">Your name</label><input id="demo-name" autoComplete="given-name" placeholder="Enter your name" maxLength={40} value={name} onChange={e=>setName(e.target.value)} aria-describedby={error ? 'name-error' : undefined} required /><button className="primary-button" type="submit">Enter the demo <span aria-hidden="true">↗</span></button>{error && <p id="name-error" className="error-message" role="alert">{error}</p>}</form><button className="live-choice" onClick={live}>Already have an account? Sign in to live queues →</button></section>
      </main> : demo && <main className="page-shell demo-workspace">
        <section className="demo-intro"><div><p className="eyebrow">YOUR PRIVATE PLAYGROUND</p><h1>Hey, {demo.name}.<br />Skip the wait. Explore.</h1><p>Sample queues, real interactions. Changes stay in this browser tab and never reach campus queues.</p></div><button className="reset-demo" onClick={()=>{setDemo(null);setMode('welcome');setName('')}}>Exit demo</button></section>
        <div className="demo-toolbar"><div className="role-switch" role="group" aria-label="Demo role">{['visitor','operator','admin'].map(role=><button key={role} aria-pressed={demo.role === role} onClick={()=>dispatch({type:'role',role})}>{role[0].toUpperCase()+role.slice(1)}</button>)}</div><button className="reset-demo" onClick={()=>setDemo(newDemo(demo.name))}>Reset sample data</button></div>
        <div className="demo-announcement" role="status" aria-live="polite">{demo.events[0]}</div>
        {demo.role === 'visitor' ? <Visitor state={demo} dispatch={dispatch} /> : <Desk state={demo} dispatch={dispatch} />}
        <section className="demo-history"><div className="section-heading"><div><p className="eyebrow">YOUR JOURNEY</p><h2>Token history</h2></div><span>Demo data only</span></div>{demo.tokens.some(t=>t.mine) ? <div className="demo-table-wrap"><table><thead><tr><th>Token</th><th>Service</th><th>Status</th></tr></thead><tbody>{demo.tokens.filter(t=>t.mine).map(t=><tr key={t.id}><td>Q{t.id}</td><td>{demo.services.find(s=>s.id===t.serviceId)?.name}</td><td>{t.status.replaceAll('_',' ')}</td></tr>)}</tbody></table></div> : <p>No tokens yet. Join a queue in the Visitor view to get started.</p>}</section>
        <p className="demo-tip">Try it: join a queue → switch to Operator → call next → start service → complete. Admin can pause services and see activity.</p>
      </main>}
      <footer className="site-footer demo-footer"><span>QueueLess · <a href="https://punithhub.onrender.com/">By PunithHub</a></span><span>Created & maintained by <a href="https://github.com/Shaad747/QueueLess">Shaad</a> · In collaboration with PunithHub</span></footer>
    </>}
  </>
}

function Visitor({ state, dispatch }) {
  const mine = activeTokens(state).find(t=>t.mine)
  return <>
    {mine && <section className="demo-ticket"><div><p className="eyebrow">YOUR TOKEN</p><strong>Q{mine.id}</strong><p>{state.services.find(s=>s.id===mine.serviceId)?.name} · {mine.status}</p></div><div><p>{mine.status === 'WAITING' ? `${activeTokens(state).filter(t=>t.serviceId===mine.serviceId && t.id<mine.id).length} people ahead` : mine.status === 'CALLED' ? 'Your turn! Head to the desk.' : 'Your service is in progress.'}</p>{['WAITING','CALLED'].includes(mine.status) && <button onClick={()=>dispatch({type:'cancel',tokenId:mine.id})}>Cancel token</button>}</div></section>}
    <section aria-labelledby="demo-services-title"><div className="section-heading"><div><p className="eyebrow">FIND YOUR NEXT STOP</p><h2 id="demo-services-title">Where are you headed?</h2></div></div><div className="service-grid">{state.services.map(s=>{const waiting=activeTokens(state).filter(t=>t.serviceId===s.id).length;return <article className="service-card" key={s.id}><div className="card-topline"><span className={`status-pill ${s.open?'status-open':'status-closed'}`}>{s.open?'Open now':'Paused'}</span><span className="service-number">0{s.id}</span></div><h3>{s.name}</h3><p>{s.description}</p><div className="demo-queue-stat"><strong>{waiting}</strong><span>people in queue · ~{waiting*s.minutes} min<br /><small>Simulated estimate</small></span></div><button className="join-button" disabled={!s.open || !!mine || state.tokens.length >= 200} onClick={()=>dispatch({type:'join',serviceId:s.id})}>{mine?'You have an active token':s.open?'Join demo queue →':'Service paused'}</button></article>})}</div></section>
  </>
}

function Desk({ state, dispatch }) {
  return <>
    {state.role === 'admin' && <section className="demo-metrics" aria-label="Demo reports">{[['Active tokens',activeTokens(state).length],['Completed',state.tokens.filter(t=>t.status==='COMPLETED').length],['Open services',state.services.filter(s=>s.open).length]].map(([label,value])=><div key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>}
    <section><div className="section-heading"><div><p className="eyebrow">{state.role === 'admin'?'ADMIN WORKSPACE':'OPERATOR DESK'}</p><h2>{state.role === 'admin'?'Keep campus moving.':'One great interaction at a time.'}</h2></div><span>Demo permissions enabled</span></div><div className="service-grid">{state.services.map(s=>{const current=state.tokens.find(t=>t.serviceId===s.id&&['CALLED','SERVING'].includes(t.status));const waiting=state.tokens.filter(t=>t.serviceId===s.id&&t.status==='WAITING');return <article className="service-card desk-card" key={s.id}><h3>{s.name}</h3><p>{waiting.length} waiting · {s.open?'Open':'Paused'}</p>{current ? <div className="desk-current"><strong>Q{current.id}</strong><span>{current.name} · {current.status}</span><div className="desk-actions">{current.status==='CALLED'?<><button onClick={()=>dispatch({type:'start',tokenId:current.id})}>Start service</button><button onClick={()=>dispatch({type:'skip',tokenId:current.id})}>No-show</button></>:<button onClick={()=>dispatch({type:'complete',tokenId:current.id})}>Complete service</button>}</div></div>:<button className="join-button" disabled={!s.open||!waiting.length} onClick={()=>dispatch({type:'call',serviceId:s.id})}>Call next token</button>}{state.role==='admin'&&<button className="reset-demo" onClick={()=>dispatch({type:'toggle',serviceId:s.id})}>{s.open?'Pause service':'Reopen service'}</button>}</article>})}</div></section>
    {state.role==='admin'&&<section className="demo-history"><h2>Activity log</h2><ol>{state.events.map((e,i)=><li key={`${i}-${e}`}>{e}</li>)}</ol></section>}
  </>
}

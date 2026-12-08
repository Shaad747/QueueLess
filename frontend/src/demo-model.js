export const DEMO_KEY = 'queueless-demo-v1'
const active = (token) => ['WAITING', 'CALLED', 'SERVING'].includes(token.status)

export function cleanName(value) {
  const name = String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ')
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .’'-]{1,39}$/u.test(name)) return ''
  const words = name.toLowerCase().split(/[\s.’'-]+/)
  if (words.some(word => ['fuck','fucker','shit','bitch','asshole','nigger','cunt','chutiya','madarchod','bhenchod'].includes(word))) return ''
  return name
}

export function newDemo(name) {
  return {
    version: 1, name: cleanName(name) || 'Explorer', role: 'visitor', nextId: 104,
    services: [
      { id: 1, name: 'Student services', description: 'Certificates, forms and a little less paperwork.', open: true, minutes: 4 },
      { id: 2, name: 'Library desk', description: 'Borrow, return, renew. Your next chapter awaits.', open: true, minutes: 3 },
      { id: 3, name: 'Campus café', description: 'Grab a coffee without losing your afternoon.', open: true, minutes: 2 },
    ],
    tokens: [
      { id: 101, serviceId: 1, name: 'Alex (sample)', mine: false, status: 'WAITING' },
      { id: 102, serviceId: 1, name: 'Sam (sample)', mine: false, status: 'WAITING' },
      { id: 103, serviceId: 2, name: 'Jordan (sample)', mine: false, status: 'WAITING' },
    ], events: ['Your private demo workspace is ready.'],
  }
}

export function readDemo(storage) {
  try {
    const saved = JSON.parse(storage.getItem(DEMO_KEY))
    // Only restore our bounded simulation shape; never use this as real authentication.
    if (saved?.version !== 1 || !cleanName(saved.name) || !['visitor','operator','admin'].includes(saved.role)) return null
    if (!Array.isArray(saved.services) || saved.services.length !== 3 || !Array.isArray(saved.tokens) || saved.tokens.length > 200 || !Array.isArray(saved.events)) return null
    if (!saved.services.every(s => Number.isInteger(s.id) && typeof s.name === 'string' && typeof s.open === 'boolean' && Number.isFinite(s.minutes))) return null
    if (!saved.tokens.every(t => Number.isInteger(t.id) && saved.services.some(s => s.id === t.serviceId) && typeof t.name === 'string' && typeof t.mine === 'boolean' && ['WAITING','CALLED','SERVING','COMPLETED','CANCELLED','NO_SHOW'].includes(t.status))) return null
    if (!Number.isInteger(saved.nextId) || saved.nextId <= Math.max(0,...saved.tokens.map(t=>t.id)) || !saved.events.every(e=>typeof e==='string')) return null
    return saved
  } catch { return null }
}

export function demoAction(state, action) {
  const next = { ...state, tokens: state.tokens.map(t => ({ ...t })), services: state.services.map(s => ({ ...s })) }
  let message
  const service = next.services.find(s => s.id === action.serviceId)
  const token = next.tokens.find(t => t.id === action.tokenId)
  const staff = ['operator','admin'].includes(state.role)
  if (action.type === 'role' && ['visitor','operator','admin'].includes(action.role)) return { ...state, role: action.role }
  if (action.type === 'join' && service?.open && !state.tokens.some(t => t.mine && active(t)) && state.tokens.length < 200) {
    next.tokens.push({ id: next.nextId++, serviceId: service.id, name: state.name, mine: true, status: 'WAITING' })
    message = `You're in! Your token is Q${next.nextId - 1}.`
  } else if (action.type === 'cancel' && token?.mine && ['WAITING','CALLED'].includes(token.status)) {
    token.status = 'CANCELLED'; message = `Q${token.id} cancelled. You can join another queue.`
  } else if (action.type === 'call' && staff && service?.open && !next.tokens.some(t => t.serviceId === service.id && ['CALLED','SERVING'].includes(t.status))) {
    const first = next.tokens.find(t => t.serviceId === service.id && t.status === 'WAITING')
    if (!first) return state
    first.status = 'CALLED'; message = `Q${first.id}, please come to ${service.name}.`
  } else if (action.type === 'start' && staff && token?.status === 'CALLED') {
    token.status = 'SERVING'; message = `Q${token.id} is being served.`
  } else if (action.type === 'complete' && staff && token?.status === 'SERVING') {
    token.status = 'COMPLETED'; message = `Q${token.id} completed. Time well spent.`
  } else if (action.type === 'skip' && staff && token?.status === 'CALLED') {
    token.status = 'NO_SHOW'; message = `Q${token.id} marked as a no-show.`
  } else if (action.type === 'toggle' && state.role === 'admin' && service) {
    service.open = !service.open; message = `${service.name} ${service.open ? 'reopened' : 'paused'}.`
  } else return state
  return { ...next, events: [message, ...state.events].slice(0, 20) }
}

export const activeTokens = (state) => state.tokens.filter(active)

import { ArrowRight, Bot, Minimize2, RotateCcw, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import './assistant.css'

type Recommendation = { id: string; name: string; description: string; startingPrice: number; durationMinutes: number; category: string }
type Message = { id: number; role: 'assistant' | 'user'; content: string; recommendations?: Recommendation[] }

const welcome: Message = { id: 1, role: 'assistant', content: 'Hi! I’m your Khedma Assistant. Tell me what’s happening at home and I’ll help you find the right service.' }

function EngineerIcon({ small = false }: { small?: boolean }) {
  return <svg className={small ? 'engineer-icon small' : 'engineer-icon'} viewBox="0 0 72 72" role="img" aria-label="Khedma maintenance engineer">
    <circle cx="36" cy="36" r="35" fill="#eaf2ec" />
    <path d="M17 30c1-13 9-20 19-20s18 7 19 20H17Z" fill="#f2b84b" />
    <path d="M15 30h42" stroke="#c9822c" strokeWidth="3" strokeLinecap="round" />
    <path d="M25 15c5-7 18-8 24 0" stroke="#ffe08a" strokeWidth="3" strokeLinecap="round" />
    <circle cx="36" cy="38" r="14" fill="#d9936d" />
    <path d="M23 38c1-8 6-12 13-12s12 4 13 12v-5H23v5Z" fill="#25383b" />
    <circle cx="31" cy="39" r="1.7" fill="#17202a" /><circle cx="41" cy="39" r="1.7" fill="#17202a" />
    <path d="M32 46c2 2 6 2 8 0" stroke="#8d4d43" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M23 54c4-4 22-4 26 0l5 8H18l5-8Z" fill="#1f6b57" />
    <path d="M28 53H44V58H28Z" fill="#CE3E3E" /><path d="M28 58H44V62H28Z" fill="#F7F8F5" />
    <circle cx="50" cy="53" r="5" fill="#CE3E3E" /><path d="M50 49V57M46 53H54" stroke="#F7F8F5" strokeWidth="1.5" /><path d="M50 53H54" stroke="#111827" strokeWidth="1.5" />
    <path d="M36 53v9M29 56h14" stroke="#f2b84b" strokeWidth="2" />
    <path d="M14 48l6-6 2 2-6 6-2-2Z" fill="#9AA6A0" /><path d="M18 44l3-4 3 3-4 3-2-2Z" fill="#6B756F" />
  </svg>
}

export function AssistantCharacter() {
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([welcome])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [messages, pending])

  const sendMessage = async (event?: FormEvent) => {
    event?.preventDefault()
    const content = input.trim()
    if (!content || pending) return
    const userMessage: Message = { id: Date.now(), role: 'user', content }
    setMessages((current) => [...current, userMessage])
    setInput('')
    setError('')
    setPending(true)
    try {
      const response = await api<{ data: { reply: string; recommendations: Recommendation[] } }>('/api/v1/assistant/messages', {
        method: 'POST',
        body: JSON.stringify({ message: content, history: messages.slice(-12).map(({ role, content: text }) => ({ role, content: text })) }),
      })
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', content: response.data.reply, recommendations: response.data.recommendations }])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The assistant is unavailable. Please try again.')
    } finally { setPending(false) }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage() }
  }

  return <div className="assistant-root">
    {open && !minimized && <section className="assistant-window" aria-label="Khedma Assistant chat">
      <header className="assistant-header">
        <EngineerIcon small />
        <div><strong>Khedma Assistant</strong><span><i /> Online</span></div>
        <div className="assistant-header-actions">
          <button type="button" onClick={() => setMessages([welcome])} aria-label="Clear chat" title="Clear chat"><RotateCcw size={15} /></button>
          <button type="button" onClick={() => setMinimized(true)} aria-label="Minimize assistant"><Minimize2 size={16} /></button>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={17} /></button>
        </div>
      </header>
      <div className="assistant-messages" ref={scrollRef} aria-live="polite">
        {messages.map((message) => <div className={`assistant-message-row ${message.role}`} key={message.id}>
          {message.role === 'assistant' && <EngineerIcon small />}
          <div className={`assistant-bubble ${message.role}`}>{message.content}
            {message.recommendations?.map((service) => <article className="assistant-recommendation" key={service.id}>
              <div><span>{service.category}</span><strong>{service.name}</strong><p>{service.description}</p></div>
              <small>From EGP {service.startingPrice.toLocaleString()} · {service.durationMinutes} min</small>
              <div className="assistant-recommendation-actions"><Link to={`/services/${service.id}`} onClick={() => setOpen(false)}>View service <ArrowRight size={13} /></Link><Link to={`/services?service=${service.id}`} onClick={() => setOpen(false)}>Book now</Link></div>
            </article>)}
          </div>
        </div>)}
        {pending && <div className="assistant-message-row assistant"><EngineerIcon small /><div className="assistant-bubble assistant assistant-typing"><span /><span /><span /><em>Thinking…</em></div></div>}
        {error && <p className="assistant-error" role="alert">{error}</p>}
      </div>
      <form className="assistant-composer" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor="assistant-message">Message Khedma Assistant</label>
        <input id="assistant-message" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Describe what needs fixing…" maxLength={1200} disabled={pending} />
        <button type="submit" aria-label="Send message" disabled={!input.trim() || pending}><Send size={17} /></button>
      </form>
    </section>}
    {open && minimized && <button className="assistant-minimized" type="button" onClick={() => setMinimized(false)}>Open Khedma Assistant</button>}
    <button className="assistant-launcher" type="button" onClick={() => { setOpen((current) => !current); setMinimized(false) }} aria-label={open ? 'Close Khedma Assistant' : 'Need help finding a service?'} title="Need help finding a service?">
      {open ? <X size={21} /> : <><EngineerIcon /><span className="assistant-launcher-pulse" /></>}
    </button>
    {!open && <span className="assistant-tooltip">Need help finding a service?</span>}
    <Bot className="sr-only" aria-hidden="true" />
  </div>
}


import React, { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { ShieldCheck, Landmark, FileCheck2, UserCheck, LogOut, Home, Wallet, Search, Plus, Trash2, Upload, Bell } from 'lucide-react'

const countries = ['United Kingdom','Poland','Ukraine','Germany','France','Spain','Italy','Netherlands','Belgium','Ireland','Portugal','Sweden','Norway','Denmark','Finland','Czech Republic','Slovakia','Romania','Bulgaria','Lithuania','Latvia','Estonia','United States','Canada','Australia','Other']
const employmentTypes = ['Employed full-time','Employed part-time','Self-employed','Company director','Business owner','Freelancer / Contractor','Student','Retired / Pensioner','Unemployed','Homemaker','Investor','Temporary worker','Other']

const initialRegister = {
  first_name: '', last_name: '', email: '', password: '', confirm_password: '',
  phone: '', dob: '', nationality: '', country: 'United Kingdom',
  address: '', postcode: '', employment_type: 'Employed full-time',
  occupation: '', source_funds: '', tax_residency: '', id_number: '',
  passport_front: null, passport_back: null, selfie: null
}

function money(amount, currency = 'GBP') {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(Number(amount || 0))
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function Toast({ toast, setToast }) {
  if (!toast) return null
  return <div className={`toast ${toast.type || ''}`} onClick={() => setToast(null)}>{toast.message}</div>
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [view, setView] = useState('home')
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(false)

  function notify(message, type = 'ok') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    if (!isSupabaseConfigured) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) loadProfile(data.session.user.id)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) loadProfile(nextSession.user.id)
      else setProfile(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function loadProfile(userId) {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (!error) setProfile(data)
  }

  async function signOut() {
    await supabase.auth.signOut()
    setProfile(null)
    setSession(null)
    setView('home')
  }

  if (!isSupabaseConfigured) return <SetupScreen />

  return (
    <div className="app">
      <Header profile={profile} setView={setView} signOut={signOut} />
      {view === 'home' && <Landing setView={setView} />}
      {view === 'login' && <Login setView={setView} loadProfile={loadProfile} notify={notify} />}
      {view === 'register' && <Register setView={setView} notify={notify} setLoading={setLoading} />}
      {profile?.role === 'client' && view === 'client' && <ClientDashboard profile={profile} notify={notify} />}
      {profile?.role === 'admin' && view === 'admin' && <AdminDashboard notify={notify} />}
      {loading && <div className="loading">Processing secure request...</div>}
      <Toast toast={toast} setToast={setToast} />
    </div>
  )
}

function SetupScreen() {
  return (
    <main className="setup">
      <div className="setup-card">
        <h1>CYF 24 Supabase Setup Required</h1>
        <p>This version stores clients, accounts, KYC documents and transactions in Supabase.</p>
        <ol>
          <li>Create a Supabase project.</li>
          <li>Run <code>supabase/schema.sql</code> in Supabase SQL Editor.</li>
          <li>Create <code>.env.local</code> from <code>.env.example</code>.</li>
          <li>Add your <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</li>
          <li>Run <code>npm install</code> then <code>npm run dev</code>.</li>
        </ol>
      </div>
    </main>
  )
}

function Header({ profile, setView, signOut }) {
  return (
    <header className="header">
      <div className="brand" onClick={() => setView('home')}>
        <div className="logo">CYF</div>
        <div><strong>CYF 24</strong><span>British Digital Bank</span></div>
      </div>
      <nav>
        <button onClick={() => setView('home')}><Home size={16}/> Home</button>
        {!profile && <button onClick={() => setView('login')}>Login</button>}
        {!profile && <button className="primary" onClick={() => setView('register')}>Open Account</button>}
        {profile?.role === 'client' && <button className="primary" onClick={() => setView('client')}>Client Dashboard</button>}
        {profile?.role === 'admin' && <button className="primary" onClick={() => setView('admin')}>Admin Panel</button>}
        {profile && <button onClick={signOut}><LogOut size={16}/> Logout</button>}
      </nav>
    </header>
  )
}

function Landing({ setView }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="badge">Premium UK Fintech Experience</p>
          <h1>Real digital banking portal powered by Supabase</h1>
          <p>Client registration, GB/GBP and EUR accounts, KYC document upload, admin verification, transactions and notifications — all connected to a real database.</p>
          <div className="hero-actions">
            <button className="primary big" onClick={() => setView('register')}>Open Account</button>
            <button className="secondary big" onClick={() => setView('login')}>Login</button>
          </div>
        </div>
        <div className="premium-card">
          <span>CYF 24 VISA Ultra</span>
          <strong>**** 2488</strong>
          <div><span>GB/GBP + EUR</span><span>VISA</span></div>
        </div>
      </section>
      <section className="features">
        {[
          ['Real database', 'Clients and accounts are stored in Supabase Postgres.', Landmark],
          ['KYC uploads', 'Passport/ID and selfie files are stored in Supabase Storage.', FileCheck2],
          ['Admin control', 'Verify clients, edit accounts and manage transactions.', UserCheck],
          ['Secure policies', 'RLS policies protect client data and admin access.', ShieldCheck]
        ].map(([title, text, Icon]) => (
          <div className="feature" key={title}><Icon/><h3>{title}</h3><p>{text}</p></div>
        ))}
      </section>
    </>
  )
}

function Login({ setView, loadProfile, notify }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return notify(error.message, 'error')
    const { data: prof, error: pError } = await supabase.from('profiles').select('*').eq('id', data.user.id).single()
    if (pError) return notify('Profile not found. Please contact support.', 'error')
    await loadProfile(data.user.id)
    setView(prof.role === 'admin' ? 'admin' : 'client')
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>Secure Login</h2>
        <p>Enter your CYF 24 credentials.</p>
        <Field label="Email"><input value={email} onChange={e=>setEmail(e.target.value)} required /></Field>
        <Field label="Password"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></Field>
        <button className="primary full" disabled={busy}>{busy ? 'Signing in...' : 'Login Securely'}</button>
        <button type="button" className="ghost full" onClick={() => setView('register')}>Create New Account</button>
      </form>
    </main>
  )
}

function Register({ setView, notify, setLoading }) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(initialRegister)

  function update(key, value) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function validate() {
    if (step === 1) {
      const required = ['first_name','last_name','email','phone','dob','nationality','country','address','postcode']
      const missing = required.filter(k => !form[k])
      if (missing.length) return 'Please complete all personal details.'
    }
    if (step === 2) {
      if (!form.password || form.password.length < 8) return 'Password must be at least 8 characters.'
      if (form.password !== form.confirm_password) return 'Passwords do not match.'
    }
    if (step === 3) {
      const required = ['employment_type','occupation','source_funds','tax_residency','id_number']
      const missing = required.filter(k => !form[k])
      if (missing.length) return 'Please complete employment and financial details.'
    }
    if (step === 4) {
      if (!form.passport_front || !form.selfie) return 'Passport/ID front and selfie are required.'
    }
    return null
  }

  function next() {
    const err = validate()
    if (err) return notify(err, 'error')
    setStep(s => Math.min(5, s + 1))
  }

  async function submit() {
    const err = validate()
    if (err) return notify(err, 'error')
    setLoading(true)
    try {
      const { data: auth, error: signError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password
      })
      if (signError) throw signError
      const userId = auth.user?.id
      if (!userId) throw new Error('No user id returned. Check Supabase Auth settings.')

      const profilePayload = {
        id: userId,
        role: 'client',
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        dob: form.dob,
        nationality: form.nationality,
        country: form.country,
        address: form.address,
        postcode: form.postcode,
        employment_type: form.employment_type,
        occupation: form.occupation,
        source_funds: form.source_funds,
        tax_residency: form.tax_residency,
        id_number: form.id_number,
        kyc_status: 'pending',
        risk_level: 'low'
      }

      let { error } = await supabase.from('profiles').insert(profilePayload)
      if (error) throw error

      const accountNumber = () => String(Math.floor(10000000 + Math.random() * 89999999))
      const accounts = [
        {
          user_id: userId,
          currency: 'GBP',
          label: 'GB/GBP Account',
          sort_code: '04-24-24',
          account_number: accountNumber(),
          iban: `GB29CYF24${userId.slice(0,8).toUpperCase()}GBP`,
          balance: 0
        },
        {
          user_id: userId,
          currency: 'EUR',
          label: 'EUR Account',
          account_number: accountNumber(),
          iban: `GB29CYF24${userId.slice(0,8).toUpperCase()}EUR`,
          balance: 0
        }
      ]
      ;({ error } = await supabase.from('accounts').insert(accounts))
      if (error) throw error

      const files = [
        ['passport_front', form.passport_front],
        ['passport_back', form.passport_back],
        ['selfie', form.selfie]
      ].filter(([, file]) => file)

      for (const [docType, file] of files) {
        const path = `${userId}/${docType}-${Date.now()}-${file.name}`
        const { error: uploadError } = await supabase.storage.from('kyc-documents').upload(path, file, { upsert: false })
        if (uploadError) throw uploadError
        const { error: docError } = await supabase.from('kyc_documents').insert({
          user_id: userId,
          doc_type: docType,
          file_path: path
        })
        if (docError) throw docError
      }

      await supabase.from('audit_log').insert({ actor_id: userId, action: 'client_register', details: 'Client registered and submitted KYC documents' })
      notify('Account application submitted. Please login after confirmation/verification.', 'ok')
      setView('login')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="register-page">
      <div className="register-card">
        <div className="steps">{[1,2,3,4,5].map(n => <span key={n} className={step===n?'active':''}>{n}</span>)}</div>
        <h2>Open CYF 24 Account</h2>

        {step === 1 && <div className="grid-form">
          <Field label="First name"><input value={form.first_name} onChange={e=>update('first_name', e.target.value)} /></Field>
          <Field label="Last name"><input value={form.last_name} onChange={e=>update('last_name', e.target.value)} /></Field>
          <Field label="Email"><input type="email" value={form.email} onChange={e=>update('email', e.target.value)} /></Field>
          <Field label="Phone"><input value={form.phone} onChange={e=>update('phone', e.target.value)} /></Field>
          <Field label="Date of birth"><input value={form.dob} onChange={e=>update('dob', e.target.value)} placeholder="DD/MM/YYYY" /></Field>
          <Field label="Nationality"><input value={form.nationality} onChange={e=>update('nationality', e.target.value)} /></Field>
          <Field label="Country"><select value={form.country} onChange={e=>update('country', e.target.value)}>{countries.map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Postcode"><input value={form.postcode} onChange={e=>update('postcode', e.target.value)} /></Field>
          <Field label="Residential address"><input value={form.address} onChange={e=>update('address', e.target.value)} /></Field>
        </div>}

        {step === 2 && <div className="grid-form">
          <Field label="Account package"><select><option>Open GB/GBP + EUR Accounts</option></select></Field>
          <Field label="Account type"><select><option>Personal Account</option><option>Business Account</option><option>Joint Account</option></select></Field>
          <Field label="Create password"><input type="password" value={form.password} onChange={e=>update('password', e.target.value)} /></Field>
          <Field label="Confirm password"><input type="password" value={form.confirm_password} onChange={e=>update('confirm_password', e.target.value)} /></Field>
          <div className="info-box"><Wallet/> Two accounts will be created automatically: GB/GBP Account and EUR Account.</div>
        </div>}

        {step === 3 && <div className="grid-form">
          <Field label="Employment type"><select value={form.employment_type} onChange={e=>update('employment_type', e.target.value)}>{employmentTypes.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Job title / occupation"><input value={form.occupation} onChange={e=>update('occupation', e.target.value)} /></Field>
          <Field label="Source of funds"><input value={form.source_funds} onChange={e=>update('source_funds', e.target.value)} /></Field>
          <Field label="Tax residency"><input value={form.tax_residency} onChange={e=>update('tax_residency', e.target.value)} /></Field>
          <Field label="Passport or ID number"><input value={form.id_number} onChange={e=>update('id_number', e.target.value)} /></Field>
        </div>}

        {step === 4 && <div className="upload-grid">
          <UploadBox label="Passport / ID front" file={form.passport_front} onChange={f=>update('passport_front', f)} />
          <UploadBox label="ID back side" file={form.passport_back} onChange={f=>update('passport_back', f)} />
          <UploadBox label="Selfie / liveness" file={form.selfie} onChange={f=>update('selfie', f)} />
        </div>}

        {step === 5 && <div className="review">
          <h3>Review application</h3>
          <p><strong>Name:</strong> {form.first_name} {form.last_name}</p>
          <p><strong>Email:</strong> {form.email}</p>
          <p><strong>Country:</strong> {form.country}</p>
          <p><strong>Employment:</strong> {form.employment_type}</p>
          <p><strong>Accounts:</strong> GB/GBP + EUR</p>
          <p><strong>KYC:</strong> {form.passport_front ? 'ID front uploaded' : 'ID front missing'} / {form.selfie ? 'Selfie uploaded' : 'Selfie missing'}</p>
        </div>}

        <div className="form-actions">
          <button className="ghost" onClick={() => step === 1 ? setView('home') : setStep(s => s - 1)}>Back</button>
          {step < 5 ? <button className="primary" onClick={next}>Next</button> : <button className="primary" onClick={submit}>Submit Application</button>}
        </div>
      </div>
    </main>
  )
}

function UploadBox({ label, file, onChange }) {
  const [preview, setPreview] = useState(null)
  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return (
    <label className="upload-box">
      <Upload/>
      <strong>{label}</strong>
      <span>{file ? file.name : 'Click to upload image'}</span>
      {preview && <img src={preview} alt={label}/>}
      <input type="file" accept="image/*" onChange={e=>onChange(e.target.files?.[0] || null)} />
    </label>
  )
}

function ClientDashboard({ profile, notify }) {
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => { load() }, [])

  async function load() {
    const { data: acc } = await supabase.from('accounts').select('*').eq('user_id', profile.id).order('currency')
    setAccounts(acc || [])
    const { data: tx } = await supabase.from('transactions').select('*, accounts(label,currency)').eq('user_id', profile.id).order('created_at', { ascending: false })
    setTransactions(tx || [])
    const { data: notes } = await supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
    setNotifications(notes || [])
  }

  return (
    <main className="dashboard">
      <div className="dash-head"><div><p className="badge">Client Area</p><h2>Welcome, {profile.first_name}</h2></div></div>
      <section className="cards-grid">
        {accounts.map(acc => (
          <div className="account-card" key={acc.id}>
            <span>{acc.label}</span>
            <strong>{money(acc.balance, acc.currency)}</strong>
            <p>{acc.iban}</p>
            <small>Status: {acc.status}</small>
          </div>
        ))}
      </section>
      <section className="panel">
        <h3>Notifications</h3>
        {!notifications.length && <p>No messages yet.</p>}
        {notifications.map(n => <div className={`note ${n.type}`} key={n.id}><strong>{n.title}</strong><p>{n.message}</p></div>)}
      </section>
      <section className="panel">
        <h3>Transactions</h3>
        <table><thead><tr><th>Date</th><th>Account</th><th>Description</th><th>Type</th><th>Amount</th></tr></thead>
        <tbody>{transactions.map(t => <tr key={t.id}><td>{new Date(t.created_at).toLocaleDateString()}</td><td>{t.accounts?.label}</td><td>{t.description}</td><td>{t.type}</td><td>{money(t.amount, t.accounts?.currency || 'GBP')}</td></tr>)}</tbody></table>
      </section>
    </main>
  )
}

function AdminDashboard({ notify }) {
  const [clients, setClients] = useState([])
  const [selected, setSelected] = useState(null)
  const [docs, setDocs] = useState([])
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [tab, setTab] = useState('clients')
  const [txForm, setTxForm] = useState({ account_id: '', type: 'Adjustment', description: '', amount: '' })
  const [notification, setNotification] = useState({ type: 'Information', title: '', message: '' })

  useEffect(() => { loadClients() }, [])

  async function loadClients() {
    const { data, error } = await supabase.from('profiles').select('*').eq('role','client').order('created_at', { ascending:false })
    if (error) return notify(error.message, 'error')
    setClients(data || [])
  }

  async function openClient(client) {
    setSelected(client)
    setTab('client')
    const [{ data: acc }, { data: d }, { data: tx }] = await Promise.all([
      supabase.from('accounts').select('*').eq('user_id', client.id),
      supabase.from('kyc_documents').select('*').eq('user_id', client.id),
      supabase.from('transactions').select('*, accounts(label,currency)').eq('user_id', client.id).order('created_at', { ascending:false })
    ])
    setAccounts(acc || [])
    setDocs(d || [])
    setTransactions(tx || [])
  }

  async function updateClient(fields) {
    const { error } = await supabase.from('profiles').update(fields).eq('id', selected.id)
    if (error) return notify(error.message, 'error')
    notify('Client updated.')
    await loadClients()
    await openClient({ ...selected, ...fields })
  }

  async function updateBalance(accountId, balance) {
    const { error } = await supabase.from('accounts').update({ balance: Number(balance) }).eq('id', accountId)
    if (error) return notify(error.message, 'error')
    notify('Balance updated.')
    await openClient(selected)
  }

  async function addTransaction() {
    if (!txForm.account_id || !txForm.description || txForm.amount === '') return notify('Complete transaction fields.', 'error')
    const account = accounts.find(a => a.id === txForm.account_id)
    const { error } = await supabase.from('transactions').insert({
      account_id: txForm.account_id,
      user_id: selected.id,
      type: txForm.type,
      description: txForm.description,
      amount: Number(txForm.amount)
    })
    if (error) return notify(error.message, 'error')
    await supabase.from('accounts').update({ balance: Number(account.balance) + Number(txForm.amount) }).eq('id', account.id)
    setTxForm({ account_id: '', type: 'Adjustment', description: '', amount: '' })
    notify('Transaction added.')
    await openClient(selected)
  }

  async function deleteTransaction(tx) {
    const account = accounts.find(a => a.id === tx.account_id)
    const { error } = await supabase.from('transactions').delete().eq('id', tx.id)
    if (error) return notify(error.message, 'error')
    if (account) await supabase.from('accounts').update({ balance: Number(account.balance) - Number(tx.amount) }).eq('id', account.id)
    notify('Transaction deleted.')
    await openClient(selected)
  }

  async function sendNotification() {
    if (!notification.title || !notification.message) return notify('Complete notification fields.', 'error')
    const { error } = await supabase.from('notifications').insert({ ...notification, user_id: selected.id })
    if (error) return notify(error.message, 'error')
    notify('Notification sent.')
    setNotification({ type: 'Information', title: '', message: '' })
  }

  async function signedUrl(path) {
    const { data } = await supabase.storage.from('kyc-documents').createSignedUrl(path, 300)
    return data?.signedUrl
  }

  return (
    <main className="admin">
      <div className="dash-head"><div><p className="badge">Admin Control Center</p><h2>CYF 24 Administration</h2></div></div>
      <div className="admin-layout">
        <aside>
          <button onClick={() => setTab('clients')}>Clients</button>
          <button onClick={() => setTab('client')} disabled={!selected}>Client Data</button>
          <button onClick={() => setTab('kyc')} disabled={!selected}>KYC Documents</button>
          <button onClick={() => setTab('accounts')} disabled={!selected}>Accounts</button>
          <button onClick={() => setTab('transactions')} disabled={!selected}>Transactions</button>
          <button onClick={() => setTab('notifications')} disabled={!selected}>Notifications</button>
        </aside>
        <section className="admin-content">
          {tab === 'clients' && <>
            <h3>Clients</h3>
            <p>Open a client to verify KYC, view documents, manage balances and transactions.</p>
            <div className="search"><Search size={18}/><input placeholder="Search clients" onChange={e => {
              const q = e.target.value.toLowerCase()
              if (!q) loadClients()
              else setClients(prev => prev.filter(c => `${c.first_name} ${c.last_name} ${c.email}`.toLowerCase().includes(q)))
            }}/></div>
            {clients.map(c => <div className="client-row" key={c.id} onClick={() => openClient(c)}>
              <div><strong>{c.first_name} {c.last_name}</strong><span>{c.email}</span></div>
              <span className={`status ${c.kyc_status}`}>{c.kyc_status}</span>
            </div>)}
          </>}

          {selected && tab === 'client' && <>
            <h3>Client Data</h3>
            <p>Edit identity status and risk level.</p>
            <div className="grid-form">
              <Field label="First name"><input value={selected.first_name || ''} onChange={e=>setSelected({...selected, first_name:e.target.value})}/></Field>
              <Field label="Last name"><input value={selected.last_name || ''} onChange={e=>setSelected({...selected, last_name:e.target.value})}/></Field>
              <Field label="Phone"><input value={selected.phone || ''} onChange={e=>setSelected({...selected, phone:e.target.value})}/></Field>
              <Field label="Risk"><select value={selected.risk_level} onChange={e=>setSelected({...selected, risk_level:e.target.value})}><option>low</option><option>medium</option><option>high</option></select></Field>
              <Field label="KYC status"><select value={selected.kyc_status} onChange={e=>setSelected({...selected, kyc_status:e.target.value})}><option>pending</option><option>approved</option><option>documents_required</option><option>rejected</option></select></Field>
            </div>
            <button className="primary" onClick={() => updateClient({
              first_name: selected.first_name, last_name: selected.last_name, phone: selected.phone,
              risk_level: selected.risk_level, kyc_status: selected.kyc_status
            })}>Save Client</button>
          </>}

          {selected && tab === 'kyc' && <KycDocs docs={docs} signedUrl={signedUrl} />}

          {selected && tab === 'accounts' && <>
            <h3>Accounts</h3>
            <p>Change balances and account status for GB/GBP and EUR accounts.</p>
            {accounts.map(a => <div className="account-admin" key={a.id}>
              <strong>{a.label}</strong><span>{a.iban}</span>
              <input defaultValue={a.balance} onBlur={e => updateBalance(a.id, e.target.value)} />
            </div>)}
          </>}

          {selected && tab === 'transactions' && <>
            <h3>Transactions</h3>
            <p>Add or delete transactions. Balances are adjusted automatically.</p>
            <div className="grid-form">
              <Field label="Account"><select value={txForm.account_id} onChange={e=>setTxForm({...txForm, account_id:e.target.value})}><option value="">Select account</option>{accounts.map(a => <option value={a.id} key={a.id}>{a.label}</option>)}</select></Field>
              <Field label="Type"><select value={txForm.type} onChange={e=>setTxForm({...txForm, type:e.target.value})}><option>Incoming Transfer</option><option>Outgoing Transfer</option><option>Card Payment</option><option>Adjustment</option><option>Fee</option></select></Field>
              <Field label="Description"><input value={txForm.description} onChange={e=>setTxForm({...txForm, description:e.target.value})}/></Field>
              <Field label="Amount"><input value={txForm.amount} onChange={e=>setTxForm({...txForm, amount:e.target.value})} placeholder="+500 or -125"/></Field>
            </div>
            <button className="primary" onClick={addTransaction}><Plus size={16}/> Add Transaction</button>
            <table><thead><tr><th>Date</th><th>Account</th><th>Description</th><th>Type</th><th>Amount</th><th></th></tr></thead>
            <tbody>{transactions.map(t => <tr key={t.id}><td>{new Date(t.created_at).toLocaleDateString()}</td><td>{t.accounts?.label}</td><td>{t.description}</td><td>{t.type}</td><td>{t.amount}</td><td><button onClick={() => deleteTransaction(t)}><Trash2 size={14}/></button></td></tr>)}</tbody></table>
          </>}

          {selected && tab === 'notifications' && <>
            <h3>Notifications</h3>
            <p>Send warning, attention, security or account messages to the client.</p>
            <div className="grid-form">
              <Field label="Type"><select value={notification.type} onChange={e=>setNotification({...notification, type:e.target.value})}><option>Information</option><option>Warning</option><option>Attention Required</option><option>Security Alert</option><option>Account Update</option></select></Field>
              <Field label="Title"><input value={notification.title} onChange={e=>setNotification({...notification, title:e.target.value})}/></Field>
              <Field label="Message"><textarea value={notification.message} onChange={e=>setNotification({...notification, message:e.target.value})}/></Field>
            </div>
            <button className="primary" onClick={sendNotification}><Bell size={16}/> Send Notification</button>
          </>}
        </section>
      </div>
    </main>
  )
}

function KycDocs({ docs, signedUrl }) {
  const [urls, setUrls] = useState({})
  useEffect(() => {
    docs.forEach(async d => {
      const url = await signedUrl(d.file_path)
      setUrls(prev => ({ ...prev, [d.id]: url }))
    })
  }, [docs])
  return (
    <>
      <h3>KYC Documents</h3>
      <p>View uploaded passport/ID and selfie documents.</p>
      <div className="docs-grid">
        {docs.map(d => <div className="doc-card" key={d.id}>
          <strong>{d.doc_type}</strong>
          {urls[d.id] ? <img src={urls[d.id]} alt={d.doc_type}/> : <p>Loading secure preview...</p>}
        </div>)}
        {!docs.length && <p>No documents uploaded yet.</p>}
      </div>
    </>
  )
}

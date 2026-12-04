import { supabase, hasSupabaseConfig } from './supabase.js';
import './style.css';

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');

const state = {
  user: null,
  profile: null,
  view: 'home',
  modal: null,
  toast: '',
  projects: [],
  experts: [],
  menuOpen: false
};

const services = [
  { icon: '⌘', title: 'Data & analytics', desc: 'Clean, structure, and interpret data so your next decision is backed by evidence.', tags: ['Data cleaning', 'Dashboards', 'Research'] },
  { icon: '◇', title: 'Web & software', desc: 'Practical websites, internal tools, and digital workflows built around your business.', tags: ['Websites', 'Automation', 'QA testing'] },
  { icon: '✳', title: 'AI data services', desc: 'Human-reviewed annotation, categorization, evaluation, and quality assurance.', tags: ['Annotation', 'Evaluation', 'Classification'] }
];

function icon(name) {
  const map = { arrow: '↗', chevron: '⌄', menu: '☰', close: '×', check: '✓', sparkle: '✦', shield: '◈', chart: '▥', users: '♧', briefcase: '▣', mail: '✉', plus: '+' };
  return map[name] || '•';
}

function toast(message) {
  state.toast = message;
  renderToast();
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => { state.toast = ''; renderToast(); }, 3500);
}
function renderToast() {
  let node = $('#toast');
  if (!node && state.toast) {
    node = document.createElement('div');
    node.id = 'toast';
    node.className = 'toast';
    document.body.appendChild(node);
  }
  if (node) {
    node.textContent = state.toast;
    node.classList.toggle('show', Boolean(state.toast));
  }
}
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function initials(name = 'VTech User') {
  return name.trim().split(/\s+/).slice(0,2).map(x => x[0]?.toUpperCase() || '').join('');
}

function navLink(view, label, active = false) {
  return `<button class="nav-link ${active ? 'active' : ''}" data-view="${view}">${label}</button>`;
}

function header() {
  return `<header class="site-header">
    <div class="nav-wrap">
      <a class="brand" href="#" data-view="home" aria-label="VTech Enterprise home">
        <span class="brand-mark">V<span>•</span></span>
        <span class="brand-copy"><b>VTECH</b><small>ENTERPRISE</small></span>
      </a>
      <nav class="desktop-nav" aria-label="Main navigation">
        ${navLink('services','Services', state.view === 'services')}
        ${navLink('experts','Find experts', state.view === 'experts')}
        ${navLink('how','How it works', state.view === 'how')}
      </nav>
      <div class="nav-actions">
        ${state.user
          ? `${state.profile?.role === 'expert' ? `<button class="nav-login" data-action="expert-profile">My profile</button>` : ''}<button class="avatar-button" data-view="dashboard" title="Open dashboard">${escapeHtml(initials(state.profile?.full_name || state.user.email))}</button><button class="button button-dark button-small" data-action="logout">Log out</button>`
          : `<button class="nav-login" data-action="login">Log in</button><button class="button button-dark button-small" data-action="signup">Get started <span>↗</span></button>`}
      </div>
      <button class="mobile-menu" data-action="menu" aria-label="Toggle menu">☰</button>
    </div>
    ${state.menuOpen ? `<div class="mobile-nav">${navLink('services','Services')}${navLink('experts','Find experts')}${navLink('how','How it works')}${state.user ? navLink('dashboard','Dashboard') : ''}</div>` : ''}
  </header>`;
}

function footer() {
  return `<footer class="footer">
    <div class="footer-main">
      <div class="footer-brand"><a class="brand brand-light" href="#" data-view="home"><span class="brand-mark">V<span>•</span></span><span class="brand-copy"><b>VTECH</b><small>ENTERPRISE</small></span></a><p>Good work starts with the right people.<br>Find your next data and digital partner.</p></div>
      <div><b>Explore</b><button data-view="services">Our services</button><button data-view="experts">Find experts</button><button data-view="how">How it works</button></div>
      <div><b>For business</b><button data-action="project">Submit a project</button><button data-action="signup">Join as an expert</button><a href="mailto:hello@vtechenterprise.example">Contact us</a></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} VTech Enterprise</span><span>Built for better digital work.</span></div>
  </footer>`;
}

function homePage() {
  return `<main>
    <section class="hero">
      <div class="hero-grid"></div>
      <div class="hero-inner">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-dot"></span> THE PEOPLE BEHIND BETTER DATA</div>
          <h1>Great work needs<br><span>the right minds.</span></h1>
          <p class="hero-lede">Connect with trusted data and digital specialists who help you move from a business challenge to a clear result.</p>
          <div class="hero-actions"><button class="button button-lime" data-action="project">Tell us what you need <span>↗</span></button><button class="button button-ghost" data-view="experts">Explore our experts <span>→</span></button></div>
          <div class="hero-proof"><div class="proof-avatars"><i>V</i><i>D</i><i>A</i><i>+</i></div><span><b>Built around your goals</b><small>Careful matching. Clear communication.</small></span></div>
        </div>
        <div class="hero-visual" aria-label="Abstract data and project illustration">
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="hero-card hero-card-top"><span class="mini-icon">✳</span><div><b>Project brief</b><small>Business data cleanup</small></div><span class="status-pill">Ready</span></div>
          <div class="data-orb"><div class="orb-inner"><span>V</span><small>VTECH</small></div><i class="orb-dot dot-a"></i><i class="orb-dot dot-b"></i><i class="orb-dot dot-c"></i></div>
          <div class="hero-card hero-card-bottom"><div class="tiny-avatars"><i>AW</i><i>BM</i><i>FN</i></div><div><b>Right-fit specialists</b><small>People + practical skills</small></div><span class="match-score">✓</span></div>
          <div class="float-label float-one"><span>↗</span><div><b>Better decisions</b><small>Powered by good data</small></div></div>
          <div class="float-label float-two"><span>◎</span><div><b>Human reviewed</b><small>Quality comes first</small></div></div>
        </div>
      </div>
      <div class="hero-bottom"><span>BUILT FOR BUSINESSES THAT WANT TO MOVE FORWARD</span><div><span>DATA & ANALYTICS</span><i></i><span>WEB & SOFTWARE</span><i></i><span>AI DATA SERVICES</span></div></div>
    </section>
    <section class="section trust-strip"><div class="trust-item"><span class="trust-icon">✦</span><div><b>Practical expertise</b><small>People matched to the work</small></div></div><div class="trust-item"><span class="trust-icon">⌁</span><div><b>Clear project scope</b><small>Know what happens next</small></div></div><div class="trust-item"><span class="trust-icon">◈</span><div><b>Quality-minded delivery</b><small>Review built into the process</small></div></div></section>
    <section class="section services-section" id="services">
      <div class="section-heading"><div><div class="eyebrow eyebrow-light">WHAT WE HELP WITH</div><h2>Expertise for your<br><span>next big step.</span></h2></div><p>From a focused data task to a digital product, get the skills you need without the hiring headache.</p></div>
      <div class="service-grid">${services.map((s,i)=>`<article class="service-card"><div class="service-card-top"><span class="service-icon service-icon-${i}">${s.icon}</span><span class="service-number">0${i+1}</span></div><h3>${s.title}</h3><p>${s.desc}</p><div class="tag-row">${s.tags.map(t=>`<span>${t}</span>`).join('')}</div><button class="text-link" data-view="services">Explore service <span>↗</span></button></article>`).join('')}</div>
    </section>
    <section class="section process-section"><div class="section-heading"><div><div class="eyebrow">SIMPLE BY DESIGN</div><h2>From challenge to<br><span>done right.</span></h2></div><p>A straightforward process keeps the work clear, collaborative, and moving.</p></div>
      <div class="steps"><article><span class="step-count">01</span><div class="step-icon">✎</div><h3>Tell us the goal</h3><p>Share your challenge, deliverables, timing, and budget range.</p></article><article><span class="step-count">02</span><div class="step-icon">⌕</div><h3>Find the right fit</h3><p>We review your brief and identify suitable skills for the job.</p></article><article><span class="step-count">03</span><div class="step-icon">↗</div><h3>Make progress</h3><p>Agree on scope, communicate clearly, and review the work.</p></article></div>
    </section>
    <section class="cta-band"><div><div class="eyebrow eyebrow-light">HAVE A PROJECT IN MIND?</div><h2>Let's make the next step<br><span>your best one.</span></h2></div><button class="button button-lime" data-action="project">Start a project <span>↗</span></button><div class="cta-orb"></div></section>
  </main>`;
}

function servicesPage() {
  return `<main class="inner-page"><section class="inner-hero"><div class="eyebrow">OUR SERVICES</div><h1>Skills that move<br><span>work forward.</span></h1><p>Flexible data and digital support for businesses, teams, and founders.</p><button class="button button-dark" data-action="project">Discuss a project ↗</button></section><section class="section service-list">${services.map((s,i)=>`<article class="service-row"><div class="service-row-icon service-icon-${i}">${s.icon}</div><div><span class="eyebrow">SERVICE 0${i+1}</span><h2>${s.title}</h2><p>${s.desc}</p><div class="tag-row">${s.tags.map(t=>`<span>${t}</span>`).join('')}</div></div><button class="circle-arrow" data-action="project" aria-label="Request this service">↗</button></article>`).join('')}</section></main>`;
}

function expertsPage() {
  const experts = state.experts;
  const cards = experts.map((e,i)=>`<article class="expert-card" data-search="${escapeHtml([e.full_name,e.headline,...(e.skills||[])].join(' ').toLowerCase())}"><div class="expert-card-head"><div class="expert-avatar avatar-${['mint','blue','purple'][i%3]}">${escapeHtml(initials(e.full_name))}</div><span class="availability"><i></i> ${e.availability === 'available' ? 'Available' : 'Profile shared'}</span></div><h3>${escapeHtml(e.full_name)}</h3><p class="expert-role">${escapeHtml(e.headline || 'Digital specialist')}</p><p class="expert-bio">${escapeHtml(e.bio || '')}</p><div class="tag-row">${(e.skills||[]).map(skill=>`<span>${escapeHtml(skill)}</span>`).join('')}</div><div class="expert-card-foot"><b>Request a quote</b><button class="text-link" data-action="project">Request match ↗</button></div></article>`).join('');
  return `<main class="inner-page"><section class="inner-hero"><div class="eyebrow">THE EXPERT NETWORK</div><h1>Meet the minds<br><span>behind the work.</span></h1><p>Browse profiles shared by specialists who have chosen to appear in the VTech directory.</p><div class="search-bar"><span>⌕</span><input id="expert-search" placeholder="Search by role or skill..." aria-label="Search experts"><button class="button button-dark" data-action="project">Find my match</button></div></section><section class="section experts-grid" id="expert-list">${cards || '<div class="empty-state"><h3>No public expert profiles yet.</h3><p>Experts who choose to publish their profile will appear here. You can still send VTech a project brief.</p></div>'}</section></main>`;
}
function howPage() {
  return `<main class="inner-page"><section class="inner-hero"><div class="eyebrow">HOW IT WORKS</div><h1>Clear steps.<br><span>Better outcomes.</span></h1><p>A transparent process helps both clients and experts understand the work before it starts.</p></section><section class="section long-steps"><article><span>01</span><div><h2>Share a clear brief</h2><p>Describe your business problem, expected deliverables, deadline, and approximate budget. Do not include passwords, payment card data, or unnecessary personal information.</p></div></article><article><span>02</span><div><h2>Review the fit</h2><p>VTech reviews the request and identifies potential specialists. A match is a recommendation, not a guarantee of availability or results.</p></div></article><article><span>03</span><div><h2>Agree before work begins</h2><p>Confirm scope, price, ownership, confidentiality, milestones, and communication in writing before work starts.</p></div></article><article><span>04</span><div><h2>Review and complete</h2><p>Check deliverables against the agreed scope, document acceptance, and provide feedback.</p></div></article><div class="notice"><b>Launching responsibly</b><p>VTech is being prepared for launch. Pricing, payments, dispute handling, and specialist verification must be confirmed before those services are represented as fully operational.</p></div></section></main>`;
}

function dashboardPage() {
  if (!state.user) return `<main class="inner-page"><section class="inner-hero"><div class="eyebrow">YOUR WORKSPACE</div><h1>Sign in to your<br><span>VTech workspace.</span></h1><p>Manage your project requests and profile in one place.</p><button class="button button-dark" data-action="login">Log in to continue ↗</button></section></main>`;
  const projects = state.projects;
  return `<main class="dashboard-page"><div class="dashboard-heading"><div><div class="eyebrow">YOUR WORKSPACE</div><h1>Good to have you here, <span>${escapeHtml((state.profile?.full_name || state.user.email || 'there').split(' ')[0])}.</span></h1><p>Keep track of your VTech project activity.</p></div><button class="button button-dark" data-action="project">+ New project</button></div>
    <div class="dashboard-stats"><div><small>PROJECT REQUESTS</small><b>${projects.length}</b><span>Submitted by you</span></div><div><small>IN REVIEW</small><b>${projects.filter(p=>p.status==='submitted'||p.status==='reviewing').length}</b><span>Awaiting next steps</span></div><div><small>ACCOUNT</small><b class="stat-word">${state.profile?.role || 'client'}</b><span>Your access role</span></div></div>
    <section class="dashboard-panel"><div class="panel-heading"><div><h2>Your projects</h2><p>Requests submitted through your account.</p></div><span class="panel-count">${projects.length} total</span></div>
      ${projects.length ? `<div class="project-table"><div class="project-table-head"><span>PROJECT</span><span>SERVICE</span><span>STATUS</span><span>SUBMITTED</span></div>${projects.map(p=>`<div class="project-table-row"><b>${escapeHtml(p.title)}</b><span>${escapeHtml(p.service_type || 'General')}</span><span class="project-status">${escapeHtml(p.status || 'submitted')}</span><span>${p.created_at ? new Date(p.created_at).toLocaleDateString() : 'Just now'}</span></div>`).join('')}</div>` : `<div class="empty-state"><span>⌁</span><h3>Your next project starts here.</h3><p>Submit a brief and we'll have a starting point for a conversation.</p><button class="button button-dark" data-action="project">Submit your first project ↗</button></div>`}
    </section></main>`;
}

function modalMarkup() {
  if (!state.modal) return '';
  const modal = state.modal;
  if (modal === 'login' || modal === 'signup') {
    const signup = modal === 'signup';
    return `<div class="modal-backdrop" data-action="backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close" aria-label="Close">×</button><div class="modal-logo">V<span>•</span></div><div class="eyebrow">${signup ? 'JOIN THE NETWORK' : 'WELCOME BACK'}</div><h2 id="modal-title">${signup ? 'Create your account.' : 'Good to see you again.'}</h2><p>${signup ? 'Start with a client or expert account. Admin access is assigned separately.' : 'Sign in to continue to your workspace.'}</p>
      <form id="auth-form" data-mode="${modal}">${signup ? `<label>Full name<input name="full_name" autocomplete="name" required minlength="2" placeholder="Your full name"></label><label>Account type<select name="role"><option value="client">I need a specialist</option><option value="expert">I am an expert</option></select></label>` : ''}
      <label>Email address<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label>
      <label>Password<input type="password" name="password" required minlength="8" autocomplete="${signup?'new-password':'current-password'}" placeholder="At least 8 characters"></label>
      <button class="button button-dark button-full" type="submit">${signup ? 'Create account' : 'Log in'} <span>↗</span></button></form>
      <div class="modal-switch">${signup ? 'Already have an account?' : 'New to VTech?'} <button data-action="${signup?'login':'signup'}">${signup ? 'Log in' : 'Create an account'}</button></div>
      ${!hasSupabaseConfig ? `<div class="demo-warning">Preview mode: connect Supabase to enable real accounts.</div>` : ''}</section></div>`;
  }
  if (modal === 'project') {
    return `<div class="modal-backdrop" data-action="backdrop"><section class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close" aria-label="Close">×</button><div class="eyebrow">LET'S GET STARTED</div><h2 id="modal-title">Tell us about your project.</h2><p>Share the essentials. We can clarify the details together.</p>
      <form id="project-form"><div class="form-grid"><label>Project title<input name="title" required minlength="4" maxlength="120" placeholder="e.g. Sales dashboard for my shop"></label><label>Service needed<select name="service_type" required><option value="">Choose a service</option><option>Data & analytics</option><option>Web & software</option><option>AI data services</option><option>Other / not sure</option></select></label>
      <label>Budget range<select name="budget_range"><option>Not sure yet</option><option>Under KSh 5,000</option><option>KSh 5,000–20,000</option><option>KSh 20,000–50,000</option><option>KSh 50,000+</option></select></label><label>Preferred timeline<select name="timeline"><option>Flexible</option><option>Within 1 week</option><option>Within 2–4 weeks</option><option>Within 1–3 months</option></select></label></div>
      <label>Project description<textarea name="description" required minlength="20" maxlength="5000" rows="5" placeholder="What are you trying to achieve? What would a successful result look like?"></textarea></label>
      ${state.user ? '' : `<div class="form-grid"><label>Your name<input name="contact_name" required placeholder="Full name"></label><label>Email address<input type="email" name="contact_email" required placeholder="you@example.com"></label></div>`}
      <label class="consent-label"><input type="checkbox" name="consent" required><span>I agree that VTech may use these details to respond to this project enquiry. I have not included passwords or sensitive personal data.</span></label>
      <button class="button button-dark button-full" type="submit">Submit project brief <span>↗</span></button></form>
      ${!hasSupabaseConfig ? `<div class="demo-warning">Preview mode: project submissions are not sent to a server until the backend is connected.</div>` : ''}</section></div>`;
  }
  if (modal === 'expert-profile' && state.profile?.role === 'expert') {
    const profile = state.profile;
    return `<div class="modal-backdrop" data-action="backdrop"><section class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close" aria-label="Close">Ã—</button><div class="eyebrow">EXPERT PROFILE</div><h2 id="modal-title">Share your skills.</h2><p>Your profile appears in the public directory only when you opt in.</p><form id="expert-profile-form"><label>Full name<input name="full_name" required minlength="2" maxlength="120" value="${escapeHtml(profile.full_name || '')}"></label><label>Professional headline<input name="headline" maxlength="160" placeholder="e.g. Data analyst" value="${escapeHtml(profile.headline || '')}"></label><label>Skills, separated by commas<input name="skills" maxlength="500" placeholder="Excel, SQL, Power BI" value="${escapeHtml((profile.skills || []).join(', '))}"></label><label>Short bio<textarea name="bio" maxlength="2000" rows="4">${escapeHtml(profile.bio || '')}</textarea></label><label>Availability<select name="availability"><option value="available" ${profile.availability === 'available' ? 'selected' : ''}>Available</option><option value="busy" ${profile.availability === 'busy' ? 'selected' : ''}>Busy</option><option value="not_specified" ${!profile.availability || profile.availability === 'not_specified' ? 'selected' : ''}>Not specified</option></select></label><label class="consent-label"><input type="checkbox" name="public_listing" ${profile.public_listing ? 'checked' : ''}><span>Show my name, headline, bio, skills, and availability in the public VTech expert directory.</span></label><button class="button button-dark button-full" type="submit">Save profile</button></form></section></div>`;
  }
  return '';
}

function render() {
  const pages = { home: homePage, services: servicesPage, experts: expertsPage, how: howPage, dashboard: dashboardPage };
  app.innerHTML = `${header()}${(pages[state.view] || homePage)()}${footer()}${modalMarkup()}`;
  if (state.view === 'experts') {
    const input = $('#expert-search');
    input?.addEventListener('input', () => {
      const q = input.value.toLowerCase().trim();
      $$('.expert-card').forEach(card => card.hidden = !card.dataset.search.includes(q));
    });
  }
  renderToast();
}
function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

async function loadSession() {
  if (!hasSupabaseConfig) return;
  const { data } = await supabase.auth.getSession();
  state.user = data.session?.user || null;
  if (state.user) await loadProfile();
  supabase.auth.onAuthStateChange(async (_event, session) => {
    state.user = session?.user || null;
    if (state.user) await loadProfile(); else state.profile = null;
    if (state.view === 'dashboard') await loadProjects();
    render();
  });
  render();
}
async function loadProfile() {
  if (!state.user) return;
  const { data, error } = await supabase.from('profiles').select('id, full_name, role, headline, skills, bio, public_listing, availability').eq('id', state.user.id).maybeSingle();
  if (error) console.error('Profile load failed:', error.message);
  state.profile = data || { id: state.user.id, full_name: state.user.user_metadata?.full_name || '', role: 'client' };
}
async function loadProjects() {
  if (!hasSupabaseConfig || !state.user) return;
  const { data, error } = await supabase.from('projects').select('id, title, service_type, status, created_at').order('created_at', { ascending: false });
  if (error) { console.error('Project load failed:', error.message); toast('Could not load projects. Please try again.'); return; }
  state.projects = data || [];
}
async function loadExperts() {
  if (!hasSupabaseConfig) { state.experts = []; return; }
  const { data, error } = await supabase.from('expert_directory').select('id, full_name, headline, bio, skills, availability').order('full_name');
  if (error) {
    console.error('Expert directory load failed:', error.message);
    state.experts = [];
    toast('Could not load the expert directory. Please try again.');
    return;
  }
  state.experts = data || [];
}
async function handleAuth(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  const mode = form.dataset.mode;
  if (!hasSupabaseConfig) {
    toast('Backend not connected yet. Follow SETUP.md to enable real accounts.');
    return;
  }
  const button = $('button[type="submit"]', form);
  button.disabled = true; button.textContent = 'Please wait…';
  try {
    if (mode === 'signup') {
      const { data: result, error } = await supabase.auth.signUp({
        email: data.email.trim(), password: data.password,
        options: { data: { full_name: data.full_name.trim(), requested_role: data.role } }
      });
      if (error) throw error;
      if (result.session) {
        await loadProfile();
        state.modal = null; state.view = 'dashboard'; await loadProjects(); render();
        toast('Account created. Welcome to VTech.');
      } else {
        state.modal = null; render();
        toast('Check your email to confirm your account, then log in.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: data.email.trim(), password: data.password });
      if (error) throw error;
      state.modal = null; state.view = 'dashboard'; await loadProfile(); await loadProjects(); render();
      toast('You are signed in.');
    }
  } catch (err) {
    toast(err.message || 'Authentication failed. Please try again.');
  } finally {
    if (button.isConnected) button.disabled = false;
  }
}
async function handleProject(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  if (!hasSupabaseConfig) {
    toast('Preview only: connect Supabase to save this brief securely.');
    return;
  }
  if (!state.user) {
    // Store nothing in local storage; ask the visitor to create an account first.
    state.modal = 'signup'; render();
    toast('Create an account first, then submit your project.');
    return;
  }
  const button = $('button[type="submit"]', form);
  button.disabled = true; button.textContent = 'Submitting…';
  try {
    const { error } = await supabase.from('projects').insert({
      client_id: state.user.id,
      title: data.title.trim(),
      service_type: data.service_type,
      budget_range: data.budget_range,
      timeline: data.timeline,
      description: data.description.trim(),
      status: 'submitted'
    });
    if (error) throw error;
    state.modal = null;
    if (state.view === 'dashboard') await loadProjects();
    render();
    toast('Project submitted. You can track it in your dashboard.');
  } catch (err) {
    toast(err.message || 'Could not submit the project. Please try again.');
  } finally {
    if (button.isConnected) button.disabled = false;
  }
}
async function handleExpertProfile(form) {
  if (!hasSupabaseConfig || state.profile?.role !== 'expert') return;
  const data = Object.fromEntries(new FormData(form).entries());
  const button = $('button[type="submit"]', form);
  button.disabled = true;
  try {
    const { data: profile, error } = await supabase.from('profiles').update({
      full_name: data.full_name.trim(),
      headline: data.headline.trim(),
      bio: data.bio.trim(),
      skills: data.skills.split(',').map(skill => skill.trim()).filter(Boolean).slice(0, 30),
      availability: data.availability,
      public_listing: data.public_listing === 'on'
    }).eq('id', state.user.id).select('id, full_name, role, headline, skills, bio, public_listing, availability').single();
    if (error) throw error;
    state.profile = profile;
    state.modal = null;
    render();
    toast('Expert profile saved.');
  } catch (err) {
    toast(err.message || 'Could not save your profile.');
  } finally {
    if (button.isConnected) button.disabled = false;
  }
}

document.addEventListener('click', async event => {
  const viewButton = event.target.closest('[data-view]');
  if (viewButton) {
    event.preventDefault();
    state.view = viewButton.dataset.view; state.modal = null; state.menuOpen = false;
    if (state.view === 'dashboard') await loadProjects();
    if (state.view === 'experts') await loadExperts();
    render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === 'menu') state.menuOpen = !state.menuOpen;
  else if (action === 'login' || action === 'signup' || action === 'project' || action === 'expert-profile') state.modal = action;
  else if (action === 'close') state.modal = null;
  else if (action === 'backdrop' && event.target === actionButton) state.modal = null;
  else if (action === 'logout') {
    if (hasSupabaseConfig) {
      const { error } = await supabase.auth.signOut();
      if (error) { toast('Could not log out. Please try again.'); return; }
    }
    state.user = null; state.profile = null; state.projects = []; state.view = 'home'; toast('You are logged out.');
  } else return;
  render();
});
document.addEventListener('submit', async event => {
  if (event.target.id === 'auth-form') { event.preventDefault(); await handleAuth(event.target); }
  if (event.target.id === 'project-form') { event.preventDefault(); await handleProject(event.target); }
  if (event.target.id === 'expert-profile-form') { event.preventDefault(); await handleExpertProfile(event.target); }
});

render();
loadSession();

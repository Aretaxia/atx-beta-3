'use strict';

// Simple client-side store using localStorage
const Store = {
  key: 'aretaxia_agency_v1',
  load() {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? JSON.parse(raw) : this.seed();
    } catch (e) {
      console.warn('Resetting store due to parse error', e);
      return this.seed();
    }
  },
  save(data) {
    localStorage.setItem(this.key, JSON.stringify(data));
  },
  seed() {
    const seeded = {
      jobs: [
        {
          id: crypto.randomUUID(),
          title: 'Landing page redesign',
          category: 'Design',
          type: 'fixed',
          budget: 1500,
          description: 'Redesign marketing landing page in Figma and handoff responsive assets.',
          skills: ['Figma', 'UI/UX', 'Responsive'],
          createdAt: Date.now()
        },
        {
          id: crypto.randomUUID(),
          title: 'Build SaaS dashboard (React)',
          category: 'Development',
          type: 'hourly',
          budget: 45, // hourly
          description: 'Implement dashboard pages, charts, and auth flows in React.',
          skills: ['React', 'TypeScript', 'Chart.js'],
          createdAt: Date.now() - 86400000
        },
        {
          id: crypto.randomUUID(),
          title: 'Email marketing automation',
          category: 'Marketing',
          type: 'fixed',
          budget: 900,
          description: 'Set up email sequences, list segmentation, and analytics.',
          skills: ['Klaviyo', 'Copywriting', 'Analytics'],
          createdAt: Date.now() - 2 * 86400000
        }
      ],
      freelancers: [
        {
          id: crypto.randomUUID(),
          name: 'Ava Johnson',
          category: 'Design',
          rate: 65,
          bio: 'Product designer specializing in SaaS and fintech interfaces.',
          skills: ['Figma', 'Prototyping', 'Design Systems']
        },
        {
          id: crypto.randomUUID(),
          name: 'Liam Chen',
          category: 'Development',
          rate: 85,
          bio: 'Full-stack developer with React/Node and cloud experience.',
          skills: ['React', 'Node', 'AWS']
        },
        {
          id: crypto.randomUUID(),
          name: 'Sara Patel',
          category: 'Marketing',
          rate: 40,
          bio: 'Growth marketer focused on lifecycle, email, and activation.',
          skills: ['Lifecycle', 'Email', 'Analytics']
        }
      ],
      proposals: []
    };
    this.save(seeded);
    return seeded;
  }
};

const state = Store.load();

// DOM helpers
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// Render utilities
const formatBudget = (job) => job.type === 'hourly' ? `$${job.budget}/hr` : `$${job.budget}`;
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

// Tabs
function initTabs() {
  const tabs = $$('.tab');
  const panels = $$('.tab-panel');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
    panels.forEach(p => p.classList.remove('active'));
    t.classList.add('active');
    t.setAttribute('aria-selected', 'true');
    const id = t.dataset.tab;
    const panel = $('#tab-' + id);
    panel.classList.add('active');
  }));
}

// Search and filters
function matchesSearch(text, q) {
  return !q || text.toLowerCase().includes(q.toLowerCase());
}

function renderJobs() {
  const wrap = $('#jobsList');
  wrap.innerHTML = '';

  const q = $('#globalSearch').value.trim();
  const cat = $('#jobCategoryFilter').value;
  const bud = $('#jobBudgetFilter').value;
  const typ = $('#jobTypeFilter').value;

  let jobs = [...state.jobs].sort((a, b) => b.createdAt - a.createdAt);

  jobs = jobs.filter(j => {
    const s = [j.title, j.description, j.skills.join(', ')].join(' ');
    const okSearch = matchesSearch(s, q);
    const okCat = !cat || j.category === cat;
    const okType = !typ || j.type === typ;
    let okBud = true;
    if (bud === 'lt500') okBud = (j.type === 'fixed' && j.budget < 500) || (j.type === 'hourly' && j.budget < 25);
    if (bud === '500-2000') okBud = (j.type === 'fixed' && j.budget >= 500 && j.budget <= 2000) || (j.type === 'hourly' && j.budget >= 25 && j.budget <= 75);
    if (bud === 'gt2000') okBud = (j.type === 'fixed' && j.budget > 2000) || (j.type === 'hourly' && j.budget > 75);
    return okSearch && okCat && okType && okBud;
  });

  if (!jobs.length) {
    wrap.appendChild(el('div', 'empty', 'No jobs found.'));
    return;
  }

  jobs.forEach(job => {
    const card = el('div', 'card job-card');
    card.appendChild(el('h4', '', job.title));
    const meta = el('div', 'meta', `${job.category} • ${job.type === 'hourly' ? 'Hourly' : 'Fixed'} • ${formatBudget(job)}`);
    card.appendChild(meta);
    card.appendChild(el('p', 'desc', job.description));
    const tags = el('div', 'tags');
    job.skills.forEach(s => tags.appendChild(el('span', 'tag', s)));
    card.appendChild(tags);

    const actions = el('div', 'actions');
    const applyBtn = el('button', 'btn btn-small', 'Apply');
    applyBtn.addEventListener('click', () => openApply(job.id));
    actions.appendChild(applyBtn);
    card.appendChild(actions);

    wrap.appendChild(card);
  });
}

function renderFreelancers() {
  const wrap = $('#freelancersList');
  wrap.innerHTML = '';

  const q = $('#globalSearch').value.trim();
  const cat = $('#freelancerCategoryFilter').value;
  const rate = $('#freelancerRateFilter').value;

  let fs = [...state.freelancers];

  fs = fs.filter(f => {
    const s = [f.name, f.bio, f.skills.join(', ')].join(' ');
    const okSearch = matchesSearch(s, q);
    const okCat = !cat || f.category === cat;
    let okRate = true;
    if (rate === 'lt25') okRate = f.rate < 25;
    if (rate === '25-75') okRate = f.rate >= 25 && f.rate <= 75;
    if (rate === 'gt75') okRate = f.rate > 75;
    return okSearch && okCat && okRate;
  });

  if (!fs.length) {
    wrap.appendChild(el('div', 'empty', 'No freelancers found.'));
    return;
  }

  fs.forEach(f => {
    const card = el('div', 'card freelancer-card');
    card.appendChild(el('h4', '', f.name));
    const meta = el('div', 'meta', `${f.category} • $${f.rate}/hr`);
    card.appendChild(meta);
    card.appendChild(el('p', 'desc', f.bio));
    const tags = el('div', 'tags');
    f.skills.forEach(s => tags.appendChild(el('span', 'tag', s)));
    card.appendChild(tags);
    wrap.appendChild(card);
  });
}

function renderProposals() {
  const wrap = $('#proposalsList');
  wrap.innerHTML = '';

  const myProps = state.proposals.slice().reverse();
  if (!myProps.length) {
    wrap.appendChild(el('div', 'empty', 'You have no proposals yet. Apply to a job to see it here.'));
    return;
  }

  myProps.forEach(p => {
    const job = state.jobs.find(j => j.id === p.jobId);
    const card = el('div', 'card proposal-card');
    card.appendChild(el('h4', '', job ? job.title : 'Job'));
    card.appendChild(el('div', 'meta', `${p.createdAt ? new Date(p.createdAt).toLocaleString() : ''}`));
    card.appendChild(el('p', 'desc', p.cover));
    card.appendChild(el('div', 'meta', `Your bid: $${p.bid}`));
    wrap.appendChild(card);
  });
}

// Apply modal
function openApply(jobId) {
  const modal = $('#applyModal');
  modal.setAttribute('aria-hidden', 'false');
  modal.classList.add('open');
  const form = $('#applyForm');
  form.jobId.value = jobId;
  $('#applyMessage').textContent = '';
}

function closeApply() {
  const modal = $('#applyModal');
  modal.setAttribute('aria-hidden', 'true');
  modal.classList.remove('open');
  $('#applyForm').reset();
}

function bindEvents() {
  // Global search
  $('#globalSearch').addEventListener('input', () => {
    renderJobs();
    renderFreelancers();
  });
  $('#clearSearch').addEventListener('click', () => {
    $('#globalSearch').value = '';
    renderJobs();
    renderFreelancers();
  });

  // Job filters
  $('#jobCategoryFilter').addEventListener('change', renderJobs);
  $('#jobBudgetFilter').addEventListener('change', renderJobs);
  $('#jobTypeFilter').addEventListener('change', renderJobs);

  // Freelancer filters
  $('#freelancerCategoryFilter').addEventListener('change', renderFreelancers);
  $('#freelancerRateFilter').addEventListener('change', renderFreelancers);

  // Post job
  $('#postJobForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const job = {
      id: crypto.randomUUID(),
      title: fd.get('title').trim(),
      category: fd.get('category'),
      type: fd.get('type'),
      budget: Number(fd.get('budget')),
      description: fd.get('description').trim(),
      skills: (fd.get('skills') || '').split(',').map(s => s.trim()).filter(Boolean),
      createdAt: Date.now()
    };
    state.jobs.push(job);
    Store.save(state);
    $('#postJobMessage').textContent = 'Job posted! You can find it under Browse Jobs.';
    e.currentTarget.reset();
    // Switch to Jobs tab
    $$('.tab').forEach(t => t.classList.remove('active'));
    $$('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelector('.tab[data-tab="jobs"]').classList.add('active');
    $('#tab-jobs').classList.add('active');
    renderJobs();
  });

  // Apply modal controls
  $('#closeApply').addEventListener('click', closeApply);
  $('#applyModal').addEventListener('click', (e) => {
    if (e.target.id === 'applyModal') closeApply();
  });
  $('#applyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const prop = {
      id: crypto.randomUUID(),
      jobId: fd.get('jobId'),
      cover: fd.get('cover').toString().trim(),
      bid: Number(fd.get('bid')),
      createdAt: Date.now()
    };
    state.proposals.push(prop);
    Store.save(state);
    $('#applyMessage').textContent = 'Proposal submitted!';
    setTimeout(() => {
      closeApply();
      renderProposals();
    }, 600);
  });
}

function init() {
  initTabs();
  bindEvents();
  renderJobs();
  renderFreelancers();
  renderProposals();
}

document.addEventListener('DOMContentLoaded', init);

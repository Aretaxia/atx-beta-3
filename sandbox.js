'use strict';

// Local storage store for Sandbox
const SBStore = {
  key: 'aretaxia_sandbox_v1',
  load() {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? JSON.parse(raw) : this.seed();
    } catch (e) {
      console.warn('Resetting Sandbox store due to parse error', e);
      return this.seed();
    }
  },
  save(data) { localStorage.setItem(this.key, JSON.stringify(data)); },
  seed() {
    const seeded = {
      projects: [
        {
          id: crypto.randomUUID(),
          title: 'ClipMind — AI video highlights',
          category: 'AI/ML',
          status: 'building',
          description: 'Summarize long videos into short clips using LLMs and scene detection.',
          video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          tags: ['ai', 'video', 'summarization'],
          skills: ['nextjs', 'python', 'opencv'],
          collabs: ['Sam'],
          createdAt: Date.now() - 2*86400000,
          upvotes: 12,
          bookmarks: 0,
          owner: 'me',
          updates: [
            { id: crypto.randomUUID(), text: 'Prototype scene detection working. Next: speaker diarization.', attachments: ['https://example.com/doc1'], createdAt: Date.now() - 86400000 }
          ],
          comments: []
        },
        {
          id: crypto.randomUUID(),
          title: 'TaskForge — Team Kanban with AI',
          category: 'Development',
          status: 'idea',
          description: 'Lightweight Kanban with AI task breakdown and sprint planning.',
          video: '',
          tags: ['productivity', 'kanban'],
          skills: ['react', 'openai'],
          collabs: ['Ava', 'Lee'],
          createdAt: Date.now() - 4*86400000,
          upvotes: 7,
          bookmarks: 0,
          owner: 'me',
          updates: [],
          comments: []
        }
      ],
      bookmarks: [],
      myProjectIds: []
    };
    // mark seeded as mine
    seeded.myProjectIds = seeded.projects.filter(p => p.owner === 'me').map(p => p.id);
    this.save(seeded);
    return seeded;
  }
};

const sb = SBStore.load();

// Showcase lock: restrict Explore grid to exactly these demo videos (by URL)
const SHOWCASE_LOCK = false;
const SHOWCASE_URLS = [
  'https://youtu.be/CzPY8wIvv9A?si=OSA-f0p_fKzCvuvB',
  'https://youtu.be/0F9-AYO4grQ?si=Po36nJsKRxlfj58S',
  'https://youtu.be/k0EO-V_KsMA?si=a6BmcaCES95El686'
];

// Helpers
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const el = (tag, cls, html) => { const n=document.createElement(tag); if(cls) n.className=cls; if(html!==undefined) n.innerHTML=html; return n; };
const timeAgo = (ts) => {
  const s = Math.floor((Date.now()-ts)/1000);
  if (s<60) return `${s}s ago`;
  const m = Math.floor(s/60); if(m<60) return `${m}m ago`;
  const h = Math.floor(m/60); if(h<24) return `${h}h ago`;
  const d = Math.floor(h/24); return `${d}d ago`;
};

// Insert a demo video project once if not already present
function normalizeVideoKey(url){
  try{
    const u = new URL(url);
    if(u.hostname.includes('youtube.com')){
      const id = u.searchParams.get('v');
      return id ? `yt:${id}` : url;
    }
    if(u.hostname.includes('youtu.be')){
      const id = u.pathname.replace(/^\//,'');
      return id ? `yt:${id}` : url;
    }
    if(u.hostname.includes('vimeo.com')){
      const id = u.pathname.split('/').pop();
      return id ? `vimeo:${id}` : url;
    }
    return url;
  }catch{ return url; }
}

function ensureDemoVideo(url){
  const key = normalizeVideoKey(url);
  const exists = sb.projects.some(p => normalizeVideoKey(p.video||'') === key);
  if(exists) return;
  const proj = {
    id: crypto.randomUUID(),
    title: 'Community Demo',
    category: 'Other',
    status: 'building',
    description: 'A demo video added by the community.',
    video: url,
    tags: ['demo'],
    skills: [],
    collabs: [],
    createdAt: Date.now(),
    upvotes: 0,
    bookmarks: 0,
    owner: 'me',
    updates: [],
    comments: []
  };
  sb.projects.push(proj);
  if(!sb.myProjectIds.includes(proj.id)) sb.myProjectIds.push(proj.id);
  SBStore.save(sb);
}

// Tabs
function initTabs() {
  const tabs = $$('.tab');
  const panels = $$('.tab-panel');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-selected','false'); });
    panels.forEach(p => p.classList.remove('active'));
    t.classList.add('active');
    t.setAttribute('aria-selected','true');
    $('#tab-'+t.dataset.tab).classList.add('active');
  }));
}

// Video embed
function videoEmbed(url){
  if(!url) return '';
  try{
    const u = new URL(url);
    if(u.hostname.includes('youtube.com')){
      const id = u.searchParams.get('v');
      if(id) return `<div class="video"><iframe src="https://www.youtube.com/embed/${id}" title="YouTube video" frameborder="0" allowfullscreen></iframe></div>`;
    }
    if(u.hostname.includes('youtu.be')){
      const id = u.pathname.slice(1);
      if(id) return `<div class="video"><iframe src="https://www.youtube.com/embed/${id}" title="YouTube video" frameborder="0" allowfullscreen></iframe></div>`;
    }
    if(u.hostname.includes('vimeo.com')){
      const id = u.pathname.split('/').pop();
      if(id) return `<div class="video"><iframe src="https://player.vimeo.com/video/${id}" frameborder="0" allowfullscreen></iframe></div>`;
    }
    // fallback html5 video
    return `<div class="video"><video controls src="${url}"></video></div>`;
  }catch(e){
    return '';
  }
}

// Helpers for gallery layout
function youtubeId(url){
  try{
    const u = new URL(url);
    if(u.hostname.includes('youtube.com')) return u.searchParams.get('v');
    if(u.hostname.includes('youtu.be')) return u.pathname.replace(/^\//,'');
    return '';
  }catch{ return ''; }
}
function videoThumb(url){
  const id = youtubeId(url);
  if(id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  return '';
}
function initials(name){
  if(!name) return 'A';
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0]||'')).toUpperCase();
}

// Render project card (clean gallery style)
function projectCard(p){
  const card = el('div','card project-card hover-elevate');

  // Title row with chips
  const head = el('div','project-head');
  head.appendChild(el('h4','project-title', p.title));
  const chips = el('div','chips');
  chips.appendChild(el('span','chip chip-soft', p.category));
  chips.appendChild(el('span','chip chip-accent', p.status.charAt(0).toUpperCase()+p.status.slice(1)));
  head.appendChild(chips);
  card.appendChild(head);

  // Video thumbnail with play overlay
  const thumb = el('div','video-thumb');
  const src = videoThumb(p.video||'');
  if(src) thumb.style.backgroundImage = `url('${src}')`;
  const play = el('div','play-overlay','▶');
  thumb.appendChild(play);
  // Inline playback when clicking the thumbnail/play overlay
  thumb.addEventListener('click', (e)=>{ e.stopPropagation(); playInline(p, thumb); });
  card.appendChild(thumb);

  // Description
  card.appendChild(el('p','desc clamp-2', p.description));

  // Footer with creator and actions
  const foot = el('div','card-foot');
  const creator = el('div','creator');
  const name = (p.collabs && p.collabs[0]) || 'Creator';
  const avatar = el('div','avatar', initials(name));
  creator.appendChild(avatar);
  const metaWrap = el('div','creator-meta');
  metaWrap.appendChild(el('div','creator-name', name));
  metaWrap.appendChild(el('div','meta', timeAgo(p.createdAt)));
  creator.appendChild(metaWrap);
  foot.appendChild(creator);

  const actions = el('div','card-actions');
  const up = el('button','btn btn-small','▲ '+p.upvotes);
  const bm = el('button','btn btn-small', sb.bookmarks.includes(p.id) ? '★' : '☆');
  up.addEventListener('click', (e)=>{ e.stopPropagation(); p.upvotes++; SBStore.save(sb); renderAll(); });
  bm.addEventListener('click', (e)=>{ e.stopPropagation(); const i=sb.bookmarks.indexOf(p.id); if(i>=0) sb.bookmarks.splice(i,1); else sb.bookmarks.push(p.id); SBStore.save(sb); renderAll(); });
  actions.appendChild(up); actions.appendChild(bm);
  foot.appendChild(actions);

  card.appendChild(foot);
  // entire card opens project on click (except action buttons)
  card.addEventListener('click', (e)=>{ if(e.target.tagName !== 'BUTTON') openProject(p.id); });
  return card;
}

// Swap the thumbnail for an embedded inline player
function playInline(project, thumbEl){
  if (!project.video) return;
  // If already playing, do nothing
  if (thumbEl.dataset.playing === '1') return;
  thumbEl.dataset.playing = '1';
  const wrapper = el('div', 'video-embed');
  wrapper.innerHTML = videoEmbed(project.video);
  // Add a small close button to collapse back to thumbnail
  const close = el('button','inline-close','✕');
  close.addEventListener('click', (e)=>{
    e.stopPropagation();
    // restore thumbnail
    wrapper.replaceWith(thumbEl);
    delete thumbEl.dataset.playing;
  });
  wrapper.appendChild(close);
  // Replace the thumbnail with the player
  thumbEl.replaceWith(wrapper);
}

function renderExplore(){
  const grid = $('#projectsGrid');
  grid.innerHTML='';
  const q = $('#sbSearch').value.trim().toLowerCase();
  const cat = $('#sbCategory').value;
  const status = $('#sbStatus').value;
  const sort = $('#sbSort').value;

  let list = [...sb.projects];
  // If showcase lock is enabled, restrict to the specific demo videos (in defined order)
  if (SHOWCASE_LOCK) {
    const keys = SHOWCASE_URLS.map(normalizeVideoKey);
    list = list.filter(p => keys.includes(normalizeVideoKey(p.video||'')));
    list.sort((a,b)=> keys.indexOf(normalizeVideoKey(a.video||'')) - keys.indexOf(normalizeVideoKey(b.video||'')));
  }
  if(q){ list = list.filter(p => [p.title, p.description, (p.tags||[]).join(','), (p.skills||[]).join(',')].join(' ').toLowerCase().includes(q)); }
  if(cat){ list = list.filter(p => p.category === cat); }
  if(status){ list = list.filter(p => p.status === status); }
  if(!SHOWCASE_LOCK){
    if(sort==='latest') list.sort((a,b)=> b.createdAt - a.createdAt);
    if(sort==='most-upvoted') list.sort((a,b)=> b.upvotes - a.upvotes);
    if(sort==='trending') list.sort((a,b)=> (b.upvotes/(1+((Date.now()-b.createdAt)/86400000))) - (a.upvotes/(1+((Date.now()-a.createdAt)/86400000))));
  }

  if(!list.length){ grid.appendChild(el('div','empty','No projects found.')); return; }
  list.forEach(p => grid.appendChild(projectCard(p)));
}

function renderMine(){
  const grid = $('#myProjects');
  grid.innerHTML='';
  const mine = sb.projects.filter(p => sb.myProjectIds.includes(p.id));
  if(!mine.length){ grid.appendChild(el('div','empty','No projects yet. Publish one in New Project.')); return; }
  mine.forEach(p => grid.appendChild(projectCard(p)));
}

function renderBookmarks(){
  const grid = $('#myBookmarks');
  grid.innerHTML='';
  const bms = sb.projects.filter(p => sb.bookmarks.includes(p.id));
  if(!bms.length){ grid.appendChild(el('div','empty','No bookmarks yet. Bookmark projects to see them here.')); return; }
  bms.forEach(p => grid.appendChild(projectCard(p)));
}

// Project detail modal
function openProject(id){
  const p = sb.projects.find(x=>x.id===id);
  if(!p) return;
  const modal = $('#projectModal');
  modal.setAttribute('aria-hidden','false');
  modal.classList.add('open');

  const detail = $('#projectDetail');
  detail.innerHTML='';
  if(p.video) detail.innerHTML += videoEmbed(p.video);
  detail.appendChild(el('h2','', p.title));
  detail.appendChild(el('div','meta', `${p.category} • ${p.status} • ${timeAgo(p.createdAt)}`));
  detail.appendChild(el('p','desc', p.description));

  const row = el('div','detail-row');
  const tags = el('div','tags'); (p.tags||[]).forEach(t=> tags.appendChild(el('span','tag', t)));
  const skills = el('div','tags'); (p.skills||[]).forEach(s=> skills.appendChild(el('span','tag', s)));
  const collabs = el('div','tags'); (p.collabs||[]).forEach(c=> collabs.appendChild(el('span','tag', c)));
  row.appendChild(el('div','', '<strong>Tags</strong>')); row.appendChild(tags);
  row.appendChild(el('div','', '<strong>Skills</strong>')); row.appendChild(skills);
  row.appendChild(el('div','', '<strong>Collaborators</strong>')); row.appendChild(collabs);
  detail.appendChild(row);

  // Render updates
  renderUpdates(p);
  $('#addUpdateForm').projectId.value = p.id;
  $('#addUpdateMsg').textContent = '';
}

function closeProject(){
  const modal = $('#projectModal');
  modal.setAttribute('aria-hidden','true');
  modal.classList.remove('open');
  $('#projectDetail').innerHTML='';
  $('#updatesList').innerHTML='';
  $('#addUpdateForm').reset();
}

function renderUpdates(p){
  const list = $('#updatesList');
  list.innerHTML='';
  const updates = (p.updates||[]).slice().sort((a,b)=> b.createdAt - a.createdAt);
  if(!updates.length){ list.appendChild(el('div','empty','No updates yet.')); return; }
  updates.forEach(u => {
    const card = el('div','card update-card');
    card.appendChild(el('div','meta', timeAgo(u.createdAt)));
    card.appendChild(el('p','desc', u.text));
    if(u.attachments && u.attachments.length){
      const at = el('div','attachments');
      u.attachments.forEach(a => {
        const isImg = /\.(png|jpe?g|gif|webp|svg)$/i.test(a);
        const link = el('a','attachment', isImg ? `<img src="${a}" alt="attachment">` : a);
        link.href = a; link.target = '_blank';
        at.appendChild(link);
      });
      card.appendChild(at);
    }
    list.appendChild(card);
  });
}

// New project form
function bindEvents(){
  // search controls
  $('#sbSearch').addEventListener('input', renderExplore);
  $('#sbCategory').addEventListener('change', renderExplore);
  $('#sbStatus').addEventListener('change', renderExplore);
  $('#sbSort').addEventListener('change', renderExplore);
  $('#sbClear').addEventListener('click', ()=>{ $('#sbSearch').value=''; $('#sbCategory').value=''; $('#sbStatus').value=''; renderExplore(); });

  // close modal
  $('#closeProject').addEventListener('click', closeProject);
  $('#projectModal').addEventListener('click', (e)=>{ if(e.target.id==='projectModal') closeProject(); });

  // add update (requires auth)
  $('#addUpdateForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    await window.requireAuth(async ()=>{
      const fd = new FormData(e.currentTarget);
      const pid = fd.get('projectId');
      const p = sb.projects.find(x=>x.id===pid);
      if(!p) return;
      const att = (fd.get('attachments')||'').toString().split(',').map(s=>s.trim()).filter(Boolean);
      const upd = { id: crypto.randomUUID(), text: fd.get('text').toString().trim(), attachments: att, createdAt: Date.now() };
      p.updates = p.updates || []; p.updates.push(upd);
      SBStore.save(sb);
      $('#addUpdateMsg').textContent = 'Update posted!';
      e.currentTarget.reset();
      renderUpdates(p);
    });
  });

  // new project (requires auth)
  (function(){
    let publishing = false;
    $('#newProjectForm').addEventListener('submit', async (e)=>{
      e.preventDefault();
      if (publishing) return; publishing = true;
      const formEl = e.currentTarget; // capture form element before any await
      const submitBtn = formEl.querySelector('.btn');
      const msg = $('#newProjectMsg');
      submitBtn.disabled = true; msg.textContent = '';
      try {
        await window.requireAuth(async ()=>{
          const fd = new FormData(formEl);
          const proj = {
            id: crypto.randomUUID(),
            title: (fd.get('title')||'').toString().trim(),
            category: fd.get('category')||'Other',
            status: fd.get('status')||'idea',
            description: (fd.get('description')||'').toString().trim(),
            video: (fd.get('video')||'').toString().trim(),
            tags: (fd.get('tags')||'').toString().split(',').map(s=>s.trim()).filter(Boolean),
            skills: (fd.get('skills')||'').toString().split(',').map(s=>s.trim()).filter(Boolean),
            collabs: (fd.get('collabs')||'').toString().split(',').map(s=>s.trim()).filter(Boolean),
            createdAt: Date.now(),
            upvotes: 0,
            bookmarks: 0,
            owner: 'me',
            updates: [],
            comments: []
          };
          if (!Array.isArray(sb.myProjectIds)) sb.myProjectIds = [];
          sb.projects.push(proj);
          if(!sb.myProjectIds.includes(proj.id)) sb.myProjectIds.push(proj.id);
          SBStore.save(sb);
          msg.textContent = 'Project published!';
          formEl.reset();
          // Always switch to My Projects so filters in Explore don't hide the new project
          $$('.tab').forEach(t=>t.classList.remove('active'));
          $$('.tab-panel').forEach(p=>p.classList.remove('active'));
          document.querySelector('.tab[data-tab="mine"]').classList.add('active');
          $('#tab-mine').classList.add('active');
          renderAll();
          // Scroll the active grid into view
          setTimeout(()=>{
            const grid = $('#myProjects');
            grid?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 50);
        });
      } catch (err) {
        console.error('Publish project failed:', err);
        msg.textContent = err?.message || 'Failed to publish. Check console for details.';
      }
      if (!msg.textContent) { msg.textContent = 'Please sign in to publish.'; }
      publishing = false; submitBtn.disabled = false;
    });
  })();
}

function renderAll(){
  renderExplore();
  renderMine();
  renderBookmarks();
}

function init(){
  initTabs();
  bindEvents();
  // Add the requested demo video once if missing
  ensureDemoVideo('https://youtu.be/CzPY8wIvv9A?si=OSA-f0p_fKzCvuvB');
  ensureDemoVideo('https://youtu.be/0F9-AYO4grQ?si=Po36nJsKRxlfj58S');
  ensureDemoVideo('https://youtu.be/k0EO-V_KsMA?si=a6BmcaCES95El686');
  renderAll();
}

document.addEventListener('DOMContentLoaded', init);

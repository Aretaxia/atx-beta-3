'use strict';
// Basic auth UI logic for Supabase on the Sandbox page

(function(){
  const $ = (sel, root=document) => root.querySelector(sel);

  const authBtn = $('#authBtn');
  const authAvatar = $('#authAvatar');
  const authModal = $('#authModal');
  const closeAuth = $('#closeAuth');
  const authForm = $('#authForm');
  const authMsg = $('#authMsg');
  const signInBtn = $('#authSignIn');
  const signUpBtn = $('#authSignUp');
  let busy = false;

  function openAuth(){ authModal.classList.add('open'); authModal.setAttribute('aria-hidden','false'); }
  function closeAuthModal(){ authModal.classList.remove('open'); authModal.setAttribute('aria-hidden','true'); authMsg.textContent=''; }

  document.addEventListener('open-auth', openAuth);

  closeAuth?.addEventListener('click', closeAuthModal);
  authModal?.addEventListener('click', (e)=>{ if(e.target===authModal) closeAuthModal(); });

  // Toggle header UI based on session
  async function refreshAuthUI(){
    if (!window.sb) { return; }
    const { data } = await window.sb.auth.getSession();
    const user = data.session?.user;
    if (user) {
      // Signed in
      authBtn.textContent = 'Sign out';
      authAvatar.style.display = 'block';
      authAvatar.title = user.email || 'Signed in';
    } else {
      // Signed out
      authBtn.textContent = 'Sign in';
      authAvatar.style.display = 'none';
      authAvatar.title = '';
    }
  }

  // Header button behavior
  authBtn?.addEventListener('click', async ()=>{
    if (!window.sb) { openAuth(); return; }
    try {
      const { data } = await window.sb.auth.getSession();
      if (data.session?.user) {
        await window.sb.auth.signOut();
        await refreshAuthUI();
      } else {
        openAuth();
      }
    } catch (e) {
      openAuth();
    }
  });

  // Sign in
  authForm?.addEventListener('submit', async (e)=>{
    e.preventDefault();
    if (busy) return; busy = true;
    signInBtn.disabled = true; signUpBtn.disabled = true;
    const fd = new FormData(authForm);
    const email = fd.get('email');
    const password = fd.get('password');
    authMsg.textContent = 'Signing in...';
    try {
      const client = window.ensureSb();
      if (!client) { authMsg.textContent = 'Supabase not ready. Please reload the page.'; return; }
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) { authMsg.textContent = error.message; return; }
      authMsg.textContent = 'Signed in!';
      setTimeout(()=>{ closeAuthModal(); refreshAuthUI(); }, 400);
    } catch (err) {
      authMsg.textContent = err?.message || 'Sign in failed. Please try again.';
    } finally {
      busy = false; signInBtn.disabled = false; signUpBtn.disabled = false;
    }
  });

  // Sign up
  signUpBtn?.addEventListener('click', async ()=>{
    if (busy) return; busy = true;
    signInBtn.disabled = true; signUpBtn.disabled = true;
    const fd = new FormData(authForm);
    const email = fd.get('email');
    const password = fd.get('password');
    authMsg.textContent = 'Creating account...';
    try {
      const client = window.ensureSb();
      if (!client) { authMsg.textContent = 'Supabase not ready. Please reload the page.'; return; }
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) { authMsg.textContent = error.message; return; }
      const needsConfirm = !data.user?.confirmed_at;
      authMsg.textContent = needsConfirm ? 'Account created. Check your email to confirm.' : 'Account created! You can sign in now.';
    } catch (err) {
      authMsg.textContent = err?.message || 'Sign up failed. Please try again.';
    } finally {
      busy = false; signInBtn.disabled = false; signUpBtn.disabled = false;
    }
  });

  // Listen to auth state changes (guard if client not ready yet)
  (function registerAuthListener(){
    const client = window.ensureSb && window.ensureSb();
    if (client && client.auth && typeof client.auth.onAuthStateChange === 'function') {
      client.auth.onAuthStateChange((_event, _session) => { refreshAuthUI(); });
    } else {
      window.addEventListener('load', () => {
        const c = window.ensureSb && window.ensureSb();
        if (c && c.auth && typeof c.auth.onAuthStateChange === 'function') {
          c.auth.onAuthStateChange((_event, _session) => { refreshAuthUI(); });
          refreshAuthUI();
        }
      }, { once: true });
    }
  })();

  // Initial
  refreshAuthUI();
})();

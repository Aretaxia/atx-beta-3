'use strict';
// Initialize Supabase client (loaded after CDN script)
// Do NOT overwrite the global supabase factory; create a dedicated client instead.
window.SUPABASE_URL = 'https://puapogomsynglbvuxhvy.supabase.co';
window.SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB1YXBvZ29tc3luZ2xidnV4aHZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NjIzMjAsImV4cCI6MjA3NDEzODMyMH0.hyHNkYROi9jz9Pcgh4xuomJ-eY5SIsOBBs_cEOUmiKg';

window.ensureSb = function ensureSb(){
  if (!window.sb && typeof supabase !== 'undefined') {
    window.sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  }
  return window.sb;
};

window.sb = window.sb || window.ensureSb();

// Helper to get current session quickly
async function getSession() {
  const client = window.ensureSb();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session;
}

// Expose a simple requireAuth utility
window.requireAuth = async function(onAuthed) {
  const session = await getSession();
  if (session && session.user) {
    return onAuthed && onAuthed(session);
  }
  // Ask UI layer to open the auth modal
  document.dispatchEvent(new CustomEvent('open-auth'));
};

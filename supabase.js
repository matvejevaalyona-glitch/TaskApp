// ─────────────────────────────────────────────────────────
//  supabase.js — Supabase client configuration
//
//  This file sets up the connection to your Supabase project.
//  It must be loaded AFTER the supabase-js CDN script in
//  index.html, and BEFORE script.js.
// ─────────────────────────────────────────────────────────

// ── Your Supabase project credentials ────────────────────
// Found in: Supabase Dashboard → Project Settings → API

// Project URL
const SUPABASE_URL = "https://eqxwgtpzksgpvqrfykpn.supabase.co";

// Anon (public) key — safe to use in frontend code.
// It only has the limited permissions you set in Supabase policies.
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxeHdndHB6a3NncHZxcmZ5a3BuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4ODc1MjAsImV4cCI6MjA4NjQ2MzUyMH0.7SpMuB1MvruWwsJygENYlcYme-M_oPp4Tjf30tumv9g";

// ── Create the Supabase client ────────────────────────────
// "createClient" comes from the supabase-js <script> in index.html.
// We name the result "db" so queries read naturally:
//   db.from("tasks").select("*")
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

import express from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_KEY

// Fall back to local JSON files if Supabase env vars not set (local dev)
const useSupabase = !!(SUPABASE_URL && SUPABASE_KEY)
let supabase
if (useSupabase) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  console.log('Using Supabase for storage')
} else {
  console.log('Using local JSON files for storage')
  const DATA_DIR = join(__dirname, 'data')
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR)
  const PLAYERS_FILE = join(DATA_DIR, 'players.json')
  const ROTATIONS_FILE = join(DATA_DIR, 'rotations.json')
  if (!existsSync(PLAYERS_FILE)) writeFileSync(PLAYERS_FILE, '[]')
  if (!existsSync(ROTATIONS_FILE)) writeFileSync(ROTATIONS_FILE, '[]')
}

const app = express()
app.use(cors())
app.use(express.json())

// --- Storage helpers ---

async function getData(key) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('store')
      .select('value')
      .eq('key', key)
      .single()
    if (error || !data) return []
    return data.value
  } else {
    const file = join(__dirname, 'data', `${key}.json`)
    try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return [] }
  }
}

async function setData(key, value) {
  if (useSupabase) {
    const { error } = await supabase
      .from('store')
      .upsert({ key, value }, { onConflict: 'key' })
    if (error) throw error
  } else {
    const file = join(__dirname, 'data', `${key}.json`)
    writeFileSync(file, JSON.stringify(value, null, 2))
  }
}

// --- API routes ---

app.get('/api/players', async (req, res) => {
  try { res.json(await getData('players')) }
  catch (e) { res.status(500).json({ error: e.message }) }
})
app.post('/api/players', async (req, res) => {
  try { await setData('players', req.body); res.json({ ok: true }) }
  catch (e) { res.status(500).json({ error: e.message }) }
})

app.get('/api/rotations', async (req, res) => {
  try { res.json(await getData('rotations')) }
  catch (e) { res.status(500).json({ error: e.message }) }
})
app.post('/api/rotations', async (req, res) => {
  try { await setData('rotations', req.body); res.json({ ok: true }) }
  catch (e) { res.status(500).json({ error: e.message }) }
})

// Serve built React app in production
const distPath = join(__dirname, 'dist')
if (existsSync(distPath)) {
  app.use(express.static(distPath))
  app.get('/{*path}', (req, res) => res.sendFile(join(distPath, 'index.html')))
}

const PORT = process.env.PORT || 3001
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`)
})

#!/usr/bin/env node
// Generates the demo audio (WAV) and album artwork (PNG) for the seeded catalog
// and uploads them to the local Supabase Storage (plan 04).
//
// Everything is synthesized here from the rows in supabase/seed.sql, so the
// files are original works with no third-party rights (CC0 1.0).
//
// Usage: npm run db:seed-storage        (after `npx supabase start` / `db reset`)
// Reads SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from the environment, otherwise
// from `npx supabase status -o env`. Refuses non-local URLs unless --allow-remote.

import { execSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";

const SAMPLE_RATE = 22050;

function loadCredentials() {
  let url = process.env.SUPABASE_URL;
  let key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const out = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const env = Object.fromEntries(
      out
        .split("\n")
        .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
        .filter(Boolean)
        .map((m) => [m[1], m[2]]),
    );
    url = url || env.API_URL;
    key = key || env.SERVICE_ROLE_KEY || env.SECRET_KEY;
  }
  if (!url || !key) {
    throw new Error("Supabase is not running. Start it with `npx supabase start`.");
  }
  const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url);
  if (!isLocal && !process.argv.includes("--allow-remote")) {
    throw new Error(`Refusing to upload to a non-local project (${url}). Pass --allow-remote to confirm.`);
  }
  return { url, key };
}

// ---------------------------------------------------------------------------
// Deterministic pseudo-random numbers from a string seed
// ---------------------------------------------------------------------------

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let state = hashString(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

// ---------------------------------------------------------------------------
// Audio: a short loop with bass, chords and a pentatonic melody
// ---------------------------------------------------------------------------

const GENRE_TEMPO = { Synthwave: 100, Ambient: 70, "Indie Folk": 92, "Lo-fi": 80, Classical: 84 };

function midiToHz(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function synthesizeTrack(track) {
  const random = rng(track.id);
  const seconds = Math.max(5, Math.round(track.duration_ms / 1000));
  const total = seconds * SAMPLE_RATE;
  const samples = new Float32Array(total);

  const bpm = (GENRE_TEMPO[track.genre] ?? 90) + Math.floor(random() * 12) - 6;
  const beat = (60 / bpm) * SAMPLE_RATE;
  const root = 45 + Math.floor(random() * 10); // A2..F#3
  const minor = random() < 0.6;
  const scale = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  const progression = minor ? [0, 8, 3, 10] : [0, 5, 9, 7];
  const brightness = track.genre === "Ambient" || track.genre === "Classical" ? 0.15 : 0.35;

  const addNote = (startSample, lengthSamples, freq, gain, harmonics) => {
    const attack = Math.min(0.02 * SAMPLE_RATE, lengthSamples / 4);
    const end = Math.min(total, startSample + lengthSamples);
    for (let i = startSample; i < end; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      const pos = i - startSample;
      const env = pos < attack ? pos / attack : Math.exp((-3 * (pos - attack)) / lengthSamples);
      let v = Math.sin(2 * Math.PI * freq * t);
      v += harmonics * Math.sin(4 * Math.PI * freq * t);
      v += harmonics * 0.5 * Math.sin(6 * Math.PI * freq * t);
      samples[i] += v * env * gain;
    }
  };

  const bars = Math.ceil(total / (beat * 4));
  for (let bar = 0; bar < bars; bar++) {
    const barStart = Math.floor(bar * beat * 4);
    const chordRoot = root + progression[bar % progression.length];
    // Bass: one note per beat.
    for (let b = 0; b < 4; b++) {
      addNote(barStart + Math.floor(b * beat), Math.floor(beat * 0.9), midiToHz(chordRoot - 12), 0.22, 0.2);
    }
    // Pad chord: root, third, fifth for the whole bar.
    const third = minor ? 3 : 4;
    for (const interval of [0, third, 7]) {
      addNote(barStart, Math.floor(beat * 4), midiToHz(chordRoot + 12 + interval), 0.07, brightness * 0.5);
    }
    // Melody: eighth notes, with rests.
    for (let step = 0; step < 8; step++) {
      if (random() < 0.3) continue;
      const degree = scale[Math.floor(random() * scale.length)];
      const octave = random() < 0.3 ? 36 : 24;
      addNote(
        barStart + Math.floor((step * beat) / 2),
        Math.floor(beat * (random() < 0.25 ? 1 : 0.5)),
        midiToHz(root + octave + degree),
        0.14,
        brightness,
      );
    }
  }

  // Fade in/out and normalize.
  const fade = SAMPLE_RATE * 1.5;
  let peak = 0;
  for (let i = 0; i < total; i++) {
    const f = Math.min(1, i / fade, (total - i) / fade);
    samples[i] *= f;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  const scaleTo = peak > 0 ? 0.8 / peak : 1;

  const data = Buffer.alloc(total * 2);
  for (let i = 0; i < total; i++) {
    data.writeInt16LE(Math.round(samples[i] * scaleTo * 32767), i * 2);
  }
  return encodeWav(data);
}

function encodeWav(pcm) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

// ---------------------------------------------------------------------------
// Artwork: a gradient with a soft circle, encoded as PNG
// ---------------------------------------------------------------------------

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}

function drawArtwork(seed, size = 512) {
  const random = rng(seed);
  const hue = random() * 360;
  const from = hslToRgb(hue, 0.65, 0.45);
  const to = hslToRgb((hue + 60 + random() * 80) % 360, 0.7, 0.18);
  const circle = hslToRgb((hue + 180) % 360, 0.8, 0.65);
  const cx = size * (0.3 + random() * 0.4);
  const cy = size * (0.3 + random() * 0.4);
  const radius = size * (0.18 + random() * 0.12);

  const rows = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 3 + 1);
    rows[rowStart] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      let rgb = from.map((c, i) => c + (to[i] - c) * t);
      const d = Math.hypot(x - cx, y - cy);
      const glow = Math.max(0, 1 - Math.max(0, d - radius) / (radius * 0.6));
      rgb = rgb.map((c, i) => c + (circle[i] - c) * glow * 0.85);
      const p = rowStart + 1 + x * 3;
      rows[p] = Math.round(rgb[0]);
      rows[p + 1] = Math.round(rgb[1]);
      rows[p + 2] = Math.round(rgb[2]);
    }
  }
  return encodePng(size, size, rows);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rows) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(rows)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------

async function upload(supabase, bucket, path, body, contentType) {
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType, upsert: true });
  if (error) throw new Error(`Upload ${bucket}/${path} failed: ${error.message}`);
}

async function main() {
  const { url, key } = loadCredentials();
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const [{ data: albums, error: albumsError }, { data: tracks, error: tracksError }] = await Promise.all([
    supabase.from("albums").select("id, artwork_path"),
    supabase.from("tracks").select("id, title, genre, duration_ms, audio_path, artwork_path"),
  ]);
  if (albumsError) throw albumsError;
  if (tracksError) throw tracksError;

  const artworkPaths = new Set(
    [...albums.map((a) => a.artwork_path), ...tracks.map((t) => t.artwork_path)].filter(
      (path) => path && !/^https?:\/\//.test(path),
    ),
  );
  for (const path of artworkPaths) {
    await upload(supabase, "artwork", path, drawArtwork(path), "image/png");
  }
  console.log(`Uploaded ${artworkPaths.size} artwork files.`);

  let count = 0;
  for (const track of tracks) {
    if (!track.audio_path || /^https?:\/\//.test(track.audio_path)) continue;
    await upload(supabase, "audio", track.audio_path, synthesizeTrack(track), "audio/wav");
    count++;
    if (process.stdout.isTTY) process.stdout.write(`\rUploaded ${count}/${tracks.length} audio files.`);
  }
  if (process.stdout.isTTY) process.stdout.write("\n");
  console.log(`Uploaded ${count} audio files.`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});

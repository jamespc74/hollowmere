// Automatically announce only a verified Mythoria production release.
// Never put a webhook URL in this public repository. Use DISCORD_UPDATES_WEBHOOK in Actions secrets.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const LIVE = 'https://mythoria-idle.pages.dev/';
const build = source => Number(/window\.MYTHORIA_BUILD\s*=\s*(\d+)/.exec(source)?.[1] || 0);
function readString(source, start) {
  let i = start;
  while (/\s/.test(source[i] || '')) i++;
  const quote = source[i++];
  if (quote !== "'" && quote !== '"') throw Error('Expected a literal patch-note string');
  let result = '';
  while (i < source.length) {
    let char = source[i++];
    if (char === quote) return { value: result, end: i };
    if (char !== '\\') { result += char; continue; }
    char = source[i++];
    const simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
    if (Object.hasOwn(simple, char)) result += simple[char];
    else if (char === 'u' || char === 'x') {
      let hex;
      if (char === 'u' && source[i] === '{') {
        const end = source.indexOf('}', i);
        if (end < 0) throw Error('Invalid Unicode escape');
        hex = source.slice(i + 1, end); i = end + 1;
      } else { const width = char === 'u' ? 4 : 2; hex = source.slice(i, i + width); i += width; }
      if (!/^[0-9a-f]+$/i.test(hex)) throw Error('Invalid escape');
      result += String.fromCodePoint(parseInt(hex, 16));
    } else if (char === '\n') { /* line continuation */ }
    else if (char === '\r') { if (source[i] === '\n') i++; }
    else result += char;
  }
  throw Error('Unterminated patch-note string');
}
function release(source) {
  const version = build(source);
  const head = /const\s+NEWS\s*=\s*\[\s*\{/.exec(source);
  if (!version || !head) throw Error('No build number or update mail');
  const titleAt = source.indexOf('title:', head.index);
  if (titleAt < 0 || titleAt - head.index > 500) throw Error('No release title');
  const title = readString(source, titleAt + 6);
  if (!new RegExp('^Version\\s+' + version + '\\b','i').test(title.value)) throw Error('Update mail does not match the build number');
  const bodyAt = source.indexOf('body:', title.end);
  if (bodyAt < 0 || bodyAt - title.end > 50) throw Error('No release body');
  let i = bodyAt + 5;
  while (/\s/.test(source[i] || '')) i++;
  if (source[i++] !== '[') throw Error('Release body is not a list');
  const items = [];
  for (;;) {
    while (/\s/.test(source[i] || '')) i++;
    if (source[i] === ']') break;
    const body = readString(source, i); i = body.end;
    items.push(body.value);
    while (/\s/.test(source[i] || '')) i++;
    if (source[i] === ']') break;
    if (source[i++] !== ',') throw Error('Invalid release body');
  }
  if (!items.length) throw Error('Empty patch notes');
  return { version, title: title.value, items };
}
function payload(notes) {
  const title = ('Mythoria ' + notes.title.replace(/^Version\s+/i, 'v')).slice(0, 256);
  let description = notes.items.map(x => '• ' + x).join('\n\n');
  if (description.length > 3900) description = description.slice(0,3900) + '…';
  return { username: 'Mythoria Updates', allowed_mentions: { parse: [] }, embeds: [{ title, description, color: 0xd9a441, url: LIVE, footer: {text: 'Production release verified • Refresh the game to update.'} }] };
}
const hash = value => createHash('sha256').update(value).digest('hex');
async function verifyLive(source, version) {
  const expected = hash(source);
  for (let attempt=0; attempt<45; attempt++) {
    let response, live;
    try {
      response = await fetch(LIVE + '?release-check=' + version + '-' + Date.now(), { headers:{'Cache-Control':'no-cache'}, signal:AbortSignal.timeout(10000) });
      if (response.ok) live = Buffer.from(await response.arrayBuffer());
    } catch { /* Pages may still be deploying */ }
    if (live) {
      const actual = build(live.toString('utf8'));
      if (actual > version) return false;
      if (actual === version && hash(live) === expected) return true;
    }
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
  throw Error('Production did not serve the exact release within the verification window');
}
async function main() {
  const local = fs.readFileSync('index.html');
  const notes = release(local.toString('utf8'));
  const mode = process.env.RELEASE_MODE || 'push';
  if (mode === 'push') {
    const before = process.env.BEFORE_SHA || '';
    if (!/^[0-9a-f]{40}$/i.test(before) || /^0+$/.test(before)) { console.log('No previous release; not announcing.'); return; }
    const previous = execFileSync('git', ['show', before + ':index.html'], {maxBuffer:10*1024*1024}).toString('utf8');
    if (build(previous) >= notes.version) { console.log('Build number unchanged or rolled back; not announcing.'); return; }
  } else if (mode !== 'preview' && mode !== 'announce') throw Error('Unknown release mode');
  if (!(await verifyLive(local, notes.version))) { console.log('A newer production build is live; not announcing this older release.'); return; }
  const secret = process.env.DISCORD_UPDATES_WEBHOOK || '';
  if (!secret) throw Error('DISCORD_UPDATES_WEBHOOK is not configured');
  let url;
  try { url = new URL(secret); } catch { throw Error('Invalid Discord webhook secret'); }
  if (url.protocol !== 'https:' || !['discord.com','discordapp.com'].includes(url.hostname) || !/^\/api\/webhooks\/\d+\/[\w-]+$/.test(url.pathname) || url.username || url.password || url.port) throw Error('Webhook must be an official Discord webhook');
  if (mode === 'preview') {
    url.search = '';
    url.hash = '';
    let response, metadata;
    try {
      response = await fetch(url,{method:'GET',signal:AbortSignal.timeout(15000),redirect:'error'});
      if (response.ok) metadata = await response.json();
    } catch { throw Error('Discord webhook could not be verified'); }
    if (!response.ok) throw Error('Discord rejected webhook verification (HTTP ' + response.status + ')');
    if (metadata?.type !== 1 || typeof metadata.channel_id !== 'string') throw Error('Discord webhook does not identify an incoming channel webhook');
    console.log('Verified live v' + notes.version + '; Discord webhook reachable and configured. Preview only; no message posted.');
    return;
  }
  url.search = 'wait=true';
  let response;
  try {
    response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload(notes)),signal:AbortSignal.timeout(15000),redirect:'error'});
  } catch { throw Error('Discord delivery was not confirmed; check the Updates channel before retrying'); }
  if (!response.ok) throw Error('Discord rejected announcement (HTTP ' + response.status + ')');
  console.log('Discord confirmed Mythoria v' + notes.version + ' announcement.');
}
module.exports = { build, release, payload, verifyLive };
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode=1; });

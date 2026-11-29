import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
test('GitHub Pages app and service worker use relative project paths',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.ok(!html.includes('src="/'));assert.ok(!html.includes('href="/'));
 const manifest=JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'));assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');assert.ok(sw.includes('scopeURL.pathname'));assert.ok(sw.includes("request.method!=='GET'"));
});
test('no credential persistence or analytics backend in production modules',()=>{
 for(const name of ['app.js','auth.js']){const s=fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');assert.ok(!/(?:localStorage|sessionStorage)\s*\./.test(s));assert.ok(!/console\.log/.test(s));}
 const config=fs.readFileSync(new URL('../config.js',import.meta.url),'utf8');assert.ok(config.includes('googleClientId'));assert.ok(!/clientSecret\s*:/.test(config));
});

test('release asset URLs bypass older cache-first JavaScript and CSS',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 for(const asset of ['styles.css?v=0.3.0-r2','src/app.js?v=0.3.0-r2']){assert.ok(html.includes(asset));assert.ok(sw.includes(asset));}
 for(const name of ['app.js','worker.js','renderer.js']){const s=fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');for(const m of s.matchAll(/from ['"](\.\/[^'"]+\.js[^'"]*)['"]/g))assert.ok(m[1].endsWith('?v=0.3.0-r2'),m[1]);}
 assert.ok(sw.includes('ACTIVATE_UPDATE'));assert.ok(sw.includes('self.skipWaiting()'));
});

// Development only; GitHub Pages serves the files directly without this server.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const portFlag=args.indexOf('--port'),hostFlag=args.indexOf('--host');
const port=Number(portFlag>=0?args[portFlag+1]:(process.env.PORT||5173));
const host=hostFlag>=0?args[hostFlag+1]:'0.0.0.0';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.md':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end();return;}
 if(name==='/__qa__/'){name='/.qa/index.html';}
 if(name==='/'||name.endsWith('/terraform_generator/'))name='/index.html';
 name=name.replace(/^\/terraform_generator\//,'/');
 const file=path.resolve(root,'.'+name);
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}
}).listen(port,host,()=>console.log(`Local: http://localhost:${port}`));

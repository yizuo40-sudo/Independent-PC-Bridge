import http from 'node:http';
import crypto from 'node:crypto';
import {dispatch} from './server.mjs';
import {snapshot as lifecycleSnapshot,setDraining,waitForIdle} from './lifecycle-runtime.mjs';
const host=process.env.BRIDGE_HOST||'127.0.0.1';
const RELEASE_VERSION=process.env.IPB_VERSION||'0.1.0-dev';
const port=Number(process.env.BRIDGE_PORT||8787);
const token=process.env.BRIDGE_TOKEN;
if(!token||Buffer.byteLength(token)<32){console.error('BRIDGE_TOKEN must be set to a secret of at least 32 bytes');process.exit(1);}
if(host!=='127.0.0.1'&&host!=='::1'){console.error('Only loopback binding permitted; use an authenticated HTTPS tunnel');process.exit(1);}
const expected=Buffer.from('Bearer '+token);
function authorized(req){const got=Buffer.from(req.headers.authorization||'');return got.length===expected.length&&crypto.timingSafeEqual(got,expected);}
function send(res,status,body,headers={}){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Expose-Headers':'Mcp-Session-Id',...headers});res.end(body===undefined?'':JSON.stringify(body));}
const server=http.createServer(async(req,res)=>{
 if(req.url==='/lifecycle' && authorized(req)){
  if(req.method==='GET'){send(res,200,{...lifecycleSnapshot(),version:RELEASE_VERSION});return;}
  if(req.method==='POST'){
   let body={};try{body=JSON.parse(await new Promise((resolve,reject)=>{let s='';req.on('data',c=>s+=c);req.on('end',()=>resolve(s||'{}'));req.on('error',reject);}));}catch{send(res,400,{error:'Invalid JSON'});return;}
   if(body.action==='drain'){send(res,200,{...setDraining(true),version:RELEASE_VERSION});return;}
   if(body.action==='resume'){send(res,200,{...setDraining(false),version:RELEASE_VERSION});return;}
   if(body.action==='wait'){send(res,200,{...(await waitForIdle(Number(body.timeoutMs??30000))),version:RELEASE_VERSION});return;}
   if(body.action==='stop'){const result=await waitForIdle(Number(body.timeoutMs??30000));if(!result.completed){send(res,409,{...result,stopped:false});return;}send(res,501,{...result,stopped:false,error:'MCP HTTP listener stop is not enabled until a supervised child handle is installed'});return;}
   if(body.action==='tunnel-stop'){send(res,501,{stopped:false,error:'Tunnel client has no verified version-scoped graceful control channel'});return;}
   send(res,400,{error:'Unsupported lifecycle action'});return;
  }
  send(res,405,{error:'POST or GET required'});return;
 }
 if((req.url==='/healthz'||req.url==='/readyz')&&req.method==='GET'){
  const state=lifecycleSnapshot();const ready=state.state==='accepting';send(res,ready?200:503,{status:ready?'ready':'draining',version:RELEASE_VERSION,...state});return;
 }
 if(req.url==='/mcp'&&lifecycleSnapshot().state==='draining'){send(res,503,{error:'Service is draining'});return;}
 if(req.url!=='/mcp'){send(res,404,{error:'Not found'});return;}
 if(!authorized(req)){send(res,401,{error:'Unauthorized','www-authenticate':'Bearer'});return;}
 if(req.method==='GET'){send(res,405,undefined,{Allow:'POST, DELETE','Accept':'text/event-stream'});return;}
 if(req.method==='DELETE'){send(res,200,undefined);return;}
 if(req.method!=='POST'){send(res,405,{error:'Method not allowed'},{Allow:'POST, GET, DELETE'});return;}
 if(!String(req.headers['content-type']||'').startsWith('application/json')){send(res,415,{error:'application/json required'});return;}
 const accept=String(req.headers.accept||'');
 if(!accept.includes('application/json')&&!accept.includes('text/event-stream')){send(res,406,{error:'Accept must allow application/json or text/event-stream'});return;}
 let chunks=[],bytes=0;
 try{
  for await(const chunk of req){bytes+=chunk.length;if(bytes>1048576){send(res,413,{error:'Request too large'});return;}chunks.push(chunk);}
  const m=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(!m||m.jsonrpc!=='2.0'||typeof m.method!=='string'||Array.isArray(m)){send(res,400,{error:'Invalid JSON-RPC request'});return;}
  const supported=['2025-06-18','2025-03-26','2024-11-05'];
  if(m.method==='initialize'&&m.params?.protocolVersion&&!supported.includes(m.params.protocolVersion)){
   const serverVersion=supported[0];
   send(res,200,{jsonrpc:'2.0',id:m.id,result:{protocolVersion:serverVersion,capabilities:{tools:{}},serverInfo:{name:'single-pc-bridge',version:RELEASE_VERSION}}});return;
  }
  if(m.method==='initialize'&&m.params?.protocolVersion){
   const requested=m.params.protocolVersion;
   const original=dispatch;
   const result=await original(m);
   send(res,200,{jsonrpc:'2.0',id:m.id,result:{...result,protocolVersion:requested}});return;
  }
  if(m.method.startsWith('notifications/')){await dispatch(m);send(res,202,undefined);return;}
  let result;
  try{result=await dispatch(m);}
  catch(e){send(res,200,{jsonrpc:'2.0',id:m.id??null,error:{code:e.code??-32603,message:e.message}});return;}
  send(res,200,{jsonrpc:'2.0',id:m.id,result});
 }catch(e){send(res,400,{error:'Invalid request',message:e.message});}
});
server.requestTimeout=30000;
server.listen(port,host,()=>console.log('Single PC MCP Streamable HTTP listening on '+host+':'+port+'/mcp'));



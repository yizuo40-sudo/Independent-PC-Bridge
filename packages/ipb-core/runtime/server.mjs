import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import crypto from 'node:crypto';
import {definitions as extendedDefinitions, execute as extendedExecute} from './extended.mjs';
import {definitions as managementDefinitions, execute as managementExecute} from './management.mjs';
import {definitions as diagnosticDefinitions, execute as diagnosticExecute} from './diagnostics.mjs';
import {definitions as downloadDefinitions, execute as downloadExecute} from './download-engine.mjs';
import {definitions as filesystemStreamDefinitions, execute as filesystemStreamExecute} from './filesystem-stream.mjs';
import {definitions as documentDefinitions, execute as documentExecute} from './professional-documents.mjs';
import {definitions as desktopDefinitions, execute as desktopExecute} from './desktop-control.mjs';
import {definitions as adminDefinitions, execute as adminExecute} from './admin-control.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import readline from 'node:readline';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {enterRequest, snapshot as lifecycleSnapshot, setDraining, waitForIdle} from './lifecycle-runtime.mjs';
import {resolveManagedPath,validateShell,validateConfiguredExecutable,isProtectedPath,getCommandMap,getTaskMap,getAuthorizedDirectories,getExecutionProfiles} from './policy.mjs';
const execFileAsync=promisify(execFile);
const MODULE_HOME=path.dirname(fileURLToPath(import.meta.url));
const BASE=path.resolve(process.env.BRIDGE_HOME||MODULE_HOME);
const DATA=path.resolve(process.env.BRIDGE_DATA_DIR||path.join(BASE,'runtime-state'));
const ROOT=path.resolve(process.env.BRIDGE_ROOT||path.join(DATA,'workspace'));
const AUDIT=path.join(DATA,'audit.jsonl');
const TOOL_PERMISSION_MAP=JSON.parse(await fs.readFile(path.join(BASE,'tool-permission-map.json'),'utf8'));
const RUNTIME_POLICY=JSON.parse(await fs.readFile(path.join(BASE,'edition-runtime-policy.json'),'utf8'));
if(RUNTIME_POLICY.defaultDeny!==true||!Array.isArray(RUNTIME_POLICY.enabledTools))throw Error('RUNTIME_POLICY_INVALID_FAIL_CLOSED');
if(!Array.isArray(RUNTIME_POLICY.userEnableableTools))throw Error('RUNTIME_POLICY_ALLOWLIST_INVALID_FAIL_CLOSED');
const userGrantsPath=process.env.BRIDGE_ENABLED_TOOLS_PATH||path.join(DATA,'enabled-tools.json');
let userEnabledTools=[];
try{const grant=JSON.parse(await fs.readFile(userGrantsPath,'utf8'));if(!grant||!Array.isArray(grant.enabledTools)||grant.enabledTools.length>71||grant.enabledTools.some(name=>typeof name!=='string'))throw Error('USER_TOOL_GRANTS_INVALID_FAIL_CLOSED');userEnabledTools=grant.enabledTools;}catch(e){if(e.code!=='ENOENT')throw e;}
if(new Set(userEnabledTools).size!==userEnabledTools.length||userEnabledTools.some(name=>!RUNTIME_POLICY.userEnableableTools.includes(name)))throw Error('USER_TOOL_GRANTS_OUTSIDE_VERIFIED_ALLOWLIST_FAIL_CLOSED');
const ENABLED_TOOLS=new Set([...RUNTIME_POLICY.enabledTools,...userEnabledTools]);
const MAX=1024*1024;
const NODE_RUNTIME_DIR=path.dirname(process.execPath);
const CHILD_PATH=[NODE_RUNTIME_DIR,process.env.PATH||''].filter(Boolean).join(path.delimiter);
const CHILD_PATHEXT=process.env.PATHEXT||'.COM;.EXE;.BAT;.CMD';
await fs.mkdir(ROOT,{recursive:true});
await fs.mkdir(DATA,{recursive:true});
const schema=(properties={},required=[])=>({type:'object',properties,required});
const str={type:'string'};
const tools=[
{name:'status',description:'Bridge status and computer information',inputSchema:schema()},
{name:'list_dir',description:'List authorized directory entries; optional recursiveDepth 1-5 with protected/reparse paths skipped',inputSchema:schema({path:str,recursiveDepth:{type:'integer',minimum:1,maximum:5}})},
{name:'read_file',description:'Read UTF-8 text in read-authorized directories; protected paths are blocked (max 1 MiB)',inputSchema:schema({path:str},['path'])},
{name:'write_file',description:'Create, atomically replace, or append UTF-8 text in authorized directories; modifying existing files requires confirm:true',inputSchema:schema({path:str,content:str,overwrite:{type:'boolean'},confirm:{type:'boolean'},mode:{type:'string',enum:['create','replace','append']}},['path','content'])},
{name:'mkdir',description:'Create directories in write-authorized locations except protected paths',inputSchema:schema({path:str},['path'])},
{name:'file_info',description:'Get file metadata; optional streaming SHA-256 for regular files',inputSchema:schema({path:str,sha256:{type:'boolean'}},['path'])},
{name:'search_files',description:'Find file names in authorized directories, skipping protected paths (max 100)',inputSchema:schema({path:str,query:str},['query'])},
{name:'search_text',description:'Search authorized directories while skipping protected paths (max 100 matches)',inputSchema:schema({path:str,query:str},['query'])},
{name:'run_command',description:'Run an allowlisted application; requires confirm:true; shells and script hosts are blocked',inputSchema:schema({command:str,args:{type:'array',items:str},confirm:{type:'boolean'}},['command','confirm'])},
{name:'run_shell',description:'Run one read-only allowlisted PowerShell or CMD command; referenced paths must be authorized',inputSchema:schema({shell:{type:'string',enum:['powershell','cmd']},command:str},['shell','command'])},
{name:'list_processes',description:'List Windows processes (bounded)',inputSchema:schema()}
];
tools.push(...extendedDefinitions,...managementDefinitions,...diagnosticDefinitions,...downloadDefinitions,...filesystemStreamDefinitions,...documentDefinitions,...desktopDefinitions,...adminDefinitions);
if(new Set(tools.map(t=>t.name)).size!==tools.length)throw new Error('Duplicate MCP tool names');
if([...ENABLED_TOOLS].some(name=>!tools.some(tool=>tool.name===name)))throw Error('RUNTIME_POLICY_UNKNOWN_TOOL_FAIL_CLOSED');
if(RUNTIME_POLICY.userEnableableTools.some(name=>!tools.some(tool=>tool.name===name)))throw Error('RUNTIME_POLICY_ALLOWLIST_UNKNOWN_TOOL_FAIL_CLOSED');
const visibleTools=tools.filter(tool=>ENABLED_TOOLS.has(tool.name));
const allowedCommands=getCommandMap();
async function resolveSafe(rel='.',creating=false,operation=creating?'write':'read'){
 return await resolveManagedPath(rel,{root:ROOT,operation,allowMissing:creating});
}
// Revalidate immediately before filesystem access. This narrows, but cannot
// eliminate, Windows reparse-point TOCTOU races without handle-relative APIs.
async function checkedOp(rel,creating,operation){
 const p=await resolveSafe(rel,creating);
 await fs.realpath(creating?path.dirname(p):p);
 await resolveSafe(rel,creating);
 return operation(p);
}
function assertText(v,name){if(typeof v!=='string')throw Error(name+' must be text');}
async function walk(dir,callback,limit=2000){const pending=[dir];let seen=0;while(pending.length&&seen<limit){const d=pending.pop();for(const item of await fs.readdir(d,{withFileTypes:true})){if(++seen>limit)break;const p=path.join(d,item.name);if(item.isSymbolicLink()||isProtectedPath(p))continue;await callback(p,item);if(item.isDirectory())pending.push(p);}}}
async function runShell(kind,command){
 validateShell(kind,command);
 const referenced=[...command.matchAll(/['"]([A-Za-z]:\\[^'"]+)['"]|(?:^|\s)([A-Za-z]:\\[^\s,;|&<>]+)/g)].map(m=>(m[1]||m[2]).replace(/[)"]+$/g,''));
 for(const target of referenced)await resolveSafe(target,false,'read');
 const executable=kind==='powershell'?'powershell.exe':'cmd.exe';
 const args=kind==='powershell'?['-NoLogo','-NoProfile','-NonInteractive','-Command',command]:['/d','/s','/c',command];
 return await new Promise((resolve,reject)=>{
  const child=spawn(executable,args,{cwd:ROOT,shell:false,windowsHide:true,env:{PATH:CHILD_PATH,PATHEXT:CHILD_PATHEXT,SystemRoot:process.env.SystemRoot}});
  let output='';const timer=setTimeout(()=>child.kill(),15000);
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{output+=chunk.toString();if(output.length>65536)child.kill()});
  child.on('error',e=>{clearTimeout(timer);reject(e)});
  child.on('close',code=>{clearTimeout(timer);resolve({exitCode:code,output:output.slice(0,65536)})});
 });
}
async function run(command,args=[]){
 assertText(command,'command');
 if(!Object.hasOwn(allowedCommands,command))throw Error('Command not allowlisted');
 validateConfiguredExecutable(allowedCommands[command]);
 if(!Array.isArray(args)||args.length>24||args.some(x=>typeof x!=='string'||x.length>1000))throw Error('Invalid command arguments');
 return await new Promise((resolve,reject)=>{
 const child=spawn(allowedCommands[command],args,{cwd:ROOT,shell:false,windowsHide:true,env:{PATH:CHILD_PATH,PATHEXT:CHILD_PATHEXT,SystemRoot:process.env.SystemRoot}});
 let output='',timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;child.kill()},15000);
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{output+=chunk.toString();if(output.length>65536)child.kill()});
 child.on('error',e=>{clearTimeout(timer);reject(e)});
 child.on('close',code=>{clearTimeout(timer);resolve({exitCode:code,timedOut,output:output.slice(0,65536)})});
 });
}
async function invoke(name,a={}){
 const grant=TOOL_PERMISSION_MAP.tools?.[name];
 if(!ENABLED_TOOLS.has(name)||TOOL_PERMISSION_MAP.defaultDeny!==true||!grant||grant.registered!==true||!Array.isArray(TOOL_PERMISSION_MAP.allowedCapabilities)||!TOOL_PERMISSION_MAP.allowedCapabilities.includes(grant.capability))throw Object.assign(Error('TOOL_CAPABILITY_DENIED: '+name),{code:'TOOL_CAPABILITY_DENIED'});
 switch(name){
 case 'status':return {version:process.env.IPB_VERSION||'0.1.0-dev',edition:process.env.IPB_EDITION||'core-candidate',platform:process.platform,enabledTools:visibleTools.length,registeredTools:tools.length,defaultDeny:true};
 case 'list_dir':return await checkedOp(a.path||'.',false,async p=>{
  const depth=a.recursiveDepth===undefined?1:Number(a.recursiveDepth);
  if(!Number.isInteger(depth)||depth<1||depth>5)throw Error('recursiveDepth must be an integer from 1 to 5');
  if(depth===1)return (await fs.readdir(p,{withFileTypes:true})).filter(x=>!x.isSymbolicLink()&&!isProtectedPath(path.join(p,x.name))).map(x=>({name:x.name,type:x.isDirectory()?'directory':x.isFile()?'file':'other'}));
  const entries=[],maxEntries=2000,maxPerDirectory=200;let truncated=false;
  async function visit(dir,level,relative){
   let children;try{children=await fs.readdir(dir,{withFileTypes:true});}catch{return;}
   children.sort((a,b)=>a.name.localeCompare(b.name));
   if(children.length>maxPerDirectory)truncated=true;
   for(const item of children.slice(0,maxPerDirectory)){
    if(entries.length>=maxEntries){truncated=true;return;}
    const full=path.join(dir,item.name),rel=relative?path.join(relative,item.name):item.name;
    if(item.isSymbolicLink()||isProtectedPath(full))continue;
    let st;try{st=await fs.lstat(full);}catch{continue;}
    if(st.isSymbolicLink()||(st.attributes&0x400))continue;
    const type=st.isDirectory()?'directory':st.isFile()?'file':'other';
    entries.push({name:item.name,relativePath:rel,type});
    if(type==='directory'&&level<depth)await visit(full,level+1,rel);
   }
  }
  await visit(p,1,'');
  return {entries,recursiveDepth:depth,truncated,maxEntries,maxPerDirectory};
 });
 case 'read_file':return await checkedOp(a.path,false,async p=>{const s=await fs.lstat(p);if(!s.isFile())throw Error('Not a regular file');if(s.size>MAX)throw Error('Read exceeds 1 MiB');return await fs.readFile(p,'utf8');});
 case 'write_file':{
  assertText(a.content,'content');
  if(Buffer.byteLength(a.content)>MAX)throw Error('Write exceeds 1 MiB');
  const mode=a.mode||(a.overwrite===true?'replace':'create');
  if(!['create','replace','append'].includes(mode))throw Error('Invalid write mode');
  if(mode==='create')return await checkedOp(a.path,true,async p=>{await fs.writeFile(p,a.content,{flag:'wx'});return {written:true,mode,path:p};});
  if(a.confirm!==true)throw Error('confirm:true required to modify an existing file');
  return await checkedOp(a.path,false,async p=>{
   const st=await fs.lstat(p);
   if(!st.isFile()||st.isSymbolicLink()||(st.attributes&0x400))throw Error('Target must be a regular file');
   if(st.size+Buffer.byteLength(a.content)>MAX)throw Error('Result exceeds 1 MiB');
   if(mode==='append'){await fs.appendFile(p,a.content,{encoding:'utf8'});return {written:true,mode,path:p};}
   const tmp=p+'.ipb-'+crypto.randomUUID()+'.tmp';
   try{await fs.writeFile(tmp,a.content,{encoding:'utf8',flag:'wx'});await fs.rename(tmp,p);}
   catch(e){await fs.unlink(tmp).catch(()=>{});throw e;}
   return {written:true,mode:'replace',atomic:true,path:p};
  });
 }
 case 'mkdir':return await checkedOp(a.path,true,async p=>{await fs.mkdir(p,{recursive:false});return {created:true,path:p};});
 case 'file_info':return await checkedOp(a.path,false,async p=>{
  const s=await fs.lstat(p);
  const result={path:p,size:s.size,directory:s.isDirectory(),modified:s.mtime.toISOString()};
  if(a.sha256===true){
   if(!s.isFile()||s.isSymbolicLink()||(s.attributes&0x400))throw Error('SHA-256 requires a regular file');
   result.sha256=await new Promise((resolve,reject)=>{
    const h=crypto.createHash('sha256'),stream=createReadStream(p);
    stream.on('data',chunk=>h.update(chunk));
    stream.on('error',reject);
    stream.on('end',()=>resolve(h.digest('hex')));
   });
  }
  return result;
 });
 case 'search_files':{assertText(a.query,'query');const dir=await resolveSafe(a.path||'.');const found=[];await walk(dir,async(p,item)=>{if(found.length<100&&item.name.toLowerCase().includes(a.query.toLowerCase()))found.push(p);});return found;}
 case 'search_text':{assertText(a.query,'query');if(!a.query)throw Error('Empty query');const dir=await resolveSafe(a.path||'.');const found=[];await walk(dir,async(p,item)=>{if(!item.isFile()||found.length>=100)return;try{const s=await fs.stat(p);if(s.size>MAX)return;const text=await fs.readFile(p,'utf8');const lines=text.split(/\r?\n/);for(let i=0;i<lines.length&&found.length<100;i++)if(lines[i].includes(a.query))found.push({path:p,line:i+1,text:lines[i].slice(0,240)});}catch{}});return found;}
 case 'run_command':if(a.confirm!==true)throw Error('confirm:true required');return await run(a.command,a.args||[]);
 case 'run_shell':return await runShell(a.shell,a.command);
 case 'list_processes':{if(process.platform!=='win32')throw Error('Windows only');const r=await execFileAsync('tasklist.exe',['/FO','CSV','/NH'],{windowsHide:true,timeout:10000,maxBuffer:200000});return r.stdout.split(/\r?\n/).filter(Boolean).slice(0,100);}
 default:return filesystemStreamDefinitions.some(t=>t.name===name)?await filesystemStreamExecute(name,a):downloadDefinitions.some(t=>t.name===name)?await downloadExecute(name,a):diagnosticDefinitions.some(t=>t.name===name)?await diagnosticExecute(name,a):extendedDefinitions.some(t=>t.name===name)?await extendedExecute(name,a):documentDefinitions.some(t=>t.name===name)?await documentExecute(name,a):desktopDefinitions.some(t=>t.name===name)?await desktopExecute(name,a):adminDefinitions.some(t=>t.name===name)?await adminExecute(name,a):await managementExecute(name,a);
 }
}
async function dispatchCore(m){
if(m.method==='initialize')return {protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'independent-pc-bridge',version:process.env.IPB_VERSION||'0.1.0-dev'}};
if(m.method==='notifications/initialized'||m.method==='notifications/cancelled'||m.method==='notifications/progress')return {};
if(m.method==='who_am_i')return {authenticated:true,machine:os.hostname(),workspace:ROOT};
if(m.method==='list_remote_tool_calls')return {calls:await fs.readFile(AUDIT,'utf8').catch(()=>'').then(s=>s.trim().split(/\r?\n/).filter(Boolean).slice(-100).map(x=>{try{return JSON.parse(x)}catch{return {invalid:true}}}))};
if(m.method==='get_tool_result')return {error:'Asynchronous calls are not supported by this server'};
if(m.method==='logging/setLevel')return {};
if(m.method==='tools/list')return {tools:visibleTools};
if(m.method==='resources/list')return {resources:[]};
if(m.method==='prompts/list')return {prompts:[]};
 if(m.method==='ping')return {};
 if(m.method==='tools/call'){
 const name=m.params?.name;
 const args=m.params?.arguments||{};
 try{const data=await invoke(name,args);const rec={at:new Date().toISOString(),name,success:true};if(['run_command','start_process'].includes(name))rec.command=args.command;if(name==='start_task')rec.task=args.task;if(name==='run_shell')rec.shell=args.shell;await fs.appendFile(AUDIT,JSON.stringify(rec)+'\n');return {content:[{type:'text',text:typeof data==='string'?data:JSON.stringify(data)}]};}
 catch(e){await fs.appendFile(AUDIT,JSON.stringify({at:new Date().toISOString(),name,success:false,errorCode:e.code||'ERROR'})+'\n');return {content:[{type:'text',text:e.message}],isError:true};}
 }
 const error=new Error('Method not supported');error.code=-32601;throw error;
}
export async function dispatch(m){
 const release=enterRequest();
 try{return await dispatchCore(m);}finally{release();}
}
if(process.argv[1] && path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/,''))){
const lines=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
for await(const line of lines){
 let m;
 try{m=JSON.parse(line);if(m.id===undefined)continue;const result=await dispatch(m);process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result})+'\n');}
 catch(e){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m?.id??null,error:{code:-32603,message:e.message}})+'\n');}
}

}


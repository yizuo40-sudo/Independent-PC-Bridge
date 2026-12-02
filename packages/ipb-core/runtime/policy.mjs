import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SENSITIVE_SEGMENTS=[
  /(^|\\)(\.ssh|\.gnupg|\.aws|\.azure|\.config\\gcloud)(\\|$)/i,
  /\\(Microsoft\\)?(Credentials|Protect|Vault)(\\|$)/i,
  /\\(Login Data|Cookies|Web Data|Local State|key4\.db|logins\.json)$/i,
  /(^|\\)(SAM|SECURITY|SYSTEM|NTUSER\.DAT|UsrClass\.dat)(\.|$)/i,
  /(^|\\)(id_rsa|id_ed25519|authorized_keys|known_hosts)(\.|$)/i,
  /(^|\\)(\.env(\..*)?|secrets?\.(json|ya?ml|toml|ini)|credentials?\.(json|ya?ml|toml|ini))$/i,
  /\.(pem|p12|pfx|key|kdbx)$/i
];
const CRITICAL_SEGMENTS=[
  /^C:\\Windows(\\|$)/i,
  /^C:\\(Boot|Recovery|System Volume Information|\$Recycle\.Bin)(\\|$)/i,
  /^C:\\(pagefile\.sys|hiberfil\.sys|swapfile\.sys)$/i
];
const MODULE_HOME=path.dirname(fileURLToPath(import.meta.url));
const BRIDGE_HOME=path.win32.resolve(process.env.BRIDGE_HOME||MODULE_HOME);
const DATA_DIR=path.win32.resolve(process.env.BRIDGE_DATA_DIR||path.win32.join(BRIDGE_HOME,'runtime-state'));
const LOCAL_TASK_REGISTRY=path.win32.join(DATA_DIR,'tasks.registry.json');
const LOCAL_TASK_STATE=path.win32.join(DATA_DIR,'tasks.state.json');
const LOCAL_ACCESS_POLICY=path.win32.resolve(process.env.BRIDGE_ACCESS_POLICY||path.win32.join(DATA_DIR,'access-policy.json'));
const LOCAL_EXECUTION_PROFILES=path.win32.resolve(process.env.BRIDGE_EXECUTION_PROFILES_PATH||path.win32.join(DATA_DIR,'execution-profiles.json'));
const DEFAULT_WORKSPACE=path.win32.resolve(process.env.BRIDGE_ROOT||path.win32.join(DATA_DIR,'workspace'));
const OP_PERMISSION={read:'read',metadata:'read',list:'read',search:'read',write:'write',create:'write',delete:'write',move:'write',execute:'execute'};
const SHELL_RULES={
  powershell:new Set(['Get-ChildItem','Get-Item','Get-Content','Get-Location','Get-Process','Get-Service','Get-Command','Test-Path']),
  cmd:new Set(['dir','type','where','tasklist','ver','whoami'])
};
function canonical(p){const n=path.win32.normalize(p),r=path.win32.parse(n).root;return r+n.slice(r.length).split('\\').map(s=>s.replace(/[. ]+$/g,'')).join('\\');}
function localAbsolute(p){return typeof p==='string'&&/^[A-Za-z]:\\/.test(p)&&!p.startsWith('\\\\')&&!/^\\\\[?.]\\/.test(p);}
function inside(p,root){const a=canonical(path.win32.resolve(p)).toLowerCase(),b=canonical(path.win32.resolve(root)).toLowerCase();return a===b||a.startsWith(b.endsWith('\\')?b:b+'\\');}
function sensitive(p){const n=canonical(p);return SENSITIVE_SEGMENTS.some(r=>r.test(n))||[LOCAL_TASK_REGISTRY,LOCAL_TASK_STATE,LOCAL_ACCESS_POLICY,LOCAL_EXECUTION_PROFILES].some(x=>n.toLowerCase()===x.toLowerCase())||inside(n,path.win32.join(BRIDGE_HOME,'registered_tasks'));}
function critical(p){return CRITICAL_SEGMENTS.some(r=>r.test(canonical(p)));}
export function getAuthorizedDirectories(){
 let entries;
 try{if(process.env.BRIDGE_AUTHORIZED_DIRS)entries=JSON.parse(process.env.BRIDGE_AUTHORIZED_DIRS);else{try{const config=JSON.parse(readFileSync(LOCAL_ACCESS_POLICY,'utf8'));entries=config.directories;}catch(e){if(e.code!=='ENOENT')throw e;entries=[{path:DEFAULT_WORKSPACE,permissions:['read','write','execute']}];}}}catch{throw Error('Directory authorization configuration is invalid');}
 if(!Array.isArray(entries)||entries.length<1||entries.length>64)throw Error('BRIDGE_AUTHORIZED_DIRS must contain 1 to 64 grants');
 return entries.map((grant,index)=>{if(!grant||typeof grant!=='object'||Array.isArray(grant)||Object.keys(grant).some(k=>!['path','permissions'].includes(k))||!localAbsolute(grant.path)||!Array.isArray(grant.permissions)||grant.permissions.length<1||grant.permissions.some(p=>!['read','write','execute'].includes(p)))throw Error('Invalid local directory grant at index '+index);const p=canonical(path.win32.resolve(grant.path));if(sensitive(p)||critical(p))throw Error('Protected path cannot be authorized: '+p);return {path:p,permissions:[...new Set(grant.permissions)]};});
}
export function getTaskAccess(task){
 const global=getAuthorizedDirectories(),requested=task.access||global;
 if(!task.access)return global;
 for(const grant of requested){
  const p=canonical(path.win32.resolve(grant.path));
  for(const permission of grant.permissions){const covering=global.filter(g=>inside(p,g.path)).sort((a,b)=>b.path.length-a.path.length)[0];if(!covering?.permissions.includes(permission))throw Error('Task access exceeds globally authorized directories: '+p+' ('+permission+')');if(global.some(g=>inside(g.path,p)&&!g.permissions.includes(permission)))throw Error('Task access would override a narrower global grant: '+g.path);}
 }
 return requested.map(g=>({path:canonical(path.win32.resolve(g.path)),permissions:[...new Set(g.permissions)]}));
}
export function getExecutionProfiles(){
 let profiles={};try{if(process.env.BRIDGE_EXECUTION_PROFILES)profiles=JSON.parse(process.env.BRIDGE_EXECUTION_PROFILES);else{try{profiles=JSON.parse(readFileSync(LOCAL_EXECUTION_PROFILES,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;profiles={};}}}catch{throw Error('Execution profile configuration is invalid');}
 if(!profiles||typeof profiles!=='object'||Array.isArray(profiles)||Object.keys(profiles).length>32)throw Error('BRIDGE_EXECUTION_PROFILES must be an object with at most 32 profiles');
 for(const [alias,p] of Object.entries(profiles)){
  if(!/^[a-z][a-z0-9_-]{0,47}$/i.test(alias)||!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!['executable','cwd','argPatterns','pathArgs','access','env','envAllowlist','mode','timeoutSeconds','maxOutputBytes'].includes(k)))throw Error('Invalid execution profile: '+alias);
  if(!localAbsolute(p.executable)||!localAbsolute(p.cwd))throw Error('Profile executable and cwd must be absolute local paths: '+alias);
  if(!Array.isArray(p.argPatterns)||p.argPatterns.length>64||p.argPatterns.some(x=>typeof x!=='string'||x.length>500))throw Error('Profile argPatterns must be a bounded regex list: '+alias);
  if(p.mode!==undefined&&!['node-script','python-script','powershell-script','cmd-script','node-eval','argv'].includes(p.mode))throw Error('Invalid execution profile mode: '+alias);
  if(p.envAllowlist!==undefined&&(!Array.isArray(p.envAllowlist)||p.envAllowlist.length>24||p.envAllowlist.some(k=>typeof k!=='string'||!/^[A-Z_][A-Z0-9_]{0,63}$/i.test(k)||/^(PATH|SYSTEMROOT|COMSPEC|USERPROFILE|HOMEDRIVE|HOMEPATH|TEMP|TMP|PATHEXT)$/i.test(k)||/(TOKEN|SECRET|PASSWORD|CREDENTIAL|API.?KEY)/i.test(k))))throw Error('Invalid or sensitive profile env allowlist: '+alias);
  try{for(const pattern of p.argPatterns)new RegExp(pattern,'i');}catch{throw Error('Invalid profile argument regex: '+alias);}
  if(p.pathArgs!==undefined&&(!Array.isArray(p.pathArgs)||p.pathArgs.length>32||p.pathArgs.some(x=>!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['index','permission'].includes(k))||!Number.isInteger(x.index)||x.index<0||x.index>63||!['read','write','execute'].includes(x.permission))))throw Error('Invalid profile pathArgs: '+alias);
  if(p.timeoutSeconds!==undefined&&(!Number.isInteger(p.timeoutSeconds)||p.timeoutSeconds<1||p.timeoutSeconds>1800))throw Error('Profile timeoutSeconds must be from 1 to 1800: '+alias);
  if(p.maxOutputBytes!==undefined&&(!Number.isInteger(p.maxOutputBytes)||p.maxOutputBytes<1024||p.maxOutputBytes>1048576))throw Error('Profile maxOutputBytes must be from 1 KiB to 1 MiB: '+alias);
  if(p.env!==undefined){if(!p.env||typeof p.env!=='object'||Array.isArray(p.env)||Object.keys(p.env).length>24)throw Error('Profile env must be a small fixed object: '+alias);for(const [key,value] of Object.entries(p.env)){if(!/^[A-Z_][A-Z0-9_]{0,63}$/i.test(key)||/^(PATH|SYSTEMROOT|COMSPEC|USERPROFILE|HOMEDRIVE|HOMEPATH|TEMP|TMP|PATHEXT)$/i.test(key)||typeof value!=='string'||value.length>4096||/[\0\r\n]/.test(value))throw Error('Invalid or protected profile environment entry: '+key);}}
  if(p.access!==undefined){if(!Array.isArray(p.access)||p.access.length>32)throw Error('Profile access must be a bounded grant list: '+alias);for(const g of p.access){if(!g||typeof g!=='object'||Array.isArray(g)||Object.keys(g).some(k=>!['path','permissions'].includes(k))||!localAbsolute(g.path)||!Array.isArray(g.permissions)||g.permissions.some(x=>!['read','write','execute'].includes(x)))throw Error('Invalid profile access grant: '+alias);}}
 }
 return profiles;
}
function operationPermission(operation){const permission=OP_PERMISSION[operation];if(!permission)throw Error('Unknown path operation');return permission;}
export function validateShell(kind,command){
  if(typeof command!=='string'||!command.trim()||command.length>4000||/[\r\n\u0000]/.test(command))throw Error('Invalid shell command');
  const rules=SHELL_RULES[kind];if(!rules)throw Error('Shell must be powershell or cmd');
  if(kind==='powershell'&&/[;|&<>\x60$(){}]/.test(command))throw Error('PowerShell expressions, chaining, redirection, variables and pipelines are disabled');
  if(kind==='cmd'&&/[&|<>^%\r\n]/.test(command))throw Error('CMD chaining, expansion and redirection are disabled');
  if(/(^|\s)(-Recurse|\/s)(\s|$)/i.test(command))throw Error('Recursive shell listing is disabled');
  const m=command.match(/^\s*([A-Za-z-]+)(?=\s|$)/);const rule=m&&[...rules].find(x=>x.toLowerCase()===m[1].toLowerCase());if(!rule)throw Error('Command is not in the read-only shell allowlist');
  const paths=[...command.matchAll(/['"]([A-Za-z]:\\[^'"]+)['"]/g)].map(x=>x[1]);
  for(const p of paths){if(sensitive(path.win32.resolve(p)))throw Error('Credential and secret paths are protected');}
  for(const m2 of command.matchAll(/\b[A-Z]:\\[^\s,;|&<>]+/gi)){if(sensitive(path.win32.resolve(m2[0].replace(/['"]+$/g,''))))throw Error('Credential and secret paths are protected');}
  return m[1];
}
export async function resolveManagedPath(input,{root,operation='read',allowMissing=false,grants}={}){
  if(typeof input!=='string'||!input||input.includes('\0'))throw Error('Invalid path');
  let target;
  if(path.win32.isAbsolute(input)){
    if(input.startsWith('\\\\')||/^\\\\[?.]\\/.test(input))throw Error('UNC and device paths are disabled');
    target=path.win32.resolve(input);
  }else target=path.win32.resolve(root||process.cwd(),input);
  target=canonical(target);
  if(target.slice(path.win32.parse(target).root.length).includes(':'))throw Error('NTFS alternate data streams are disabled');
  if(sensitive(target))throw Error('Credential and secret paths are protected');
  if(['write','create','delete','move'].includes(operation)&&critical(target))throw Error('Critical system paths are read-only');
  const normalized=canonical(target);
  const permission=operationPermission(operation),configured=grants||getAuthorizedDirectories();
  const matched=configured.filter(g=>inside(normalized,g.path)).sort((a,b)=>b.path.length-a.path.length),selected=matched[0];
  if(!selected)throw Error('Access denied: path is outside an authorized directory');
  if(!selected.permissions.includes(permission))throw Error('Access denied: path lacks '+permission+' permission');
  let authorized=false,lastError;
  for(const grant of [selected]){
   try{
    const rootResolved=await fs.realpath(grant.path);
    if(canonical(rootResolved).toLowerCase()!==canonical(grant.path).toLowerCase())throw Error('Authorized directory resolves through a junction/reparse path');
    let cursor=normalized,missing=false;
    const chain=[];while(inside(cursor,grant.path)){chain.push(cursor);if(cursor.toLowerCase()===grant.path.toLowerCase())break;const parent=path.win32.dirname(cursor);if(parent===cursor)break;cursor=parent;}
    for(const component of chain.reverse()){try{const st=await fs.lstat(component);if(st.isSymbolicLink())throw Error('Symlink/junction path is blocked');}catch(e){if(e.code==='ENOENT'&&allowMissing){missing=true;}else throw e;}}
    let probe=missing?path.win32.dirname(normalized):normalized;
    while(true){try{probe=await fs.realpath(probe);break;}catch(e){if(e.code!=='ENOENT')throw e;const parent=path.win32.dirname(probe);if(parent===probe)throw e;probe=parent;}}
    if(!inside(probe,rootResolved))throw Error('Path resolves outside its authorized directory (junction/reparse-point escape)');
    authorized=true;break;
   }catch(e){lastError=e;}
  }
  if(!authorized)throw lastError||Error('Access denied: path could not be validated');
  return normalized;
}
const DEFAULT_COMMANDS={where:'C:\\Windows\\System32\\where.exe',whoami:'C:\\Windows\\System32\\whoami.exe'};
export function getCommandMap(){
  let extra={};try{extra=JSON.parse(process.env.BRIDGE_COMMANDS||'{}');}catch{throw Error('BRIDGE_COMMANDS must be valid JSON');}
  if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error('BRIDGE_COMMANDS must be a JSON object');
  return {...DEFAULT_COMMANDS,...extra};
}
export function getTaskMap(){
  let source=process.env.BRIDGE_TASKS;
  if(!source){try{source=readFileSync(LOCAL_TASK_REGISTRY,'utf8');}catch(e){if(e.code!=='ENOENT')throw Error('Local task registry cannot be read');source='{}';}}
  let tasks={};try{tasks=JSON.parse(source);}catch{throw Error('Local task registry must be valid JSON');}
  if(!tasks||typeof tasks!=='object'||Array.isArray(tasks))throw Error('BRIDGE_TASKS must be a JSON object');
  const entries=Object.entries(tasks);
  if(entries.length>32)throw Error('BRIDGE_TASKS supports at most 32 registered tasks');
  for(const [alias,task] of entries){
    if(!/^[a-z][a-z0-9_-]{0,47}$/i.test(alias))throw Error('Invalid registered task alias');
    if(!task||typeof task!=='object'||Array.isArray(task)||Object.keys(task).some(k=>!['executable','args','cwd','timeoutSeconds','env','access'].includes(k)))throw Error('Invalid task definition: '+alias);
    if(!localAbsolute(task.executable))throw Error('Task executable must be an absolute local path: '+alias);
    if(!Array.isArray(task.args)||task.args.length>32||task.args.some(x=>typeof x!=='string'||x.length>1000))throw Error('Task args must be a fixed string array: '+alias);
    if(!localAbsolute(task.cwd))throw Error('Task cwd must be an absolute local path: '+alias);
    if(task.timeoutSeconds!==undefined&&(!Number.isInteger(task.timeoutSeconds)||task.timeoutSeconds<1||task.timeoutSeconds>1800))throw Error('Task timeoutSeconds must be from 1 to 1800: '+alias);
    if(task.access!==undefined){if(!Array.isArray(task.access)||task.access.length>32)throw Error('Task access must be a bounded grant list: '+alias);for(const grant of task.access){if(!grant||typeof grant!=='object'||Array.isArray(grant)||Object.keys(grant).some(k=>!['path','permissions'].includes(k))||!localAbsolute(grant.path)||!Array.isArray(grant.permissions)||grant.permissions.length<1||grant.permissions.some(p=>!['read','write','execute'].includes(p)))throw Error('Invalid task access grant: '+alias);}}
    if(task.env!==undefined){if(!task.env||typeof task.env!=='object'||Array.isArray(task.env)||Object.keys(task.env).length>24)throw Error('Task env must be a small fixed object: '+alias);for(const [key,value] of Object.entries(task.env)){if(!/^[A-Z_][A-Z0-9_]{0,63}$/i.test(key)||/^(PATH|SYSTEMROOT|COMSPEC|USERPROFILE|HOMEDRIVE|HOMEPATH|TEMP|TMP|PATHEXT)$/i.test(key)||typeof value!=='string'||value.length>4096||/[\0\r\n]/.test(value))throw Error('Invalid or protected task environment entry: '+key);}}
  }
  return tasks;
}
const SCRIPT_HOSTS=new Set(['powershell.exe','pwsh.exe','cmd.exe','node.exe','python.exe','pythonw.exe','py.exe','wscript.exe','cscript.exe','bash.exe','sh.exe','ruby.exe','perl.exe','php.exe','wsl.exe','mshta.exe','rundll32.exe','regsvr32.exe']);
export function validateConfiguredExecutable(executable){
  if(typeof executable!=='string'||!executable.trim())throw Error('Invalid configured executable');
  const base=path.win32.basename(executable).toLowerCase();
  if(SCRIPT_HOSTS.has(base))throw Error('Shells and script hosts are disabled here; register a fixed local task to run an approved script');
  return true;
}
export function isProtectedPath(input){return sensitive(canonical(path.win32.resolve(input)));}


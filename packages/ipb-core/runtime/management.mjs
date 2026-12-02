import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {resolveManagedPath,isProtectedPath,getCommandMap,getTaskMap,getAuthorizedDirectories,getExecutionProfiles} from './policy.mjs';
const MODULE_HOME=path.dirname(fileURLToPath(import.meta.url));
const BASE=path.resolve(process.env.BRIDGE_HOME||MODULE_HOME);
const DATA=path.resolve(process.env.BRIDGE_DATA_DIR||path.join(BASE,'runtime-state'));
const ROOT=path.resolve(process.env.BRIDGE_ROOT||path.join(DATA,'workspace'));
const jobs=new Map();let counter=0;
const S={type:'string'}, N={type:'number'};
const schema=(properties={},required=[])=>({type:'object',properties,required});
export const definitions=[
{name:'get_config',description:'Read non-secret bridge configuration',inputSchema:schema()},
{name:'set_config_value',description:'Set supported non-secret configuration',inputSchema:schema({key:S,value:S},['key','value'])},
{name:'get_usage_stats',description:'Summarize audit tool invocation counts',inputSchema:schema()},
{name:'start_search',description:'Start background file name search',inputSchema:schema({path:S,query:S},['query'])},
{name:'get_more_search_results',description:'Read search result page',inputSchema:schema({searchId:S,offset:N,limit:N},['searchId'])},
{name:'stop_search',description:'Stop a background search',inputSchema:schema({searchId:S},['searchId'])},
{name:'list_searches',description:'List active searches',inputSchema:schema()},
{name:'kill_process',description:'Terminate a process started by bridge using sessionId',inputSchema:schema({sessionId:S},['sessionId'])},
{name:'shutdown',description:'Gracefully request bridge shutdown (disabled remotely by default)',inputSchema:schema()},
{name:'read_file_range',description:'Read line range of UTF8 file',inputSchema:schema({path:S,startLine:N,lineCount:N},['path'])}
];
async function safe(rel,operation='read'){return await resolveManagedPath(rel,{root:ROOT,operation,allowMissing:false});}
async function search(job){const pending=[await safe(job.path||'.')];let count=0;while(pending.length&&!job.cancelled&&count<20000){const dir=pending.pop();let entries;try{entries=await fs.readdir(dir,{withFileTypes:true})}catch{continue}for(const e of entries){if(job.cancelled||count++>=20000)break;if(e.isSymbolicLink())continue;const p=path.join(dir,e.name);if(isProtectedPath(p))continue;if(e.name.toLowerCase().includes(job.query.toLowerCase()))job.results.push(p);if(e.isDirectory())pending.push(p);}}job.status=job.cancelled?'cancelled':'completed';}
export async function execute(name,a){
switch(name){
case 'get_config':return {installationPath:BASE,workspace:ROOT,authorizedDirectories:getAuthorizedDirectories(),allowlistedCommands:Object.keys(getCommandMap()),registeredTasks:Object.keys(getTaskMap()),executionProfiles:Object.keys(getExecutionProfiles()),remoteShutdown:false};
case 'set_config_value':throw Error('Config changes require local operator; remote mutation disabled');
case 'get_usage_stats':{const s=await fs.readFile(path.join(BASE,'audit.jsonl'),'utf8').catch(()=>'');const counts={};for(const line of s.split(/\r?\n/)){try{const r=JSON.parse(line);if(r.name)counts[r.name]=(counts[r.name]||0)+1;}catch{}}return counts;}
case 'start_search':{if(typeof a.query!=='string'||!a.query)throw Error('Query required');if(jobs.size>=20)throw Error('Search capacity reached');const id=String(++counter);const job={id,path:a.path||'.',query:a.query,status:'running',cancelled:false,results:[]};jobs.set(id,job);search(job).catch(e=>{job.status='error';job.error=e.message});return {searchId:id};}
case 'get_more_search_results':{const j=jobs.get(a.searchId);if(!j)throw Error('Search not found');const offset=Math.max(0,Math.floor(a.offset||0));const limit=Math.min(100,Math.max(1,Math.floor(a.limit||50)));return {searchId:j.id,status:j.status,total:j.results.length,results:j.results.slice(offset,offset+limit),nextOffset:offset+limit};}
case 'stop_search':{const j=jobs.get(a.searchId);if(!j)throw Error('Search not found');j.cancelled=true;return {stopRequested:true};}
case 'list_searches':return [...jobs.values()].map(({id,status,query,results})=>({id,status,query,count:results.length}));
case 'kill_process':throw Error('Use force_terminate on a bridge-owned session; arbitrary PID termination disabled');
case 'shutdown':throw Error('Remote shutdown disabled');
case 'read_file_range':{const p=await safe(a.path,'read');const st=await fs.lstat(p);if(!st.isFile()||st.size>2097152)throw Error('File exceeds 2MiB or not regular');const text=await fs.readFile(p,'utf8');const lines=text.split(/\r?\n/);const start=Math.max(1,Math.floor(a.startLine||1));const count=Math.min(200,Math.max(1,Math.floor(a.lineCount||100)));return {totalLines:lines.length,startLine:start,lines:lines.slice(start-1,start-1+count)};}
default:throw Error('Unknown tool');
}}


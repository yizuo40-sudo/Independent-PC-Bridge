import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HOME=path.dirname(fileURLToPath(import.meta.url));
const EXECUTABLE=path.join(HOME,'desktop-control.exe');
const MAX_OUTPUT=12*1024*1024;
export const definitions=[{
 name:'desktop_control',
 description:'Control the logged-in Windows desktop session: enumerate/focus windows, launch configured apps, click/type/keyboard, inspect UI Automation elements, invoke accessible controls, and capture screenshots. Actions that change the UI require confirm:true.',
 inputSchema:{type:'object',properties:{action:{type:'string',enum:['list_windows','screenshot','focus_window','launch_app','click','type_text','hotkey','ui_tree','ui_invoke','ui_set_value']},windowTitle:{type:'string',maxLength:512},processId:{type:'integer',minimum:1},app:{type:'string',enum:['notepad','calculator','chrome','edge']},x:{type:'integer',minimum:0},y:{type:'integer',minimum:0},text:{type:'string',maxLength:4096},keys:{type:'string',maxLength:128},maxDepth:{type:'integer',minimum:1,maximum:6},elementName:{type:'string',maxLength:256},automationId:{type:'string',maxLength:256},confirm:{type:'boolean'}},required:['action']}
}];

export async function execute(_name,args={}){
 if(process.platform!=='win32')throw Error('Desktop control requires Windows');
 if(!['list_windows','screenshot','ui_tree'].includes(args.action)&&args.confirm!==true)throw Error('confirm:true required for desktop changes');
 const payload=Buffer.from(JSON.stringify(args),'utf8').toString('base64');
 const child=spawn(EXECUTABLE,[payload],{cwd:HOME,windowsHide:true,shell:false,env:{PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'C:\\Windows',TEMP:process.env.TEMP||'',TMP:process.env.TMP||'',USERPROFILE:process.env.USERPROFILE||'',USERNAME:process.env.USERNAME||'',USERDOMAIN:process.env.USERDOMAIN||''},stdio:['ignore','pipe','pipe']});
 let out=Buffer.alloc(0),err='';
 child.stdout.on('data',b=>{out=Buffer.concat([out,b]);if(out.length>MAX_OUTPUT)child.kill()});child.stderr.on('data',b=>{err=(err+b.toString('utf8')).slice(-8192)});
 const code=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{child.kill();reject(Error('Desktop action timed out after 25 seconds'))},25000);timer.unref?.();child.once('error',e=>{clearTimeout(timer);reject(e)});child.once('close',c=>{clearTimeout(timer);resolve(c)});});
 if(code!==0)throw Error(`Desktop action failed (${code}): ${err||out.toString('utf8').slice(-4096)}`);
 let result;try{result=JSON.parse(out.toString('utf8'))}catch{throw Error('Desktop controller returned invalid JSON: '+out.toString('utf8').slice(-2048))}
 if(result.error)throw Error(result.error);
 return result;
}

export async function requestLocalApproval(command){
 if(typeof command!=='string'||command.length>4096)throw Error('Approval command must be at most 4096 characters');
 return await execute('desktop_control',{action:'local_approval',command,confirm:true});
}

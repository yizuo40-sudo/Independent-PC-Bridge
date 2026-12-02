import net from 'node:net';
import crypto from 'node:crypto';
import {requestLocalApproval} from './desktop-control.mjs';

const PIPE='\\\\.\\pipe\\IndependentPCBridge.AdminBroker.v1';
export const definitions=[{
 name:'admin_control',
 description:'Request a locally installed and Windows-token-verified administrator broker. Actions: status, run a PowerShell/CMD management command, read recent audit records, or emergency-disable future command execution. High-risk command patterns require confirm:true, highRiskConfirm:true, and a separate Yes click in a local interactive Windows dialog. Commands execute as the broker service identity and are audited.',
 inputSchema:{type:'object',properties:{action:{type:'string',enum:['status','run','audit_tail','emergency_disable']},shell:{type:'string',enum:['powershell','cmd']},command:{type:'string',maxLength:24000},cwd:{type:'string',maxLength:1024},requestId:{type:'string',minLength:8,maxLength:128},confirm:{type:'boolean'},highRiskConfirm:{type:'boolean'},limit:{type:'integer',minimum:1,maximum:200}},required:['action']}
}];

export async function execute(_name,args={}){
 const action=args.action;
 if(!['status','run','audit_tail','emergency_disable'].includes(action))throw Error('Unsupported admin broker action');
 if(action==='run'&&args.confirm!==true)throw Error('confirm:true required');
 if(action==='emergency_disable'&&args.confirm!==true)throw Error('confirm:true required');
 const request={...args};
 if(action!=='status'&&!request.requestId)request.requestId=crypto.randomUUID();
 if(action==='run'&&!request.cwd)throw Error('Explicit authorized cwd required');
 const first=await requestPipe(request);
 if(!first.approvalRequired)return first;
 let approval;
 try{approval=await requestLocalApproval(first.command);}catch(error){await requestPipe({action:'approval_cancel',approvalId:first.approvalId,requestId:crypto.randomUUID()}).catch(()=>{});throw error;}
 if(approval.approved!==true){await requestPipe({action:'approval_cancel',approvalId:first.approvalId,requestId:crypto.randomUUID()}).catch(()=>{});throw Error('High-risk administrator command was denied at the local Windows confirmation dialog');}
 const approved={...request,requestId:crypto.randomUUID(),approvalId:first.approvalId};
 return await requestPipe(approved);
}

async function requestPipe(request){
 const payload=JSON.stringify(request);if(Buffer.byteLength(payload)>32768)throw Error('Admin IPC request exceeds 32 KiB');
 return await new Promise((resolve,reject)=>{
  const client=net.createConnection(PIPE);let buf='';let finished=false;
  const done=(err,value)=>{if(finished)return;finished=true;clearTimeout(timer);client.destroy();err?reject(err):resolve(value)};
  const timer=setTimeout(()=>done(Error('Admin broker IPC timed out')),190000);timer.unref?.();
  client.once('error',e=>done(Error('Admin broker unavailable: '+e.message)));
  client.once('connect',()=>client.write(payload+'\n','utf8'));
  client.on('data',chunk=>{buf+=chunk.toString('utf8');if(buf.length>2*1024*1024)return done(Error('Admin broker response exceeds 2 MiB'));const end=buf.indexOf('\n');if(end>=0){try{const result=JSON.parse(buf.slice(0,end));if(!result.ok)done(Error(result.error||'Admin broker rejected the request'));else done(null,result);}catch(e){done(Error('Invalid admin broker response: '+e.message));}}});
  client.once('end',()=>{if(!finished)done(Error('Admin broker closed IPC without a response'));});
 });
}


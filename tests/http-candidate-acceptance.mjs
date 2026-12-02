import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createInterface} from 'node:readline';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runtime = path.join(root, 'packages', 'ipb-core', 'runtime');
const require=createRequire(path.join(runtime,'package.json'));
const ExcelJS=require('exceljs');const {PDFDocument,StandardFonts}=require('pdf-lib');const PizZip=require('pizzip');
const work = path.join(root, 'tests', 'isolated-http-run');
const workspace = path.join(work, 'workspace');
const data = path.join(work, 'data');
await fs.rm(work, {recursive: true, force: true});
await fs.mkdir(workspace, {recursive: true});
await fs.mkdir(data, {recursive: true});
await fs.writeFile(path.join(workspace, 'fixture.txt'), 'IPB candidate fixture\n');
const wb=new ExcelJS.Workbook();const sh=wb.addWorksheet('Sheet1');sh.addRow(['Title','Value']);sh.addRow(['Candidate','Readable']);await wb.xlsx.writeFile(path.join(workspace,'fixture.xlsx'));
const pdf=await PDFDocument.create();const page=pdf.addPage();page.drawText('IPB candidate PDF fixture',{font:await pdf.embedFont(StandardFonts.Helvetica),x:40,y:700});await fs.writeFile(path.join(workspace,'fixture.pdf'),await pdf.save());
const docx=new PizZip();docx.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');docx.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');docx.file('word/document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>IPB candidate DOCX fixture</w:t></w:r></w:p><w:sectPr/></w:body></w:document>');await fs.writeFile(path.join(workspace,'fixture.docx'),docx.generate({type:'nodebuffer',compression:'DEFLATE'}));
await fs.writeFile(path.join(data, 'access-policy.json'), JSON.stringify({directories:[{path:workspace,permissions:['read']}]}));
await fs.writeFile(path.join(data, 'execution-profiles.json'), '{}');
const policy=JSON.parse(await fs.readFile(path.join(runtime,'edition-runtime-policy.json'),'utf8'));
await fs.writeFile(path.join(data,'enabled-tools.json'),JSON.stringify({enabledTools:policy.userEnableableTools}));
const portServer = net.createServer();
await new Promise((resolve, reject) => portServer.listen(0, '127.0.0.1', resolve).once('error', reject));
const {port} = portServer.address();
await new Promise(resolve => portServer.close(resolve));
const token = 'candidate-only-test-token-' + 'x'.repeat(40);
const child = spawn(process.execPath, [path.join(runtime, 'http.mjs')], {
  cwd: runtime,
  env: {...process.env, BRIDGE_HOME:runtime, BRIDGE_ROOT:workspace, BRIDGE_DATA_DIR:data,
    BRIDGE_ACCESS_POLICY:path.join(data,'access-policy.json'),
    BRIDGE_EXECUTION_PROFILES_PATH:path.join(data,'execution-profiles.json'),
    BRIDGE_ENABLED_TOOLS_PATH:path.join(data,'enabled-tools.json'),
    BRIDGE_HOST:'127.0.0.1', BRIDGE_PORT:String(port), BRIDGE_TOKEN:token,
    IPB_VERSION:'candidate-http-smoke'},
  stdio:['ignore','pipe','pipe'], windowsHide:true,
});
let output=''; child.stdout.on('data', x=>output+=x.toString()); child.stderr.on('data', x=>output+=x.toString());
const base=`http://127.0.0.1:${port}/mcp`;
const waitReady=async()=>{for(let i=0;i<80;i++){if(child.exitCode!==null)throw new Error(`server exited: ${output}`);try{const r=await fetch(`http://127.0.0.1:${port}/readyz`);if(r.status===200)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw new Error(`server readiness timeout: ${output}`)};
const rpc=async(message,auth=token)=>{const r=await fetch(base,{method:'POST',headers:{Authorization:`Bearer ${auth}`,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify(message)});return {status:r.status,body:r.status===200?await r.json():await r.text()}};
try {
  await waitReady();
  const unauthorized=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:'{}'});
  assert.equal(unauthorized.status,401,'MCP request without bearer must be denied');
  const init=await rpc({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'ipb-isolated-test',version:'1'}}});
  assert.equal(init.status,200);assert.equal(init.body.result.serverInfo.version,'candidate-http-smoke');
  const listed=await rpc({jsonrpc:'2.0',id:2,method:'tools/list',params:{}});
  const names=listed.body.result.tools.map(t=>t.name);assert.equal(names.length,12);assert(names.includes('status'));assert(!names.includes('write_file'));
  const call=async(id,name,args)=>rpc({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}});
  const status=await call(3,'status',{});assert.equal(status.status,200);assert.equal(status.body.result.isError,undefined);const statusData=JSON.parse(status.body.result.content[0].text);assert.equal(statusData.registeredTools,71);assert.equal(statusData.enabledTools,12);assert.equal(statusData.defaultDeny,true);
  const read=await call(4,'read_file',{path:'fixture.txt'});assert.equal(read.body.result.content[0].text,'IPB candidate fixture\n');
  const list=await call(5,'list_dir',{path:'.'});assert(list.body.result.content[0].text.includes('fixture.txt'));
  const info=await call(6,'file_info',{path:'fixture.txt',sha256:true});assert(info.body.result.content[0].text.includes('sha256'));
  const searchFiles=await call(7,'search_files',{path:'.',query:'fixture.txt'});assert(searchFiles.body.result.content[0].text.includes('fixture.txt'));
  const searchText=await call(8,'search_text',{path:'.',query:'IPB candidate fixture'});assert(searchText.body.result.content[0].text.includes('fixture.txt'));
  const multiple=await call(9,'read_multiple_files',{paths:['fixture.txt']});assert(multiple.body.result.content[0].text.includes('IPB candidate fixture'));
  const range=await call(10,'read_file_range',{path:'fixture.txt',startLine:1,lineCount:1});assert(range.body.result.content[0].text.includes('IPB candidate fixture'));
  const chunk=await call(11,'read_file_chunk',{path:'fixture.txt',offset:0,length:12});assert.equal(Buffer.from(JSON.parse(chunk.body.result.content[0].text).data,'base64').toString(),'IPB candidat');
  const sheet=await call(12,'read_spreadsheet',{path:'fixture.xlsx'});assert(sheet.body.result.content[0].text.includes('Candidate'),sheet.body.result.content[0].text);
  const readPdf=await call(13,'read_pdf',{path:'fixture.pdf'});assert(readPdf.body.result.content[0].text.includes('IPB candidate PDF fixture'));
  const readDocx=await call(14,'read_docx',{path:'fixture.docx'});assert(readDocx.body.result.content[0].text.includes('IPB candidate DOCX fixture'));
  const write=await call(15,'write_file',{path:'denied.txt',content:'should not write'});assert.equal(write.status,200);assert.equal(write.body.result.isError,true);
  const wrong=await rpc({jsonrpc:'2.0',id:16,method:'tools/list',params:{}},'wrong-token-'+'y'.repeat(40));assert.equal(wrong.status,401);
} finally { child.kill(); await new Promise(resolve=>child.once('exit',resolve)); }

const stdio=spawn(process.execPath,[path.join(runtime,'server.mjs')],{cwd:runtime,env:{...process.env,BRIDGE_HOME:runtime,BRIDGE_ROOT:workspace,BRIDGE_DATA_DIR:data,BRIDGE_ACCESS_POLICY:path.join(data,'access-policy.json'),BRIDGE_EXECUTION_PROFILES_PATH:path.join(data,'execution-profiles.json'),BRIDGE_ENABLED_TOOLS_PATH:path.join(data,'enabled-tools.json'),IPB_VERSION:'candidate-stdio-smoke'},stdio:['pipe','pipe','pipe'],windowsHide:true});
const lines=createInterface({input:stdio.stdout});const iterator=lines[Symbol.asyncIterator]();
const send=async message=>{stdio.stdin.write(JSON.stringify(message)+'\n');const next=await iterator.next();if(next.done)throw new Error('stdio MCP child ended unexpectedly');return JSON.parse(next.value)};
try {
 const init=await send({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'tunnel-client-candidate-smoke',version:'1'}}});assert.equal(init.result.serverInfo.version,'candidate-stdio-smoke');
 const tools=await send({jsonrpc:'2.0',id:2,method:'tools/list',params:{}});assert.equal(tools.result.tools.length,12);
 const read=await send({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'read_file',arguments:{path:'fixture.txt'}}});assert.equal(read.result.content[0].text,'IPB candidate fixture\n');
 const write=await send({jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'write_file',arguments:{path:'stdio-denied.txt',content:'no'}}});assert.equal(write.result.isError,true);
 console.log(JSON.stringify({result:'PASS',checks:{registeredTools:71,httpAuthentication:true,httpInitialize:true,toolsVisible:12,allDefaultReadToolsCalled:12,httpWriteNotExposed:true,wrongHttpTokenDenied:true,stdioInitialize:true,stdioToolsList:true,stdioWorkspaceRead:true,stdioWriteNotExposed:true},port,workspaceIsolated:true}));
} finally {stdio.stdin.end();stdio.kill();await new Promise(resolve=>stdio.once('exit',resolve));lines.close();}

const emptyGrant=path.join(data,'enabled-tools-none.json');await fs.writeFile(emptyGrant,JSON.stringify({enabledTools:[]}));
const deniedChild=spawn(process.execPath,[path.join(runtime,'server.mjs')],{cwd:runtime,env:{...process.env,BRIDGE_HOME:runtime,BRIDGE_ROOT:workspace,BRIDGE_DATA_DIR:data,BRIDGE_ACCESS_POLICY:path.join(data,'access-policy.json'),BRIDGE_EXECUTION_PROFILES_PATH:path.join(data,'execution-profiles.json'),BRIDGE_ENABLED_TOOLS_PATH:emptyGrant},stdio:['pipe','pipe','pipe'],windowsHide:true});
const deniedLines=createInterface({input:deniedChild.stdout});const deniedIt=deniedLines[Symbol.asyncIterator]();
const deniedCall=async message=>{deniedChild.stdin.write(JSON.stringify(message)+'\n');const next=await deniedIt.next();if(next.done)throw new Error('empty-grant MCP child exited');return JSON.parse(next.value)};
try{const none=await deniedCall({jsonrpc:'2.0',id:1,method:'tools/list',params:{}});assert.equal(none.result.tools.length,0);const direct=await deniedCall({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'status',arguments:{}}});assert.equal(direct.result.isError,true);}finally{deniedChild.stdin.end();deniedChild.kill();await new Promise(resolve=>deniedChild.once('exit',resolve));deniedLines.close();}
console.log(JSON.stringify({result:'PASS',defaultGrantBehavior:'zero tools exposed and direct tool call rejected',explicitGrantBehavior:'12 tested read-only tools enabled only by user grant',httpAndStdio:'PASS'}));

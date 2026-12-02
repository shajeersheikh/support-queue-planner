"use strict";
const test=require("node:test");const assert=require("node:assert/strict");const projects=require("../projects.js");const get=id=>projects.find(p=>p.id===id);
test("SLA deadline uses elapsed UTC hours",()=>{const r=get("sla").run({received:"2026-12-01T09:00",review:"2026-12-01T10:00",sla:4});assert.match(r.rows[0][1],/13:00/);assert.equal(r.rows[1][1],"Within SLA");});
test("SLA rejects invalid and reversed timestamps",()=>{assert.throws(()=>get("sla").run({received:"bad",review:"2026-12-01T10:00",sla:4}));assert.throws(()=>get("sla").run({received:"2026-12-01T10:00",review:"2026-12-01T09:00",sla:4}));assert.throws(()=>get("sla").run({received:"2026-12-01T09:00",review:"2026-12-01T10:00",sla:0}));});
test("capacity estimates tickets and validates integer counts",()=>{const r=get("capacity").run({agents:2,hours:8,focus:75,handle:12,newCount:30,backlog:10});assert.equal(r.rows[1][1],"60");assert.equal(r.rows[2][1],"0");assert.throws(()=>get("capacity").run({agents:1.5,hours:8,focus:75,handle:12,newCount:0,backlog:0}));});
test("QA weights and critical override are applied",()=>{const r=get("qa").run({accuracy:100,resolution:100,communication:100,process:100,critical:"yes"});assert.equal(r.rows[0][1],"100%");assert.equal(r.rows[1][1],"Critical failure review");assert.throws(()=>get("qa").run({accuracy:101,resolution:100,communication:100,process:100,critical:"no"}));});

test("handover summary counts status, urgent work and unassigned tickets",()=>{const r=get("handover").run({tickets:"INC-101,urgent,open,Ana\nINC-102,high,pending,unassigned\nINC-103,normal,resolved,Bilal"});assert.deepEqual(r.rows,[["Total tickets","3"],["Open","1"],["Pending","1"],["Resolved","1"],["Urgent unresolved","1"],["High-priority unresolved","1"],["Unassigned unresolved","1"]]);});
test("handover summary rejects duplicate IDs and invalid status or priority",()=>{assert.throws(()=>get("handover").run({tickets:"INC-1,high,open,Ana\nINC-1,low,pending,Bilal"}),/Duplicate ticket ID/);assert.throws(()=>get("handover").run({tickets:"INC-1,critical,open,Ana"}),/priority/);assert.throws(()=>get("handover").run({tickets:"INC-1,high,closed,Ana"}),/status/);});

test("README example: default capacity inputs give demand 225, capacity 210 and backlog 15",()=>{
  const project=get("capacity");
  const defaults=Object.fromEntries(project.fields.map(field=>[field.key,field.value]));
  const r=project.run(defaults);
  const text=JSON.stringify(r.rows);
  assert.match(text,/225/);
  assert.match(text,/210/);
  assert.match(text,/15/);
});
test("QA decision agrees with the displayed score (a score that displays as 85% must not fail)",()=>{
  const run=accuracy=>get("qa").run({accuracy,resolution:85,communication:85,process:85,critical:"no"}).rows;
  assert.equal(run(84.99)[0][1],"85%");   // true score 84.9965 displays as 85%
  assert.equal(run(84.99)[1][1],"Pass");
  assert.equal(run(84)[0][1],"84.65%");
  assert.equal(run(84)[1][1],"Coaching needed");
  assert.equal(run(85)[1][1],"Pass");
});
test("SLA deadline keeps seconds so it never contradicts the status; absurd targets are rejected",()=>{
  const sla=get("sla");
  const r=sla.run({received:"2026-11-29T09:30:30",review:"2026-11-29T14:00",sla:0.0001});
  assert.equal(r.rows[0][1],"2026-11-29 09:30:30");
  assert.equal(r.rows[1][1],"Breached");
  assert.throws(()=>sla.run({received:"2026-11-29T09:30",review:"2026-11-29T14:00",sla:1e8}),/8,760/);
  assert.equal(sla.run({received:"2026-11-29T09:30",review:"2026-11-29T14:00",sla:4}).rows[0][1],"2026-11-29 13:30");
});

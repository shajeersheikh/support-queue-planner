"use strict";

const quantity = (key, label, value, extra = {}) => ({key, label, value, type: "number", min: 0, step: "any", ...extra});
const area = (key, label, value, hint) => ({key, label, value, hint, type: "textarea"});
const choice = (key, label, value, options) => ({key, label, value, options, type: "select"});
const money = value => value.toLocaleString("en-PK", {style:"currency", currency:"PKR", maximumFractionDigits:2});
const number = value => new Intl.NumberFormat("en", {maximumFractionDigits:2}).format(value);
const date = value => value.toISOString().slice(0,10);

function lines(text, columns) {
  const records = text.trim().split(/\r?\n/).filter(line => line.trim());
  if (!records.length) throw Error("Enter at least one row.");
  return records.map((line, index) => {
    const fields = line.split(",").map(value => value.trim());
    if (fields.length !== columns || fields.some(value => value === "")) throw Error("Check the values in row " + (index + 1) + ".");
    return fields;
  });
}

function amount(text) {
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) throw Error("Use valid, nonnegative amounts.");
  return value;
}

function parseDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw Error("Use a date in YYYY-MM-DD format.");
  const value = new Date(text + "T00:00:00Z");
  if (!Number.isFinite(+value) || date(value) !== text) throw Error("Enter a valid calendar date.");
  return value;
}

const projects = [
  {
    id:"sla",group:"Support",title:"SLA Deadline Calculator",
    description:"Calculate a response deadline using elapsed clock hours. The tool uses UTC and counts weekends and holidays.",
    fields:[{key:"received",label:"Ticket opened (UTC)",type:"datetime-local",value:"2026-11-29T09:30"},{key:"review",label:"Check status at (UTC)",type:"datetime-local",value:"2026-11-29T14:00"},quantity("sla","Target response hours",4)],
    run({received,review,sla}){
      const start = Date.parse(received+"Z");
      const checked = Date.parse(review+"Z");
      const target = Number(sla);
      if (!Number.isFinite(start) || !Number.isFinite(checked)) throw Error("Enter valid ticket and check times.");
      if (!Number.isFinite(target) || target <= 0) throw Error("SLA target must be greater than zero hours.");
      if (target > 8760) throw Error("SLA target must not exceed 8,760 hours (one year).");
      if (checked < start) throw Error("Check time must be on or after the ticket creation time.");
      const deadline = new Date(start+target*3600000);
      if (!Number.isFinite(+deadline)) throw Error("SLA deadline is outside the supported date range.");
      const minutes = (deadline-checked)/60000;
      return {headers:["Metric","Result"],rows:[["Deadline (UTC)",(iso=>iso.slice(0,16)+(iso.slice(17,19)==="00"?"":iso.slice(16,19))).call(null,deadline.toISOString()).replace("T"," ")],["Status",minutes < 0 ? "Breached" : minutes === 0 ? "Due now" : "Within SLA"],[minutes < 0 ? "Minutes overdue" : "Minutes remaining",number(Math.abs(minutes))]]};
    }},
  {
    id:"capacity",group:"Support",title:"Ticket Queue Capacity Planner",
    description:"Estimate how many tickets a team can resolve in a shift and whether the queue is expected to grow.",
    fields:[quantity("agents","Available agents",7,{step:1}),quantity("hours","Shift length (hours)",8),quantity("focus","Time available for ticket work (%)",75,{max:100}),quantity("handle","Average handle time (minutes)",12,{min:0.1}),quantity("newCount","Expected new tickets",180,{step:1}),quantity("backlog","Starting backlog",45,{step:1})],
    run({agents,hours,focus,handle,newCount,backlog}){
      if (!Number.isInteger(agents) || agents < 1) throw Error("Available agents must be a whole number of at least one.");
      if (!Number.isFinite(hours) || hours <= 0) throw Error("Shift length must be greater than zero.");
      if (!Number.isFinite(focus) || focus < 0 || focus > 100) throw Error("Available ticket-work time must be between 0% and 100%.");
      if (!Number.isFinite(handle) || handle <= 0) throw Error("Average handle time must be greater than zero.");
      if (!Number.isInteger(newCount) || newCount < 0 || !Number.isInteger(backlog) || backlog < 0) throw Error("Ticket counts must be non-negative whole numbers.");
      const capacity = Math.floor(agents*hours*60*focus/100/handle);
      const demand = newCount+backlog;
      return {headers:["Metric","Tickets"],rows:[["Total demand",number(demand)],["Estimated resolution capacity",number(capacity)],["Projected ending backlog",number(Math.max(0,demand-capacity))],["Spare capacity",number(Math.max(0,capacity-demand))]]};
    }},
  {
    id:"qa",group:"Support",title:"Support QA Scorecard",
    description:"Score ticket handling against weighted criteria. A critical policy failure triggers review regardless of the numerical score.",
    fields:[quantity("accuracy","Policy accuracy (0–100)",90,{max:100}),quantity("resolution","Resolution quality (0–100)",85,{max:100}),quantity("communication","Communication (0–100)",92,{max:100}),quantity("process","Documentation and process (0–100)",90,{max:100}),choice("critical","Critical policy failure","no",[["yes","Yes"],["no","No"]])],
    run({accuracy,resolution,communication,process,critical}){
      if (![accuracy,resolution,communication,process].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) throw Error("Each QA score must be between 0 and 100.");
      if (!["yes","no"].includes(critical)) throw Error("Select whether a critical policy failure occurred.");
      // Round first so the decision uses the same value that is displayed (84.99 must not show 85% yet fail).
      const score = Math.round((accuracy*35+resolution*30+communication*20+process*15))/100;
      return {headers:["Metric","Result"],rows:[["Weighted QA score",number(score)+"%"],["Decision",critical==="yes"?"Critical failure review":score>=85?"Pass":"Coaching needed"],["Pass threshold","85%"],["Weights","Accuracy 35%, resolution 30%, communication 20%, process 15%"]]};
    }
  }
  ,{
    id:"handover",group:"Support",title:"Shift Handover Summary",
    description:"Turn a simple ticket export into a handover snapshot: status counts, urgent work, and unresolved ownership gaps.",
    fields:[area("tickets","Ticket rows (one per line)","INC-101,urgent,open,Ana\nINC-102,high,pending,unassigned\nINC-103,normal,resolved,Bilal","Format: ticket ID, priority (low/normal/high/urgent), status (open/pending/resolved), owner. Use unassigned when no owner is set.")],
    run({tickets}){
      const records = lines(tickets,4);
      const seen = new Set();
      const validPriorities = new Set(["low","normal","high","urgent"]);
      const validStatuses = new Set(["open","pending","resolved"]);
      const rows = records.map(([id,priority,status,owner],index)=>{
        const key=id.toLowerCase();
        if(seen.has(key)) throw Error("Duplicate ticket ID in row "+(index+1)+".");
        seen.add(key);
        const p=priority.toLowerCase(), s=status.toLowerCase();
        if(!validPriorities.has(p)) throw Error("Use low, normal, high, or urgent priority in row "+(index+1)+".");
        if(!validStatuses.has(s)) throw Error("Use open, pending, or resolved status in row "+(index+1)+".");
        return {id,priority:p,status:s,owner:owner.toLowerCase()};
      });
      const unresolved=rows.filter(ticket=>ticket.status!=="resolved");
      const count=(predicate)=>rows.filter(predicate).length;
      return {headers:["Handover metric","Tickets"],rows:[
        ["Total tickets",String(rows.length)],
        ["Open",String(count(ticket=>ticket.status==="open"))],
        ["Pending",String(count(ticket=>ticket.status==="pending"))],
        ["Resolved",String(count(ticket=>ticket.status==="resolved"))],
        ["Urgent unresolved",String(unresolved.filter(ticket=>ticket.priority==="urgent").length)],
        ["High-priority unresolved",String(unresolved.filter(ticket=>ticket.priority==="high").length)],
        ["Unassigned unresolved",String(unresolved.filter(ticket=>ticket.owner==="unassigned").length)]
      ]};
    }
  }

];
if (typeof module !== "undefined") module.exports = projects;

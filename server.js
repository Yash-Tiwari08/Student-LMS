// Student Notes LMS - FINAL Fixed Server - Works with SPACE or UNDERSCORE filename
const fs = require("fs");
const path = require("path");
const http = require("http");
const crypto = require("crypto");

const PORT = 4000;
const usersFile = path.join(__dirname, "users.json");
const adminFile = path.join(__dirname, "admin-config.json");
const notesFile = path.join(__dirname, "notes.json");

function readJSON(file, fallback){ try{ if(fs.existsSync(file)) return JSON.parse(fs.readFileSync(file,"utf8")); }catch{} return fallback; }
function writeJSON(file, data){ fs.writeFileSync(file, JSON.stringify(data,null,2),"utf8"); }
function hash(pw,salt){ return crypto.scryptSync(pw,salt,64).toString("hex"); }
function send(res,code,obj){ res.writeHead(code,{"Content-Type":"application/json"}); res.end(JSON.stringify(obj)); }

// Auto-create files
if(!fs.existsSync(adminFile)){ writeJSON(adminFile,{email:"admin@college.com",password:"Admin@12345678",name:"Admin"}); console.log("[OK] Created admin-config.json"); }
if(!fs.existsSync(usersFile)) writeJSON(usersFile,[]);
if(!fs.existsSync(notesFile)) writeJSON(notesFile,[]);
let sessions={};
function getAdmin(){ return readJSON(adminFile,{email:"admin@college.com",password:"Admin@12345678",name:"Admin"}); }

// Find HTML file - tries BOTH names, so space vs underscore doesn't matter!
function findHTML(){
  const candidates = ["Project_New.html","Project New.html","Project.html","Project New.htm"];
  for(let c of candidates){ if(fs.existsSync(path.join(__dirname,c))) return c; }
  return null;
}

const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};

const server=http.createServer((req,res)=>{
  let url=req.url.split("?")[0];
  let query=new URLSearchParams(req.url.includes("?")?req.url.split("?")[1]:"");

  if(url.startsWith("/api/")){
    let body=""; req.on("data",c=>body+=c);
    req.on("end",()=>{
      let data={}; try{ data=body?JSON.parse(body):{}; }catch{}
      let token=(req.headers.authorization||"").replace("Bearer ","");
      let me=sessions[token];

      if(url==="/api/login" && req.method==="POST"){
        const email=(data.email||"").trim().toLowerCase(); const password=data.password||"";
        const admin=getAdmin();
        if(email===admin.email.toLowerCase() && password===admin.password){
          const t=crypto.randomBytes(24).toString("hex");
          const user={name:admin.name,email:admin.email,role:"admin"}; sessions[t]=user;
          return send(res,200,{token:t,user});
        }
        const users=readJSON(usersFile,[]);
        const st=users.find(u=>u.email.toLowerCase()===email);
        if(!st) return send(res,401,{error:"Account not found. Please register first."});
        if(st.passwordHash!==hash(password,st.salt)) return send(res,401,{error:"Wrong password."});
        const t=crypto.randomBytes(24).toString("hex");
        const user={name:st.name,email:st.email,role:"student"}; sessions[t]=user;
        return send(res,200,{token:t,user});
      }
      if(url==="/api/register" && req.method==="POST"){
        const name=(data.name||"").trim(); const email=(data.email||"").trim().toLowerCase(); const password=data.password||"";
        const admin=getAdmin();
        if(!name||!email||!password) return send(res,400,{error:"All fields required."});
        if(email===admin.email.toLowerCase()) return send(res,400,{error:"This email is reserved for admin."});
        const users=readJSON(usersFile,[]);
        if(users.find(u=>u.email.toLowerCase()===email)) return send(res,400,{error:"Email already registered."});
        const salt=crypto.randomBytes(16).toString("hex");
        users.push({name,email,salt,passwordHash:hash(password,salt),role:"student",createdAt:new Date().toISOString()});
        writeJSON(usersFile,users); return send(res,200,{message:"Registered successfully."});
      }
      if(url==="/api/me"){ if(!me) return send(res,401,{error:"Not logged in."}); return send(res,200,{user:me}); }
      if(url==="/api/logout" && req.method==="POST"){ delete sessions[token]; return send(res,200,{message:"Logged out."}); }
      if(url==="/api/change-admin" && req.method==="POST"){
        if(!me||me.role!=="admin") return send(res,403,{error:"Only admin can change admin login."});
        const newEmail=(data.newEmail||"").trim().toLowerCase(); const newPassword=data.newPassword||""; const newName=(data.newName||"Admin").trim();
        if(!newEmail||newPassword.length<6) return send(res,400,{error:"Enter valid email and password min 6 chars."});
        writeJSON(adminFile,{email:newEmail,password:newPassword,name:newName});
        for(let k in sessions) if(sessions[k].role==="admin") delete sessions[k];
        return send(res,200,{message:"Admin login changed! Please login again with new email/password."});
      }
      if(url==="/api/notes" && req.method==="GET"){
        if(!me) return send(res,401,{error:"Login required."});
        let notes=readJSON(notesFile,[]); let subject=query.get("subject");
        if(subject) notes=notes.filter(n=>n.subject===subject);
        return send(res,200,{notes});
      }
      if(url==="/api/notes" && req.method==="POST"){
        if(!me||me.role!=="admin") return send(res,403,{error:"Only admin can upload."});
        let notes=readJSON(notesFile,[]);
        const note={id:Date.now().toString(),title:data.title,subject:data.subject,fileName:data.fileName,fileType:data.fileType,dataUrl:data.dataUrl,uploadedBy:me.name,createdAt:new Date().toISOString()};
        notes.unshift(note); writeJSON(notesFile,notes); return send(res,200,{message:"Note uploaded."});
      }
      if(url.startsWith("/api/notes/") && url.endsWith("/file")){
        if(!me) return send(res,401,{error:"Login required."});
        let id=url.split("/")[3]; let note=readJSON(notesFile,[]).find(n=>n.id===id);
        if(!note) return send(res,404,{error:"Note not found."});
        let buf=Buffer.from(note.dataUrl.split(",")[1],"base64");
        res.writeHead(200,{"Content-Type":note.fileType,"Content-Disposition":`attachment; filename="${note.fileName}"`}); return res.end(buf);
      }
      if(url.startsWith("/api/notes/") && req.method==="DELETE"){
        if(!me||me.role!=="admin") return send(res,403,{error:"Only admin can delete."});
        let id=url.split("/")[3]; let notes=readJSON(notesFile,[]).filter(n=>n.id!==id); writeJSON(notesFile,notes);
        return send(res,200,{message:"Deleted."});
      }
      return send(res,404,{error:"API not found."});
    }); return;
  }

  // Static - handles / , /Project New.html, /Project_New.html, /Project.html
  let fileName = url==="/" ? (findHTML() || "Project_New.html") : decodeURIComponent(url).substring(1);
  // If user directly opens /Project New.html or /Project_New.html, use that
  let filePath = path.join(__dirname, fileName);
  fs.readFile(filePath,(err,data)=>{
    if(err){
      // Fallback: try the other name
      const alt = findHTML();
      if(alt && fileName!==alt){
        return fs.readFile(path.join(__dirname,alt),(e2,d2)=>{
          if(e2){ res.writeHead(404); return res.end("File not found: / - HTML file missing. Found files: "+fs.readdirSync(__dirname).join(", ")); }
          res.writeHead(200,{"Content-Type":"text/html"}); return res.end(d2);
        });
      }
      res.writeHead(404); return res.end("File not found: "+url+" | Files in folder: "+fs.readdirSync(__dirname).join(", "));
    }
    res.writeHead(200,{"Content-Type":mime[path.extname(filePath).toLowerCase()]||"text/plain"}); res.end(data);
  });
});

server.listen(PORT,()=>{
  const admin=getAdmin(); const html=findHTML();
  console.log("=====================================");
  console.log(" STUDENT NOTES LMS RUNNING");
  console.log(" http://localhost:"+PORT);
  console.log(" HTML file used: "+(html||"NOT FOUND - rename file!"));
  console.log(" DEFAULT ADMIN: "+admin.email+" / "+admin.password);
  console.log("=====================================");
});

// Add your Supabase Project URL and publishable (anon) key here.
    const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
    const SUPABASE_ANON_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
    const BUCKET = "study-files";
    let db = null, currentUser = null, materials = [], selectedSubject = "All", recentOnly = false;

    const $ = id => document.getElementById(id);
    function notice(el, message, type="error"){ el.textContent=message; el.className="notice show "+type; }
    function clearNotice(el){el.className="notice";el.textContent="";}
    function humanSize(n){if(!n)return "—";const u=["B","KB","MB","GB"];let i=0;while(n>=1024&&i<u.length-1){n/=1024;i++;}return n.toFixed(i?1:0)+" "+u[i];}
    function dateText(s){return new Date(s).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});}
    function ext(name){return (name.split(".").pop()||"FILE").slice(0,5).toUpperCase();}
    function safeName(name){return name.normalize("NFKD").replace(/[^\w.-]+/g,"_").slice(-100)||"file";}
    function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
    function showApp(user){currentUser=user;$("authScreen").classList.add("hidden");$("app").classList.remove("hidden");$("userEmail").textContent=user.email||"Member";$("avatar").textContent=(user.email||"S").charAt(0).toUpperCase();loadMaterials();}
    function showAuth(){$("app").classList.add("hidden");$("authScreen").classList.remove("hidden");}
    async function init(){
      if(SUPABASE_URL.startsWith("YOUR_")||SUPABASE_ANON_KEY.startsWith("YOUR_")){notice($("authNotice"),"Setup required: add your Supabase project URL and publishable key in index.html, then follow README.md.");return;}
      db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
      const {data:{session}}=await db.auth.getSession();
      if(session)showApp(session.user);else showAuth();
      db.auth.onAuthStateChange((event,session)=>{if(session)showApp(session.user);else{currentUser=null;showAuth();}});
      const {data:{user}}=await db.auth.getUser();
      if(user && location.hash.includes("type=invite")){notice($("authNotice"),"Invitation accepted. Set a password below to finish setting up your account.","success");$("loginForm").classList.add("hidden");$("passwordForm").classList.remove("hidden");}
    }
    $("loginForm").addEventListener("submit",async e=>{e.preventDefault();clearNotice($("authNotice"));const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error)notice($("authNotice"),error.message);});
    $("passwordForm").addEventListener("submit",async e=>{e.preventDefault();const p=$("newPassword").value;if(p.length<8)return notice($("authNotice"),"Use at least 8 characters.");const {error}=await db.auth.updateUser({password:p});if(error)notice($("authNotice"),error.message);else{notice($("authNotice"),"Password set. You can now use StudyHub.","success");$("passwordForm").classList.add("hidden");$("loginForm").classList.remove("hidden");}});
    $("logoutBtn").onclick=async()=>{await db.auth.signOut();};
    async function loadMaterials(){
      $("fileRows").innerHTML='<div class="empty">Loading materials...</div>';
      const {data,error}=await db.from("materials").select("*").order("created_at",{ascending:false});
      if(error){notice($("appNotice"),error.message);$("fileRows").innerHTML='<div class="empty">Could not load files. Check your Supabase setup and policies.</div>';return;}
      materials=data||[];render();
    }
    function render(){
      $("totalCount").textContent=materials.length;
      $("subjectCount").textContent=new Set(materials.map(x=>x.subject)).size;
      $("myCount").textContent=materials.filter(x=>x.uploaded_by===currentUser.id).length;
      const subjects=["All",...new Set(materials.map(x=>x.subject).filter(Boolean).sort())];
      $("filters").innerHTML=subjects.map(s=>`<button class="filter ${selectedSubject===s?"active":""}" data-subject="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("");
      $("filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{selectedSubject=b.dataset.subject;render();});
      let list=materials.filter(m=>{
        const q=$("searchInput").value.toLowerCase().trim();
        const matches=[m.title,m.subject,m.chapter,m.description,m.file_name].join(" ").toLowerCase().includes(q);
        return matches&&(selectedSubject==="All"||m.subject===selectedSubject)&&(!recentOnly||Date.now()-new Date(m.created_at).getTime()<7*86400000);
      });
      $("listTitle").textContent=recentOnly?"Recently added":"All study materials";
      if(!list.length){$("fileRows").innerHTML='<div class="empty"><div class="big">⌕</div>No materials found. Upload a file or change your search.</div>';return;}
      $("fileRows").innerHTML=list.map(m=>`<div class="filerow">
        <div class="filetitle"><div class="filebadge">${escapeHtml(ext(m.file_name))}</div><div style="min-width:0"><strong title="${escapeHtml(m.title)}">${escapeHtml(m.title)}</strong><small>${escapeHtml(m.chapter||m.file_name)} · ${humanSize(m.size_bytes)}</small></div></div>
        <div class="subject"><span class="tag">${escapeHtml(m.subject)}</span></div>
        <div class="uploader muted">${escapeHtml(m.uploader_email||"Member")}</div>
        <div class="date muted">${dateText(m.created_at)}</div>
        <div class="actions"><button class="iconbtn" title="Download" data-download="${m.id}">↓</button>${m.uploaded_by===currentUser.id?`<button class="iconbtn" title="Delete your file" data-delete="${m.id}">×</button>`:""}</div>
      </div>`).join("");
      $("fileRows").querySelectorAll("[data-download]").forEach(b=>b.onclick=()=>downloadFile(b.dataset.download));
      $("fileRows").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteFile(b.dataset.delete));
    }
    $("searchInput").addEventListener("input",render);
    $("allNav").onclick=()=>{recentOnly=false;selectedSubject="All";$("allNav").classList.add("active");$("recentNav").classList.remove("active");render();};
    $("recentNav").onclick=()=>{recentOnly=true;$("recentNav").classList.add("active");$("allNav").classList.remove("active");render();};
    function openModal(){$("uploadModal").classList.add("show");clearNotice($("uploadNotice"));}
    function closeModal(){$("uploadModal").classList.remove("show");$("uploadForm").reset();}
    $("openUpload").onclick=openModal;$("uploadNav").onclick=openModal;$("closeUpload").onclick=closeModal;
    $("uploadModal").addEventListener("click",e=>{if(e.target===$("uploadModal"))closeModal();});
    $("fileInput").addEventListener("change",()=>{const f=$("fileInput").files[0];if(f&&!$("fileTitle").value)$("fileTitle").value=f.name.replace(/\.[^.]+$/,"");});
    $("uploadForm").addEventListener("submit",async e=>{
      e.preventDefault();clearNotice($("uploadNotice"));
      const file=$("fileInput").files[0];if(!file)return;
      if(file.size>50*1024*1024)return notice($("uploadNotice"),"This starter app limits files to 50 MB. Increase the bucket limit in Supabase if needed.");
      $("submitUpload").disabled=true;$("submitUpload").textContent="Uploading...";
      const path=`${currentUser.id}/${crypto.randomUUID()}-${safeName(file.name)}`;
      try{
        const {error:upErr}=await db.storage.from(BUCKET).upload(path,file,{contentType:file.type||"application/octet-stream",upsert:false});
        if(upErr)throw upErr;
        const row={title:$("fileTitle").value.trim(),subject:$("fileSubject").value,chapter:$("fileChapter").value.trim()||null,description:$("fileDescription").value.trim()||null,file_path:path,file_name:file.name,mime_type:file.type||null,size_bytes:file.size,uploaded_by:currentUser.id};
        const {error:dbErr}=await db.from("materials").insert(row);
        if(dbErr){await db.storage.from(BUCKET).remove([path]);throw dbErr;}
        closeModal();notice($("appNotice"),"File uploaded and shared with your study group.","success");await loadMaterials();
      }catch(err){notice($("uploadNotice"),err.message||"Upload failed.");}
      finally{$("submitUpload").disabled=false;$("submitUpload").textContent="Upload to library";}
    });
    async function downloadFile(id){
      const m=materials.find(x=>x.id===id);if(!m)return;
      const {data,error}=await db.storage.from(BUCKET).download(m.file_path);
      if(error)return notice($("appNotice"),error.message);
      const url=URL.createObjectURL(data),a=document.createElement("a");a.href=url;a.download=m.file_name;a.click();URL.revokeObjectURL(url);
    }
    async function deleteFile(id){
      const m=materials.find(x=>x.id===id);if(!m||m.uploaded_by!==currentUser.id)return;
      if(!confirm(`Delete "${m.title}"? This cannot be undone.`))return;
      const {error:storageError}=await db.storage.from(BUCKET).remove([m.file_path]);
      if(storageError)return notice($("appNotice"),storageError.message);
      const {error}=await db.from("materials").delete().eq("id",id);
      if(error)return notice($("appNotice"),error.message);
      notice($("appNotice"),"Your file was deleted.","success");loadMaterials();
    }
    init();

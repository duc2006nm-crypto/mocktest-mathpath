/* ket-noi.js — giữ kết nối tới kho dữ liệu ổn định, tải nhanh, không hiện số 0 khi mất mạng, không mất bài làm dở.
   Chỉ ĐỌC dữ liệu theo cách an toàn hơn; không tự xoá hay sửa đề thi, lớp, học sinh. Tắt tạm: thêm ?kn=tat vào địa chỉ. */
(function(root){
  'use strict';
  if(/[?&]kn=tat\b/.test(location.search)||root.__ketNoi) return; root.__ketNoi=1;
  var log=function(){ if(root.console) console.warn.apply(console,['[ket-noi]'].concat([].slice.call(arguments))); };

  /* 1. Đường kết nối bị "chết" (sau khi rớt mạng) mà trình duyệt vẫn dùng lại: bắt tay quá 7 giây thì đổi sang đường khác. */
  var mode='omit', F0=root.fetch;
  if(F0&&root.Request) root.fetch=function(u,o){
    if(!(u&&u.url&&/^https:\/\/firestore\.googleapis\.com\//.test(u.url))) return F0.apply(root,arguments);
    var hand=u.method==='POST'&&/\/channel\?/.test(u.url)&&!/[?&]SID=/.test(u.url);
    if(!hand) return F0.call(root,new Request(u,{credentials:mode}),o);
    var n=0;
    function go(){
      var m=mode, c=new AbortController(), late=false, k=setTimeout(function(){ late=true; c.abort(); },7000), ab=function(){ c.abort(); };
      if(u.signal){ if(u.signal.aborted) c.abort(); else u.signal.addEventListener('abort',ab); }
      return F0.call(root,new Request(u.clone(),{credentials:m,signal:c.signal})).then(function(r){ clearTimeout(k); return r; },function(e){
        clearTimeout(k); if(late&&++n<3){ if(mode===m) mode=m==='omit'?'include':'omit'; log('đổi đường kết nối',mode); return go(); } throw e; });
    }
    return go();
  };

  if(typeof firebase==='undefined'||!firebase.firestore||!firebase.firestore.Query) return;
  var App=root.App||(typeof window.App!=='undefined'&&window.App), DB=root.DB, CloudDB=root.CloudDB; 
  try{ App=App||eval('App'); DB=DB||eval('DB'); CloudDB=CloudDB||eval('CloudDB'); }catch(e){ return; }

  /* 2. Đọc dữ liệu: luôn hỏi máy chủ. Mất mạng thì thử lại, KHÔNG coi là "không có dữ liệu". */
  var wait={}, wid=0, lastRe=0, fails=0;
  function reconnect(force){ if(!CloudDB.db||(!force&&Date.now()-lastRe<9000)) return; lastRe=Date.now(); CloudDB.db.disableNetwork().then(function(){ return CloudDB.db.enableNetwork(); }).catch(function(){}); }
  function robust(orig){ return function(opt){
    var self=this, args=arguments; if(opt&&opt.source) return orig.apply(self,args);
    var id=++wid, n=0; wait[id]={t:Date.now(),bad:false,now:null}; tick();
    return new Promise(function(ok,no){
      (function go(){
        if(!wait[id]) return;
        orig.call(self,{source:'server'}).then(function(s){ fails=0; delete wait[id]; tick(); ok(s); },function(e){
          var code=e&&e.code; if(code!=='unavailable'&&code!=='deadline-exceeded'&&!/offline|Failed to get doc/i.test(String(e&&e.message))){ delete wait[id]; tick(); no(e); return; }
          n++; fails++; if(!wait[id]) return; wait[id].bad=true; tick(); if(n>1) reconnect();
          var k=setTimeout(go,Math.min(10000,1500*n)); wait[id].now=function(){ clearTimeout(k); go(); };
        });
      })();
    });
  }; }
  var Q=firebase.firestore.Query.prototype, D=firebase.firestore.DocumentReference.prototype;
  Q.get=robust(Q.get); D.get=robust(D.get);

  /* 3. Thông báo rõ ràng */
  var bar, prog=null;
  function tick(){ clearTimeout(tick.k); tick.k=setTimeout(paint,250); }
  function paint(){
    var L=Object.keys(wait).map(function(k){return wait[k];}), bad=L.some(function(x){return x.bad;}), slow=L.some(function(x){return Date.now()-x.t>3500;}), u=CloudDB.auth&&CloudDB.auth.currentUser, login=u&&App.state.view==='login'&&!App._suppressAuthRoute;
    var msg=bad?'Mạng tới kho dữ liệu đang chập chờn. Dữ liệu của bạn vẫn an toàn trên máy chủ, trang đang tự kết nối lại…':prog?'Đang tải đủ kho đề: '+prog.a+'/'+prog.b+' đề…':(slow||login)&&(L.length||login)?'Đang tải dữ liệu…':'';
    if(!msg){ if(bar){ bar.remove(); bar=null; } }
    else {
      if(!bar){ bar=document.createElement('div'); bar.id='knBar'; bar.setAttribute('role','status'); document.body.appendChild(bar); }
      bar.className=(bad?'bad ':'')+(login?'full':'');
      var h='<span class="sp"></span><span>'+msg+'</span>'+(bad?'<button type="button">Thử lại ngay</button>':'');
      if(bar._h!==h){ bar._h=h; bar.innerHTML=h; var b=bar.querySelector('button'); if(b) b.onclick=function(){ reconnect(true); setTimeout(function(){ Object.keys(wait).forEach(function(k){ if(wait[k]&&wait[k].now) wait[k].now(); }); },300); }; }
    }
    if(L.length||login||prog) tick.k=setTimeout(paint,900);
  }
  var st=document.createElement('style'); st.textContent='#knBar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9998;display:flex;gap:10px;align-items:center;max-width:min(92vw,640px);background:#1d2340;color:#fff;padding:11px 16px;border-radius:12px;font-size:14.5px;line-height:1.4;box-shadow:0 8px 28px rgba(20,24,50,.28)}#knBar.bad{background:#7a3e00}#knBar button{flex:none;border:0;border-radius:8px;padding:7px 12px;font:inherit;font-weight:700;background:#fff;color:#1d2340;cursor:pointer}#knBar .sp{flex:none;width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:knS .9s linear infinite}#knBar.full{inset:0;bottom:0;transform:none;max-width:none;border-radius:0;justify-content:center;background:#fdf1ee;color:#1d2340;font-size:17px;box-shadow:none;flex-wrap:wrap;align-content:center;text-align:center;padding:24px}#knBar.full .sp{width:26px;height:26px;border-color:#f0c9c2;border-top-color:#ee4035}#knBar.full button{background:#ee4035;color:#fff}@keyframes knS{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#knBar .sp{animation-duration:3s}}';
  document.head.appendChild(st);

  /* 4. Tải nhanh: hiện ngay danh mục đã lưu trên máy, cập nhật ngầm; nội dung từng đề chỉ tải khi cần. */
  var loadingTests=false, freshOk=false, freshCb=[], gone={}, IDB={
    open:function(){ return new Promise(function(ok,no){ var r=indexedDB.open('mp-danh-muc',1); r.onupgradeneeded=function(){ r.result.createObjectStore('dm'); }; r.onsuccess=function(){ok(r.result);}; r.onerror=function(){no(r.error);}; }); },
    get:function(){ return IDB.open().then(function(db){ return new Promise(function(ok,no){ var q=db.transaction('dm').objectStore('dm').get('ds'); q.onsuccess=function(){db.close();ok(q.result);}; q.onerror=function(){db.close();no(q.error);}; }); }); },
    put:function(v){ return IDB.open().then(function(db){ return new Promise(function(ok,no){ var t=db.transaction('dm','readwrite'); t.objectStore('dm').put(v,'ds'); t.oncomplete=function(){db.close();ok();}; t.onerror=t.onabort=function(){db.close();no(t.error);}; }); }); }
  };
  try{ indexedDB.deleteDatabase('mp-kho-de'); }catch(e){}
  function isStu(){ var u=CloudDB.auth&&CloudDB.auth.currentUser; return !!(u&&String(u.email||'').indexOf('@'+STUDENT_AUTH_DOMAIN)>=0); }
  function total(){ /* đếm số đề thật trên máy chủ để chắc chắn danh mục không thiếu */
    var p=firebase.app().options.projectId;
    return CloudDB.auth.currentUser.getIdToken().then(function(t){ return F0.call(root,'https://firestore.googleapis.com/v1/projects/'+p+'/databases/(default)/documents:runAggregationQuery',{method:'POST',credentials:'omit',headers:{Authorization:'Bearer '+t,'Content-Type':'text/plain'},body:JSON.stringify({structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'tests'}]},aggregations:[{alias:'n',count:{}}]}})}); })
      .then(function(r){ if(!r.ok) throw new Error('dem '+r.status); return r.json(); }).then(function(j){ return +j[0].result.aggregateFields.n.integerValue; });
  }
  function dress(L,stu){ if(!stu) L.forEach(function(t){ if(t.hasAudio&&!t.audio) t.audio={file:'(chua-tai)',_stub:true}; if(t.hasSpeaking&&!t.speaking) t.speaking=[{_stub:true}]; }); return L; }
  function sig(L){ return L.map(function(t){return t.id+':'+(t.updatedAt||0);}).sort().join('|'); }
  /* thay danh mục cũ bằng danh mục mới, giữ nguyên các đề đã tải đủ hoặc vừa tạo trên máy này */
  function swap(L){ var d=DB.get(), full={}; (d.tests||[]).forEach(function(t){ if(t.source==='cloud'&&!t._stub) full[t.id]=t; }); var out=L.filter(function(t){return !gone[t.id];}).map(function(t){ var f=full[t.id]; delete full[t.id]; return f||t; }); Object.keys(full).forEach(function(k){ if(!gone[k]) out.push(full[k]); }); DB.mergeCloudTests(out); }
  function calm(){ var a=document.activeElement; return /^(studentPractice|studentAssignments|studentResults|teacherDashboard|teacherTests|teacherAssign)$/.test(App.state.view)&&!document.querySelector('.modal-overlay:not(.hidden)')&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function setFresh(){ freshOk=true; var q=freshCb; freshCb=[]; q.forEach(function(f){f();}); }
  function same(uid){ var u=CloudDB.auth&&CloudDB.auth.currentUser; return u&&u.uid===uid; }
  var ofr=App._fetchTestsForRole;
  App._fetchTestsForRole=function(cb){
    var self=this, stu=isStu(), uid=CloudDB.auth.currentUser.uid, sent=false, s0=''; freshOk=false; gone={};
    function first(L){ if(sent) return false; sent=true; cb(L); return true; }
    var net=new Promise(function(ok){ CloudDB.fetchCatalog(function(good,L){ ok(good&&L.length?L:null); }); });
    if(root.indexedDB) IDB.get().then(function(L){ if(!sent&&same(uid)&&L&&L.length){ s0=sig(L); first(dress(L,stu)); } }).catch(function(){});
    net.then(function(L){
      if(!same(uid)) return;
      if(!L){ return ofr.call(self,function(T){ if(!first(T)) { swap(T); if(calm()) self.render(); } setFresh(); }); }
      if(root.indexedDB) IDB.put(JSON.parse(JSON.stringify(L))).catch(function(e){ log('không lưu được danh mục',e); });
      dress(L,stu); if(!first(L)&&sig(L)!==s0){ swap(L); if(calm()) self.render(); } setFresh();
      /* giáo viên: nếu danh mục lệch với kho thật thì tải đầy đủ và tự bổ sung danh mục như trước */
      if(!stu) total().then(function(n){ if(n===L.length||!same(uid)) return; log('danh mục '+L.length+' khác kho '+n+', tải đầy đủ'); ofr.call(self,function(T){ if(T.length){ swap(T); if(calm()) self.render(); } }); }).catch(function(e){ log(e); });
    });
  };
  var cg=App.chargePremiumIfNeeded; /* luôn dùng giá mới nhất khi mở khoá đề */
  App.chargePremiumIfNeeded=function(t,s,cb){ var self=this; if(freshOk||!isStu()) return cg.apply(self,arguments); freshCb.push(function(){ cg.call(self,DB.get().tests.find(function(x){return x.id===t.id;})||t,s,cb); }); tick(); };

  var busy={};
  function full(id){ /* tải nội dung đầy đủ của một đề */
    var t=(DB.get().tests||[]).find(function(x){return x.id===id;}); if(!t||!t._stub) return Promise.resolve(t);
    return busy[id]||(busy[id]=new Promise(function(ok,no){ CloudDB.fetchTestFull(id,function(good,x){ delete busy[id]; if(!good) return no(new Error(x)); var L=DB.get().tests, i=L.findIndex(function(y){return y.id===id;}); if(i>=0) L[i]=x; else if(!gone[id]) L.push(x); ok(x); }); }));
  }
  function all(){ /* tải đủ mọi đề, chỉ khi sao lưu hoặc đăng */
    var ids=DB.get().tests.filter(function(t){return t._stub;}).map(function(t){return t.id;}), n=DB.get().tests.length, at=0, G=[]; if(!ids.length) return Promise.resolve();
    loadingTests=true; prog={a:n-ids.length,b:n}; tick(); for(var i=0;i<ids.length;i+=10) G.push(ids.slice(i,i+10));
    function w(){ var g=G[at++]; if(!g) return Promise.resolve();
      return CloudDB.db.collection('tests').where(firebase.firestore.FieldPath.documentId(),'in',g).get().then(function(s){ var L=DB.get().tests; s.forEach(function(d){ var x=desanitizeArraysFromFirestore(d.data()); x.id=d.id; x.source='cloud'; var i=L.findIndex(function(y){return y.id===d.id;}); if(i>=0&&L[i]._stub) L[i]=x; prog.a++; }); tick(); return w(); }); }
    var end=function(){ loadingTests=false; prog=null; tick(); };
    return Promise.all([w(),w(),w(),w()]).then(total).then(function(k){ end(); var L=DB.get().tests.filter(function(t){return t.source==='cloud';}); if(L.some(function(t){return t._stub;})||L.length!==k) throw new Error('mới tải được '+L.filter(function(t){return !t._stub;}).length+'/'+k+' đề'); },function(e){ end(); throw e; });
  }
  ['exportBackup','publishToGithub','migrateAllAudioToCloud','migrateAllImagesToCloud'].forEach(function(f){ var o=App[f]; if(typeof o!=='function') return;
    App[f]=function(){ var self=this, A=arguments; if(!DB.get().tests.some(function(t){return t._stub;})) return o.apply(self,A); if(loadingTests){ self.showToast('Đang tải đủ kho đề, xong sẽ tự chạy tiếp.','info'); return; }
      self.showToast('Đang tải đủ kho đề, xong sẽ tự chạy tiếp.','info'); all().then(function(){ o.apply(self,A); },function(e){ self.showToast('⚠️ Chưa tải đủ kho đề ('+e.message+') nên chưa thực hiện. Hãy thử lại.','error'); }); }; });
  /* thao tác trên một đề: tải đủ đề đó rồi mới làm */
  ['pushTestToCloud','printTest','openEditTestQuestionModal','togglePractice','toggleResultVisibility','togglePremium','setTestGrade','openPartDurationModal','openTestAudioModal','migrateAudioToCloud','removeTestAudio'].forEach(function(f){ var o=App[f]; if(typeof o!=='function') return;
    App[f]=function(id){ var self=this, A=arguments, t=DB.get().tests.find(function(x){return x.id===id;}); if(!t||!t._stub||isStu()) return o.apply(self,A); full(id).then(function(){ o.apply(self,A); },function(e){ self.showToast('⚠️ Không tải được nội dung đề: '+e.message,'error'); self.render(); }); }; });
  /* màn hình cần nội dung đầy đủ */
  var bad={}; App._knLai=function(id){ delete bad[id]; App.render(); };
  [['renderTeacherPreview'],['renderTeacherEditTest'],['renderSpeakingScript'],['renderGradeDetail',1]].forEach(function(p){ var o=App[p[0]]; if(typeof o!=='function') return;
    App[p[0]]=function(){ var P=this.state.params||{}, id=P.testId; if(p[1]){ var s=DB.get().submissions.find(function(x){return x.id===P.submissionId;}); id=s&&s.testId; }
      var t=DB.get().tests.find(function(x){return x.id===id;}); if(!t||!t._stub) return o.apply(this,arguments);
      if(bad[id]) return '<div class="card"><div class="empty-state">⚠️ Không tải được nội dung đề ('+esc(bad[id])+').</div><div style="display:flex;gap:8px;justify-content:center;margin-top:10px"><button class="btn btn-primary" onclick="App._knLai(\''+id+'\')">Thử lại</button> <button class="btn btn-outline" onclick="App.goto(\'teacherTests\')">← Quay lại</button></div></div>';
      full(id).then(function(){ App.render(); },function(e){ bad[id]=e.message||'lỗi'; App.render(); });
      return '<div class="card"><div class="empty-state">⏳ Đang tải nội dung đề…</div></div>'; }; });
  var dt=App.deleteTest; App.deleteTest=function(id){ var r=dt.apply(this,arguments); if(!DB.get().tests.some(function(t){return t.id===id;})) gone[id]=1; return r; };

  /* hỏi song song thay vì lần lượt */
  var memo={};
  function start(f,A){ var o=CloudDB['_kn_'+f]; memo[f]={t:Date.now(),k:JSON.stringify(A),p:new Promise(function(ok){ o.apply(CloudDB,A.concat([function(){ ok([].slice.call(arguments)); }])); })}; }
  ['fetchAllStudents','fetchAllClasses','fetchAllSubmissions','fetchMySubmissions'].forEach(function(f){ var o=CloudDB['_kn_'+f]=CloudDB[f]; CloudDB[f]=function(){ var A=[].slice.call(arguments), cb=A.pop(), m=memo[f]; delete memo[f]; if(m&&Date.now()-m.t<60000&&m.k===JSON.stringify(A)){ m.p.then(function(r){ cb.apply(null,r); }); return; } return o.apply(CloudDB,arguments); }; });
  var sd=CloudDB.fetchMyStudentDoc; CloudDB.fetchMyStudentDoc=function(uid){ if(isStu()) start('fetchMySubmissions',[uid]); else ['fetchAllStudents','fetchAllClasses','fetchAllSubmissions'].forEach(function(f){ start(f,[]); }); return sd.apply(this,arguments); };

  /* 5. Học sinh tải lại trang hoặc rớt mạng: giữ câu trả lời đang lưu trên máy, bài đã nộp mà chưa lên máy chủ thì gửi lại. */
  function filled(v){ return !(v===undefined||v===null||v===''||(typeof v==='object'&&!v.transcript&&!v.text&&!Object.keys(v).length)); }
  var mg=DB.mergeCloudSubmissions;
  DB.mergeCloudSubmissions=function(L){
    if(!isStu()||!this.data) return mg.apply(this,arguments);
    var uid=CloudDB.auth.currentUser.uid, loc={}, re=[]; (this.data.submissions||[]).forEach(function(s){ if(s.studentId===uid) loc[s.id]=s; });
    var M=(L||[]).map(function(c){ var l=loc[c.id]; if(!l||c.status!=='in-progress') return c;
      if(l.status!=='in-progress'&&l.submitTime){ re.push(l); return l; }
      var a=Object.assign({},c.answers||{}), b=l.answers||{}; Object.keys(b).forEach(function(k){ if(filled(b[k])||!(k in a)) a[k]=b[k]; }); return Object.assign({},c,{answers:a}); });
    var r=mg.call(this,M); re.forEach(function(s){ log('gửi lại bài đã nộp',s.id); App.syncSubmissionToCloud(s); }); return r;
  };
  root.addEventListener('online',function(){ reconnect(true); });
})(window);

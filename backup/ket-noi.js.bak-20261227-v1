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
    var msg=bad?'Mạng tới kho dữ liệu đang chập chờn. Dữ liệu của bạn vẫn an toàn trên máy chủ, trang đang tự kết nối lại…':prog?'Đang tải kho đề: '+prog.a+'/'+prog.b+' đề. Các lần sau sẽ nhanh hơn.':(slow||login)&&(L.length||login)?'Đang tải dữ liệu…':'';
    if(!msg){ if(bar){ bar.remove(); bar=null; } }
    else {
      if(!bar){ bar=document.createElement('div'); bar.id='knBar'; bar.setAttribute('role','status'); document.body.appendChild(bar); }
      bar.className=(bad?'bad ':'')+(login?'full':'');
      var h='<span class="sp"></span><span>'+msg+'</span>'+(bad?'<button type="button">Thử lại ngay</button>':'');
      if(bar._h!==h){ bar._h=h; bar.innerHTML=h; var b=bar.querySelector('button'); if(b) b.onclick=function(){ reconnect(true); setTimeout(function(){ Object.keys(wait).forEach(function(k){ if(wait[k]&&wait[k].now) wait[k].now(); }); },300); }; }
    }
    if(L.length||login||prog) tick.k=setTimeout(paint,900);
    counts();
  }
  function counts(){ /* đang tải thì không hiện "0 đề" */
    if(!prog&&!loadingTests) return; if(App.state.view!=='teacherDashboard') return;
    document.querySelectorAll('.main .stat-card').forEach(function(c){ if(/Đề thi/.test(c.textContent)){ var n=c.querySelector('.num'); if(n&&n.textContent==='0'){ n.textContent='…'; var l=c.querySelector('.label'); if(l) l.textContent='Đề thi (đang tải)'; } } });
  }
  var st=document.createElement('style'); st.textContent='#knBar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9998;display:flex;gap:10px;align-items:center;max-width:min(92vw,640px);background:#1d2340;color:#fff;padding:11px 16px;border-radius:12px;font-size:14.5px;line-height:1.4;box-shadow:0 8px 28px rgba(20,24,50,.28)}#knBar.bad{background:#7a3e00}#knBar button{flex:none;border:0;border-radius:8px;padding:7px 12px;font:inherit;font-weight:700;background:#fff;color:#1d2340;cursor:pointer}#knBar .sp{flex:none;width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:knS .9s linear infinite}#knBar.full{inset:0;bottom:0;transform:none;max-width:none;border-radius:0;justify-content:center;background:#fdf1ee;color:#1d2340;font-size:17px;box-shadow:none;flex-wrap:wrap;align-content:center;text-align:center;padding:24px}#knBar.full .sp{width:26px;height:26px;border-color:#f0c9c2;border-top-color:#ee4035}#knBar.full button{background:#ee4035;color:#fff}@keyframes knS{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#knBar .sp{animation-duration:3s}}';
  document.head.appendChild(st);

  /* 4. Giáo viên: giữ bản sao kho đề trên máy, mỗi lần mở chỉ tải đề mới hoặc đề vừa sửa. */
  var loadingTests=false, IDB={
    open:function(){ return new Promise(function(ok,no){ var r=indexedDB.open('mp-kho-de',1); r.onupgradeneeded=function(){ r.result.createObjectStore('de',{keyPath:'id'}); }; r.onsuccess=function(){ok(r.result);}; r.onerror=function(){no(r.error);}; r.onblocked=function(){no('blocked');}; }); },
    all:function(){ return IDB.open().then(function(db){ return new Promise(function(ok,no){ var q=db.transaction('de').objectStore('de').getAll(); q.onsuccess=function(){db.close();ok(q.result||[]);}; q.onerror=function(){db.close();no(q.error);}; }); }); },
    put:function(L,del){ return IDB.open().then(function(db){ return new Promise(function(ok,no){ var t=db.transaction('de','readwrite'), s=t.objectStore('de'); (L||[]).forEach(function(x){s.put(x);}); (del||[]).forEach(function(x){s.delete(x);}); t.oncomplete=function(){db.close();ok();}; t.onerror=t.onabort=function(){db.close();no(t.error);}; }); }); },
    clear:function(){ try{ indexedDB.deleteDatabase('mp-kho-de'); }catch(e){} }
  };
  function total(){ /* đếm số đề thật trên máy chủ để chắc chắn danh mục không thiếu */
    var p=firebase.app().options.projectId;
    return CloudDB.auth.currentUser.getIdToken().then(function(t){ return F0.call(root,'https://firestore.googleapis.com/v1/projects/'+p+'/databases/(default)/documents:runAggregationQuery',{method:'POST',credentials:'omit',headers:{Authorization:'Bearer '+t,'Content-Type':'text/plain'},body:JSON.stringify({structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'tests'}]},aggregations:[{alias:'n',count:{}}]}})}); })
      .then(function(r){ if(!r.ok) throw new Error('dem '+r.status); return r.json(); }).then(function(j){ return +j[0].result.aggregateFields.n.integerValue; });
  }
  function isStu(){ var u=CloudDB.auth&&CloudDB.auth.currentUser; return !!(u&&String(u.email||'').indexOf('@'+STUDENT_AUTH_DOMAIN)>=0); }
  function fast(){
    var db=CloudDB.db, cat={}, have={};
    return Promise.all([db.collection('testCatalog').get(),total(),IDB.all().catch(function(){return [];})]).then(function(R){
      R[0].forEach(function(d){ cat[d.id]=d.get('updatedAt')||0; }); var ids=Object.keys(cat);
      if(ids.length!==R[1]||!ids.length) throw new Error('danh mục '+ids.length+' khác kho '+R[1]);
      R[2].forEach(function(x){ have[x.id]=x; });
      var need=ids.filter(function(i){ return !have[i]||!cat[i]||have[i].u!==cat[i]; }), old=Object.keys(have).filter(function(i){return !(i in cat);}), at=0, done=ids.length-need.length, G=[];
      for(var i=0;i<need.length;i+=10) G.push(need.slice(i,i+10));
      if(need.length>10){ prog={a:done,b:ids.length}; tick(); }
      function worker(){ var g=G[at++]; if(!g) return Promise.resolve();
        return db.collection('tests').where(firebase.firestore.FieldPath.documentId(),'in',g).get().then(function(s){
          var L=[]; s.forEach(function(d){ var x={id:d.id,u:cat[d.id],d:d.data()}; have[d.id]=x; L.push(x); });
          done+=L.length; if(prog){ prog.a=done; tick(); }
          return IDB.put(L).catch(function(e){ log('không lưu được bản sao trên máy',e); }).then(worker); }); }
      return Promise.all([worker(),worker(),worker(),worker()]).then(function(){
        if(old.length) IDB.put([],old).catch(function(){});
        var out=ids.filter(function(i){return have[i];}).map(function(i){ var t=desanitizeArraysFromFirestore(JSON.parse(JSON.stringify(have[i].d))); t.id=i; t.source='cloud'; return t; });
        if(out.length!==R[1]) throw new Error('tải được '+out.length+'/'+R[1]);
        return out; });
    });
  }
  var ofr=App._fetchTestsForRole;
  App._fetchTestsForRole=function(cb){
    var self=this; if(isStu()){ IDB.clear(); return ofr.apply(self,arguments); }
    loadingTests=true; var end=function(){ loadingTests=false; prog=null; tick(); };
    if(!root.indexedDB){ return ofr.call(self,function(t){ end(); cb(t); }); }
    fast().then(function(t){ CloudDB._testsOk=true; end(); cb(t); },function(e){ log('dùng cách tải đầy đủ:',e&&e.message||e); prog=null; ofr.call(self,function(t){ end(); cb(t); }); });
  };
  var lo=App.logout; App.logout=function(){ IDB.clear(); return lo.apply(this,arguments); };
  /* Chưa tải xong kho đề thì chưa cho sao lưu/đăng, tránh file sao lưu thiếu đề. */
  ['exportBackup','publishToGithub'].forEach(function(f){ var o=App[f]; if(typeof o==='function') App[f]=function(){ if(loadingTests){ this.showToast('Kho đề đang tải, chờ vài giây rồi bấm lại.','info'); return; } return o.apply(this,arguments); }; });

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

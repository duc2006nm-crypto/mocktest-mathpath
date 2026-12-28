/* Giao diện mới MathPath — lớp BỔ SUNG, không sửa dữ liệu và không thay mã gốc trong index.html.
   Tắt cho riêng một máy: mở trang với ?ui=cu   ·   Bật lại: ?ui=moi
   Gỡ hẳn: xoá 3 dòng nạp ui-v2.css / cham-bai.js / ui-v2.js trong index.html. */
(function(){
  'use strict';
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
  /* cỡ hình: chữ trong hình xấp xỉ chữ câu hỏi (co-hinh.json: bề rộng hợp lí của từng hình). Dùng cho cả giao diện cũ và mới. */
  var IMG=null, imgT=0;
  function sizeImgs(){
    imgT=0; if(!IMG) return;
    Array.prototype.forEach.call(document.querySelectorAll('.q-images img,.mp-pass img'),function(i){
      if(i.dataset.k) return; var s=i.getAttribute('src')||'', k=IMG[/^data:/.test(s)?s.length+':'+s.slice(-16):s.split('?')[0].split('/').pop()];
      i.dataset.k=k||'-'; if(k) i.style.setProperty('--k',k); i.title='Bấm để phóng to';
    });
  }
  try{
    fetch('co-hinh.json?v=5').then(function(r){return r.ok?r.json():null;}).then(function(j){ IMG=j; sizeImgs(); }).catch(function(){});
    new MutationObserver(function(){ if(!imgT) imgT=setTimeout(sizeImgs,0); }).observe(document.getElementById('app'),{childList:true,subtree:true});
  }catch(e){}
  var m=/[?&]ui=(cu|moi)\b/.exec(location.search); if(m) ls('mpui',m[1]);
  if((m?m[1]:ls('mpui'))==='cu') return;
  if(!window.App||!window.DB) return;
  var H=document.documentElement; H.classList.add('mp');
  function $(s,r){ return (r||document).querySelector(s); }
  function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
  function el(tag,cls,html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!==undefined) e.innerHTML=html; return e; }
  function safe(name,fn){ try{ return fn(); }catch(e){ if(window.console) console.error('[ui-v2] '+name,e); } }
  function wrap(name,fn){ var o=App[name]; if(typeof o==='function') App[name]=function(){ return fn.call(this,o.bind(this),arguments); }; }
  function has(a){ if(a===undefined||a===null) return false; if(typeof a==='object') return !!(a.transcript||a.text||a.duration); return String(a).trim()!==''; }
  function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d'); }

  /* ---------- cỡ chữ ---------- */
  var fs=parseInt(ls('mpui_fs'),10)||17;
  function setFs(n){ fs=Math.max(14,Math.min(26,n)); ls('mpui_fs',String(fs)); H.style.setProperty('--mp-fs',fs+'px'); }
  setFs(fs);
  var sp=parseFloat(ls('mpui_split')); if(sp>=25&&sp<=75) H.style.setProperty('--mp-split',sp+'%');

  /* ---------- tách bài đọc / hướng dẫn / câu hỏi ---------- */
  function parseIelts(c){
    var r=/^([\s\S]*?)IELTS Question (\d+):\s*([\s\S]*)$/.exec(c); if(!r) return null;
    var o={num:+r[2],stem:r[3].replace(/\n*\(Đọc bài ở thẻ câu hỏi đầu tiên[^)]*\)\s*$/,'').trim(),pass:null};
    var h=r[1], i=h.indexOf('\n---\n');
    if(i>=0){ o.pass=h.slice(0,i).trim(); h=h.slice(i+5); }
    h=h.trim();
    var t=/^(?:IELTS Listening — Part \d+ — )?(Questions? \d+(?:\s*(?:[-–]|and|&)\s*\d+)?)[^\n]*\n?/.exec(h);
    if(t){ o.title=t[1].replace(/\s*-\s*/,'–'); h=h.slice(t[0].length).trim(); }
    var j=h.indexOf('\n\n');
    o.ins=j<0?h:h.slice(0,j); o.stim=j<0?'':h.slice(j).trim();
    return o;
  }
  function lcp(a,b){ var n=Math.min(a.length,b.length),i=0; while(i<n&&a.charCodeAt(i)===b.charCodeAt(i)) i++; return i; }
  /* trả về các cụm {pass, from, to, stems[]} — chỉ tách khi chắc chắn */
  function runs(qs){
    var out=[],i=0;
    while(i<qs.length){
      var c=String(qs[i].content||''), k=c.indexOf('\n---\n'), r=/dùng chung cho[^)\d]*(\d+)\s*[-–]\s*(\d+)/i.exec(c);
      if(k>150&&r&&r.index<k&&c.slice(k+5).trim()){
        var n=Math.max(1,Math.min(qs.length-i,(+r[2])-(+r[1])+1)), st=[c.slice(k+5).trim()];
        for(var x=1;x<n;x++) st.push(String(qs[i+x].content||''));
        out.push({pass:c.slice(0,k).trim(),from:i,to:i+n-1,stems:st}); i+=n; continue;
      }
      var cut=c.length,j=i;
      while(j+1<qs.length){
        var d=String(qs[j+1].content||''), p=lcp(c.slice(0,cut),d), q=c.lastIndexOf('\n',p-1);
        if(p===cut&&j>i) q=cut-1;
        if(q<200||!c.slice(q+1).trim()||!d.slice(q+1).trim()) break;
        cut=q+1; j++;
      }
      if(j>i){
        out.push({pass:c.slice(0,cut).trim(),from:i,to:j,stems:qs.slice(i,j+1).map(function(z){return String(z.content).slice(cut).trim();})}); i=j+1; continue;
      }
      i++;
    }
    return out;
  }
  function passHtml(p){
    var note='', title='';
    var r=/^(You should spend[^\n]*)\n+/.exec(p); if(r){ note=r[1]; p=p.slice(r[0].length); }
    r=/^Reading Passage (\d+):\s*"([^"]*)"\s*\([^)]*\):?\s*/.exec(p);
    if(r){ title='Reading Passage '+r[1]+'<br>'+esc(r[2]); p=p.slice(r[0].length); }
    p=p.replace(/\s*\(dùng chung cho[^)]*\)/i,'');
    return (note?'<p class="note">'+esc(note)+'</p>':'')+(title?'<h3>'+title+'</h3>':'')+
      p.split(p.length/(p.split('\n').length)>90?/\n+/:/\n{2,}/).map(function(x){ return '<p>'+esc(x).replace(/^([A-Z])\. /,'<b>$1</b>&ensp;')+'</p>'; }).join('');
  }
  function secLabel(q){
    var s=q.skill,p=q.part; if(!s) return '';
    var w=q.subject==='ielts'?(s==='reading'?'Passage ':s==='writing'?'Task ':'Part '):'Part ';
    return skillLabel(s)+(p?' '+w+p:'');
  }
  function sections(qs){
    var out=[],by={};
    qs.forEach(function(q){ var k=(q.skill||'')+'|'+(q.skill?(q.part||''):''); if(!by[k]){ by[k]={key:k,skill:q.skill,part:q.part,label:secLabel(q),qs:[]}; out.push(by[k]); } by[k].qs.push(q); });
    return out;
  }
  function numOf(q,i){ var r=/IELTS Question (\d+):/.exec(q.content||''); return r?+r[1]:null; }

  /* ================= PHÒNG THI ================= */
  var X=null, mem={};
  function sigOf(){
    var id=App.state.params&&App.state.params.submissionId, db=DB.get();
    var s=db.submissions.find(function(x){return x.id===id;}); if(!s) return null;
    var t=db.tests.find(function(x){return x.id===s.testId;}); if(!t||t._stub) return null;
    return JSON.stringify([id,s.status,s.listenPlays||0,s.violationCount||0,s.startTime,s.durationMinutes||0,s.noTimeLimit||0,App.getSubQuestions(t,s).length,(App.state.user||{}).timeMultiplier||0,(App.state.user||{}).id]);
  }
  function buildExam(){
    var shell=$('.shell-focus'), layout=$('.exam-layout',shell), main=$('.exam-main',shell);
    if(!shell||!layout||!main){ X=null; return; }
    var db=DB.get(), sub=db.submissions.find(function(x){return x.id===App.state.params.submissionId;});
    var test=db.tests.find(function(x){return x.id===sub.testId;}), qs=App.getSubQuestions(test,sub);
    var cards={}; qs.forEach(function(q){ cards[q.id]=document.getElementById('qblock_'+q.id); });
    if(qs.some(function(q){return !cards[q.id];})) { X=null; return; }
    var st=mem[sub.id]||(mem[sub.id]={sec:0,flags:{},hl:{},scroll:{}});
    try{ st.flags=JSON.parse(ls('mpui_f_'+sub.id)||'{}'); }catch(e){ st.flags={}; }
    var ielts=test.subject==='ielts';
    var secs=sections(qs), nums={}; 
    qs.forEach(function(q,i){ nums[q.id]=numOf(q)||(ielts&&secs.length>1&&q.skill!=='listening'&&q.skill!=='reading'?secs.find(function(s){return s.qs.indexOf(q)>=0;}).qs.indexOf(q)+1:i+1); });
    X={sub:sub,test:test,qs:qs,cards:cards,secs:secs,st:st,nums:nums,target:{},shell:shell,main:main,cur:null,sig:sigOf()};
    shell.classList.add('mp-x');
    var oldSubmit=main.lastElementChild; if(oldSubmit&&oldSubmit.classList.contains('card')&&oldSubmit.id!=='examAudioBar') oldSubmit.style.display='none';

    /* đầu trang */
    var right=$('.topbar',shell).lastElementChild;
    var f=el('div','mp-fs','<button type="button" title="Chữ nhỏ hơn" aria-label="Chữ nhỏ hơn">A−</button><button type="button" title="Chữ to hơn" aria-label="Chữ to hơn">A+</button>');
    f.firstChild.onclick=function(){setFs(fs-1);}; f.lastChild.onclick=function(){setFs(fs+1);};
    right.insertBefore(f,right.firstChild);
    X.count=$('.topbar .sub',shell);
    if(ielts) qs.forEach(function(q){ var g=$('.qmeta .tag-pill',cards[q.id]); if(g) g.textContent='Câu '+nums[q.id]; });
    var ah=$('#examAudioBar .hint',main); if(ah&&!sub.assignmentId) ah.textContent='(luyện tập: được nghe lại)';

    var body=el('div','mp-body'), foot=el('div','mp-foot'), tabs=el('div','mp-tabs');
    tabs.setAttribute('role','tablist');
    secs.forEach(function(s,i){
      var d=el('div','mp-sec'); s.el=d; body.appendChild(d);
      safe('phần '+s.key,function(){ buildSection(s,i,ielts); });
      if(!d.childNodes.length||s.qs.some(function(q){return !d.contains(cards[q.id]);})){ d.className='mp-sec'; d.innerHTML=''; var w=el('div','mp-scroll'); s.qs.forEach(function(q){ cards[q.id].style.display=''; w.appendChild(cards[q.id]); }); d.appendChild(w); }
      var b=el('button','',esc(s.label)+'<small></small>'); b.type='button'; b.onclick=function(){ show(i); }; tabs.appendChild(b); s.tab=b;
    });
    var bar=$('#examAudioBar',main);
    if(secs.length>1) main.insertBefore(tabs,main.firstChild);
    if(bar){
      if(!sub.assignmentId&&!sub.partFilter&&test.audio&&test.audio.parts){
        var sk=el('span','mp-seek'); Object.keys(test.audio.parts).sort().forEach(function(p){ var b=el('button','','Part '+p); b.type='button'; b.title='Nghe từ đầu Part '+p;
          b.onclick=function(){ var a=$('#examAudioEl'); if(a){ a.currentTime=Number(test.audio.parts[p].start)||0; a.play(); } }; sk.appendChild(b); });
        if(sk.childNodes.length>1) bar.firstElementChild.appendChild(sk);
      }
      if(tabs.parentNode) tabs.after(bar); X.bar=bar;
    }
    main.appendChild(body); main.appendChild(foot);

    /* thanh dưới: số câu + chuyển phần */
    var pal=el('div','mp-pal'); X.pal=pal; foot.appendChild(pal); X.btn={};
    qs.forEach(function(q){ var b=el('button','',String(nums[q.id])); b.type='button'; b.setAttribute('aria-label','Câu '+nums[q.id]); b.onclick=function(){ jump(q.id); }; X.btn[q.id]=b; });
    var fb=el('div','mp-fbtn');
    X.flagBtn=el('button','btn btn-outline','⚑ Xem lại sau'); X.prev=el('button','btn btn-outline','← <span class="lg">Phần </span>trước'); X.next=el('button','btn btn-outline','<span class="lg">Phần </span>sau →');
    var sb=el('button','btn btn-primary','Nộp bài');
    [X.flagBtn,X.prev,X.next,sb].forEach(function(b){b.type='button';});
    X.flagBtn.title='Đánh dấu câu đang làm để xem lại trước khi nộp';
    X.flagBtn.onclick=function(){ var c=X.cur; if(!c) return; if(st.flags[c]) delete st.flags[c]; else st.flags[c]=1; ls('mpui_f_'+sub.id,JSON.stringify(st.flags)); refresh(); };
    X.prev.onclick=function(){ show(st.sec-1); }; X.next.onclick=function(){ show(st.sec+1); };
    sb.onclick=function(){ App.submitExam(sub.id); };
    fb.appendChild(X.flagBtn); if(secs.length>1){ fb.appendChild(X.prev); fb.appendChild(X.next); } fb.appendChild(sb); foot.appendChild(fb);

    body.addEventListener('focusin',function(e){ setCur(e.target); }); body.addEventListener('click',function(e){ setCur(e.target); });
    $$('[id^=wa_count_]',body).forEach(reword);
    $$('textarea',body).forEach(function(t){ if(test.subject!=='literature') t.spellcheck=false; });
    safe('nút chữ cái',function(){ letters(cards,qs); });
    show(Math.min(st.sec,secs.length-1),true);
  }
  function setCur(t){
    if(!X||!t.closest) return; var id=null, g=t.closest('.mp-gap'), c=t.closest('.qcard');
    if(g) id=g.getAttribute('data-q'); else if(c&&c.id.indexOf('qblock_')===0) id=c.id.slice(7);
    if(id&&id!==X.cur){ X.cur=id; refresh(); }
  }
  function split(s,passEl,qWrap,names){
    s.el.classList.add('split');
    var pt=el('div','mp-pt'), a=el('button','on',names[0]), b=el('button','',names[1]); a.type=b.type='button';
    function tog(q){ s.el.classList.toggle('sq',q); a.classList.toggle('on',!q); b.classList.toggle('on',q); }
    a.onclick=function(){tog(false);}; b.onclick=function(){tog(true);}; s.showQ=function(){tog(true);};
    pt.appendChild(a); pt.appendChild(b);
    var l=el('div','mp-scroll p'), bar=el('div','mp-bar','⋮'), r=el('div','mp-scroll q'); l.appendChild(passEl); r.appendChild(qWrap);
    bar.title='Kéo để đổi độ rộng hai bên';
    bar.onpointerdown=function(e){ bar.setPointerCapture(e.pointerId); bar.onpointermove=function(v){ var w=s.el.getBoundingClientRect(), p=Math.max(25,Math.min(75,(v.clientX-w.left)/w.width*100)); H.style.setProperty('--mp-split',p+'%'); ls('mpui_split',p.toFixed(1)); }; };
    bar.onpointerup=bar.onpointercancel=function(){ bar.onpointermove=null; };
    s.el.appendChild(pt); s.el.appendChild(l); s.el.appendChild(bar); s.el.appendChild(r);
  }
  function passage(key,html){
    var p=el('div','mp-pass',X.st.hl[key]||html); p.setAttribute('data-hl',key); return p;
  }
  function takeImages(from,to){ $$('.q-images',from).forEach(function(i){ to.appendChild(i); }); }
  function buildSection(s,si,ielts){
    var qs=s.qs, C=X.cards;
    /* Viết: đề bên trái, bài làm bên phải */
    if(qs.length===1&&(qs[0].type==='writingAuto'||(qs[0].type==='essay'&&s.skill==='writing'))){
      var c=C[qs[0].id], t=$('.qtext',c), p=el('div','mp-pass','<h3>'+esc(s.label||'Đề bài')+'</h3>');
      p.appendChild(el('p','',nl2br(qs[0].content))); takeImages(c,p); t.style.display='none';
      split(s,p,c,['Đề bài','Bài làm']); if((qs[0].images||[]).length) s.el.classList.add('pic'); return;
    }
    if(ielts&&qs.every(function(q){return parseIelts(q.content||'');})){ buildIelts(s,si); return; }
    var rs=runs(qs);
    if(!rs.length){ var w=el('div','mp-scroll'); qs.forEach(function(q){ w.appendChild(C[q.id]); }); s.el.appendChild(w); return; }
    function fill(r,box,key){
      var p=passage(key,passHtml(r.pass)), first=null;
      for(var i=r.from;i<=r.to;i++){
        var q=qs[i], c=C[q.id]; $('.qtext',c).innerHTML=nl2br(r.stems[i-r.from]);
        var im=JSON.stringify(q.images||[]);
        if(i===r.from&&r.to>r.from&&q.images&&q.images.length&&JSON.stringify(qs[i+1].images||[])===im){ first=im; if(!X.st.hl[key]) takeImages(c,p); }
        if(first&&im===first) $$('.q-images',c).forEach(function(z){ z.remove(); });
        box.appendChild(c);
      }
      return p;
    }
    var full=rs.length===1&&rs[0].from===0&&rs[0].to===qs.length-1&&rs[0].pass.length>420;
    var wrapq=el('div');
    if(full){ var pe=fill(rs[0],wrapq,si+'-0'); split(s,pe,wrapq,['Bài đọc','Câu hỏi']); return; }
    var sc=el('div','mp-scroll'), at=0;
    rs.forEach(function(r,k){ while(at<r.from) sc.appendChild(C[qs[at++].id]); var g=el('div'), b=el('div','mp-pbox'); g.appendChild(b); b.appendChild(fill(r,g,si+'-'+k)); sc.appendChild(g); at=r.to+1; });
    while(at<qs.length) sc.appendChild(C[qs[at++].id]);
    s.el.appendChild(sc);
  }
  function gaps(html){ return html.replace(/\((\d+)\)\s*_{3,}/g,'<span class="mp-gap" data-n="$1"></span>'); }
  function putGap(g,q){
    var inp=$('input[type=text]',X.cards[q.id]); if(!inp||!g) return false;
    g.setAttribute('data-q',q.id); g.innerHTML='<b>'+g.getAttribute('data-n')+'</b>'; inp.placeholder=''; inp.setAttribute('aria-label','Câu '+g.getAttribute('data-n')); inp.autocomplete='off'; inp.spellcheck=false; g.appendChild(inp); X.target[q.id]=g; return true;
  }
  function buildIelts(s,si){
    var P=s.qs.map(function(q){ return parseIelts(q.content); }), groups=[], pass=null, C=X.cards;
    P.forEach(function(p,i){ if(p.pass) pass=p.pass; if(!groups.length||p.title) groups.push({h:p,items:[]}); groups[groups.length-1].items.push({q:s.qs[i],p:p}); });
    var w=el('div','mp-i');
    groups.forEach(function(g){
      var G=el('div','mp-group'), n0=g.items[0].p.num, n1=g.items[g.items.length-1].p.num;
      G.appendChild(el('div','mp-gh','<b class="t">'+esc(n0===n1?'Question '+n0:'Questions '+n0+'–'+n1)+'</b><span class="ins">'+esc(g.h.ins)+'</span>'));
      var ch=g.items[0].q.choices, same=ch&&g.items.length>1&&ch.length>=4&&g.items.every(function(x){return JSON.stringify(x.q.choices)===JSON.stringify(ch);});
      if(g.h.stim) G.appendChild(el('div','mp-stim'+(/_{3,}/.test(g.h.stim)?'':' txt'),gaps(esc(g.h.stim)).replace(/^([A-Z0-9][A-Z0-9 ,'’&;#:\-–]+)$/m,'<b>$1</b>')));
      var imgs=g.items[0].q.images||[];
      if(imgs.length&&g.items.length>1){ takeImages(C[g.items[0].q.id],G); g.items.slice(1).forEach(function(x){ if(JSON.stringify(x.q.images)===JSON.stringify(imgs)) $$('.q-images',C[x.q.id]).forEach(function(z){z.remove();}); }); }
      if(same&&(g.h.stim||'').indexOf(ch[0])<0&&!/^(Location|Paragraph|Section|Position|Building|Room|Site)?\s*[A-Z]$/.test(ch[0])) G.appendChild(el('div','mp-opts',ch.map(function(c,i){return optLabel(c,i);}).join('<br>')));
      g.items.forEach(function(x){
        var c=C[x.q.id], q=x.q, t=$('.qtext',c); G.appendChild(c);
        if(q.type==='short'&&putGap($('.mp-stim .mp-gap[data-n="'+x.p.num+'"]',G),q)){ c.style.display='none'; return; }
        if(q.type==='short'){ t.innerHTML=gaps(nl2br(x.p.stem)); if(putGap($('.mp-gap[data-n="'+x.p.num+'"]',t),q)) return; }
        t.innerHTML='<span class="mp-num">'+x.p.num+'</span>'+nl2br(x.p.stem);
        if(same) matchSelect(c,q,x.p.num);
        else if(q.type==='mc'&&q.choices.length<=3&&q.choices.every(function(z){return String(z).length<13;})) c.classList.add('mp-seg');
      });
      if(same&&!pass&&G.querySelector('.q-images')){ var mg=el('div','mp-map'), ml=el('div','l'), mr=el('div','r'); takeImages(G,ml); $$('.mp-opts,.mp-stim,.qcard',G).forEach(function(x){mr.appendChild(x);}); mg.appendChild(ml); mg.appendChild(mr); G.appendChild(mg); G.classList.add('wide'); }
      w.appendChild(G);
    });
    if(pass) split(s,passage(si+'-0',passHtml(pass)),w,['Bài đọc','Câu hỏi']);
    else { var sc=el('div','mp-scroll'); sc.appendChild(w); s.el.appendChild(sc); }
  }
  function optLabel(c,i){
    c=String(c); if(/^[ivx]+\. /.test(c)) return esc(c);
    var r=/^(?:Location|Position|Building|Room|Site)\s+([A-Z])$/.exec(c); if(r) return r[1];
    if(/^(Paragraph|Section)?\s*[A-Z]$/.test(c)) return esc(c);
    return String.fromCharCode(65+i)+'. '+esc(c);
  }
  function matchSelect(c,q,n){
    c.classList.add('mp-match');
    var s=el('select','','<option value="" disabled selected>'+n+' — chọn —</option>'+q.choices.map(function(z,i){return '<option value="'+i+'">'+optLabel(z,i)+'</option>';}).join(''));
    s.setAttribute('aria-label','Đáp án câu '+n);
    var r=$('input[type=radio]:checked',c); if(r) s.value=r.value;
    s.onchange=function(){ $$('input[type=radio]',c).forEach(function(x){ x.checked=x.value===s.value; }); App.saveAnswer(X.sub.id,q.id,s.value===''?null:s.value); };
    c.appendChild(s);
  }
  function show(i,first){
    if(!X||i<0||i>=X.secs.length) return;
    X.st.sec=i; var s=X.secs[i];
    X.secs.forEach(function(z,k){ z.el.classList.toggle('on',k===i); z.tab.classList.toggle('on',k===i); });
    if(X.bar) X.bar.style.display=(X.secs.length<2||s.skill==='listening'||!X.secs.some(function(z){return z.skill==='listening';}))?'':'none';
    X.pal.innerHTML=''; s.qs.forEach(function(q){ X.pal.appendChild(X.btn[q.id]); });
    X.prev.disabled=i===0; X.next.disabled=i===X.secs.length-1; X.cur=s.qs[0].id;
    if(s.tab.scrollIntoView&&!first) s.tab.scrollIntoView({block:'nearest',inline:'nearest'});
    refresh();
  }
  function jump(id){
    var i=X.secs.findIndex(function(s){return s.qs.some(function(q){return q.id===id;});}); if(i<0) return;
    if(i!==X.st.sec) show(i); var s=X.secs[i]; if(s.showQ) s.showQ();
    var t=X.target[id]||X.cards[id]; X.cur=id; refresh();
    t.scrollIntoView({behavior:'smooth',block:'center'}); t.classList.remove('mp-flash'); void t.offsetWidth; t.classList.add('mp-flash');
    var inp=$('input[type=text],select',t); if(inp&&window.innerWidth>860) inp.focus({preventScroll:true});
  }
  function refresh(){
    if(!X) return; var done=0, a=X.sub.answers||{};
    X.secs.forEach(function(s){ var d=0; s.qs.forEach(function(q){ var ok=has(a[q.id]), b=X.btn[q.id]; if(ok){d++;done++;} b.className=(ok?'a ':'')+(X.st.flags[q.id]?'f ':'')+(X.cur===q.id?'c':''); }); $('small',s.tab).textContent=d+'/'+s.qs.length; });
    if(X.count) X.count.textContent='Đã làm '+done+'/'+X.qs.length+' câu · tự lưu trên máy này';
    var n=X.nums[X.cur]; X.flagBtn.innerHTML=X.st.flags[X.cur]?'⚑ Bỏ dấu<span class="lg"> câu '+n+'</span>':'⚑ Đánh dấu<span class="lg"> câu '+n+'</span>';
  }
  wrap('saveAnswer',function(o,args){ var r=o.apply(null,args); safe('cập nhật',function(){ if(X&&args[0]===X.sub.id){ X.cur=args[1]; X.sub=DB.get().submissions.find(function(z){return z.id===args[0];})||X.sub; refresh(); } }); return r; });

  wrap('submitExam',function(o,args){
    var id=args[0];
    if(args[1]||!X||X.sub.id!==id) return o.apply(null,args);
    var a=X.sub.answers||{}, miss=0, html='';
    X.secs.forEach(function(s){
      var ms=s.qs.filter(function(q){return !has(a[q.id]);}), fl=s.qs.filter(function(q){return X.st.flags[q.id];}); miss+=ms.length;
      var btn=function(q){ return '<button type="button" onclick="App.closeModal();App._mpJump(\''+q.id+'\')">'+X.nums[q.id]+'</button>'; };
      html+='<div><b>'+esc(s.label||'Bài làm')+'</b>: đã làm '+(s.qs.length-ms.length)+'/'+s.qs.length+
        (ms.length?'<div class="miss">Chưa làm: '+ms.map(btn).join('')+'</div>':'')+(fl.length?'<div class="miss">Cần xem lại: '+fl.map(btn).join('')+'</div>':'')+'</div>';
    });
    App.openModal('<h3>'+(miss?'Còn '+miss+' câu chưa làm':'Nộp bài?')+'</h3><div class="hint">'+(miss?'Bấm vào số câu để quay lại làm. ':'')+'Sau khi nộp sẽ không sửa được câu trả lời.</div><div class="mp-sum">'+html+'</div>'+
      '<div class="modal-actions"><button type="button" class="btn btn-outline" onclick="App.closeModal()">Làm tiếp</button><button type="button" class="btn btn-primary" id="mpSubmitYes">Nộp bài</button></div>');
    $('#mpSubmitYes').onclick=function(){ App.closeModal(); var c=window.confirm; window.confirm=function(){return true;}; try{ o(id,false); } finally{ window.confirm=c; } };
  });
  wrap('saveWritingAnswer',function(o,a){ var r=o.apply(null,a); reword(document.getElementById('wa_count_'+a[1])); return r; });
  function reword(e){ if(e) e.innerHTML=e.innerHTML.replace(/🤖 bài này sẽ được AI chấm điểm tự động khi bạn nộp bài\.?/,'máy chấm điểm ngay khi nộp bài'); }
  wrap('renderSpeakingAnswerBox',function(o,a){ return o.apply(null,a).replace(/🤖 Câu Speaking này sẽ được AI chấm[^<]*/,'Máy chấm ngay khi nộp bài: tốc độ nói, từ vựng, ngữ pháp và độ dài câu trả lời.'); });
  App._mpJump=function(id){ jump(id); };

  /* ---------- tô vàng bài đọc ---------- */
  var pop=el('div','mp-hlpop'); document.body.appendChild(pop);
  function hidePop(){ pop.classList.remove('on'); }
  function saveHl(p){ if(X) X.st.hl[p.getAttribute('data-hl')]=p.innerHTML; }
  function onSel(){
    var s=window.getSelection(); if(!X||!s||s.isCollapsed||!s.rangeCount) return hidePop();
    var r=s.getRangeAt(0), n=r.commonAncestorContainer; n=n.nodeType===1?n:n.parentElement; var p=n&&n.closest('.mp-pass[data-hl]'); if(!p) return hidePop();
    var b=r.getBoundingClientRect(); pop.innerHTML='<button type="button">🖍 Tô vàng</button>'; pop.classList.add('on');
    pop.style.left=Math.max(8,Math.min(window.innerWidth-140,b.left+b.width/2-60))+'px'; pop.style.top=(b.top>60?b.top-50:b.bottom+10)+'px';
    pop.firstChild.onmousedown=pop.firstChild.ontouchstart=function(e){ e.preventDefault(); mark(r,p); s.removeAllRanges(); hidePop(); };
  }
  function mark(r,p){
    var w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT), t, L=[]; while((t=w.nextNode())) if(r.intersectsNode(t)) L.push(t);
    L.forEach(function(t){ var a=t===r.startContainer?r.startOffset:0, b=t===r.endContainer?r.endOffset:t.length; if(b<=a||(t.parentElement&&t.parentElement.tagName==='MARK')) return;
      if(b<t.length) t.splitText(b); if(a>0) t=t.splitText(a); if(!t.data.trim()) return; var k=el('mark'); k.title='Bấm để bỏ tô'; t.replaceWith(k); k.appendChild(t); });
    saveHl(p);
  }
  document.addEventListener('mouseup',function(e){ if(!pop.contains(e.target)) setTimeout(onSel,0); });
  document.addEventListener('touchend',function(e){ if(!pop.contains(e.target)) setTimeout(onSel,250); });
  document.addEventListener('click',function(e){
    var k=e.target.closest&&e.target.closest('.mp-pass mark'); if(k&&window.getSelection().isCollapsed){ var p=k.closest('.mp-pass'); k.replaceWith.apply(k,Array.prototype.slice.call(k.childNodes)); p.normalize(); saveHl(p); }
    if(e.target.matches&&e.target.matches('.mp-x .q-images img, .main .qcard .q-images img')){ lb.innerHTML=''; var i=el('img'); i.src=e.target.src; lb.appendChild(i); lb.classList.add('on'); }
    if(tools&&!tools.contains(e.target)) tools.classList.remove('open');
  });
  var lb=el('div','mp-lb'); lb.onclick=function(){ lb.classList.remove('on'); }; document.body.appendChild(lb);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') lb.classList.remove('on'); });

  /* ================= KẾT QUẢ ================= */
  function isRight(q,a){
    if(q.type==='mc') return has(a)&&Number(a)===q.correctIndex;
    if(q.type==='short'){ var g=has(a)?String(a).trim().toLowerCase():''; return !!g&&String(q.correctAnswer||'').split('|').map(function(s){return s.trim().toLowerCase();}).indexOf(g)>=0; }
    return null;
  }
  var BL=[[39,9],[37,8.5],[35,8],[32,7.5],[30,7],[26,6.5],[23,6],[18,5.5],[16,5],[13,4.5],[10,4]], BR=[[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],[23,6],[19,5.5],[15,5],[13,4.5],[10,4]];
  function band(t,n){ for(var i=0;i<t.length;i++) if(n>=t[i][0]) return t[i][1].toFixed(1); return 'dưới 4.0'; }
  function buildResult(){
    var db=DB.get(), sub=db.submissions.find(function(x){return x.id===App.state.params.submissionId;}); if(!sub) return;
    var test=db.tests.find(function(x){return x.id===sub.testId;}); if(!test||test._stub||test.resultVisibility==='hidden') return;
    var qs=App.getSubQuestions(test,sub), cards=$$('.main>.qcard'); if(!cards.length||cards.length!==qs.length) return;
    var a=sub.answers||{}, secs=sections(qs), S={};
    var pr={}; safe('gọn bài đọc',function(){ secs.forEach(function(s){
      if(test.subject==='ielts') s.qs.forEach(function(q){ var p=parseIelts(q.content||''); if(p) pr[q.id]={pass:p.pass,head:(p.title?p.ins+(p.stim?'\n\n'+p.stim:''):''),num:p.num,stem:p.stem}; });
      else runs(s.qs).forEach(function(r){ r.stems.forEach(function(z,k){ pr[s.qs[r.from+k].id]={pass:k?null:r.pass,stem:z}; }); });
    }); });
    qs.forEach(function(q,i){
      var c=cards[i], r=isRight(q,a[q.id]), h=has(a[q.id]), k=!h?'bl':r===null?'es':r?'ok':'no';
      c.dataset.k=k; c.dataset.s=(q.skill||'')+'|'+(q.skill?(q.part||''):''); if(k!=='es') c.classList.add('mp-'+k);
      var sk=q.skill||'all', o=S[sk]||(S[sk]={n:0,ok:0,pt:0,max:0}); o.max+=Number(q.points)||1;
      if(r!==null){ o.n++; if(r){ o.ok++; o.pt+=Number(q.points)||1; } } else { var d=sub.autoDetail&&sub.autoDetail[q.id], ms=sub.manualScores&&sub.manualScores[q.id]; o.pt+=typeof ms==='number'?ms:(d&&d.score)||0; }
      var p=pr[q.id];
      if(p){ var t=$('.qtext',c); t.innerHTML=(p.pass?'<details class="mp-rp"><summary>📖 Xem bài đọc</summary><div class="mp-pass">'+passHtml(p.pass)+'</div></details>':'')+(p.head?'<div class="mp-rp">'+nl2br(p.head)+'</div>':'')+(p.num?'<span class="mp-num">'+p.num+'</span>':'')+nl2br(p.stem); }
      if(typeof (sub.manualScores||{})[q.id]==='number'&&(q.type==='writingAuto'||q.type==='speaking')) c.appendChild(el('div','hint','👩‍🏫 <b>Điểm giáo viên chấm: '+sub.manualScores[q.id]+' / '+q.points+'</b> (thay cho điểm tự động)'));
    });
    var box='<div class="mp-res">'+Object.keys(S).map(function(k){ var o=S[k], x='';
      if(test.subject==='ielts'&&o.n===40&&(k==='listening'||k==='reading')) x='<div class="hint">Band ước tính: <b style="display:inline;font-size:inherit">'+band(k==='listening'?BL:BR,o.ok)+'</b></div>';
      if(test.subject==='ielts'&&App._aiBand){ App._mpPet=false; x+=App._aiBand(k,qs,sub); }
      if(test.subject==='pet'&&!/IELTS/i.test(test.title||'')&&App._petHint){ if((k==='reading'&&o.n===32)||(k==='listening'&&o.n===25)) x+=App._petHint(k,o.ok,o.n); else if(k==='writing'||k==='speaking'){ App._mpPet=true; x+=App._aiBand(k,qs,sub); App._mpPet=false; } }
      if(test.subject==='ket'&&App._ketHint){ if((k==='reading'&&o.n===30)||(k==='listening'&&o.n===25)) x+=App._ketHint(k,o.ok); else if(k==='writing'||k==='speaking'){ App._mpKet=true; x+=App._aiBand(k,qs,sub); App._mpKet=false; } }
      return '<div>'+(k==='all'?'Kết quả':skillIcon(k)+' '+skillLabel(k))+(o.n?'<b>'+o.ok+'/'+o.n+' câu đúng</b>':'<b>'+(+o.pt.toFixed(2))+'/'+o.max+' điểm</b>')+x+'</div>'; }).join('')+'</div>';
    var F=el('div','card'); F.innerHTML=box+'<div class="mp-find"><div class="mp-chips"></div></div>'+(secs.length>1?'<div class="mp-chips"></div>':'');
    var cs=$$('.mp-chips',F), fk='', fs2='';
    function apply(){ var n=0; cards.forEach(function(c){ var on=(!fk||c.dataset.k===fk)&&(!fs2||c.dataset.s===fs2); c.style.display=on?'':'none'; if(on) n++; }); }
    function chips(w,L,set){ L.forEach(function(x,i){ var b=el('button','mp-chip'+(i?'':' on'),x[1]); b.type='button'; b.onclick=function(){ $$('button',w).forEach(function(z){z.classList.remove('on');}); b.classList.add('on'); set(x[0]); apply(); }; w.appendChild(b); }); }
    var cnt=function(k){return cards.filter(function(c){return c.dataset.k===k;}).length;};
    chips(cs[0],[['','Tất cả ('+cards.length+')'],['no','❌ Câu sai ('+cnt('no')+')'],['bl','⬜ Chưa làm ('+cnt('bl')+')'],['ok','✅ Câu đúng ('+cnt('ok')+')']],function(v){fk=v;});
    if(cs[1]) chips(cs[1],[['','Mọi phần']].concat(secs.map(function(s){return [s.key,esc(s.label)];})),function(v){fs2=v;});
    cards[0].parentNode.insertBefore(F,cards[0]);
    var lc={}; qs.forEach(function(q,i){lc[q.id]=cards[i];}); safe('nút chữ cái',function(){ letters(lc,qs); });
    var one=$('.main>.card>.stat-card:only-child'); if(one&&$('.main>.celebrate-card')) one.parentNode.style.display='none';
  }


  /* ================= BỔ SUNG 27/12 ================= */
  var PD={
    flyers:{listening:{1:'Tìm đúng người trong tranh',2:'Nghe và điền thông tin',3:'Ghép tên với tranh',4:'Chọn tranh A, B, C',5:'Màu sắc và từ cần viết'},reading:{1:'Chọn từ đúng với câu tả',2:'Chọn câu trả lời trong hội thoại',3:'Điền từ vào truyện, chọn tên truyện',4:'Chọn từ đúng (ngữ pháp)',5:'Đọc truyện, viết 1–4 từ',6:'Tự điền một từ'},writing:{7:'Kể chuyện theo ba tranh, từ 20 từ'},speaking:{1:'Tìm điểm khác nhau giữa hai tranh',2:'Hỏi và trả lời theo thẻ thông tin',3:'Kể chuyện theo năm tranh',4:'Nói về bản thân'}},
    ket:{reading:{1:'Biển báo, tin nhắn, email',2:'Ghép câu hỏi với ba người',3:'Bài đọc dài, 3 lựa chọn',4:'Chọn từ đúng',5:'Tự điền một từ'},writing:{6:'Email ngắn, từ 25 từ',7:'Kể chuyện theo ba tranh'},listening:{1:'Chọn tranh A, B, C',2:'Điền thông tin còn thiếu',3:'Hội thoại dài',4:'Năm đoạn ngắn',5:'Ghép người với thông tin'},speaking:{1:'Hỏi đáp về bản thân',2:'Nói về năm bức tranh'}},
    pet:{reading:{1:'Biển báo, tin nhắn, email',2:'Ghép người với bài phù hợp',3:'Bài đọc dài, 4 lựa chọn',4:'Điền câu vào bài đọc',5:'Chọn từ đúng',6:'Tự điền một từ'},writing:{1:'Email theo ghi chú',2:'Article hoặc story'},listening:{1:'Chọn tranh A, B, C',2:'Hội thoại ngắn',3:'Điền thông tin còn thiếu',4:'Phỏng vấn'},speaking:{1:'Hỏi đáp về bản thân',2:'Miêu tả ảnh',3:'Thảo luận và lựa chọn',4:'Nêu ý kiến'}},
    ielts:{writing:{1:'Tả biểu đồ, bản đồ, quy trình',2:'Bài luận 250 từ'},listening:{1:'Hội thoại đời sống',2:'Một người nói',3:'Thảo luận học tập',4:'Bài giảng'},speaking:{1:'Hỏi đáp về bản thân',2:'Nói một mình 1–2 phút',3:'Thảo luận sâu'}}
  };
  function partDesc(t,sk,p){
    if(t.subject==='ielts'&&sk==='reading'){ var q=(t.questions||[]).find(function(x){return x.skill==='reading'&&String(x.part)===String(p);}), m=q&&/Reading Passage \d+: "([^"]+)"/.exec(q.content||''); return m?m[1]:''; }
    if(t.subject==='pet'){ if(/IELTS/i.test(t.title||'')) return ''; var n=(App.getTestSkillBreakdown(t).find(function(x){return x.skill===sk;})||{parts:[]}).parts.length, std={reading:6,writing:2,listening:4,speaking:4}; if(n!==std[sk]) return ''; }
    if(t.subject==='ket'){ var m2=(App.getTestSkillBreakdown(t).find(function(x){return x.skill===sk;})||{parts:[]}).parts.length; if(m2!==({reading:5,writing:2,listening:5,speaking:2})[sk]) return ''; }
    return (((PD[t.subject]||{})[sk]||{})[p])||'';
  }
  function buildPicker(){
    var t=DB.get().tests.find(function(x){return x.id===App.state.params.testId;}), g=$('.main .category-grid'); if(!t||!g) return;
    g.classList.add('mp-parts');
    $$('.category-card',g).forEach(function(c){
      var m=/openPracticeTimeModal\('[^']*','([^']+)',(\w+)\)/.exec(c.getAttribute('onclick')||''); if(!m) return;
      var n=$('.count',c), b=/Cao nhất (\d+)%/.exec(n.textContent), d=m[2]==='null'?'':partDesc(t,m[1],m[2]);
      if(m[2]==='null') c.classList.add('mp-all'); else if(d) n.parentNode.insertBefore(el('div','mp-pd',esc(d)),n);
      if(b||/Đã làm \d/.test(n.textContent)){ c.classList.add('mp-done'); n.innerHTML=esc(n.textContent.replace(/ · (Cao nhất \d+%|Đã làm \d+ lần)/,'')); c.appendChild(el('div','mp-best',b?'<span style="width:'+Math.min(100,+b[1])+'%"></span><b>✓ Cao nhất '+b[1]+'%</b>':'<b>✓ Đã làm</b>')); }
    });
  }
  /* đáp án chỉ là chữ cái (chọn tranh A, B, C): nút lớn nằm ngang thay cho "A. A" */
  function letters(cards,qs){
    qs.forEach(function(q){ if(q.type!=='mc'||!q.choices||q.choices.length>5||!q.choices.every(function(c,i){return String(c).trim()===String.fromCharCode(65+i);})) return;
      var c=cards[q.id]; if(!c) return; var L=$$('.choice-row',c); if(L.length!==q.choices.length) return;
      var w=el('div','mp-abc'); L[0].parentNode.insertBefore(w,L[0]);
      L.forEach(function(r,i){ w.appendChild(r); var k=document.createTreeWalker(r,NodeFilter.SHOW_TEXT), n; while((n=k.nextNode())){ var z=String.fromCharCode(65+i); if(n.nodeValue.indexOf(z+'. '+z)>=0){ n.nodeValue=n.nodeValue.replace(z+'. '+z,z); break; } } });
    });
  }
  function emptyCta(){ var e=$('.main .empty-state'); if(!e||$('button',e)) return; e.appendChild(document.createElement('br')); var b=el('button','btn btn-primary','Chọn đề để luyện ngay'); b.type='button'; b.style.marginTop='16px'; b.onclick=function(){ App.goto('studentPractice'); }; e.appendChild(b); }
  function quickFind(main,before){
    var T=DB.get().tests.filter(function(t){return t.isPractice;}); if(T.length<12) return;
    var w=el('div','mp-quick'), i=el('input'), o=el('div','mp-qres'); i.type='text'; i.placeholder='🔍 Tìm nhanh đề thi, ví dụ: PET 20, phân số…'; i.setAttribute('aria-label','Tìm nhanh đề thi'); w.appendChild(i); w.appendChild(o); before.parentNode.insertBefore(w,before);
    var N=T.map(function(t){ var c=typeof categoryBadge==='function'?categoryBadge(t.subject).replace(/<[^>]*>/g,''):''; return {t:t,s:norm(t.title+' '+c)}; });
    i.oninput=function(){ var q=norm(i.value).split(/\s+/).filter(Boolean); if(!q.length){ o.innerHTML=''; return; }
      var R=N.filter(function(x){ return q.every(function(z){ return /^\d+$/.test(z)?new RegExp('(^|\\D)'+z).test(x.s):x.s.indexOf(z)>=0; }); }).sort(function(a,b){ var e=function(x){ return q.every(function(z){ return !/^\d+$/.test(z)||new RegExp('(^|\\D)'+z+'(\\D|$)').test(x.s); })?0:1; }; return e(a)-e(b)||a.t.title.localeCompare(b.t.title,'vi',{numeric:true}); });
      o.innerHTML=''; R.slice(0,8).forEach(function(x){ var b=el('button','',(typeof categoryBadge==='function'?categoryBadge(x.t.subject):'')+' <b>'+esc(x.t.title)+'</b>'); b.type='button'; b.onclick=function(){ App.goto('studentPractice',{category:x.t.subject}); var f=$('.mp-find input'); if(f){ f.value=x.t.title; f.oninput(); } }; o.appendChild(b); });
      if(!R.length) o.appendChild(el('div','hint','Không có đề nào khớp.')); else if(R.length>8) o.appendChild(el('div','hint','Còn '+(R.length-8)+' đề khác. Gõ thêm để thu hẹp.')); };
  }
  wrap('onExamAudioError',function(o,a){ var r=o.apply(null,a); safe('lỗi file nghe',function(){ var f=$('#examAudioFallback'), au=$('#examAudioEl'); if(!f||!au||App.state.role!=='student') return; f.innerHTML='⚠️ Chưa tải được file nghe. Em kiểm tra mạng rồi bấm '; var b=el('button','mp-retry','Tải lại'); b.type='button'; b.onclick=function(){ f.classList.add('hidden'); au.load(); }; f.appendChild(b); }); return r; });

  /* ================= TRANG HỌC SINH ================= */
  function resumeBox(){
    var u=App.state.user, db=DB.get(), now=Date.now(); if(!u) return null;
    var L=db.submissions.filter(function(s){ return s.studentId===u.id&&s.status==='in-progress'; }).map(function(s){
      var t=db.tests.find(function(x){return x.id===s.testId;}); if(!t) return null; var as=null;
      if(s.assignmentId){ as=db.assignments.find(function(x){return x.id===s.assignmentId;}); if(!as||now>as.closeAt) return null; }
      var left=null; if(!s.noTimeLimit){ left=Math.round((s.startTime+App.getEffectiveDurationMinutes(t,s,u)*60000-now)/60000); if(as) left=Math.min(left,Math.round((as.closeAt-now)/60000)); if(left<=0) return null; }
      return {s:s,t:t,left:left};
    }).filter(Boolean).sort(function(a,b){return b.s.startTime-a.s.startTime;}).slice(0,3);
    var todo=u.selfRegistered?[]:App.getVisibleAssignments(u).filter(function(a){ return now>=a.openAt&&now<=a.closeAt&&!db.submissions.some(function(s){return s.assignmentId===a.id&&s.studentId===u.id;}); }).slice(0,3);
    if(!L.length&&!todo.length) return null;
    return el('div','mp-resume','<b>Việc cần làm tiếp</b>'+L.map(function(x){
      return '<div class="r"><div><b>'+esc(x.t.title)+'</b><div class="hint">Đang làm dở'+(x.s.skillFilter?' · '+skillLabel(x.s.skillFilter)+(x.s.partFilter?' Part '+x.s.partFilter:''):'')+(x.left===null?'':' · còn '+x.left+' phút')+'</div></div><button class="btn btn-primary" onclick="'+(x.s.assignmentId?'App.enterExam(\''+x.s.assignmentId+'\')':'App.goto(\'studentExam\',{submissionId:\''+x.s.id+'\'})')+'">Làm tiếp</button></div>'; }).join('')+
      todo.map(function(a){ var t=db.tests.find(function(x){return x.id===a.testId;}); return t?'<div class="r"><div><b>'+esc(t.title)+'</b><div class="hint">Giáo viên giao · hạn '+fmtDateTime(a.closeAt)+'</div></div><button class="btn btn-primary" onclick="App.enterExam(\''+a.id+'\')">Vào làm bài</button></div>':''; }).join(''));
  }
  var ENG=['starters','movers','flyers','ket','pet','ielts','tdn2026'];
  function buildPractice(){
    var main=$('.main'), p=App.state.params||{};
    if(!p.category){
      var g=$('.category-grid',main), r=safe('làm tiếp',resumeBox); if(!g) return;
      if(r) g.parentNode.insertBefore(r,g);
      safe('tìm nhanh',function(){ quickFind(main,g); });
      var g2=el('div','category-grid'), en=[], ot=[];
      $$('.category-card',g).forEach(function(c){ var m=/category:'([^']+)'/.exec(c.getAttribute('onclick')||''), i=m?ENG.indexOf(m[1]):-1; if(i>=0) en.push([i,c]); else ot.push(c); });
      if(en.length&&ot.length){ en.sort(function(a,b){return a[0]-b[0];}).forEach(function(x){g.appendChild(x[1]);}); ot.forEach(function(c){g2.appendChild(c);}); g.parentNode.insertBefore(el('h3','mp-h','Tiếng Anh'),g); g.after(el('h3','mp-h','Toán và các môn khác'),g2); }
      return;
    }
    var cards=$$('.practice-test-card',main); if(cards.length<2) return;
    var box=cards[0].parentNode;
    if(ENG.indexOf(p.category)>=0) cards.sort(function(a,b){ return $('.info b',a).textContent.localeCompare($('.info b',b).textContent,'vi',{numeric:true}); }).forEach(function(c){ box.appendChild(c); });
    cards.forEach(function(c){ var t=c.textContent; c.dataset.k=/đang làm dở|dở dang|Tiếp tục làm bài/.test(t)?'d':/Đã làm \d/.test(t)?'x':'n'; });
    finder(box,cards,'Tìm đề theo tên hoặc số…',[['','Tất cả'],['n','Chưa làm'],['d','Đang làm dở'],['x','Đã làm']]);
  }
  function finder(box,items,ph,L,key){
    var w=el('div','mp-find'), i=el('input'), c=el('div','mp-chips'), k=''; i.type='text'; i.placeholder=ph; i.setAttribute('aria-label',ph);
    var none=el('div','empty-state','Không có đề nào khớp.'); none.style.display='none';
    var T=items.map(function(x){return norm(x.textContent);});
    function go(){ var words=norm(i.value).split(/\s+/).filter(Boolean), n=0; items.forEach(function(x,j){ var on=(!k||x.dataset.k===k)&&words.every(function(z){ return /^\d+$/.test(z)?new RegExp('(^|\\D)'+z+'(\\D|$)').test(norm((x.querySelector('b')||x).textContent)):T[j].indexOf(z)>=0; }); x.style.display=on?'':'none'; if(on) n++; }); none.style.display=n?'none':''; }
    i.oninput=go; w.appendChild(i);
    L.forEach(function(x,j){ var b=el('button','mp-chip'+(j?'':' on'),x[1]); b.type='button'; b.onclick=function(){ k=x[0]; $$('button',c).forEach(function(z){z.classList.remove('on');}); b.classList.add('on'); go(); }; c.appendChild(b); });
    if(L.length) w.appendChild(c); box.insertBefore(w,box.firstChild); box.appendChild(none); return w;
  }

  /* ================= GIÁO VIÊN ================= */
  function buildTests(){
    var rows=[], keep=/Xem trước|Sửa đề|Giao bài/;
    $$('.main table tbody tr').forEach(function(tr){
      var td=tr.lastElementChild, bs=$$('button',td); if(bs.length<5) return; rows.push(tr);
      var d=el('details','mp-more'), s=el('summary','btn btn-sm btn-outline','Thêm ▾'), w=el('div'); d.appendChild(s); d.appendChild(w); td.classList.add('mp-act');
      bs.forEach(function(b){ if(!keep.test(b.textContent)) w.appendChild(b); }); td.appendChild(d);
    });
    if(!rows.length) return;
    /* ô tìm kiếm đã có sẵn trong trang; thêm lối đi nhanh tới từng môn */
    var G=[]; rows.forEach(function(r){ var c=r.closest('.card'); if(G.indexOf(c)<0) G.push(c); });
    if(G.length>1){ var w=el('div','mp-chips'); w.style.marginBottom='14px'; G.forEach(function(c){ var b=el('button','mp-chip',esc(($('h4',c).firstChild||{}).textContent||'').trim()); b.type='button'; b.onclick=function(){ c.scrollIntoView({behavior:'smooth',block:'start'}); }; w.appendChild(b); }); $('.main .topbar').after(w); }
  }
  function buildGrade(){
    var db=DB.get(), sub=db.submissions.find(function(x){return x.id===App.state.params.submissionId;}); if(!sub) return;
    var test=db.tests.find(function(x){return x.id===sub.testId;}); if(!test) return;
    var qs=App.getSubQuestions(test,sub), cards=$$('.main>.qcard'); if(cards.length!==qs.length) return;
    qs.forEach(function(q,i){
      var inp=$('input[type=number]',cards[i]); if(!inp) return;
      var tmp=App.state.gradeTemp['grade_'+sub.id];
      inp.addEventListener('input',function(){ if(inp.value===''&&tmp) delete tmp[q.id]; });
      if(q.type!=='writingAuto'&&q.type!=='speaking') return;
      var a=(sub.answers||{})[q.id], d=(sub.autoDetail||{})[q.id];
      if(a&&typeof a==='object') $('.choice-row',cards[i]).innerHTML=a.transcript?nl2br(a.transcript):'<i>(không có lời nói nào được ghi lại)</i>';
      var lb2=inp.previousElementSibling; if(lb2) lb2.textContent='Điểm giáo viên (tối đa '+q.points+') — để trống nếu giữ điểm tự động'+(d?' '+d.score:'');
      if(d) inp.parentNode.insertBefore(el('div','',q.type==='speaking'?App.renderAIGradeBreakdown(d,['fluency','grammar','lexical','content'],{fluency:'Sự trôi chảy',grammar:'Ngữ pháp',lexical:'Từ vựng',content:'Nội dung'}):App.renderAIGradeBreakdown(d,['task','relevance','grammar','lexical','coherence'],{task:'Độ dài',relevance:'Đúng yêu cầu',grammar:'Ngữ pháp',lexical:'Từ vựng',coherence:'Mạch lạc'})),lb2||inp);
    });
  }
  var tools=el('div','mp-tools','<div></div><button type="button">⚙️ Công cụ</button>'); document.body.appendChild(tools);
  tools.lastChild.onclick=function(){
    var w=tools.firstChild; w.innerHTML='';
    function add(t,fn){ var b=el('button','',esc(t)); b.type='button'; b.onclick=function(){ tools.classList.remove('open'); fn(); }; w.appendChild(b); }
    ['publishToGithubBtn','githubSettingsBtn','restoreBackupBtn','migrateImagesCloudBtn','migrateAudioCloudBtn'].forEach(function(id){ var b=document.getElementById(id); if(b) add(b.textContent.trim(),function(){b.click();}); });
    add('↩️ Dùng giao diện cũ trên máy này',function(){ ls('mpui','cu'); location.search='?ui=cu'; });
    tools.classList.toggle('open');
  };

  /* ================= KHUNG CHUNG ================= */
  function buildFrame(){
    var sb=$('.shell:not(.shell-focus)>.sidebar'); if(!sb) return;
    var br=$('.brand small',sb); if(br) br.textContent='Luyện thi Starters, Movers, Flyers, KET, PET, IELTS, Toán tư duy và các môn học';
    $$('nav a',sb).forEach(function(a){ var t=a.textContent.trim(), i=t.indexOf(' '); var nm=t.slice(i+1), sn={'Luyện thi thử':'Luyện thi','Bài tập được giao':'Bài giao','Tài liệu học':'Tài liệu','Kết quả của tôi':'Kết quả','Hồ sơ học tập':'Hồ sơ','Lớp học & Học sinh':'Học sinh','Danh sách đề thi':'Đề thi','Chấm bài & Kết quả':'Chấm bài'}[nm]||nm; a.innerHTML='<span class="mp-ic">'+esc(t.slice(0,i))+'</span><span class="mp-ln">'+esc(nm)+'</span><span class="mp-sn">'+esc(sn)+'</span>'; a.setAttribute('aria-label',nm); a.setAttribute('role','button'); a.tabIndex=0; });
    $$('.category-card').forEach(function(c){ c.tabIndex=0; c.setAttribute('role','button'); });
    var u=App.state.user||{}, top=el('div','mp-mtop','<b>'+esc(u.name||u.username||'')+(App.state.role==='student'?' · 💎 '+(u.credits||0):'')+'</b><button type="button">Đăng xuất</button>');
    top.lastChild.onclick=function(){ App.logout(); }; sb.parentNode.parentNode.insertBefore(top,sb.parentNode);
  }
  document.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.category-card[role=button],.sidebar nav a[role=button]')){ e.preventDefault(); e.target.click(); } });
  function buildLogin(){
    var c=$('.login-card form'); if(!c) return; c=c.closest('.login-card');
    var s=$('.sub',c); if(s) s.textContent='Luyện thi thử Starters, Movers, Flyers, KET, PET, IELTS và Toán tư duy, Khoa học, Lịch sử, Địa lý, Văn học.';
    var p=$('input[type=password]',c); if(p){ var w=el('div','mp-pw'); p.parentNode.insertBefore(w,p); w.appendChild(p); var b=el('button','','Hiện'); b.type='button'; b.onclick=function(){ var h=p.type==='password'; p.type=h?'text':'password'; b.textContent=h?'Ẩn':'Hiện'; }; w.appendChild(b); }
    c.appendChild(el('div','mp-old','<a href="?ui=cu">Dùng giao diện cũ</a>'));
  }
  var role=ls('mpui_role'); App.state.loginRole=role==='teacher'?'teacher':'student';
  wrap('setLoginRole',function(o,a){ ls('mpui_role',a[0]); return o.apply(null,a); });

  /* vẽ lại: đang thi mà không có gì đổi thì giữ nguyên màn hình (không mất chỗ đang gõ, không ngắt bài nghe) */
  var inner=App._renderInner;
  App._renderInner=function(){
    if(X&&this.state.view==='studentExam'&&this.state.role&&document.contains(X.shell)&&X.sig&&safe('so sánh',sigOf)===X.sig){
      $$('#app>.app-toast').forEach(function(t){t.remove();});
      var h=this.renderToastHtml(); if(h) document.getElementById('app').insertAdjacentHTML('afterbegin',h);
      document.body.className='role-'+this.state.role; return;
    }
    var keep=null, oa=$('#examAudioEl');
    if(X&&oa&&this.state.view==='studentExam'&&this.state.params.submissionId===X.sub.id) keep={a:oa,play:!oa.paused};
    X=null; hidePop(); inner.call(this);
    var v=this.state.view, r=this.state.role;
    safe('lịch sử',track);
    if(!r||v==='login'){ safe('đăng nhập',buildLogin); return; }
    safe('khung',buildFrame);
    if(v==='studentExam'){ safe('phòng thi',buildExam); if(keep){ var na=$('#examAudioEl'); if(na){ na.replaceWith(keep.a); if(keep.play) keep.a.play(); } } }
    else if(v==='studentResultDetail') safe('kết quả',buildResult);
    else if(v==='studentPractice') safe('luyện tập',buildPractice);
    else if(v==='studentSkillPicker') safe('chọn phần',buildPicker);
    else if(v==='studentResults'||v==='studentAssignments') safe('trang trống',emptyCta);
    else if(v==='teacherTests') safe('danh sách đề',buildTests);
    else if(v==='teacherGradeDetail') safe('chấm bài',buildGrade);
  };

  /* ---------- nút Quay lại của trình duyệt ---------- */
  var popping=false;
  function snap(){ return {mp:App.state.view,p:JSON.parse(JSON.stringify(App.state.params||{}))}; }
  function track(){ var h=history.state, v=App.state.view; if(!App.state.role) return; if(!h||h.mp!==v) history.replaceState(snap(),''); }
  wrap('goto',function(o,a){ if(!popping) safe('đẩy lịch sử',function(){ if(App.state.role&&history.state&&history.state.mp) history.pushState({mp:a[0],p:JSON.parse(JSON.stringify(a[1]||{}))},''); }); return o.apply(null,a); });
  window.addEventListener('popstate',function(e){
    var s=e.state, r=App.state.role; if(!s||!s.mp||!r) return;
    if(App.state.view==='studentExam'&&X){ history.pushState(snap(),''); var x=$('.topbar button[onclick*="exitExamSafely"]'); if(x) x.click(); return; }
    if(s.mp.indexOf(r)!==0) return;
    if(s.mp==='studentExam'){ var q=DB.get().submissions.find(function(z){return z.id===s.p.submissionId;}); if(!q||q.status!=='in-progress'){ s={mp:q?'studentResultDetail':'studentPractice',p:q?s.p:{}}; } }
    popping=true; try{ App.closeModal&&App.closeModal(); App.goto(s.mp,s.p||{}); } finally{ popping=false; }
  });
  window.addEventListener('beforeunload',function(e){ if(App._mpGrading){ e.preventDefault(); e.returnValue=''; } });
})();

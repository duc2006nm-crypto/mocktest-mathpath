/* Bộ chấm Writing/Speaking MIỄN PHÍ, chạy ngay trong trình duyệt (không dùng dịch vụ AI, không tốn phí).
   Mô hình mo-hinh-cham.json được học từ 3.911 bài viết của học sinh học tiếng Anh do người chấm:
   ELLIPSE Corpus — Crossley và cộng sự (2023), giấy phép CC BY 4.0. Danh sách lỗi: LanguageTool (như trước).
   Lỗi bất kỳ → tự quay về cách ước lượng cũ. */
(function(root){
  'use strict';
  /* ---------- đặc trưng ---------- */
  function norm(t){ return String(t||'').toLowerCase().replace(/[\u2019\u2018]/g,"'"); }
  function words(t){ return norm(t).match(/[a-z]+(?:'[a-z]+)?/g)||[]; }
  function sents(t){ return String(t).split(/[.!?]+\s|[.!?]+$|\n+/).filter(function(s){return s.trim();}); }
  function set(s){ var o=Object.create(null); s.split(/\s+/).forEach(function(w){ if(w) o[w]=1; }); return o; }
  var LINK=set('however therefore moreover furthermore although though whereas while because since unless finally firstly secondly consequently nevertheless instead addition example instance despite overall');
  var SUB=set('which who whose whom where when that if whether because although while');
  function mean(a){ return a.length?a.reduce(function(x,y){return x+y;},0)/a.length:0; }
  function feats(t,V){
    var w=words(t), n=Math.max(1,w.length), u=Object.keys(set(w.join(' '))).length, s=sents(t), sl=s.map(function(x){return words(x).length;}); if(!sl.length) sl=[0];
    var k=[]; if(w.length>=50) for(var i=0;i<Math.max(1,w.length-49);i+=25) k.push(Object.keys(set(w.slice(i,i+50).join(' '))).length/50); else k=[u/n*0.88];
    var ms=mean(sl), sd=Math.sqrt(mean(sl.map(function(x){return (x-ms)*(x-ms);}))), c=function(f){return w.filter(f).length/n;};
    var caps=s.filter(function(x){ var z=x.trim().charAt(0); return z!==z.toUpperCase(); }).length/Math.max(1,s.length), rep=0; for(i=1;i<w.length;i++) if(w[i]===w[i-1]) rep++;
    return [Math.log(n+1),u/Math.sqrt(n),mean(k),w.join('').length/n,c(function(x){return x.length>=7;}),Math.min(60,ms),Math.min(40,sd),(String(t).match(/,/g)||[]).length/n,caps,
      c(function(x){return x.indexOf("'")>=0;}),/[^.!?\s]\s*$/.test(String(t).trim())?1:0,rep/n,c(function(x){return LINK[x];}),c(function(x){return SUB[x];}),(String(t).match(/(^|[^A-Za-z])i(?![A-Za-z])/g)||[]).length/n,c(function(x){return !V[x];})];
  }
  function load(M){
    if(M.ready) return M; M.V=set(M.vocab);
    ['viet','noi'].forEach(function(k){ ['w','c'].forEach(function(g){ var o=Object.create(null); M[k][g].split('\n').forEach(function(l){ var p=l.split('\t'); o[p[0]]=p.slice(1).map(Number); }); M[k][g]=o; }); }); M.ready=1; return M;
  }
  function part(cnt,tab,out,s){
    var n=0,L=[]; for(var g in cnt){ var r=tab[g]; if(r){ var v=(1+Math.log(cnt[g]))*r[0]/100; n+=v*v; L.push([v,r]); } }
    n=Math.sqrt(n)||1; L.forEach(function(x){ for(var d=0;d<7;d++) out[d]+=x[0]/n*x[1][d+1]*s; });
  }
  function predict(M,k,t){
    var m=M[k], out=m.b.slice(), w=words(t), a=Object.create(null), c=Object.create(null), i,j;
    for(j=1;j<=3;j++) for(i=0;i+j<=w.length;i++){ var g=w.slice(i,i+j).join(' '); a[g]=(a[g]||0)+1; }
    norm(t).split(/\s+/).forEach(function(z){ if(!z) return; z=' '+z+' '; for(var n=3;n<=5;n++){ var o=0, x=z.slice(0,n); c[x]=(c[x]||0)+1; while(o+n<z.length){ o++; x=z.slice(o,o+n); c[x]=(c[x]||0)+1; } if(o===0) break; } });
    part(a,m.w,out,m.s); part(c,m.c,out,m.s);
    var F=feats(t,M.V); m.keep.forEach(function(f,q){ var v=(F[f]-m.mu[q])/m.sd[q]; for(var d=0;d<7;d++) out[d]+=v*m.f[d][q]; });
    return {all:out[0],coh:out[1],syn:out[2],voc:out[3],phr:out[4],gra:out[5],con:out[6],F:F};
  }

  /* ---------- nội dung ---------- */
  var STOP=set("the a an to is are was were be been being you your yours and that this these those with for of in on at it its he she they them we i my me do does did done doing has have had having not no yes but or as so if then than there their here what which who whom when where why how can could will would should may might must about from into by up out over more most very some any all each every other another such only own same too just also like get got one two three say tell ask write answer read look words word more least question questions email picture pictures story shown following below part task minutes spend describe explain give reasons relevant examples knowledge experience include including your use used using want make many much people think these because really don't it's i'm notes note reply choose english friend class teacher summarise information selecting reporting main features comparisons both views opinion discuss extent agree disagree some others minute prepare speak");
  function stem(w){ w=w.replace(/'s$|'$/,''); if(w.length>5) w=w.replace(/(ations?|ments?|ingly|edly|ings?|ness|ies|ied|ed|es|ly|er|ers)$/,''); else if(w.length>3) w=w.replace(/(ing|ed|s)$/,''); return w.replace(/(.)\1$/,'$1').replace(/[ey]$/,''); }
  function keys(t){ var o=Object.create(null); words(t).forEach(function(w){ if(w.length>2&&!STOP[w]){ var s=stem(w); if(s.length>1) o[s]=1; } }); return o; }
  function sampleOf(ex){ var r=/(?:BÀI MẪU|BÀI NÓI MẪU|CÂU TRẢ LỜI MẪU|Bài nói mẫu|Bài mẫu)[^\n]*\n([\s\S]*?)(?=\n\n(?:TIÊU CHÍ|HƯỚNG DẪN|CÁCH LUYỆN|LỖI|[A-ZĐÀ-Ỹ ]{8,}\n)|$)/.exec(String(ex||'')); return r?r[1]:''; }
  function shingles(t){ var w=words(t), o=Object.create(null); for(var i=0;i+6<=w.length;i++) o[w.slice(i,i+6).join(' ')]=1; return o; }
  function copied(t,src){ var S=shingles(src), w=words(t), hit=[], n=0; for(var i=0;i+6<=w.length;i++) if(S[w.slice(i,i+6).join(' ')]) for(var j=0;j<6;j++) hit[i+j]=1; for(i=0;i<w.length;i++) if(hit[i]) n++; return w.length?n/w.length:0; }
  function topic(task,ref,ans){
    var A=keys(ans), T=keys(task), R=keys(task+' '+ref), a=Object.keys(A), t=Object.keys(T);
    return {own:a.length?a.filter(function(x){return R[x];}).length/a.length:0, hit:a.filter(function(x){return T[x];}).length, cov:t.length?t.filter(function(x){return A[x];}).length/t.length:1, n:t.length};
  }
  function bullets(c){ return String(c||'').split('\n').map(function(l){return l.trim();}).filter(function(l){return /^[-•*–]\s*\S/.test(l)||/^and explain/.test(l);}).map(function(l){return l.replace(/^[-•*–]\s*/,'');}); }

  /* ---------- quy đổi ---------- */
  function lin(P,x){ if(x<=P[0][0]) return P[0][1]; for(var i=1;i<P.length;i++) if(x<=P[i][0]) return P[i-1][1]+(x-P[i-1][0])/(P[i][0]-P[i-1][0])*(P[i][1]-P[i-1][1]); return P[P.length-1][1]; }
  /* mô hình co về giữa nên kéo giãn nhẹ quanh điểm trung bình 3,1 của bộ dữ liệu */
  function st(x){ return 3.1+(x-3.1)*1.4; }
  var MAP={ielts:[[1,2.5],[2,4],[3,5.2],[3.6,6.2],[4.2,8],[4.7,9]],pet:[[1,1],[2,2],[3,3.5],[4,5]],low:[[1,1.5],[2,3],[3,4.5],[3.6,5]]};
  function scale(level,x){ return lin(level==='ielts'?MAP.ielts:level==='pet'?MAP.pet:MAP.low,st(x)); }
  function r5(x){ return Math.floor(x*2+0.5)/2; }
  function clamp(x,a,b){ return Math.max(a,Math.min(b,x)); }

  function writing(M,q,level,text){
    var ie=level==='ielts', mx=ie?9:5, w=words(text), n=w.length, min=q.minWords||(+(/(\d+)\s*(?:words or more|or more words)|at least (\d+) words|about (\d+) words|khoảng (\d+) từ/i.exec(q.content)||[]).slice(1).filter(Boolean)[0])||25;
    var P=predict(M,'viet',text), ref=sampleOf(q.explanation), tip=[], oov=P.F[15];
    var cpT=copied(text,q.content), cpR=ref?copied(text,ref):0, tp=topic(q.content,ref,text), t1=ie&&String(q.part)==='1';
    /* Task 1 tả số liệu, khác thể loại bài trong bộ dữ liệu: bù theo 13 cặp bài mẫu Task 1/Task 2 cùng trình độ */
    if(t1) ['all','coh','syn','voc','phr','gra','con'].forEach(function(k){P[k]+=0.3;});
    var lang=scale(level,P.all), L=n*(1-cpT), len=Math.min(1,L/min), eng=oov<0.45;
    var C=[], miss=[], ta;
    if(ie){
      ta=scale(level,(P.all+P.coh)/2);
      if(len<1){ ta-=len<0.5?2.5:len<0.8?1.5:0.5; tip.push('Viết đủ '+min+' từ. Bài này có '+n+' từ'+(cpT>0.15?', trong đó khá nhiều từ chép lại đề nên không được tính':'')+'.'); }
      if(t1){
        if(!/\b(overall|in general|generally|it is (clear|noticeable)|in summary|to sum up|the most (striking|noticeable|significant))/i.test(text)){ ta=Math.min(ta,5); tip.push('Thêm một câu tổng quan (Overall, …) nêu đặc điểm nổi bật nhất. Thiếu câu này điểm Task Achievement khó vượt band 5.'); }
        if((q.images||[]).length&&!/\d/.test(text)&&/\d/.test(ref)){ ta=Math.min(ta,5); tip.push('Dẫn số liệu cụ thể từ biểu đồ để chứng minh nhận xét.'); }
      } else {
        if(!/\b(i (strongly |firmly |completely |partly |personally )?(think|believe|agree|disagree|feel|would argue)|in my (opinion|view)|my (own )?(view|opinion)|from my (point of view|perspective))/i.test(text)&&/opinion|agree|extent|you think|your view/i.test(q.content)){ ta=Math.min(ta,5); tip.push('Nêu rõ ý kiến của em ngay ở mở bài và nhắc lại ở kết bài.'); }
        if(!/\b(for example|for instance|such as|e\.g\.)/i.test(text)) tip.push('Mỗi đoạn thân bài nên có một ví dụ cụ thể (for example, …).');
      }
    } else {
      ta=mx; miss=bullets(q.content).filter(function(b){ var k=Object.keys(keys(b)), A=keys(text); return k.length>1&&!k.some(function(x){return A[x];}); });
      ta-=miss.length; if(len<1){ ta-=len<0.5?3:len<0.8?1.5:0.5; tip.push('Viết đủ '+min+' từ. Bài này có '+n+' từ.'); }
      ta=Math.min(ta,lang+1.5);
      if(miss.length) tip.push('Có thể còn thiếu ý: '+miss.join('; ')+'. Đọc lại đề và trả lời từng gạch đầu dòng.');
    }
    var off=eng&&tp.n>=4&&(tp.hit<2&&tp.own<(ref?0.22:0.08))&&n>=20;
    if(off){ ta=Math.min(ta,ie?3:1); tip.unshift('Bài có vẻ lạc đề: hầu như không nhắc tới nội dung đề hỏi.'); }
    var par=String(text).split(/\n\s*\n|\n/).filter(function(x){return x.trim();}).length, org=scale(level,P.coh);
    if(ie&&n>=120&&par<3){ org=Math.min(org,5); tip.push('Chia bài thành các đoạn rõ ràng, mỗi đoạn một ý chính.'); }
    var lr=scale(level,(P.voc+P.phr)/2), gr=scale(level,(P.syn+P.gra+P.con)/3), la=scale(level,(P.voc+P.phr+P.syn+P.gra+P.con)/5);
    if(P.F[14]>0.005) tip.push('Viết hoa đại từ "I".'); if(P.F[8]>0.2) tip.push('Viết hoa chữ đầu câu.'); if(P.F[5]>32) tip.push('Nhiều câu quá dài: hãy tách bằng dấu chấm.');
    if(ie) C=[[t1?'Task Achievement':'Task Response',ta,off?'Nội dung chưa bám đề.':len<1?'Bài ngắn hơn yêu cầu nên ý chưa được phát triển đủ.':'Dựa trên độ dài, từ khoá của đề và các phần bắt buộc.'],['Coherence and Cohesion',org,'Cách chia đoạn và nối ý.'],['Lexical Resource',lr,'Độ phong phú và tự nhiên của từ vựng.'],['Grammatical Range and Accuracy',gr,'Độ đa dạng và chính xác của câu.']];
    else if(level==='pet') C=[['Content',ta,'Trả lời đủ ý và đủ độ dài.'],['Communicative Achievement',(ta+lang)/2,'Bài có đạt mục đích giao tiếp không.'],['Organisation',org,'Sắp xếp và nối ý.'],['Language',la,'Từ vựng và ngữ pháp.']];
    else C=[['Content',ta,'Trả lời đủ ý và đủ độ dài.'],['Organisation',org,'Sắp xếp và nối ý.'],['Language',la,'Từ vựng và ngữ pháp.']];
    if(off&&!ie) C.forEach(function(c,i){ if(i) c[1]=Math.min(c[1],2); });
    /* câu trả lời quá ngắn: không đủ bằng chứng để cho điểm ngôn ngữ cao */
    var few=n<min*0.5?0.45+n/min:1, warn=[];
    C=C.map(function(c){ var v=c[1]*(few<1?Math.min(1,few):1); if(!eng) v=Math.min(v,ie?2:0.5); return {name:c[0],score:ie?clamp(Math.round(v),n?1:0,9):clamp(r5(v),0,5),max:mx,comment:c[2]}; });
    if(!eng) warn.push('Phần lớn bài không phải tiếng Anh hoặc sai chính tả nhiều nên máy không chấm được chắc chắn.');
    if(cpR>0.35){ warn.push('⚠️ '+Math.round(cpR*100)+'% bài trùng với bài mẫu. Điểm không phản ánh sức viết của em; giáo viên cần xem lại.'); C.forEach(function(c){c.score=Math.min(c.score,ie?3:1);}); }
    if(cpT>0.3) warn.push('Nhiều câu chép lại đề. Hãy diễn đạt lại bằng lời của em.');
    return finish('writing',level,C,warn,tip,n);
  }
  function finish(kind,level,C,warn,tip,n){
    var ie=level==='ielts', m=mean(C.map(function(c){return c.score;})), sum=C.reduce(function(a,c){return a+c.score;},0), b=ie?r5(m):null;
    var lo=C.slice().sort(function(a,b){return a.score-b.score;})[0], T={'Coherence and Cohesion':'Luyện câu chủ đề và từ nối ở đầu mỗi đoạn.','Organisation':'Dùng từ nối (first, then, because, but, so) để các câu liền mạch.','Lexical Resource':'Thay các từ lặp lại bằng từ đồng nghĩa, học theo cụm từ.','Grammatical Range and Accuracy':'Mỗi đoạn thử viết ít nhất hai câu phức đúng ngữ pháp.','Language':'Kiểm tra lại thì của động từ và chia động từ với he/she/it.','Fluency and Coherence':'Trả lời dài hơn: ý chính, lý do rồi ví dụ.','Grammar and Vocabulary':'Trả lời bằng câu đầy đủ, chú ý thì của động từ.'};
    if(T[lo.name]&&tip.length<4) tip.push(T[lo.name]);
    return {kind:kind,level:level,criteria:C,band:b,ratio:ie?b/9:m/5,overall:ie?'Band '+b.toFixed(1):(+sum.toFixed(1))+' / '+C.length*5,warn:warn,next:tip.slice(0,4),fixes:[],few:n<(ie?100:25)};
  }
  function speaking(M,L,level){
    var ie=level==='ielts', all=L.map(function(x){return x.t;}).join(' '), P=predict(M,'noi',words(all).join(' ')), n=words(all).length, eng=P.F[15]<0.45;
    var it=L.map(function(x){
      var k=words(x.t).length, need=x.q.minWords||15, ref=sampleOf(x.q.explanation), tp=topic(x.q.content,ref,x.t), d=Math.max(1,x.d||k/2), wpm=k/d*60, tg=x.q.speakTime||30;
      var off=tp.n>=4&&k>=40&&tp.hit<1&&tp.own<0.12, len=Math.min(1,k/need), c=[];
      if(len<1) c.push('Câu trả lời ngắn ('+k+' từ, nên có ít nhất '+need+').'); if(off) c.push('Có vẻ chưa trả lời đúng câu hỏi.'); if(d>5&&wpm<70) c.push('Tốc độ '+Math.round(wpm)+' từ/phút, hơi chậm.'); if(wpm>190) c.push('Nói hơi nhanh.');
      var cp=ref?copied(x.t,ref):0; if(cp>0.5&&k>20) c.push('⚠️ Phần lớn trùng với bài mẫu, giáo viên cần xem lại.');
      if(!c.length) c.push('Đủ độ dài, tốc độ '+Math.round(wpm)+' từ/phút.');
      return {id:x.q.id,k:k,d:d,f:Math.sqrt(len)*(off?0.6:1)*(cp>0.5&&k>20?0.4:1),len:len,comment:c.join(' '),w:Number(x.q.points)||1};
    });
    var tw=it.reduce(function(a,x){return a+x.k;},0), td=it.reduce(function(a,x){return a+x.d;},0), wpm=tw/td*60, ln=mean(it.map(function(x){return x.len;}));
    var flu=lin([[30,1.5],[60,2.3],[85,3],[110,3.6],[135,4.2]],wpm); flu=(flu*0.5+P.coh*0.5)-(1-ln)*1.2;
    var few=n<40?0.55+n/90:1, S=function(v){ v=scale(level,v)*Math.min(1,few); if(!eng) v=Math.min(v,ie?2:0.5); return ie?clamp(Math.round(v),1,9):clamp(r5(v),0,5); };
    var lr=S((P.voc+P.phr)/2), gr=S((P.syn+P.gra)/2), fc=S(flu), mx=ie?9:5, rel=mean(it.map(function(x){return x.f;}));
    var C=ie?[['Fluency and Coherence',fc,'Tốc độ '+Math.round(wpm)+' từ/phút và độ dài câu trả lời.'],['Lexical Resource',lr,'Độ phong phú của từ vựng.'],['Grammatical Range and Accuracy',gr,'Cấu trúc câu trong lời nói.']]
      :[['Grammar and Vocabulary',level==='pet'?S((P.voc+P.phr+P.syn+P.gra)/4):S((P.voc+P.gra)/2),'Từ vựng và cấu trúc câu.'],['Discourse Management',fc,'Tốc độ '+Math.round(wpm)+' từ/phút, độ dài và nối ý.'],['Task Response',clamp(r5(5*rel),0,5),'Trả lời đúng và đủ câu hỏi.']];
    var r=finish('speaking',level,C.map(function(c){return {name:c[0],score:c[1],max:mx,comment:c[2]};}),eng?[]:['Phần lớn lời nói không nhận ra được là tiếng Anh.'],[],n);
    r.few=n<60; r.items=it.map(function(x){ return {id:x.id,ratio:clamp(r.ratio*x.f,0,1),comment:x.comment}; });
    return r;
  }
  var CORE={load:load,predict:predict,writing:writing,speaking:speaking,topic:topic,sampleOf:sampleOf,words:words};
  if(typeof module!=='undefined'&&module.exports){ module.exports=CORE; return; }

  /* ================= GẮN VÀO TRANG ================= */
  var App=root.App, DB=root.DB; if(!App||!DB||!root.GradingEngine) return;
  var pm=null;
  function model(){ if(!pm) pm=fetch('mo-hinh-cham.json?v=1').then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); }).then(load).catch(function(e){ pm=null; throw e; }); return pm; }
  function lt(text,spoken){
    if(!String(text).trim()) return Promise.resolve([]);
    var c=root.AbortController?new AbortController():null, k=setTimeout(function(){ if(c) c.abort(); },12000);
    return fetch('https://api.languagetool.org/v2/check',{method:'POST',signal:c?c.signal:undefined,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'text='+encodeURIComponent(text)+'&language=en-GB'+(spoken?'&disabledCategories=CASING,PUNCTUATION,TYPOGRAPHY,STYLE':'&disabledCategories=STYLE')})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ return GradingEngine.extractGrammarIssuesDetail(j.matches,12); }).catch(function(){ return null; }).finally(function(){ clearTimeout(k); });
  }
  function lvl(t){ return t.subject==='ielts'||t.subject==='pet'?t.subject:'low'; }
  function q25(x){ return Math.round(x*4)/4; }
  function pack(q,r,ratio,extra){ var mx=Number(q.points)||1, b={}; r.criteria.forEach(function(c,i){b['c'+i]=Math.round(c.score/c.max*100);}); return Object.assign({score:q25(ratio*mx),maxPoints:mx,breakdown:b,issues:[],grammarIssues:[],offline:false},extra); }
  function run(test,sub){
    var A=sub.answers||{}, D=sub.autoDetail||(sub.autoDetail={}), W=[], S=[];
    function blank(q){ D[q.id]={score:0,maxPoints:Number(q.points)||1,breakdown:{},wordCount:0,issues:['Chưa trả lời.'],grammarIssues:[],offline:false,blank:true}; }
    App.getSubQuestions(test,sub).forEach(function(q){
      if(D[q.id]) return; var a=A[q.id];
      if(q.type==='writingAuto'){ var t=(a&&typeof a==='object')?(a.text||''):(a||''); if(words(t).length) W.push({q:q,t:t}); else blank(q); }
      else if(q.type==='speaking'){ var s=(a&&a.transcript)||''; if(words(s).length) S.push({q:q,t:s,d:a.duration||0}); else blank(q); }
    });
    if(!W.length&&!S.length) return Promise.resolve();
    return model().then(function(M){
      var J=W.map(function(x){ var r=writing(M,x.q,lvl(test),x.t); return lt(x.t).then(function(g){ D[x.q.id]=pack(x.q,r,r.ratio,{wordCount:words(x.t).length,grammarIssues:g||[],offline:!g,rub:r}); }); });
      if(S.length){ var r=speaking(M,S,lvl(test)); J.push(lt(S.map(function(x){return x.t;}).join('\n\n'),true).then(function(g){
        S.forEach(function(x,i){ var it=r.items[i], m=GradingEngine.computeSpeakingMetrics(x.t,x.d); D[x.q.id]=pack(x.q,r,it.ratio,{wordCount:m.wordCount,wpm:Math.round(m.wpm),fillerCount:m.fillerCount,grammarIssues:i?[]:(g||[]),offline:!g,rub:i?{kind:'speaking',more:true,item:it,criteria:[]}:Object.assign({},r,{items:null,item:it})}); });
      })); }
      return Promise.all(J);
    });
  }
  var orig=App.runAutoAIGrading;
  App.runAutoAIGrading=function(test,sub){ var self=this,args=arguments; App._mpGrading=true;
    return Promise.resolve().then(function(){return run(test,sub);}).catch(function(e){ if(root.console) console.error('[cham-bai]',e); }).then(function(){ return orig.apply(self,args); }).finally(function(){ App._mpGrading=false; }); };

  /* điểm giáo viên nhập cho Writing/Speaking thay cho điểm tự động */
  var cg=App.computeAutoGrade;
  App.computeAutoGrade=function(test,sub){
    var g=cg.apply(this,arguments), ms=sub.manualScores||{};
    this.getSubQuestions(test,sub).forEach(function(q){ if((q.type==='writingAuto'||q.type==='speaking')&&typeof ms[q.id]==='number'){ var d=sub.autoDetail&&sub.autoDetail[q.id]; g.autoScore+=ms[q.id]-((d&&typeof d.score==='number')?d.score:0); } });
    g.autoScore=Math.round(g.autoScore*100)/100; return g;
  };
  var fg=App.finalizeGrade;
  App.finalizeGrade=function(id){ var s=DB.get().submissions.find(function(x){return x.id===id;}), t=this.state.gradeTemp['grade_'+id]; if(s&&t) s.manualScores=t; return fg.apply(this,arguments); };

  var bd=App.renderAIGradeBreakdown;
  App.renderAIGradeBreakdown=function(d){
    if(d&&d.blank) return '<div class="hint">Chưa trả lời: 0 / '+d.maxPoints+' điểm.</div>';
    if(!d||!d.rub) return bd.apply(this,arguments).replace('🤖 AI chấm điểm:','📐 Điểm ước lượng:');
    var a=d.rub, h='<div class="ai-ex"><div class="top"><b>Máy chấm: '+d.score+' / '+d.maxPoints+' điểm</b>'+(!a.more?'<b>'+esc(a.overall)+(a.kind==='speaking'?' (cả phần nói)':'')+'</b>':'')+'</div>';
    if(a.item) h+='<div>'+esc(a.item.comment)+'</div>';
    if(a.more) return h+'</div>';
    (a.warn||[]).forEach(function(x){ h+='<p style="margin:6px 0"><b>'+esc(x)+'</b></p>'; });
    h+=a.criteria.map(function(c){ return '<div class="cr"><span>'+esc(c.name)+'</span><span>'+c.score+' / '+c.max+'</span><span>'+esc(c.comment)+'</span></div>'; }).join('');
    if(a.next&&a.next.length) h+='<h5>Việc nên làm để tăng điểm</h5><ul>'+a.next.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
    if(d.grammarIssues&&d.grammarIssues.length) h+='<h5>Lỗi máy tìm thấy</h5><ul>'+d.grammarIssues.map(function(f){ return '<li><del>'+esc(f.original)+'</del>'+(f.suggestion?' → <ins>'+esc(f.suggestion)+'</ins>':'')+'<br>'+esc(f.message)+'</li>'; }).join('')+'</ul>';
    else if(d.offline) h+='<div class="src">Chưa kết nối được dịch vụ soát lỗi nên chưa có danh sách lỗi.</div>';
    return h+'<div class="src">Điểm ước tính để luyện tập, có thể lệch '+(a.level==='ielts'?'khoảng 1 band':'khoảng 1 điểm mỗi tiêu chí')+(a.few?' hoặc hơn vì bài ngắn':'')+'. '+(a.kind==='speaking'?'Máy đọc bản ghi chữ nên không chấm phát âm. ':'')+'Giáo viên có thể sửa điểm.</div></div>';
  };
  App._aiBand=function(skill,qs,sub){
    var D=sub.autoDetail||{}, L=qs.filter(function(q){return q.skill===skill;}), f=function(t,b,x){ return '<div class="hint">Band '+t+' ước tính: <b style="display:inline;font-size:inherit">'+b.toFixed(1)+'</b>'+(x||'')+'</div>'; };
    if(skill==='writing'){ var b={}; L.forEach(function(q){ var a=D[q.id]&&D[q.id].rub; if(a) b[q.part]=a.band; }); if(b[1]!=null&&b[2]!=null) return f('Writing',r5((b[1]+2*b[2])/3)); }
    if(skill==='speaking'){ var x=L.map(function(q){return D[q.id]&&D[q.id].rub;}).find(function(a){return a&&a.band!=null;}); if(x) return f('Speaking',x.band,' (chưa gồm phát âm)'); }
    return '';
  };
  App.regradeAuto=function(id){
    var db=DB.get(), s=db.submissions.find(function(x){return x.id===id;}), t=db.tests.find(function(x){return x.id===s.testId;}), self=this, b=document.getElementById('aiRegrade'); if(b){ b.disabled=true; b.textContent='Đang chấm…'; }
    var tmp={answers:s.answers,questionIds:s.questionIds,autoDetail:{}};
    return run(t,tmp).then(function(){ var n=Object.keys(tmp.autoDetail).length;
      if(n){ s.autoDetail=Object.assign({},s.autoDetail,tmp.autoDetail); var g=self.computeAutoGrade(t,s); s.autoScore=g.autoScore; s.maxScore=g.maxScore; if(s.status==='graded'){ var es=0; self.getSubQuestions(t,s).forEach(function(q){ if(q.type==='essay') es+=(s.manualScores||{})[q.id]||0; }); s.finalScore=g.autoScore+es; } DB.save(); self.syncSubmissionToCloud(s,{showErrorToast:true}); }
      self.showToast(n?'Đã chấm lại '+n+' câu.':'Học sinh không làm câu Writing/Speaking nào.',n?'success':'info'); self.render();
    }).catch(function(e){ self.showToast('Chưa chấm được: '+(e&&e.message||e),'error'); self.render(); });
  };
  var gd=App.renderGradeDetail;
  App.renderGradeDetail=function(){
    var h=gd.apply(this,arguments), id=this.state.params.submissionId, db=DB.get(), s=db.submissions.find(function(x){return x.id===id;}), t=s&&db.tests.find(function(x){return x.id===s.testId;});
    if(!t||t._stub||!this.getSubQuestions(t,s).some(function(q){return q.type==='writingAuto'||q.type==='speaking';})) return h;
    return h.replace('<button class="btn btn-outline" onclick="App.goto(','<button class="btn btn-primary" id="aiRegrade" onclick="App.regradeAuto(\''+esc(id)+'\')">Chấm lại Writing/Speaking</button> <button class="btn btn-outline" onclick="App.goto(');
  };
})(typeof window!=='undefined'?window:globalThis);

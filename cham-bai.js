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
  function samplesOf(ex){ var r=/BÀI MẪU[^\n]*\n([\s\S]*?)(?=\n\n(?:BÀI MẪU|TIÊU CHÍ|HƯỚNG DẪN|CÁCH L|LỖI|THANG ĐIỂM|GỢI Ý)|$)/g, m, o=[]; while((m=r.exec(String(ex||'')))) o.push(m[1]); return o.length?o.join('\n\n'):sampleOf(ex); }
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

  /* ---------- Lỗi hoà hợp chủ ngữ – động từ mà dịch vụ soát lỗi hay bỏ sót: chỉ giữ mẫu chắc chắn ---------- */
  var AG=(function(){
    var B={say:'says',go:'goes',like:'likes',want:'wants',have:'has',think:'thinks',make:'makes',take:'takes',tell:'tells',work:'works',live:'lives',love:'loves',play:'plays',know:'knows',help:'helps',come:'comes',give:'gives',need:'needs','don\'t':'doesn\'t',are:'is',were:'was',get:'gets',sell:'sells',enjoy:'enjoys',study:'studies',look:'looks'};
    var V=Object.keys(B).join('|').replace('|get|','|get|'), KIN='sister|brother|mother|father|mum|mom|dad|friend|teacher|uncle|aunt|cousin|grandmother|grandfather|grandma|grandpa|boss|neighbour|neighbor';
    var START='(^|[.!?;:]\\s+|\\n\\s*|,\\s+|,?\\s+(?:and|but|because|so|although)\\s+)';
    var NOTPL=/^(news|bus|gas|class|glass|boss|dress|process|access|success|business|illness|happiness|homeless|always|sometimes|this|his|its|yes|us|thus|series|maths|mathematics|physics|economics|politics|athletics|gymnastics|address|princess|virus|campus|crisis|basis|analysis|tennis|status|focus|census|bonus|circus|less|unless|across|perhaps|towards|besides|afterwards|chess|stress|press|loss|mess|grass|cross|kiss|princess|canvas|christmas|james|texas|paris|thomas|charles|lucas|chris|jess|ross|lens|species|headquarters|plus|chaos|progress|fitness|wilderness|darkness|weakness|kindness|sadness|awareness|consciousness|does|was|is|has|goes|gps|bahamas|netherlands|philippines|sms|aids|wales)$/i;
    var AUX=/^(do|does|did|will|would|can|could|should|may|might|must|let|lets|make|makes|made|help|helps|helped|see|saw|seen|seeing|hear|heard|has|hasn't|hadn't|haven't|didn't|doesn't|don't|watch|watched|have|had|if|wish|suggest|suggested|recommend|recommended|insist|demand|than|though|to|as)$/i;
    var BAD=/^(of|lot|lots|few|number|group|couple|great|good|hundred|thousand|million|dozen|variety|range|series|majority|minority|pair|bunch|team|family|police|that|who|which|whom|and|or|to|in|on|at|for|with|from|by|than|as|i|you|we|they|he|she|it|people|should|would|could|can|will|may|might|must|do|did|does|if|when|where|what|how|not|is|was|be|may|only|other|day|week|month|year|time|way|because|but|so|person|one|thing|reason|place)$/i;
    function run(re,t,f,o){ var m; re.lastIndex=0; while((m=re.exec(t))){ var x=f(m); if(x) o.push(x); if(m[0].length===0) re.lastIndex++; else re.lastIndex=Math.max(m.index+1,re.lastIndex-1); } }
    return function(text){
      var t=String(text||'').replace(/[’‘]/g,"'"), o=[], one='Chủ ngữ số ít nên động từ chia số ít.', many='Chủ ngữ số nhiều nên động từ chia số nhiều.', PL={was:'were',is:'are',has:'have'};
      run(new RegExp(START+"((?:the|these|those|many|some|two|three|four|several|my|our|their|his|her)\\s+(?:([a-z]+)\\s+)?([a-z]{2,}s))\\s+(was|is|has)\\b(?!\\s*')",'gi'),t,function(m){
        if(NOTPL.test(m[4])||/(ss|us|ics)$/i.test(m[4])||(m[3]&&(BAD.test(m[3])||/^(united|same|most|more|\w+ing's)$/i.test(m[3])&&/^(states)$/i.test(m[4])))) return null;
        return {original:m[2]+' '+m[5],suggestion:m[2]+' '+PL[m[5].toLowerCase()],message:many,ag:1}; },o);
      run(/(^|[.!?]\s+|\n\s*)((you|he|she|(?:my|his|her) [a-z]+) and (?:i|(?:my|your|his|her|our|their) [a-z]+)) (has|is|was)\b/gi,t,function(m){ return {original:m[2]+' '+m[4],suggestion:m[2]+' '+PL[m[4].toLowerCase()],message:'Hai chủ ngữ nối bằng “and” nên động từ chia số nhiều.',ag:1}; },o);
      run(new RegExp("(^|[^a-z'])((?:my|his|her|your|our)\\s+(?:(?:best|older|elder|younger|little|big|old|english|math|maths)\\s+)?(?:"+KIN+")|he|she)\\s+("+V+")\\b(?!')",'gi'),t,function(m){
        var pre=t.slice(0,m.index+m[1].length).split(/[.!?\n]/).pop(), w=pre.toLowerCase().match(/[a-z']+/g)||[], l=w[w.length-1]||'';
        if(AUX.test(l)||/^(or|nor)$/.test(l)||/^were$/i.test(m[3])&&/\b(if|wish|though)\b/i.test(pre)) return null;
        if(l==='and'&&!(w.length>=4&&/^(he|she)$/i.test(m[2]))&&(w.length<=4||/^(my|his|her|your|our|their|with|both|i|you|he|she)$/.test(w[w.length-3]||''))) return null;
        if(l==='and'&&new RegExp('(^|\\s)([A-Z][a-z]+|(?:'+KIN+'|parents|family)s?),? and\\s*$').test(pre)) return null;
        if(l==='and'&&/^(my|his|her|your|our)/i.test(m[2])&&/\b(my|his|her|our|your|their|with|between|both)\b[^,]{0,25}$/i.test(pre)&&!/\b(the|a|is|are|was|were|station|there)\b[^,]{0,25}$/i.test(pre)) return null;
        if(/\b(do|does|did|let|make|made|help|suggest\w*|recommend\w*)\s*$/i.test(pre)||/\b(what|where|when|why|how|who)\s+(do|does|did|can|could|will|would|should)\b[^,]*$/i.test(pre)&&w.length<4) return null;
        return {original:m[2]+' '+m[3],suggestion:m[2]+' '+B[m[3].toLowerCase()],message:one,ag:1}; },o);
      run(new RegExp(START+'((?:a|an|every|each|another)\\s+((?:[a-z]+\\s+){1,3}))(have|are|were)\\b','gi'),t,function(m){
        var w=m[3].trim().split(/\s+/); if(w.some(function(x){return BAD.test(x)||/ly$/i.test(x);})||/s$/i.test(w[w.length-1])||/\bif\b[^.!?]*$/i.test(t.slice(0,m.index))&&/^were$/i.test(m[4])) return null;
        return {original:m[2]+m[4],suggestion:m[2]+({have:'has',are:'is',were:'was'})[m[4].toLowerCase()],message:one,ag:1}; },o);
      run(new RegExp('\\b((?:a|an)\\s+([a-z]+)\\s+(?:that|which|who))\\s+('+V+')\\b(?!\')','gi'),t,function(m){ if(BAD.test(m[2])&&!/^(person|thing|place)$/i.test(m[2])||/s$/i.test(m[2])) return null; return {original:m[1]+' '+m[3],suggestion:m[1]+' '+B[m[3].toLowerCase()],message:one,ag:1}; },o);
      run(/\b(there (?:is|was)) ((?:many|several|two|three|four|five|six|a lot of [a-z]+s)\b)/gi,t,function(m){ return {original:m[1]+' '+m[2],suggestion:m[1].replace(/is$/i,'are').replace(/was$/i,'were')+' '+m[2],message:many,ag:1}; },o);
      return o.slice(0,12);
    };
  })();

  function writing(M,q,level,text){
    var ie=level==='ielts', mx=ie?9:5, w=words(text), n=w.length, min=q.minWords||(+(/(\d+)\s*(?:words or more|or more words)|at least (\d+) words|about (\d+) words|khoảng (\d+) từ/i.exec(q.content)||[]).slice(1).filter(Boolean)[0])||25;
    var P=predict(M,'viet',text), ref=sampleOf(q.explanation), tip=[], oov=P.F[15], ag=AG(text);
    /* mức trừ đo trên 2.504 bài thi do giám khảo chấm (tập kiểm tra ELLIPSE) */
    if(ag.length) P.gra-=ag.length>1?0.13:0.1;
    var cpT=copied(text,q.content), cpR=ref?copied(text,samplesOf(q.explanation)):0, tp=topic(q.content,ref,text), t1=ie&&String(q.part)==='1';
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
    var off=!q.noOff&&eng&&tp.n>=4&&(tp.hit<2&&tp.own<(ref?0.22:0.08))&&n>=20;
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
    if(cpR>(n<60?0.8:0.35)){ /* thư KET rất ngắn: câu thông dụng dễ trùng ngẫu nhiên */ warn.push('⚠️ '+Math.round(cpR*100)+'% bài trùng với bài mẫu. Điểm không phản ánh sức viết của em; giáo viên cần xem lại.'); C.forEach(function(c){c.score=Math.min(c.score,ie?3:1);}); }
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

  /* ---------- PET (B1 Preliminary): kiểm tra từng yêu cầu của đề ---------- */
  var RX={
    hello:/\b(great|fantastic|brilliant|excellent|wonderful|amazing|awesome|well done|congratulations|good (idea|news|luck)|lovely|love|happy|glad|pleased|excit\w+|thank\w*|no problem|of course|sure|cool|can't wait|proud)\b/i,
    but:/\b(but|however|although|though|unfortunately|sorry|afraid|might|until|can't|cannot|busy)\b/i,
    neg:/\b(sorry|can't|cannot|can not|unfortunately|afraid|don't|disagree|not sure|rather|prefer|but|however|busy)\b/i,
    why:/\b(because|since|as (it|we|i|they|he|she|you|my|there)|so (that|we|i|you|it|they)|that's why|reason|so)\b/i,
    sug:/\b(how about|what about|could|should|why don't|let's|let us|shall|suggest\w*|recommend\w*|might|would be|if i were|i think|idea|ought|better|you can|we can|try)\b/i,
    offer:/\b(i can|i could|i'll|i will|i'd|let me|help|bring|happy to|offer)\b/i,
    ask:/\?/ };
  function grab(re,t){ var o=[],m; while((m=re.exec(t))) o.push(m); return o; }
  function notesOf(c){
    c=String(c||''); var re=/\[([^\]\n]{2,60})\]|\(\s*Ghi chú:\s*([^)\n]{2,60})\)|\(((?:Explain|Suggest|Tell|Say|Give|Describe|Offer|Agree|Disagree|Recommend|Yes|No|Great|Ask)[^)\n]{0,50})\)/g, L=grab(re,c), at=0;
    return L.map(function(m){ var p=c.slice(at,m.index); at=m.index+m[0].length; p=p.split('\n').filter(function(x){return x.trim()&&!/^(from|to|subject|email|dear|hi\b|hello)/i.test(x.trim());}).slice(-2).join(' '); return {note:(m[1]||m[2]||m[3]).trim(),q:p}; });
  }
  var GEN=keys0('would better best day days week weeks weekend month year years time times first next last new nice good great lot lots really help thing things go going come coming know love everyone everybody people place something anything prefer start need want give take make made find see let always never sometimes often maybe sure able way kind kinds sort soon happy hope dear love today tomorrow again still even back long little big idea ideas question guess feel feeling interesting');
  function keys0(t){ var o=Object.create(null); t.split(' ').forEach(function(w){o[stem(w)]=1;}); return o; }
  function hits(q,text){ var K=Object.keys(keys(q)).filter(function(x){return !GEN[x];}), A=keys(text); return {n:K.length,h:K.filter(function(x){return A[x];}).length}; }
  function noteCheck(n,text,i){
    var t=n.note.toLowerCase(), S=sents(text), head=S.slice(0,4).join('. '), k=hits(n.q,text), kw=k.n<2||k.h>0, f, hi=S.map(function(x){return hits(n.q,x).h>0;}), near=S.filter(function(x,j){return hi[j]||hi[j-1]||hi[j-2];}).join('. ')||text;
    if(/^(no|sorry)\b|disagree/.test(t)) f=RX.neg.test(text);
    else if(/\bbut\b/.test(t)) f=RX.but.test(text);
    else if(/!$|^(great|fantastic|brilliant|good|thanks|yes)/.test(t)&&!/say|tell|\+|and /.test(t)) return {t:n.note,s:RX.hello.test(head)?'ok':'no'};
    else if(/why|explain/.test(t)) f=RX.why.test(near);
    else if(/suggest|advi[cs]e|recommend|idea|tips?\b/.test(t)) f=RX.sug.test(near);
    else if(/offer/.test(t)) f=RX.offer.test(text);
    else if(/^ask/.test(t)) f=RX.ask.test(text);
    else f=words(near).length>5;
    return {t:n.note,s:f&&kw?'ok':f||kw?'maybe':'no',z:!kw};
  }
  var IRR=set('was were had did went came saw took got gave made said told found left felt knew thought ran heard sat stood began became brought bought put kept met fell woke spoke wrote drove rode flew ate drank slept sent lost won caught taught read held shone could couldn\'t didn\'t wasn\'t weren\'t');
  function past(t){ var w=words(t), p=w.filter(function(x){return IRR[x]||/[a-z]{2}ed$/.test(x);}).length, n=w.filter(function(x){return /^(is|are|am|do|does|has|have|goes|go|says|it's|he's|she's|i'm|don't)$/.test(x);}).length; return p/Math.max(1,p+n); }
  function starter(c){ var m=/(?:story|it)[^\n]{0,30}must (begin|start|end) with this sentence\s*:?\s*\n?\s*["“]?([^\n"”]{8,160})["”]?/i.exec(c); return m?{end:/end/i.test(m[1]),t:m[2].trim()}:null; }
  function hasStart(text,st){ var a=words(st.t), w=words(text), part=st.end?w.slice(-a.length-6):w.slice(0,a.length+6), P=set(part.join(' ')); return a.filter(function(x){return P[x];}).length/a.length; }
  function petWriting(M,q,text){
    var c=String(q.content||''), N=notesOf(c), sq=Object.assign({},q), chk=[], tip=[], story=false, st=null, w=words(text).length;
    if(N.length<2){ st=starter(c); if(st){ var h=hasStart(text,st), i=c.search(/(Question|Câu)?\s*(3|B)?\s*\(?story|must (begin|start|end) with/i), art=c.slice(0,c.search(/(?:Your English teacher has asked you to write a story|story\):)/i)), tA=hits(art,text), tS=hits(st.t,text); story=h>=0.6||(past(text)>0.72&&tA.h<=Math.max(1,tS.h)); if(story){ sq.content=c.replace(st.t,''); sq.noOff=h>=0.6; } } }
    var r=writing(M,sq,'pet',text), C=r.criteria, by={}; C.forEach(function(x){by[x.name]=x;});
    if(!w||r.warn.some(function(x){return /không phải tiếng Anh/.test(x);})) return r;
    var off=r.next.some(function(x){return /lạc đề/.test(x);}), con=by.Content.score, ca=by['Communicative Achievement'].score, or=by.Organisation.score;
    if(N.length>=2){
      var sj=/Subject:\s*([^\n]+)/i.exec(c), hv=hits(N.map(function(n){return n.q;}).join(' ')+' '+(sj?sj[1]:''),text);
      if(!off&&hv.n>=8&&w>=25&&hv.h/hv.n<0.25*Math.min(1,w/80)){ lac(); }
      chk=N.map(function(n,i){ var z=noteCheck(n,text,i); z.t='Ghi chú “'+z.t.replace(/…|\.\.\./g,'').trim()+'”'; return z; });
      var g=/^\s*(dear|hi|hello|hey)\b/i.test(text), e=/\b(best wishes|love|yours|regards|see you|bye|take care|cheers|write (back )?soon|from|best|thanks|all the best)\b[^.?!]{0,40}$/i.test(text.trim());
      chk.push({t:'Lời chào đầu thư (Dear/Hi …)',s:g?'ok':'no'},{t:'Lời kết và kí tên (Best wishes, …)',s:e?'ok':'no'});
      if(!g) ca-=0.5; if(!e) ca-=0.5;
    } else if(story){
      chk.push({t:st.end?'Kết thúc đúng bằng câu cho sẵn':'Bắt đầu đúng bằng câu cho sẵn',s:h>=0.85?'ok':h>=0.6?'maybe':'no'});
      var p=past(text), lk=/\b(suddenly|then|after|before|when|while|later|finally|in the end|at last|next|as soon as|until)\b/gi, nl=(text.match(lk)||[]).length;
      chk.push({t:'Kể bằng thì quá khứ',s:p>0.65?'ok':p>0.45?'maybe':'no'},{t:'Từ nối thời gian (suddenly, then, in the end …)',s:nl>=3?'ok':nl?'maybe':'no'});
      if(h<0.6&&!off){ var hs=hits(st.t,text); if(hs.n&&hs.h/hs.n<0.34) lac(); }
      if(p<=0.45) ca-=1; if(nl<1) or-=0.5;
    } else {
      var a=st?c.slice(0,c.search(/(?:Your English teacher has asked you to write a story|Question (?:3|B)|Câu 3)/i)):c, Q=grab(/([^\n.?!"”:]{6,140}\?)/g,a).map(function(m){return m[1].trim();}).filter(function(x){return words(x).length>1;}), out=[];
      Q.forEach(function(x){ if(words(x).length<=2&&out.length) out[out.length-1]+=' '+x; else out.push(x); });
      out.slice(0,5).forEach(function(x){ var k=hits(x,text), wy=/\bwhy\b/i.test(x), f=!wy||RX.why.test(text); if(/what do you|do you think|is it|should/i.test(x)&&/\b(i think|in my opinion|i believe|i'd say|for me|i prefer|i don't think|definitely)\b/i.test(text)) k.h++; chk.push({t:'Câu hỏi “'+x+'”',s:(k.n<1||k.h>0)&&f?'ok':(k.h>0||f)?'maybe':'no'}); });
      var kh=hits(out.join(' ')+' '+(a.match(/\b[A-Z]{3,}(?: [A-Z]+)+\b/g)||[]).join(' ').toLowerCase(),text); if(!off&&out.length&&kh.n>=4&&w>=25&&kh.h/kh.n<0.34*Math.min(1,w/80)) lac();
      if(!out.length) chk.push({t:'Trả lời đúng chủ đề',s:off?'no':'ok'});
      var l1=String(text).trim().split('\n')[0]; if(words(l1).length>14) tip.push('Bài article nên có tiêu đề ngắn, gây chú ý ở dòng đầu.');
    }
    function lac(){ off=true; r.next.unshift('Bài có vẻ lạc đề: hầu như không nhắc tới nội dung đề hỏi.'); con=Math.min(con,1); ca=Math.min(ca,1.5); or=Math.min(or,2); by.Language.score=Math.min(by.Language.score,2.5); }
    var nb=chk.filter(function(x){return !/^(Lời|Từ nối|Kể)/.test(x.t);}), no=off?[]:nb.filter(function(x){return x.s==='no';}), mb=nb.filter(function(x){return x.s==='maybe';});
    if(!off) con-=no.length*1+(N.length>=2?mb.reduce(function(a,x){return a+(x.z?1:0.5);},0):mb.length*0.25);
    if(no.length) tip.unshift('Bổ sung phần còn thiếu: '+no.map(function(x){return x.t;}).join('; ')+'.');
    if(w>150) tip.push('Bài dài '+w+' từ. Đề chỉ cần khoảng 100 từ: viết gọn lại để có thời gian soát lỗi.');
    by.Content.score=clamp(r5(con),w>=15&&!off?0.5:0,5); by['Communicative Achievement'].score=clamp(r5(ca),0.5,5); by.Organisation.score=clamp(r5(or),0.5,5);
    var sum=C.reduce(function(a,x){return a+x.score;},0);
    r.ratio=sum/20; r.overall=(+sum.toFixed(1))+' / 20'; r.next=(off?r.next.concat(tip):tip.concat(r.next)).slice(0,4); r.checks=chk; r.genre=N.length>=2?'Email':story?'Story':'Article';
    by.Content.comment=off?'Bài chưa trả lời đúng đề.':no.length?'Còn thiếu '+no.length+' ý đề yêu cầu.':mb.length?'Máy chưa thấy rõ '+mb.length+' ý đề yêu cầu, em xem mục 🔶 ở trên.':w<80?'Đã nhắc tới các ý của đề nhưng bài còn ngắn.':'Trả lời đủ các yêu cầu của đề và đủ độ dài.'; if(mb.length&&N.length>=2&&!off) r.next=['Trả lời rõ hơn: '+mb.map(function(x){return x.t;}).join('; ')+'.'].concat(r.next).slice(0,4); by['Communicative Achievement'].comment=r.genre==='Email'?'Đúng kiểu email, giọng văn hợp người nhận.':story?'Đúng kiểu câu chuyện, cuốn hút người đọc.':'Đúng kiểu bài báo, nói với người đọc.';
    return r;
  }
  function petSpeakChecks(q,t){
    var p=String(q.part), c=[], w=words(t).length, g=(t.match(/\b(is|are|he's|she's|they're|it's)\s+(\w+\s+)?\w+ing\b/gi)||[]).length;
    if(p==='2'){
      c.push({t:'Tả người đang làm gì (is/are + V-ing)',s:g>=2?'ok':g?'maybe':'no'},{t:'Nói vị trí (on the left, behind, in the background …)',s:/\b(on the (left|right)|in the (middle|background|front|foreground|centre|corner)|behind|next to|in front of|near|between)\b/i.test(t)?'ok':'no'},{t:'Phỏng đoán (I think, perhaps, it looks …)',s:/\b(i think|perhaps|maybe|probably|it looks|they look|looks? (like|as if)|might|must be|seems?)\b/i.test(t)?'ok':'no'});
    } else if(p==='3'){
      var o=/Options:\s*([^\n]+)/i.exec(q.content||''), L=o?o[1].replace(/\.$/,'').split(','):[], n=L.filter(function(x){return hits(x,t).h>0;}).length;
      if(L.length) c.push({t:'Bàn về các lựa chọn: '+n+'/'+L.length,s:n>=Math.min(4,L.length)?'ok':n>=2?'maybe':'no'});
      c.push({t:'Hỏi ý bạn cùng thi (What do you think? …)',s:/\b(what do you think|do you agree|don't you|what about|how about|shall we|would you)\b/i.test(t)?'ok':'no'},{t:'Chọn một phương án ở cuối',s:/\b(best|choose|i'd (say|go)|let's (go|choose)|the most|so we|in the end|decide)\b/i.test(t)?'ok':'no'});
    } else if(p==='4') c.push({t:'Nêu lí do hoặc ví dụ',s:/\b(because|so|for example|since|such as|if|when|that's why)\b/i.test(t)?'ok':'no'});
    return c;
  }
  /* ---------- KET (A2 Key): từng ý của email, từng tranh của câu chuyện ---------- */
  var KX={time:/\b(\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight|today|tonight|tomorrow|(mon|tues|wednes|thurs|fri|satur|sun)day|week|weekend|month|morning|afternoon|evening|after|before|january|february|march|april|may|june|july|august|september|october|november|december|summer|winter|spring|autumn|when)\b/i,
    place:/\b(?:at|in|near|next to|outside|opposite|behind|under|on|to|from|by|inside|between|in front of)\s+(?!(?:[Mm]on|[Tt]ues|[Ww]ednes|[Tt]hurs|[Ff]ri|[Ss]atur|[Ss]un)day|[Jj]anuary|[Ff]ebruary|[Mm]arch|[Aa]pril|[Mm]ay\b|[Jj]une|[Jj]uly|[Aa]ugust|[Ss]eptember|[Oo]ctober|[Nn]ovember|[Dd]ecember|(?:the|this) (?:morning|afternoon|evening|weekend|week|end|moment|same time)|[Cc]hristmas)(?:(?:the|my|a|an|your|our|his|her|their|this)\b|[A-Z][a-z]+|home|school|work)/,meetAt:/\b(?:meet|see you|see each other|wait|come|how about|what about|be|good place)\b[^.!?\n]{0,60}?\b(?:at|in|near|next to|outside|opposite|behind|under|on|to|from|by|inside|between|in front of)\s+(?!(?:[Mm]on|[Tt]ues|[Ww]ednes|[Tt]hurs|[Ff]ri|[Ss]atur|[Ss]un)day|[Jj]anuary|[Ff]ebruary|[Mm]arch|[Aa]pril|[Mm]ay\b|[Jj]une|[Jj]uly|[Aa]ugust|[Ss]eptember|[Oo]ctober|[Nn]ovember|[Dd]ecember|(?:the|this) (?:morning|afternoon|evening|weekend|week|end|moment|same time)|[Cc]hristmas)(?:(?:the|my|a|an|your|our|his|her|their|this)\b|[A-Z][a-z]+|home|school|work)/i,sorry:/\b(sorry|afraid|apolog\w+|forgive)\b/i,thank:/\b(thanks?|thank you)\b/i,
    ask:/\?|\b(please|can you|could you|would you|let me know|tell me)\b/i,sug:/\b(how about|what about|could|should|why don't|let's|shall|can|bring|need|buy|try|maybe|better)\b/i};
  function ketNeed(b,t){
    var l=b.toLowerCase(), R=[];
    if(/sorry|apolog/.test(l)) R.push(KX.sorry); if(/\bthank/.test(l)) R.push(KX.thank);
    if(/\b(ask|invite|offer)\b/.test(l)) R.push(KX.ask); if(/\bwhen\b|what time|another time|how long/.test(l)) R.push(KX.time);
    if(/\bwhere\b|place|direction/.test(l)) R.push(/\bwhere\b[^.]*\b(meet|wait)|to meet/.test(l)?KX.meetAt:KX.place); if(/\bwhy\b|reason/.test(l)) R.push(/\b(because|since|so|as|have to|has to|had to|need|want|'ve got|have got|have a|it's|isn't|can't)\b/i); if(/travel|get there|transport/.test(l)) R.push(/\b(by (bus|car|bike|bicycle|train|taxi|motorbike|plane|boat)|walk|cycle|drive|ride|on foot|take (a|the))\b/i); if(/suggest|advi[cs]e|bring|will do/.test(l)) R.push(/will do/.test(l)?/\b(i'll|i will|i can|i'm going to|let me)\b/i:KX.sug);
    return R.length?R.filter(function(r){return r.test(t);}).length/R.length:null;
  }
  function ketWriting(M,q,text){
    var c=String(q.content||''), w=words(text).length, story=/pictures?\b/i.test(c)&&/story/i.test(c), sq=Object.assign({},q), chk=[], tip=[], off=false;
    sq.noOff=true;
    var r=writing(M,sq,'low',text), C=r.criteria, by={}; C.forEach(function(x){by[x.name]=x;});
    if(!w||r.warn.some(function(x){return /không phải tiếng Anh/.test(x);})) return r;
    var con=by.Content.score, org=by.Organisation.score, no, mb;
    if(story){
      if(q.picKeys&&q.picKeys.length){ q.picKeys.forEach(function(k,i){ var g=String(k).split(';').map(function(x){return new RegExp('\\b('+x+')','i').test(text);}); chk.push({t:'Tranh '+(i+1),s:g[0]&&g[1]!==false?'ok':g[0]?'maybe':'no'}); });
        off=chk.filter(function(x){return x.s==='no';}).length>=2; }
      var p=past(text), nl=(text.match(/\b(one (day|morning|evening|night|afternoon|\w+ (day|morning|evening|night))|last \w+|on (mon|tues|wednes|thurs|fri|satur|sun)day|that (day|night|morning|evening|afternoon|weekend)|luckily|suddenly|then|after|before|when|while|later|finally|in the end|at last|next|soon|first|yesterday)\b/gi)||[]).length;
      chk.push({t:'Kể bằng thì quá khứ',s:p>0.6?'ok':p>0.4?'maybe':'no'},{t:'Từ nối (one day, then, suddenly, in the end …)',s:nl>=2?'ok':nl?'maybe':'no'});
      if(p<=0.4) by.Language.score=clamp(r5(by.Language.score-0.5),0.5,5); if(!nl) org-=0.5;
    } else {
      var B=bullets(c), S=sents(text), body=S.filter(function(x){return words(x).length>2;}).length;
      if(!B.length) B=grab(/([^\n.?!"”:]{6,140}\?)/g,c).map(function(m){return m[1].trim();}).filter(function(x){return words(x).length>1;}).slice(0,4);
      B.forEach(function(b){ var v=ketNeed(b,text), h=hits(b,text), k=h.n>0&&h.h>0, z=v===null?(k||body>=B.length?1:0.5):v<1&&k?Math.max(v,0.5):v; chk.push({t:'“'+b.replace(/[.]$/,'')+'”',s:z>=1?'ok':z>0?'maybe':'no'}); });
      if(B.length>=3&&body<B.length-1) chk.forEach(function(x,i){ if(x.s==='ok'&&i>=body) x.s='maybe'; });
      var tk=hits(c+' '+sampleOf(q.explanation),text); off=w>=12&&tk.n>=4&&(tk.h<1||(tk.h<2&&chk.some(function(x){return x.s==='no';})));
      var g=/^\s*(dear|hi|hello|hey|[a-z]+,)/i.test(text), e=/\b(best wishes|love|yours|regards|see you|bye|take care|cheers|write (back )?soon|from|best|thanks|thank you|all the best)\b[^.?!]{0,40}$/i.test(text.trim());
      chk.push({t:'Lời chào (Hi/Dear + tên)',s:g?'ok':'no'},{t:'Lời kết và kí tên',s:e?'ok':'no'}); if(!g||!e) org-=0.5;
    }
    var nb=chk.filter(function(x){return !/^(Lời|Từ nối|Kể)/.test(x.t);}); no=nb.filter(function(x){return x.s==='no';}); mb=nb.filter(function(x){return x.s==='maybe';});
    if(off){ con=Math.min(con,1); org=Math.min(org,2); by.Language.score=Math.min(by.Language.score,2.5); if(!r.next.some(function(x){return /lạc đề/.test(x);})) r.next.unshift('Bài có vẻ lạc đề: '+(story?'chưa kể nội dung của ba tranh.':'hầu như không nhắc tới nội dung đề hỏi.')); }
    else con-=no.length*1.5+mb.length*(story?0.5:0.25);
    if(no.length&&!off) tip.push('Bổ sung phần còn thiếu: '+no.map(function(x){return x.t;}).join('; ')+'.');
    by.Content.score=clamp(r5(con),w>=10&&!off?0.5:0,5); by.Organisation.score=clamp(r5(org),0.5,5);
    var sum=C.reduce(function(a,x){return a+x.score;},0); r.ratio=sum/15; r.overall=(+sum.toFixed(1))+' / 15'; r.checks=chk; r.genre=story?'Story':'Email'; r.next=(off?r.next:tip.concat(r.next.filter(function(x){return !/^Có thể còn thiếu ý/.test(x);}))).slice(0,4);
    by.Content.comment=off?'Bài chưa trả lời đúng đề.':no.length?'Còn thiếu '+no.length+' ý đề yêu cầu.':mb.length?'Máy chưa thấy rõ '+mb.length+' ý, em xem mục 🔶 ở trên.':'Trả lời đủ các yêu cầu của đề.';
    return r;
  }
  function ketSpeakChecks(q,t){
    var c=[], p=/Pictures:\s*([^\n]+)/i.exec(q.content||''), w=words(t).length;
    if(p){ var L=p[1].replace(/\.$/,'').split(','), n=L.filter(function(x){ return words(x).filter(function(y){return y.length>2;}).some(function(y){ return new RegExp('\\b'+y.replace(/(ing|s|y)$/,'').slice(0,Math.max(3,y.length-3)),'i').test(t); }); }).length;
      c.push({t:'Nói về các tranh: '+n+'/'+L.length,s:n>=3?'ok':n?'maybe':'no'}); }
    if(p||/\bwhy\b/i.test(q.content||'')) c.push({t:'Nêu lí do (because …)',s:RX.why.test(t)?'ok':'no'});
    if(/something about/i.test(q.content||'')) c.push({t:'Nói ít nhất ba câu',s:w>=25?'ok':w>=14?'maybe':'no'});
    return c;
  }
  /* ---------- Flyers: truyện ba tranh (thi thật tối đa 5 điểm) và bốn phần nói ---------- */
  function flyWriting(M,q,text){ var r=ketWriting(M,q,text); r.overall=(+((r.ratio||0)*5).toFixed(1))+' / 5'; return r; }
  function flySpeakChecks(q,t){
    var c=[], p=String(q.part), K=q.picKeys||[], n=K.filter(function(k){ return new RegExp('\\b('+k+')','i').test(t); }).length;
    if(p==='1'){ var m=(t.match(/\b(but|in (the )?(first|second|other|my|your) picture|in picture (1|2|one|two))\b/gi)||[]).length; if(K.length) c.push({t:(q.chkLabel||'Ý đã nói')+': khoảng '+n+'/'+K.length,s:n>=K.length-1?'ok':n>=2?'maybe':'no'}); c.push({t:'So sánh cả hai tranh (In picture 1 …, but in picture 2 …)',s:m>=3?'ok':m?'maybe':'no'}); }
    else if(K.length) c.push({t:(q.chkLabel||'Ý đã nói')+': '+n+'/'+K.length,s:n>=K.length-1?'ok':n>=2?'maybe':'no'});
    if(/ask the examiner/i.test(q.content||'')) c.push({t:'Dùng câu hỏi (What, Where, How, Does …)',s:(t.match(/\b(what|where|when|who|how|which|does|do|did|is|are|has|can)\b/gi)||[]).length>=4?'ok':'maybe'});
    if(p==='4'&&/tell me about/i.test(q.content||'')) c.push({t:'Nói ít nhất ba câu',s:words(t).length>=20?'ok':words(t).length>=12?'maybe':'no'});
    return c;
  }
  /* thang Cambridge English: nội suy theo bảng quy đổi điểm luyện tập của B1 Preliminary */
  var CES={reading:[[0,82],[5,102],[13,120],[23,140],[29,160],[32,170]],writing:[[0,82],[10,102],[16,120],[24,140],[34,160],[40,170]],listening:[[0,82],[5,102],[11,120],[18,140],[23,160],[25,170]],speaking:[[0,82],[7,102],[12,120],[18,140],[27,160],[30,170]]};
  function ces(k,raw){ return Math.max(102,Math.round(lin(CES[k],raw))); }
  /* A2 Key từ 2020: bảng quy đổi điểm luyện tập của Cambridge */
  var KCS={reading:[[0,72],[7,82],[13,100],[20,120],[28,140],[30,150]],writing:[[0,72],[8,82],[12,100],[18,120],[26,140],[30,150]],listening:[[0,72],[6,82],[11,100],[17,120],[23,140],[25,150]],speaking:[[0,72],[10,82],[18,100],[27,120],[41,140],[45,150]]};
  function kces(k,raw){ return Math.max(82,Math.round(lin(KCS[k],raw))); }
  function kcesLevel(x){ return x>=140?'mức B1, đạt loại A':x>=133?'mức A2, đạt loại B':x>=120?'mức A2, đạt loại C':x>=100?'mức A1, chưa đạt A2':'dưới A1'; }
  function cesLevel(x){ return x>=160?'mức B2, đạt loại Distinction':x>=153?'mức B1, đạt loại Merit':x>=140?'mức B1, đạt loại Pass':x>=120?'mức A2, chưa đạt B1':'dưới A2'; }
  var CORE={flyWriting:flyWriting,flySpeakChecks:flySpeakChecks,ketWriting:ketWriting,ketSpeakChecks:ketSpeakChecks,kces:kces,kcesLevel:kcesLevel,AG:AG,petWriting:petWriting,petSpeakChecks:petSpeakChecks,hits:hits,notesOf:notesOf,samplesOf:samplesOf,ces:ces,cesLevel:cesLevel,load:load,predict:predict,writing:writing,speaking:speaking,topic:topic,sampleOf:sampleOf,words:words};
  if(typeof module!=='undefined'&&module.exports){ module.exports=CORE; return; }

  /* ================= GẮN VÀO TRANG ================= */
  var App=root.App, DB=root.DB; if(!App||!DB||!root.GradingEngine) return;
  var pm=null;
  function model(){ if(!pm) pm=fetch('mo-hinh-cham.json?v=1').then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); }).then(load).catch(function(e){ pm=null; throw e; }); return pm; }
  function lt(text,spoken){
    if(!String(text).trim()) return Promise.resolve([]);
    var c=root.AbortController?new AbortController():null, k=setTimeout(function(){ if(c) c.abort(); },12000);
    return fetch('https://api.languagetool.org/v2/check',{method:'POST',signal:c?c.signal:undefined,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'text='+encodeURIComponent(text)+'&language=en-GB'+(spoken?'&disabledCategories=CASING,PUNCTUATION,TYPOGRAPHY,STYLE':'&disabledCategories=STYLE')})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ return GradingEngine.extractGrammarIssuesDetail(j.matches,16).filter(function(x){ var f=function(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}; return !(x.suggestion&&x.suggestion!==x.original&&/[^\x00-\x7f]/.test(x.suggestion)&&f(x.suggestion.split(' / ')[0])===f(x.original)); }).slice(0,12); }).catch(function(){ return null; }).finally(function(){ clearTimeout(k); });
  }
  /* gộp lỗi của máy với lỗi của dịch vụ, bỏ mục trùng */
  function gop(a,b){ var f=function(x){return String(x||'').toLowerCase().trim();}; return b.concat(a.filter(function(x){ var o=f(x.original); return !b.some(function(y){ var z=f(y.original); return z.length>2&&(o.indexOf(z)>=0||z.indexOf(o)>=0); }); })).slice(0,14); }
  function lvl(t){ return t.subject==='ielts'||t.subject==='pet'?t.subject:'low'; }
  function isPet(t,q){ return t.subject==='pet'&&!/IELTS/i.test(t.title||'')&&!(q&&q.minWords>=140); }
  function isKet(t){ return t.subject==='ket'; }
  function isFly(t){ return t.subject==='flyers'; }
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
      var J=W.map(function(x){ var r=isPet(test,x.q)?petWriting(M,x.q,x.t):isKet(test)?ketWriting(M,x.q,x.t):isFly(test)&&x.q.picKeys?flyWriting(M,x.q,x.t):writing(M,x.q,lvl(test),x.t); return lt(x.t).then(function(g){ D[x.q.id]=pack(x.q,r,r.ratio,{wordCount:words(x.t).length,grammarIssues:gop(AG(x.t),g||[]),offline:!g,rub:r}); }); });
      if(S.length){ var r=speaking(M,S,lvl(test)); J.push(lt(S.map(function(x){return x.t;}).join('\n\n'),true).then(function(g){
        S.forEach(function(x,i){ var it=r.items[i]; if(isPet(test,x.q)) it.checks=petSpeakChecks(x.q,x.t); else if(isKet(test)) it.checks=ketSpeakChecks(x.q,x.t); else if(isFly(test)){ it.checks=flySpeakChecks(x.q,x.t); if(x.q.picKeys&&it.checks[0]&&it.checks[0].s==='no'){ var z0=/ 0\/\d+$/.test(it.checks[0].t); it.ratio*=z0?0.4:0.7; it.comment=z0?'Máy chưa thấy câu trả lời đúng nội dung đề hỏi.':'Còn thiếu nhiều ý đề yêu cầu. '+it.comment; } } var m=GradingEngine.computeSpeakingMetrics(x.t,x.d); D[x.q.id]=pack(x.q,r,it.ratio,{wordCount:m.wordCount,wpm:Math.round(m.wpm),fillerCount:m.fillerCount,grammarIssues:i?[]:(g||[]),offline:!g,rub:i?{kind:'speaking',more:true,item:it,criteria:[]}:Object.assign({},r,{items:null,item:it})}); });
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
    var ck=(a.item&&a.item.checks)||a.checks; if(ck&&ck.length) h+='<h5>'+(a.kind==='speaking'?'Kiểm tra câu trả lời':'Đối chiếu yêu cầu của đề')+'</h5><ul class="mp-ck" style="list-style:none;padding-left:0">'+ck.map(function(x){return '<li>'+(x.s==='ok'?'✅ ':x.s==='maybe'?'🔶 ':'❌ ')+esc(x.t)+(x.s==='maybe'?' <i>(chưa rõ, em xem lại)</i>':x.s==='no'?' <i>(chưa thấy)</i>':'')+'</li>';}).join('')+'</ul>';
    if(a.more) return h+'</div>';
    (a.warn||[]).forEach(function(x){ h+='<p style="margin:6px 0"><b>'+esc(x)+'</b></p>'; });
    h+=a.criteria.map(function(c){ return '<div class="cr"><span>'+esc(c.name)+'</span><span>'+c.score+' / '+c.max+'</span><span>'+esc(c.comment)+'</span></div>'; }).join('');
    if(a.next&&a.next.length) h+='<h5>Việc nên làm để tăng điểm</h5><ul>'+a.next.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
    if(d.grammarIssues&&d.grammarIssues.length) h+='<h5>Lỗi máy tìm thấy</h5><ul>'+d.grammarIssues.map(function(f){ return '<li><del>'+esc(f.original)+'</del>'+(f.suggestion?' → <ins>'+esc(f.suggestion)+'</ins>':'')+'<br>'+esc(f.message)+'</li>'; }).join('')+'</ul>';
    if(d.offline) h+='<div class="src">Chưa kết nối được dịch vụ soát lỗi nên danh sách lỗi có thể thiếu.</div>';
    return h+'<div class="src">Điểm ước tính để luyện tập, có thể lệch '+(a.level==='ielts'?'khoảng 1 band':'khoảng 1 điểm mỗi tiêu chí')+(a.few?' hoặc hơn vì bài ngắn':'')+'. '+(a.kind==='speaking'?'Máy đọc bản ghi chữ nên không chấm phát âm. ':'')+'Giáo viên có thể sửa điểm.</div></div>';
  };
  App._aiBand=function(skill,qs,sub){
    var D=sub.autoDetail||{}, L=qs.filter(function(q){return q.skill===skill;}), f=function(t,b,x){ return '<div class="hint">Band '+t+' ước tính: <b style="display:inline;font-size:inherit">'+b.toFixed(1)+'</b>'+(x||'')+'</div>'; };
    if(skill==='writing'){ var b={}; L.forEach(function(q){ var a=D[q.id]&&D[q.id].rub; if(a) b[q.part]=a.band; }); if(b[1]!=null&&b[2]!=null) return f('Writing',r5((b[1]+2*b[2])/3)); }
    if(this._mpPet||this._mpKet){
      var kt=this._mpKet, g=function(k,raw,mx,n){ var v=kt?kces(k,raw):ces(k,raw); return '<div class="hint">'+n+' <b style="display:inline;font-size:inherit">'+(+raw.toFixed(1))+'/'+mx+'</b><br>Thang Cambridge ước tính: <b style="display:inline;font-size:inherit">'+v+'</b> ('+(kt?kcesLevel(v):cesLevel(v))+')</div>'; };
      if(skill==='writing'){ var W=L.map(function(q){return D[q.id]&&(D[q.id].rub||(D[q.id].blank&&{blank:1}));}).filter(Boolean); if(W.length>=2&&W.some(function(a){return !a.blank;})) return g('writing',W.slice(0,2).reduce(function(a,b){return a+(b.blank?0:b.criteria.reduce(function(z,c){return z+c.score;},0));},0),kt?30:40,kt?'Theo cách chấm KET:':'Theo cách chấm PET:'); }
      if(skill==='speaking'){ var y=L.map(function(q){return D[q.id]&&D[q.id].rub;}).find(function(a){return a&&a.criteria&&a.criteria.length;}); if(y){ var pt=0,mm=0; L.forEach(function(q){ var d=D[q.id]; mm+=Number(q.points)||1; pt+=(d&&d.score)||0; }); return g('speaking',pt/mm*(kt?45:30),kt?45:30,'Quy đổi, chưa gồm phát âm:'); } }
      return '';
    }
    if(skill==='speaking'){ var x=L.map(function(q){return D[q.id]&&D[q.id].rub;}).find(function(a){return a&&a.band!=null;}); if(x) return f('Speaking',x.band,' (chưa gồm phát âm)'); }
    return '';
  };
  App._petScale=function(o){ var L=[]; ['reading','writing','listening','speaking'].forEach(function(k){ if(typeof o[k]==='number') L.push(ces(k,o[k])); }); if(L.length<4) return null; var v=Math.round(mean(L)); return {v:v,t:cesLevel(v)}; };
  App._petHint=function(k,raw,mx){ var v=ces(k,raw); return '<div class="hint">Thang Cambridge ước tính: <b style="display:inline;font-size:inherit">'+v+'</b> ('+cesLevel(v)+')</div>'; };
  App._ketHint=function(k,raw){ var v=kces(k,raw); return '<div class="hint">Thang Cambridge ước tính: <b style="display:inline;font-size:inherit">'+v+'</b> ('+kcesLevel(v)+')</div>'; };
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

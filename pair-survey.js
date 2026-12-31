(() => {
  'use strict';
  const sections = window.pairSections;
    const personalFields = new Set(['nickname','age','color']);
  const node = (tag, className, content) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  };
  function mount(root, mode) {
    const storageKey = 'pair-survey-draft-v1-' + mode;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch (_) {}
    const values = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    function reveal(element){
      element.setAttribute('tabindex','-1');
      requestAnimationFrame(()=>{
        element.scrollIntoView({block:'start',behavior:'instant'});
        element.focus({preventScroll:true});
      });
    }
    const heading = node('div','pair-heading');
    heading.append(node('p','pair-eyebrow',mode === 'author' ? 'Твоя часть' : 'Для нас двоих'),
      node('h2','',mode === 'author' ? 'Парная анкета' : 'Парная анкета'),
      node('p','pair-intro',mode === 'author' ? 'После последнего раздела скачай файл с ответами и прикрепи его в чат.' : 'Сначала заполни свою часть. Когда посмотришь ответы любимого, твоя анкета отправится ему в Telegram.'));
    const progress = node('p','pair-progress');
    progress.setAttribute('aria-live','polite');
    const form = node('form','pair-form');
    form.noValidate = true;
    form.addEventListener('change', () => { try { localStorage.setItem(storageKey, JSON.stringify(values)); } catch (_) {} });
    form.addEventListener('input', () => { try { localStorage.setItem(storageKey, JSON.stringify(values)); } catch (_) {} });
    const body = node('div','pair-body');
    const error = node('p','pair-error');
    error.setAttribute('role','alert');
    const controls = node('div','pair-controls');
    const next = node('button','pair-primary');
    next.type='submit';
    controls.append(next);
    form.append(progress,body,error,controls);
    root.append(heading,form);
    function question(q) {
      const field = node('fieldset','pair-question pair-question-'+q.type+(q.id.startsWith('feeling_')?' pair-feeling':''));
      field.dataset.question = q.id;
      const legend = node('legend','',q.label);
      field.append(legend);
      if(q.id.startsWith('feeling_')) {
        const jar=node('div','pair-jar');jar.setAttribute('aria-hidden','true');
        jar.style.setProperty('--fill', ((Number(values[q.id])||0)*20)+'%');field.append(jar);
      }
      if(q.type==='scale'){
        const ends=node('div','pair-scale-ends');
        ends.append(node('span','',q.left),node('span','',q.right));
        field.append(ends);
      }
      if(['choice','multi','scale','rating'].includes(q.type)){
        const options = q.type==='scale' ? ['1','2','3','4','5'] :
          q.type==='rating' ? ['0','1','2','3','4','5'] : q.options;
        const group=node('div',q.type==='scale'||q.type==='rating'?'pair-choices pair-numbers':'pair-choices');
        for(const option of options){
          const label=node('label','pair-option');
          const input=document.createElement('input');
          input.type=q.type==='multi'?'checkbox':'radio';
          input.name=q.id;
          input.value=option;
          input.checked=q.type==='multi' ? (values[q.id]||[]).includes(option) : values[q.id]===option;
          input.addEventListener('change',()=>{
            if(q.type==='multi'){
              if(option==='Ничего из перечисленного'&&input.checked)group.querySelectorAll('input').forEach(item=>{if(item!==input)item.checked=false});
              else if(input.checked){const none=[...group.querySelectorAll('input')].find(item=>item.value==='Ничего из перечисленного');if(none)none.checked=false;}
              values[q.id]=[...group.querySelectorAll('input:checked')].map(item=>item.value);
            }else values[q.id]=option;
            if(q.id.startsWith('feeling_'))field.querySelector('.pair-jar').style.setProperty('--fill',(Number(option)*20)+'%');
            if(q.id.startsWith('give_')||q.id.startsWith('receive_'))updateRadars();
          });
          label.append(input,node('span','',option));group.append(label);
        }
        field.append(group);
      }else{
        const input=document.createElement(q.type==='textarea'?'textarea':'input');
        input.name=q.id;
        if(input.tagName==='INPUT')input.type=q.type==='optional'?'text':q.type;
        if(q.min!==undefined)input.min=q.min;
        if(q.max!==undefined)input.max=q.max;
        if(q.type==='number')input.step='1';
        if(q.type==='color')input.value=values[q.id]||'#d89ab9';
        else input.value=values[q.id]||'';
        input.maxLength=q.type==='textarea'?1200:120;
        input.addEventListener('input',()=>{values[q.id]=input.value});
        field.append(input);
        if(q.type==='color'){
          const confirm=node('label','pair-color-confirm');
          const checkbox=document.createElement('input');checkbox.type='checkbox';
          checkbox.checked=Boolean(values.color);
          checkbox.addEventListener('change',()=>{values.color=checkbox.checked?input.value:''});
          input.addEventListener('input',()=>{checkbox.checked=true});
          confirm.append(checkbox,document.createTextNode('Подтверждаю выбранный цвет'));
          field.append(confirm);
        }
      }
      return field;
    }
    function radar(prefix,title,source=values){
      const wrap=node('div','pair-radar');wrap.dataset.radar=prefix;
      wrap.append(node('h4','',title));
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 240 210');svg.setAttribute('aria-hidden','true');
      const labels=['Время','Внимание','Действия','Подарки','Касания'];
      const point=(i,r)=>{const angle=-Math.PI/2+i*2*Math.PI/5;return [120+Math.cos(angle)*r,105+Math.sin(angle)*r]};
      const draw=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n};
      for(let level=1;level<=5;level++)draw('polygon',{points:labels.map((_,i)=>point(i,level*14).join(',')).join(' '),class:'pair-radar-grid'});
      labels.forEach((label,i)=>{const p=point(i,70),t=point(i,94);draw('line',{x1:120,y1:105,x2:p[0],y2:p[1],class:'pair-radar-grid'});const text=draw('text',{x:t[0],y:t[1],class:'pair-radar-label','text-anchor':'middle','dominant-baseline':'middle'});text.textContent=label});
      draw('polygon',{points:labels.map((_,i)=>point(i,(Number(source[prefix+i])||0)*14).join(',')).join(' '),class:'pair-radar-value'});
      wrap.append(svg);return wrap;
    }
    function updateRadars(){
      body.querySelectorAll('.pair-radar').forEach(old=>old.replaceWith(radar(old.dataset.radar,old.querySelector('h4').textContent)));
    }
    function render(){
      progress.textContent='Отметь ответы в каждом разделе';
      body.replaceChildren();
      sections.forEach((section,index)=>{
        const block=node('section','pair-sheet-section pair-sheet-section-'+index);
        block.append(node('h3','',section.title));
        if(section.intro)block.append(node('p','pair-section-intro',section.intro));
        if(index===1){
          const charts=node('div','pair-radars');charts.append(radar('give_','Как я проявляю любовь'),radar('receive_','Как я хочу её получать'));block.append(charts);
        }
        const grid=node('div','pair-question-grid');section.questions.forEach(q=>grid.append(question(q)));block.append(grid);body.append(block);
      });
      next.textContent=mode==='author'?'Скачать ответы':'Завершить анкету';
      error.textContent='';
    }
    function missing(section){
      return section.questions.filter(q=>{
        if(q.type==='optional')return false;
        const value=values[q.id];
        if(Array.isArray(value))return value.length===0;
        if(typeof value!=='string'||!value.trim())return true;
        if(q.type==='number')return !Number.isInteger(Number(value))||Number(value)<q.min||Number(value)>q.max;
        return false;
      });
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const absent=sections.flatMap(missing);
      if(absent.length){
        error.textContent='Заполни обязательные поля анкеты. Осталось: '+absent.length+'.';
        const field=body.querySelector('[data-question="'+absent[0].id+'"]');
        field.scrollIntoView({block:'center',behavior:'smooth'});
        field.querySelector('input,textarea')?.focus({preventScroll:true});
        return;
      }
      const payload={version:1,answers:{...values}};
      if(mode==='author'){
        const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
        const url=URL.createObjectURL(blob), link=document.createElement('a');
        link.href=url;link.download='мои-ответы-анкета.json';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        error.textContent='Ответы скачаны. Прикрепи файл к следующему сообщению.';
      }else showReady(payload);
    });
    function showReady(payload,autoSend=false){
      form.hidden=true;
      const ready=node('div','pair-ready');
      ready.append(node('h3','','Твоя анкета заполнена'),node('p','','Теперь можно посмотреть ваши ответы рядом.'));
      const show=node('button','pair-primary','Посмотреть ответы любимого');
      show.type='button';
      const revise=node('button','pair-secondary','Изменить ответы');revise.type='button';
      const status=node('p','pair-error');status.setAttribute('role','status');
      show.onclick=async()=>{
        show.disabled=true;status.textContent='Сохраняем ответы…';
        if(location.protocol==='file:'){
          status.textContent='Открываем локальный сайт и переносим заполненную анкету…';
          location.href='http://127.0.0.1:8765/#pair-resume='+encodeURIComponent(JSON.stringify(payload));
          return;
        }
        try{
          const endpoint=location.hostname==='kosyrenok.github.io'?'https://nash-malenkiy-god.moonlitleopard9.chatgpt.site/api/pair/submit':'/api/pair/submit';
          const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
          const result=await response.json();
          if(!response.ok || !result.author)throw new Error();
          ready.remove();showComparison(payload.answers,result.author,result.test);
        }catch{
          status.textContent='Не удалось отправить анкету. Проверь подключение к интернету и попробуй ещё раз. Ответы останутся в черновике.';
          show.disabled=false;
        }
      };
      revise.onclick=()=>{ready.remove();form.hidden=false;render();root.scrollIntoView({block:'start'})};
      ready.append(show,revise,status);root.append(ready);
      reveal(ready);
      if(autoSend)show.click();
    }
    function display(q,value){
      if(value==null||value===''||(Array.isArray(value)&&!value.length))return '—';
      if(q.type==='scale')return value+' из 5';
      if(q.type==='rating')return value+' из 5';
      return Array.isArray(value)?value.join(', '):String(value);
    }
    function equal(a,b){return Array.isArray(a)&&Array.isArray(b)?JSON.stringify([...a].sort())===JSON.stringify([...b].sort()):String(a??'').trim().toLocaleLowerCase('ru')===String(b??'').trim().toLocaleLowerCase('ru')}
    function showComparison(mine,author,test){
      const result=node('div','pair-results');
      result.append(node('h3','','Наша общая анкета'),node('p','pair-result-intro','Два взгляда на нас — рядом, на одном листе.'));
      const legend=node('div','pair-comparison-legend');
      for(const [cls,label] of [['pair-legend-mine','Ты'],['pair-legend-author','Любимый']]){const item=node('span','pair-legend-item'),swatch=node('i',cls);swatch.setAttribute('aria-hidden','true');item.append(swatch,document.createTextNode(label));legend.append(item)}
      result.append(legend);
      if(test)result.append(node('p','pair-error','Тестовый режим: анкета в Telegram не отправлена.'));
      for(const section of sections){
        const block=node('section','pair-result-section');
        block.append(node('h4','',section.title));
        if(section.title==='Языки любви'){
          const charts=node('div','pair-result-radars');
          charts.append(radar('give_','Ты · проявляешь любовь',mine),radar('give_','Любимый · проявляет любовь',author),radar('receive_','Ты · хочешь получать любовь',mine),radar('receive_','Любимый · хочет получать любовь',author));
          block.append(charts);
        }
        if(section.title==='Чувства ко второму человеку'){
          const jars=node('div','pair-result-jars');
          section.questions.forEach(q=>{const card=node('div','pair-result-feeling');const pair=node('div','pair-result-jar-pair');
            for(const [who,answers] of [['Ты',mine],['Любимый',author]]){const item=node('div','pair-result-jar-item'),jar=node('div','pair-jar');jar.style.setProperty('--fill',((Number(answers[q.id])||0)*20)+'%');jar.setAttribute('aria-hidden','true');item.append(jar,node('span','',who+' · '+display(q,answers[q.id])));pair.append(item)}
            card.append(node('strong','',q.label),pair);jars.append(card)});
          block.append(jars);
        }
        const table=node('table','pair-result-table'),head=document.createElement('thead'),headRow=document.createElement('tr');
        ['Вопрос','Ты','Любимый'].forEach(label=>{const th=node('th','',label);th.scope='col';headRow.append(th)});head.append(headRow);table.append(head);
        const tableBody=document.createElement('tbody');
        for(const q of section.questions){
          const row=node('tr','pair-result-row');
          const differs=!personalFields.has(q.id)&&!equal(mine[q.id],author[q.id]);
          if(differs)row.classList.add('pair-different');
          const label=node('th','',q.label);label.scope='row';
          if(q.type==='scale')label.append(node('small','pair-result-ends',q.left+' — '+q.right));
          const mineCell=node('td','',display(q,mine[q.id])),authorCell=node('td','',display(q,author[q.id]));
          if(q.type==='color')for(const [cell,value] of [[mineCell,mine[q.id]],[authorCell,author[q.id]]]){if(/^#[0-9a-f]{6}$/i.test(value||'')){const swatch=node('i','pair-result-color');swatch.style.backgroundColor=value;swatch.setAttribute('aria-hidden','true');cell.prepend(swatch)}}
          row.append(label,mineCell,authorCell);tableBody.append(row);
        }
        table.append(tableBody);block.append(table);
        result.append(block);
      }
      const reset=node('button','pair-secondary pair-reset','Заполнить заново');
      reset.type='button';
      reset.onclick=()=>{
        if(!window.confirm('Очистить заполненную анкету и начать заново?'))return;
        try { localStorage.removeItem(storageKey); } catch (_) {}
        Object.keys(values).forEach(key=>delete values[key]);
        result.remove();form.hidden=false;render();root.scrollIntoView({block:'start'});
      };
      result.append(reset);
      root.append(result);reveal(result);
    }
    render();
    if(mode==='guest'){
      let pending=null;
      try { const raw=sessionStorage.getItem('pair-pending-resume-v1');if(raw){pending=JSON.parse(raw);sessionStorage.removeItem('pair-pending-resume-v1')} } catch (_) {}
      if(pending?.version===1 && pending.answers && typeof pending.answers==='object'){
        Object.assign(values,pending.answers);
        try { localStorage.setItem(storageKey,JSON.stringify(values)); } catch (_) {}
        window.unlockScroll?.();render();showReady({version:1,answers:{...values}},true);
      } else if (sections.flatMap(missing).length===0) {
        showReady({version:1,answers:{...values}});
      }
    }
  }
  window.PairSurvey = {mount};
})();

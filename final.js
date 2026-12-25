(() => {
 const root=document.querySelector('#challenge');
 let questions=[],index=0;
 function button(text,action){
   const b=document.createElement('button');
   b.textContent=text;
   b.onclick=action;
   return b;
 }
 function start(){
   questions=[...finalQuestions];
   for(let i=questions.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [questions[i],questions[j]]=[questions[j],questions[i]];
   }
   questions.length=5;
   index=0;
   show();
 }
 function show(){
   const question=questions[index];
   root.innerHTML='<p>Демонстрационные вопросы · '+(index+1)+' из 5</p><h3></h3>';
   root.querySelector('h3').textContent=question.text;
   let answered=false;
   question.options.forEach((option,i)=>root.append(button(option,()=>{
     if(answered)return;
     answered=true;
     if(i!==question.correct){
       index=0;
       root.innerHTML='<p>Неверный ответ. Счёт обнулён.</p>';
       root.append(button('Попробовать снова',start));
     }else if(++index===5){
       root.innerHTML='<h3>5 из 5</h3>';
       if(finalVideo){
         const video=document.createElement('video');
         video.controls=true;
         video.addEventListener('error',()=>{video.replaceWith('Видео пока недоступно')},{once:true});
         video.src=finalVideo;
         root.append(video);
         video.play().catch(()=>video.focus());
       }else root.append('Видео в разработке');
     }else show();
     root.querySelector('button')?.focus({preventScroll:true});
   })));
 }
 root.innerHTML='<p>Ответь правильно на пять вопросов подряд, чтобы открыть видео.</p>';
 const startButton=button('Начать тест',start);
 startButton.classList.add('sonar-ring');
 root.append(startButton);
})();

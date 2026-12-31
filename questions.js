const finalQuestions = Array.from({length:20},(_,id)=>({
 id,
 text:'Сколько будет '+(id+1)+' + 2?',
 options:[id+2,id+3,id+4].map(String),
 correct:1
}));
const finalVideo = './assets/our-story.mp4';
const requireFinalQuiz = false;

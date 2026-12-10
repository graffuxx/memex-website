export const MEX_ART='/game/assets/mex/nebula.png';

// Presentation uses the verified round outcome, not hand or board information.
const comments={
 win:['GG! I was only hovering on the edge of my seat.','A win! I rehearsed that reaction exactly zero times.'],
 loss:['That was experience. At least, that’s what I call it when I lose.','I’m already crossing my ghost fingers for the rematch.'],
 draw:['A draw. Even my eyes agree for once.','Equal scores. My favourite kind of maths.'],
};
const jokes=[
 ['Why was the blockade late?','It got stuck in traffic. Occupational hazard.'],
 ['What does a ghost do after a bad turn?','Goes invisible. I heard that from a friend.'],
 ['I decided to talk less.','I wrote a 48-page report about it.'],
];
const reactions={
 fed:['cheer','Crunchy. Was that a pixel or a comma?'],
 played:['cheer','You caught me! I was being educational.'],
 needs_rest:['sleepy','I need a snack or a nap first.'],
 asleep:['sleepy','I’m not tired. I’m just… zzz.'],
 rested:['smile','Already fully charged!'],
 awake:['smile','I was just in night mode.'],
};
export function mexReaction(name){return reactions[name]??null;}
export function mexRoundComment(outcome,index=0){const lines=comments[outcome];return lines?.[index%lines.length]??'';}
export function mexJoke(index=0){return jokes[index%jokes.length];}
export function mexMoodFace(pet){
 if(!pet)return 'smile';
 if(pet.sleeping||pet.energy<35)return 'sleepy';
 if(pet.satiety<40)return 'hungry';
 if(pet.mood<34)return 'gloom';
 if(pet.mood>=76)return 'delighted';
 return 'smile';
}

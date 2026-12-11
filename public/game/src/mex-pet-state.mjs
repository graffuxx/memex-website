const KEY='duelverse.mex.visible.v1';
export function readMexVisibility(storage){
 try{return storage.getItem(KEY)!=='hidden';}catch{return true;}
}
export function writeMexVisibility(storage,visible){
 try{storage.setItem(KEY,visible?'shown':'hidden');}catch{}
}

const antics=['mischief','curious','angelic','mischief','sarcastic'];
export function mexIdleAntic(index,mood){
 if(mood==='sleepy')return null;
 const n=Number.isSafeInteger(index)&&index>=0?index:0;
 return antics[n%antics.length];
}

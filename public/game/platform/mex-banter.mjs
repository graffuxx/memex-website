// Fixed lines only. Combo commentary sees only the flip count and whose combo it was.
const jokes={
 de:[
  ['Mein Date wollte Dirty Talk.', 'Ich hab „ungespeicherter Deckbau“ geflüstert. Seitdem Funkstille.'],
  ['Warum arbeite ich im Void?', 'In der Hölle gibt’s Anwesenheitspflicht. Hier sieht eh keiner, wenn ich schwänze.'],
  ['Mein Therapeut sagt, ich soll loslassen.', 'Also hab ich ihn aus dem Deck geworfen. Demnächst bespreche ich das mit ihm.'],
  ['Was ist schlimmer als ein Arsch als Boss?', 'Ein Arsch als Boss mit einem Podcast.'],
  ['Mein Ex wollte einen Neuanfang.', 'Hab ihm einen Link zur Registrierung geschickt.'],
 ],
 en:[
  ['My date asked for dirty talk.', 'I whispered “unsaved deck changes.” Never heard back.'],
  ['Why do I work in the Void?', 'Hell checks attendance. Here nobody can see me slack off.'],
  ['My therapist told me to let go.', 'So I cut him from the deck. We’ll talk about it next session.'],
  ['What’s worse than a dick for a boss?', 'A dick for a boss with a podcast.'],
  ['My ex wanted a fresh start.', 'I sent them the sign-up link.'],
 ],
};
const combos={
 de:{
  own:[
   ['Zwei auf einmal. Geizig bist du heute nicht.', 'Zwei mit einem Zug. Ich hätte dafür drei Meetings gebraucht.'],
   ['Drei? Das war keine Kombo. Das war eine Kündigungswelle.', 'Drei auf einen Streich. So diskret wie ein Furz im Aufzug.'],
   ['Okay, Scheiße. Sogar mein Bildschirm hat Gänsehaut.', 'Das war keine Kombo. Das war ein Versicherungsfall.'],
  ],
  rival:[
   ['Zwei weg. Soll ich empört gucken? Ich übe schon.', 'Zwei weg. Ich nenne das eine sehr großzügige Sachspende.'],
   ['Drei weg?! Ich beantrage eine Schweigeminute. Für mein Ego.', 'Drei weg. Soll ich die Beerdigung in deinen Kalender setzen?'],
   ['Verdammt. Sogar mein Schatten sucht gerade Deckung.', 'Autsch. Ich bin ein Geist und selbst mir tut das weh.'],
  ],
 },
 en:{
  own:[
   ['Two at once. Generous of you.', 'Two in one move. I’d need three meetings for that.'],
   ['Three? That’s not a combo. That’s a round of layoffs.', 'Three in one go. Subtle as a fart in an elevator.'],
   ['Well, shit. Even my screen has goosebumps.', 'That wasn’t a combo. That was an insurance claim.'],
  ],
  rival:[
   ['Two gone. Want me to look offended? I’ve been practising.', 'Two gone. Let’s call it a charitable donation.'],
   ['Three gone?! A moment of silence for my ego.', 'Three gone. Want me to put the funeral in your calendar?'],
   ['Damn. Even my shadow is taking cover.', 'Ow. I’m a ghost and even I felt that.'],
  ],
 },
};
const poses={own:['smug','cheer','overload'],rival:['sideeye','shock','rage']};
const locale=lang=>lang==='de'?'de':'en';
const lineIndex=(n,length)=>Number.isSafeInteger(n)&&n>=0?n%length:0;
export function mexJokeLines(index=0,language='en'){
 const lines=jokes[locale(language)];
 return lines[lineIndex(index,lines.length)];
}
export function mexComboBanter(count,own,index=0,language='en'){
 if(!Number.isSafeInteger(count)||count<2||typeof own!=='boolean')return null;
 const direction=own?'own':'rival',tier=Math.min(count-2,2);
 const lines=combos[locale(language)][direction][tier];
 return {expression:poses[direction][tier],text:lines[lineIndex(index,lines.length)]};
}
export function mexPoke(index=0,language='en'){
 const pokes=language==='de'?[
  ['wave','Moin. Hände hab ich zwei. Beine waren DLC.'],
  ['sideeye','Na? Mein Gesicht ist kein Touchscreen.'],
  ['overload','Achtung. Drückst du weiter, installiere ich ein Update.'],
  ['angelic','Ich, unschuldig. Mein Verlauf, gelöscht.'],
 ]:[
  ['wave','Hey. Two hands. The legs were DLC.'],
  ['sideeye','Oi. My face is not a touchscreen.'],
  ['overload','Careful. Keep tapping and I’ll install an update.'],
  ['angelic','Me? Innocent. Browser history? Cleared.'],
 ];
 const [expression,text]=pokes[lineIndex(index,pokes.length)];
 return {expression,text};
}

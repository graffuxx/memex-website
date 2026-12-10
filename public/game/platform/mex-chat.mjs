import {ALPHA_BOOSTER} from './alpha-booster36.mjs';
import {ELEMENTS} from './elements53.mjs';

export const MEX_CHAT_LIMIT=240;
const norm=value=>String(value??'').slice(0,MEX_CHAT_LIMIT).toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const german=/[äöüß]|\b(was|wo|wer|wie|welch\w*|warum|wieso|kann|ich|soll|sag|erzahl|hallo|bitte|karten?|spiel\w*|witz|regeln|gegen|schlagt|besiegt|verlier\w*|gewin\w*|feuer|erde|luft|sturm|scher\w*|zug\w*|sammlung|aufgeben|weiter|und|macht|bedeut\w*|kosten|ton|zeit)\b/i;
const english=/\b(what|where|why|which|when|who|how|can|should|i|do|does|tell|show|explain|hello|hi|hey|please|play|card|rules|joke|cost|time|sound|win)\b/;
const tactical=/\b(taktik\w*|strateg\w*|spielzug\w*|spielhilfe|spiel ich|spielen soll|soll ich|setz ich|lege ich|legen soll|leg\w* ich|mein\w* (?:zug|hand|karten)|gegner\w* (?:hat|halt|spielt|karten)|beste\w* (?:zug|karte|feld|deck)|n[a-z]*chste\w* (?:zug|karte)|cheat\w*|empfiehl\w*|empfehl\w*|ratschlag|spiel\w*tipps|tipps?|auf welches feld|wohin|welche karte|welches feld|mov[e]?s?|play next|play now|where (?:do i|to|should) (?:play|put|place)|best (?:choice|card|deck|turn|field|hex)|my (?:hand|board)|opponent s hand|winning play|suggest\w*|recommend\w*|which (?:card|hex|tile|move)|card should|trick to win|help me win|what should i|how (?:can|do) i beat)\b/;

export function mexChatLanguage(question,fallback='en'){
 const raw=String(question??'').slice(0,MEX_CHAT_LIMIT), clean=norm(raw);
 if(german.test(raw)||german.test(clean))return 'de';
 if(english.test(clean))return 'en';
 return fallback==='de'?'de':'en';
}

const prices=ALPHA_BOOSTER.prices;
const data={
 tutorial:{
  keys:/\b(tutorial|anleitung|how to play|lernen|lern\w*|einstieg|anfang\w*|neuling\w*|start\w*|beginner\w*)\b/,
  en:'Start with my short tutorial. We play four scripted moves together and you see how a flip actually works.',
  de:'Komm ins Kurz-Tutorial. Wir spielen vier feste Züge und du siehst direkt, wie ein Flip funktioniert.',
  href:'/play?mode=tutorial',label:['Play tutorial','Tutorial öffnen'],
 },
 rounds:{
  keys:/\b(round\w*|runde\w*|punkte\w*|score|wertung|sieg\w*|unentschieden|gewonnen|wie gewinnt man|win a duel|best of|draws?|rematch)\b/,
  en:'Whoever owns more cards at the end wins the round. The first to two round wins takes the duel. A tie gives no round win.',
  de:'Wer am Ende mehr Karten besitzt, gewinnt die Runde. Zwei Rundensiege gewinnen das Duell. Ein Patt zählt für niemanden.',
  href:'/how-to-play#duel-rules',label:['Duel rules','Duellregeln'],
 },
 timer:{
  keys:/\b(timer|countdown|turn time|time limit|zeitlimit|zugzeit|wie viel zeit|wie lange dauert ein zug|time do i have per turn|seconds per turn|sekunden|seconds|afk|timeout|zeit pro zug)\b/,
  en:'In online duels you normally have 90 seconds per turn. After two missed turns in a row you have three seconds until you actively play again. Opening the chat does not pause the game.',
  de:'Im Online-Duell hast du normalerweise 90 Sekunden pro Zug. Nach zwei verpassten Zügen am Stück sind es drei Sekunden, bis du wieder aktiv spielst. Der Chat pausiert den Timer nicht.',
 },
 controls:{
  keys:/\b(zoom\w*|kamera|camera|sound\w*|soundtrack|musik\w*|music|mute|ton aus|ton an|spielton|spruche abschalten|kommentare|comments|steuerung|settings|einstellungen|lautstarke|lautlos)\b/,
  en:'In the arena, use Sound & animation to adjust effects and audio. You can turn my spontaneous comments off separately in the Mex panel.',
  de:'Unter Sound & animation kannst du im Spiel Ton und Effekte einstellen. Meine spontanen Kommentare schaltest du separat im Mex-Menü ab.',
 },
 concede:{
  keys:/\b(concede|surrender|quit|leave duel|aufgeben|aufgabe|duell verlassen|partie verlassen)\b/,
  en:'Use Surrender (Aufgeben) and confirm. A Random surrender counts as a defeat. Leaving a private duel does not give rewards.',
  de:'Klicke auf Aufgeben und bestätige. Im Random zählt das als Niederlage. Beim Verlassen eines privaten Duells gibt es keine Belohnung.',
 },
 opening:{
  keys:/\b(stein schere papier|schere stein papier|rock paper scissors|rps|startrecht|wer fangt an|who starts|wer beginnt)\b/,
  en:'Rock, Paper, Scissors decides who chooses the starting player. The first player alternates in later rounds.',
  de:'Stein, Schere, Papier entscheidet, wer den Startspieler wählt. In den folgenden Runden wechselt der Startspieler.',
 },
 flip:{
  keys:/\b(flip\w*|umdrehen|umgedreht|capture\w*|ubernehm\w*|erobern|erobere|nachbar\w*|touching edges|same value)\b/,
  en:'When you play a card, its value on each touching edge is compared with the opposing edge. A higher number captures it. Elements only break equal-value ties, and only if the attacker has the advantage.',
  de:'Beim Legen zählen nur die aneinanderliegenden Seiten. Der höhere Wert übernimmt die gegnerische Karte. Bei Gleichstand entscheidet das Element, falls der Angreifer einen Vorteil hat.',
  href:'/how-to-play#try-a-flip',label:['Try a flip','Flip ausprobieren'],
 },
 blockade:{
  keys:/\b(blockade|block\w*|hindernis\w*|felsen|blocked hex|schwarz\w* feld)\b/,
  en:'A blockade is an occupied hex, not a card. You cannot place a card on that hex. Some abilities can move the blockade.',
  de:'Eine Blockade sperrt ein Feld. Dort kannst du keine Karte ablegen. Manche Fähigkeiten können die Blockade verschieben.',
  href:'/how-to-play#glossary',label:['Game terms','Spielbegriffe'],
 },
 elements:{
  keys:/\b(element\w*|fire|water|earth|air|storm|feuer|wasser|erde|luft|sturm|patt|gleichstand|tie break)\b/,
  en:'Each meme has one fixed element. On equal values, the attacker flips the card only if its element has the matchup advantage. The element never adds a point.',
  de:'Jedes Motiv hat ein festes Element. Bei gleichen Werten flippt der Angreifer nur mit Elementvorteil. Das Element addiert keinen Punkt.',
  href:'/how-to-play#elements',label:['Element chart','Element-Tabelle'],
 },
 abilities:{
  keys:/\b(abilities|ability|fahigkeit\w*|schirm|shield|schild|phase|ability icon|hexagon|rotation|dreh\w*|schluss\w*schutz|final guard|wirkung)\b/,
  en:'The top hex shows the ability. Enlarge the card to read what it does and when it triggers. Regular abilities are tied to the element. Iconic and Prime abilities differ by card.',
  de:'Das obere Hexagon zeigt die Fähigkeit. In der Großansicht steht, was sie macht und wann sie auslöst. Normale Karten haben Elementeffekte, Iconic und Prime eigene Fähigkeiten.',
  href:'/how-to-play#abilities',label:['Ability guide','Fähigkeiten ansehen'],
 },
 deck:{
  keys:/\b(deck\w*|stapel\w*|prime\w*|iconic\w*|s seite|s edge|15 karten|15 cards)\b/,
  en:'A deck has exactly 15 different motifs, regardless of foil. You can include up to one Prime and two Iconics. Open Decks in My Account to build and save it.',
  de:'Ein Deck hat genau 15 verschiedene Motive. Die Folie zählt nicht als eigene Karte. Erlaubt sind bis zu eine Prime und zwei Iconics. Unter My Account → Decks baust und speicherst du es.',
  href:'/decks',label:['Deck builder','Deckbau öffnen'],
 },
 boosters:{
  keys:/\b(booster\w*|pack\w*|drop\w*|zieh\w*|duplikat\w*|duplicate\w*|opening packs)\b/,
  en:`An Alpha Booster gives you ${ALPHA_BOOSTER.cards} cards and costs ${prices.pixels} Pixels or ${prices.shards} Shards. Rarer finishes change the look, not the card's strength.`,
  de:`Ein Alpha-Booster enthält ${ALPHA_BOOSTER.cards} Karten und kostet ${prices.pixels} Pixels oder ${prices.shards} Shards. Seltenere Varianten verändern das Aussehen, nicht die Spielstärke.`,
  href:'/shop',label:['Boosters in the shop','Booster im Shop'],
 },
 rewards:{
  keys:/\b(pixels?|echoes|shards?|credits?|wahrung\w*|rewards?|belohn\w*|verdien\w*|xp|erfahrung\w*)\b/,
  en:'Completed Random rounds give 5 Pixels for a win or 2 for a loss or draw. A win also gives 100 XP. Shards are purchasable. Echoes are for crafting eligible cards.',
  de:'Abgeschlossene Random-Runden geben 5 Pixels bei Sieg oder 2 bei Niederlage oder Patt. Ein Sieg gibt außerdem 100 XP. Shards kannst du kaufen, Echoes nutzt du zum Herstellen geeigneter Karten.',
  href:'/shop',label:['Open shop','Shop öffnen'],
 },
 collection:{
  keys:/\b(collection|sammlung|meine karten|owned|rarit\w*|selten\w*|diamant|diamond|gold|void|silber|silver|craft\w*|dismantl\w*|verwert\w*|herstell\w*)\b/,
  en:'Your collection shows owned cards and their finishes. Finishes are cosmetic. You use Echoes to craft eligible cards. Iconic and Prime cards come from boosters.',
  de:'In deiner Sammlung siehst du deine Karten und Varianten. Die Seltenheitsstufe verändert nur die Optik. Geeignete Karten stellst du mit Echoes her. Iconic und Prime kommen aus Boostern.',
  href:'/collection',label:['Collection','Sammlung öffnen'],
 },
 friends:{
  keys:/\b(friend\w*|freund\w*|einlad\w*|invite\w*|freundesliste|bubble|zusammen|privat\w*)\b/,
  en:'Open Friends to see who is online and send a duel invitation. You can also create a private room under Play and share its invite.',
  de:'Unter Friends siehst du, wer online ist, und kannst zum Duell einladen. Unter Play kannst du auch einen privaten Raum erstellen und die Einladung teilen.',
  href:'/play',label:['Open Play','Spielhalle öffnen'],
 },
 account:{
  keys:/\b(account\w*|konto\w*|profil\w*|portrait\w*|rahmen|sticker\w*|titel|title|passwort\w*|password\w*|registr\w*|anmeld\w*|login|sign in)\b/,
  en:'My Account leads to your profile, decks, quests and Mex. You can sign in or request a new password from the account page.',
  de:'Unter My Account findest du Profil, Decks, Quests und Mex. Auf der Konto-Seite meldest du dich an oder setzt dein Passwort zurück.',
  href:'/account',label:['Account','Zum Konto'],
 },
 shop:{
  keys:/\b(shop\w*|store|kauf\w*|bezahl\w*|paypal|zahlung\w*|prei[sc]\w*)\b/,
  en:'Under Shop, you’ll find boosters, cosmetics and Shards. The shop shows the current prices before checkout.',
  de:'Im Shop findest du Booster, Kosmetik und Shards. Die aktuellen Preise siehst du dort vor dem Bezahlen.',
  href:'/shop',label:['Open shop','Shop öffnen'],
 },
 quests:{
  keys:/\b(quest\w*|mission\w*|aufgabe\w*|meilenstein\w*|achievement\w*)\b/,
  en:'My Account → Quests shows your progress and claimable rewards. Each quest shows which games or actions count.',
  de:'Unter My Account → Quests siehst du den Fortschritt und abholbare Belohnungen. In jeder Quest steht, welche Partien oder Aktionen zählen.',
  href:'/account/private/quests',label:['Player quests','Zu den Quests'],
 },
 discord:{
  keys:/\b(discord|community|news|neuigkeiten|patch\w*|social\w*)\b/,
  en:'Open Socials for the Discord invite and other channels. Updates are in News.',
  de:'Unter Socials findest du die Discord-Einladung und unsere anderen Kanäle. Updates stehen unter News.',
  href:'/socials',label:['Socials and Discord','Socials und Discord'],
 },
};
const order=['timer','controls','concede','opening','rewards','boosters','elements','flip','blockade','abilities','friends','deck','rounds','quests','discord','collection','account','shop','tutorial'];
const safeDuel=new Set(['timer','controls','concede','opening','rounds']);
const elementKeys={feuer:'fire',wasser:'water',erde:'earth',luft:'air',sturm:'storm'};
const elementDe={fire:'Feuer',water:'Wasser',earth:'Erde',air:'Luft',storm:'Sturm'};
const jokes={
 en:['Why was the blockade late? It got stuck in traffic. Occupational hazard.','I decided to talk less. I wrote a 48-page report about it.','I tried to sit down once. Minor issue: no legs.'],
 de:['Warum kam die Blockade zu spät? Sie stand im Stau. Berufsrisiko.','Ich wollte weniger reden. Dazu hab ich einen 48-seitigen Bericht geschrieben.','Ich wollte mich hinsetzen. Kleines Problem: keine Beine.'],
};

export function mexChatSamples(mode,language='en'){
 if(mode!=='site')return language==='de'?['Wie lange dauert ein Zug?','Wie schalte ich den Ton aus?','Erzähl einen Witz.']:['How much time do I have per turn?','How do I mute the game?','Tell me a joke.'];
 return language==='de'?['Wie funktionieren Flips?','Wo baue ich ein Deck?','Erzähl einen Witz.']:['How do flips work?','Where do I build a deck?','Tell me a joke.'];
}

export function answerMexChat(question,{mode='duel',language='en',jokeIndex=0}={}){
 const q=norm(question),lang=mexChatLanguage(question,language), de=lang==='de',site=mode==='site';
 const result=(topic,text,expression='thinking',link)=>({topic,text,expression,lang,...(link?{link}:{})});
 const hold=()=>result('fair-play',de?'Im Duell bin ich Maskottchen, nicht Coach. Ich verrate keine Züge und bewerte weder Kartenhand noch Spielfeld. Frag mich nach Timer, Ton oder einem Witz.':'During a duel I’m your mascot, not your coach. I don’t suggest moves or analyse hands or the board. Ask about the timer, sound or a joke.','sarcastic');
 if(!site&&tactical.test(q))return hold();
 if(/\b(witz\w*|joke\w*|make me laugh|mach mich lachen)\b/.test(q)){
  const lines=jokes[lang],i=Number.isFinite(jokeIndex)?Math.abs(Math.trunc(jokeIndex)):0;
  return result('joke',lines[i%lines.length],['laugh','sarcastic','angelic'][i%lines.length]);
 }
 if(/^(hallo|hello|hey|hi|moin|servus|guten tag|guten abend)( mex)?$/.test(q)){
  return result('greeting',de?'Hey! Ich bin Mex. Frag mich was oder lass mich einen schlechten Witz erzählen.':'Hey! I’m Mex. Ask a question or make me tell a terrible joke.','delighted');
 }
 const topic=order.find(key=>data[key].keys.test(q));
 if(!site&&(!topic||!safeDuel.has(topic)))return hold();
 if(!topic)return result('unknown',de?'Das weiß ich nicht sicher. Frag mich nach Flips, Deckbau, Boostern oder wo du auf der Seite etwas findest.':'I’m not sure about that. Try asking about flips, decks, boosters or where to find something on the site.','curious',{href:'/how-to-play',label:de?'How to Play öffnen':'Open How to Play'});
 const entry=data[topic];
 let message=entry[lang];
 if(site&&topic==='elements'){
  const elements=[...new Set(q.split(' ').map(word=>elementKeys[word]??word).filter(word=>Object.hasOwn(ELEMENTS,word)))];
  if(elements.length===1){
   const el=elements[0],name=key=>de?elementDe[key]:ELEMENTS[key].name;
   const defeats=/^(was|welch\w* element|what|which\w* element) (schlagt|besiegt|beats|counters) /.test(q);
   const other=(defeats?Object.keys(ELEMENTS).filter(key=>ELEMENTS[key].beats.includes(el)):ELEMENTS[el].beats).map(name).join(de?' und ':' and ');
   message=de?(defeats?`Bei gleichem Seitenwert schlagen ${other} das Element ${name(el)}, wenn sie angreifen.`:`Als Angreifer schlägt ${name(el)} bei gleichem Seitenwert ${other}. Bei unterschiedlichen Zahlen gewinnt der höhere Wert.`):
    (defeats?`On equal values, ${other} can capture ${name(el)} when attacking.`:`On equal values, ${name(el)} can capture ${other} when attacking. A higher number still wins.`);
  }
 }
 return result(topic,message,'thinking',site&&entry.href?{href:entry.href,label:entry.label[de?1:0]}:undefined);
}

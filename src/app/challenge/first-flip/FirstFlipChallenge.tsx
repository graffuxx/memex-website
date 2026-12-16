'use client';

import {useEffect, useRef, useState, type CSSProperties} from 'react';
import GameCardFace from '@/components/portal/GameCardFace';
import {DEFINITIONS, getVariant, RARITIES} from '../../../../public/game/platform/catalog.mjs';
import {CELLS, scores} from '../../../../public/game/src/rules.mjs';
import {
  FIRST_FLIP_CHOICES, playFirstFlipChoice, startFirstFlipChallenge,
} from '../../../../public/game/platform/first-flip-challenge.mjs';
import {
  openFirstFlip, prepareFirstFlipDuel, recordFirstFlipMove,
} from '../../../../public/game/platform/first-flip-telemetry.mjs';
import {prepareFirstFlipSignup} from '@/lib/firstFlipSignup';
import styles from './first-flip.module.css';

function ChallengeCard({variantId}: {variantId: string}) {
  const variant = getVariant(variantId);
  const card = DEFINITIONS.find(entry => entry.id === variant?.definitionId);
  const rarity = RARITIES.find(entry => entry.id === variant?.rarity);
  if (!variant || !card || !rarity) return null;
  return <GameCardFace card={card} variant={variant} color={rarity.color} compact />;
}

export default function FirstFlipChallenge({bonusEnabled}: {bonusEnabled: boolean}) {
  const [opening] = useState(startFirstFlipChallenge);
  const [result, setResult] = useState<ReturnType<typeof playFirstFlipChoice> | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const bonusSession = useRef<string | null>(null);
  const [signupState, setSignupState] = useState<'idle' | 'loading' | 'failed'>('idle');

  useEffect(openFirstFlip, []);
  useEffect(() => {
    if (result) resultHeading.current?.focus();
    else if (returnFocus.current) {
      choiceRef.current?.focus();
      returnFocus.current = false;
    }
  }, [result]);

  const game = result?.game ?? opening;
  const [you, mex] = result?.score ?? scores(opening);
  const comparison = result?.plan.comparisons[0];
  const pending = opening.players[0].hand[0];

  function place(cell: string) {
    if (result) return;
    setResult(playFirstFlipChoice(cell));
    recordFirstFlipMove();
  }

  async function openBonusSignup() {
    if (!result || signupState === 'loading') return;
    setSignupState('loading');
    try {
      bonusSession.current ??= crypto.randomUUID();
      if (!await prepareFirstFlipSignup(result.plan.cell, bonusSession.current)) {
        throw new Error('Bonus temporarily unavailable');
      }
      window.location.assign('/account/register?challenge=first-flip');
    } catch {
      setSignupState('failed');
    }
  }

  return <section className={styles.challenge} aria-label="MemeX First Flip Challenge">
    <div className={styles.layout}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>MemeX Duelverse · First Flip</p>
        <h1><span>Down 5–6.</span><span>One card.</span></h1>
        <p>Can you take the lead? Place Triggered on A or B. Only edges that touch compete.</p>
      </header>

      <div className={styles.playCard}>
        <span className={styles.cardLabel}>Your card</span>
        <div className={styles.handCard}>
          <ChallengeCard variantId={pending.variantId} />
        </div>
      </div>

      <div className={styles.table}>
        <div className={styles.score} aria-label={`Score: You ${you}, Mex ${mex}`}>
          <b className={styles.you}>● You <span>{you}</span></b>
          <b className={styles.mex}>◆ Mex <span>{mex}</span></b>
        </div>
        <div className={styles.board} role="group" aria-label="Challenge board">
          {CELLS.map(({id, q, r}) => {
            const card = game.board[id];
            const choice = FIRST_FLIP_CHOICES.find(entry => entry.cell === id);
            const position = {
              left: `${50 + (q + r / 2) * 18.5}%`,
              top: `${50 + r * 18}%`,
            } as CSSProperties;
            return <div key={id} className={styles.tile} style={position}
              data-owner={card?.controller} data-choice={Boolean(choice && !result)}
              data-flipped={result?.plan.flips.includes(id)}>
              {card && <>
                <ChallengeCard variantId={card.variantId} />
                <span className={styles.owner} aria-label={card.controller === 0 ? 'Your card' : 'Mex’s card'}>
                  {card.controller === 0 ? '●' : '◆'}
                </span>
              </>}
              {id === game.block && <span className={styles.block} aria-label="Blockade">◆</span>}
              {choice && !result && <button type="button" ref={choice.marker === 'A' ? choiceRef : undefined}
                onClick={() => place(id)} aria-label={`Place at ${choice.marker}, next to ${choice.neighbor}`}>
                {choice.marker}
              </button>}
            </div>;
          })}
        </div>
      </div>

      {result && comparison && <div className={styles.result}>
        <h2 tabIndex={-1} ref={resultHeading}>{comparison.flip ? 'You take the lead.' : 'You tie the board.'}</h2>
        <p>{comparison.flip
          ? `${comparison.attack.total} beats ${comparison.defend.total}. ${comparison.name} changes sides.`
          : `${comparison.attack.total} ties ${comparison.defend.total}. ${comparison.name} stays with Mex.`}</p>
        {bonusEnabled && <div className={styles.bonus}>
          <strong>3 free Alpha Boosters</strong>
          <p>Extra packs for new players after email confirmation.</p>
          <button type="button" className={styles.primary} onClick={openBonusSignup}
            disabled={signupState === 'loading'}>
            {signupState === 'loading' ? 'Preparing your bonus…' : 'Register for 3 free boosters'}
          </button>
          {signupState === 'failed' && <p role="status">The bonus is temporarily unavailable. Try again in a moment.</p>}
        </div>}
        <div className={styles.actions}>
          <a className={styles.primary} href="/play?mode=ai-duel" onClick={prepareFirstFlipDuel}>Play a free AI duel</a>
          <button type="button" className={styles.secondary} onClick={() => {
            returnFocus.current = true;
            setResult(null);
          }}>Try the other move</button>
        </div>
      </div>}
    </div>
  </section>;
}

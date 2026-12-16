import {mexTutorialScore, startMexTutorial} from './mex-tutorial.mjs';
import {placeEffect, previewEffect} from '../src/table-demo-rules.mjs';

export const FIRST_FLIP_CHOICES = [
  {cell: '1,-2', marker: 'A', neighbor: 'Pool Noodle'},
  {cell: '1,0', marker: 'B', neighbor: 'Duck Float'},
];

export function startFirstFlipChallenge() {
  const opening = startMexTutorial();
  opening.players[0].hand = opening.players[0].hand.slice(0, 1);
  return opening;
}

export function playFirstFlipChoice(cell) {
  const choice = FIRST_FLIP_CHOICES.find(entry => entry.cell === cell);
  if (!choice) throw new RangeError('Choose A or B.');

  const opening = startFirstFlipChallenge();
  const action = {uid: opening.players[0].hand[0].uid, cell, rotation: 0};
  const plan = previewEffect(opening, action);
  const game = placeEffect(opening, action);
  return {game, plan, score: mexTutorialScore(game)};
}

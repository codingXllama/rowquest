/**
 * What the coach says. Original words. The coach praises steadiness, showing up and resting well.
 * It never asks for more speed, more power or one more minute, and never mentions weight or calories.
 */
export const TALKS: string[][] = [
  ['You showed up today.', 'That was the hardest stroke, and it is already behind you.', 'Nobody handed you this time. You made it.', 'So settle in, breathe, and let the boat run.'],
  ['A river does not cut through stone because it is strong.', 'It cuts through because it keeps going.', 'You do not need a perfect stroke.', 'You need the next one, and then the next.', 'Small, steady, yours.'],
  ['Think of who you were when you first sat down on this seat.', 'You knew less. You trusted yourself less.', 'And you began anyway.', 'That same person is still rowing. Be proud of them.'],
  ['Some days the water is smooth. Some days it is not.', 'You do not choose the water.', 'You choose how you hold the oar.', 'Calm hands. Long back. Easy breath.', 'This is yours to steer.'],
  ['Nobody sees most of the work that changes a life.', 'It happens early, or late, or in an ordinary room.', 'It happens in moments like this one.', 'Quiet work still counts. Keep it honest and keep it yours.'],
  ['When your mind says this is a long way, do not argue with it.', 'Just give it something smaller.', 'One breath. One stroke.', 'Then look up and see how far the shore has moved.'],
  ['Strength is not only pushing.', 'Half of every stroke is the return.', 'You let go, you gather yourself, and you come back ready.', 'Rest is not the opposite of the work. It is part of it.'],
  ['You are allowed to be a beginner.', 'You are allowed to be tired.', 'You are allowed to go slowly.', 'What matters is that you came back to the water, and here you are.'],
  ['One day someone will ask how you did it.', 'You will want to tell them about a great day.', 'But the truth will be days like this.', 'An ordinary day, and you rowed.'],
]

export const CALM_TALKS: string[][] = [
  ['There is nothing to win here.', 'Let your shoulders drop.', 'Let the water carry some of the weight.'],
  ['Breathe out slowly.', 'Notice the sound of the water.', 'You have done enough today. This part is a gift.'],
  ['Easy hands. Easy breath.', 'If you want to stop, stop.', 'The river will be here tomorrow.'],
]

export const CUES = {
  start: ['Here we go. Easy start.', 'Good to see you on the water.', 'Settle in. Find your breath first.'],
  checkpoint: ['Checkpoint. Look how far you have come.', 'Checkpoint. That was steady work.', 'Another checkpoint behind you. Well done.'],
  flow: ['You are in flow now. Stay relaxed.', 'That is the rhythm. It looks easy because you made it easy.', 'Lovely. The boat is running with you.'],
  even: ['Beautifully even strokes.', 'That was smooth. You could hear it.', 'Steady hands. Well done.'],
  nearly: ['The finish is close. Nothing to prove, just enjoy it.', 'Last stretch. Keep it long and easy.'],
  back: ['Welcome back. Take your time.', 'Good. Pick it up gently.'],
  finish: ['You made it. Let the boat glide, and breathe.', 'That is the finish. You did that.', 'Well rowed. Rest now. You earned it.'],
} as const
export type CueKind = keyof typeof CUES

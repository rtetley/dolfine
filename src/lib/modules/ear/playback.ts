import { now, playNotes } from '#lib/audio/engine.ts';
import type { AnswerSound } from './answerSound';

const GAP = 0.6;
/** Time given to the reference A before the drone starts, so the two are heard apart. */
const REFERENCE_LEAD = 1.8;

/** Schedules a sound from `start` (audio time) and returns how long it lasts, in seconds. */
function schedule(sound: AnswerSound, start: number): number {
	switch (sound.kind) {
		case 'interval': {
			if (sound.harmonic) {
				playNotes(sound.notes, 1.6, start);
				return 1.6;
			}
			sound.notes.forEach((note, i) => playNotes([note], 1.1, start + i * 0.8));
			return 1.9;
		}
		case 'chord':
			playNotes([sound.root], 0.9, start);
			playNotes(sound.midis, 2, start + 1.1);
			return 3.1;
		case 'scale': {
			const lead = sound.reference === undefined ? 0 : REFERENCE_LEAD;
			if (sound.reference !== undefined) playNotes([sound.reference], 1.2, start);
			const from = start + lead;
			const length = (sound.scale.length + 2) * 0.45;
			playNotes([sound.root - 12], length, from);
			sound.scale.forEach((note, i) => playNotes([note], 0.6, from + 0.9 + i * 0.42));
			return lead + 0.9 + sound.scale.length * 0.42 + 0.6;
		}
	}
}

/**
 * Schedules the sounds one after another, with a short gap between them, once audio is running
 * (play them through a clip player). Returns how long they last, in seconds.
 */
export function scheduleSounds(...sounds: (AnswerSound | null)[]): number {
	const start = now() + 0.05;
	let at = start;
	for (const sound of sounds) {
		if (sound) at += schedule(sound, at) + GAP;
	}
	return at - start;
}

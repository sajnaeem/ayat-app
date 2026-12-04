/**
 * Parked for launch (Saj, 4 Dec 2026: "if there are things that need permission, e.g. radio, it needs to be removed as
 * it is a blocker. Can park it for the future").
 * Nothing here is deleted: each feature's code stays in place and comes back by changing its line to false.
 *
 * live          Live TV and Quran radio. The radio streams are mp3quran.net's and need their written permission;
 *               the TV depends on a YouTube stream that goes off air, which Apple's reviewer would see as broken.
 * reciterClips  Recordings of the prayer words and the duas for the deceased (Hamad Al-Durayhim, website/salah/*.mp3).
 *               The reciter's own permission was never confirmed. Without them the prayer guide still recites
 *               al-Fatihah and the surah (Quran Foundation's licensed audio) and the gathering shows the Arabic.
 * nearby        Mosques near you: needs Saj's Geoapify key; without it the screen only says it isn't switched on.
 * voice         The English voice in A gathering of dua: needs Saj's ElevenLabs key on a plan that allows commercial use.
 */
export const PARKED = {
  live: true,
  reciterClips: true,
  nearby: true,
  voice: true,
};

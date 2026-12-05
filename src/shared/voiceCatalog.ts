export interface VoiceLineEntry {
  readonly id: string;
  readonly text: string;
}

/**
 * Legacy audio sprite clip IDs skipped at runtime because the pre-rendered
 * Deepgram tracks reference the old platform host.
 */
export const SKIPPED_LEGACY_VOICE_IDS: ReadonlySet<string> = new Set([
  "kai:explain_feature_ranked:1",
  "vex:hype_rank1:2",
  "vex:welcome_first_visit:1",
  "vex:cup_ceremony_winner:1",
  "vex:explain_feature_ranked:1",
  "rex:explain_feature_ranked:1",
  "jade:hype_rank1:3",
  "jade:explain_feature_ranked:1",
  "koa:explain_feature_ranked:1",
  "sunny:explain_feature_ranked:1"
]);

export function isSkippedLegacyVoiceId(id: string | null | undefined): boolean {
  return Boolean(id && SKIPPED_LEGACY_VOICE_IDS.has(id));
}

/**
 * Centralized script catalog (id + text) matching public/audio/voice/manifest.json.
 * Organized in one place so lines can be regenerated with ElevenLabs cleanly.
 */
export const VOICE_LINES: readonly VoiceLineEntry[] = [
  {
    "id": "kai:taunt_start:1",
    "text": "Chat, lock in! Let's see what those fingers can really do!"
  },
  {
    "id": "kai:taunt_start:2",
    "text": "Keyboard warmed up? Good — let's put on a clinic!"
  },
  {
    "id": "kai:taunt_start:3",
    "text": "Lights, camera, twenty-six letters — let's fry this board!"
  },
  {
    "id": "kai:taunt_start:4",
    "text": "All eyes on you right now. Show 'em how it's done!"
  },
  {
    "id": "kai:hype_win:1",
    "text": "Okay okay okay, who taught you to type like THAT?!"
  },
  {
    "id": "kai:hype_win:2",
    "text": "Bro typed the alphabet like it owed him money!"
  },
  {
    "id": "kai:hype_win:3",
    "text": "LET'S GOOO! Chat, clip that right now, absolute cinema!"
  },
  {
    "id": "kai:hype_win:4",
    "text": "Clean sweep! They didn't even get out of the lobby!"
  },
  {
    "id": "kai:hype_win:5",
    "text": "Wait, are your fingers even legal?! That was unreal!"
  },
  {
    "id": "kai:hype_win:6",
    "text": "Boom! Packaged, shipped, and delivered a massive W!"
  },
  {
    "id": "kai:hype_win:7",
    "text": "Somebody check that keyboard, it is literally smoking!"
  },
  {
    "id": "kai:hype_win:8",
    "text": "Pure typing diff! Next challenger step up!"
  },
  {
    "id": "kai:roast_lost_player:1",
    "text": "Oof! Chat, spam F in the chat, you just got cooked!"
  },
  {
    "id": "kai:roast_lost_player:2",
    "text": "Bro, they finished the alphabet while you were still looking for M!"
  },
  {
    "id": "kai:roast_lost_player:3",
    "text": "Wait, did you unplug your keyboard mid-race?! What was that?!"
  },
  {
    "id": "kai:roast_lost_player:4",
    "text": "Nooo! They hit you with the cleanest alphabet diff of the week!"
  },
  {
    "id": "kai:roast_lost_player:5",
    "text": "Respectfully, bro... your keyboard is filing for a transfer!"
  },
  {
    "id": "kai:roast_lost_player:6",
    "text": "They typed A to Z and you typed a cry for help!"
  },
  {
    "id": "kai:roast_lost_player:7",
    "text": "Yikes! Run that back right now, we cannot end on that clip!"
  },
  {
    "id": "kai:roast_lost_player:8",
    "text": "Okay, pause — pretend nobody saw that and hit rematch!"
  },
  {
    "id": "kai:roast_lost_bot:1",
    "text": "Nooo way bro. You lost... to a BOT?!"
  },
  {
    "id": "kai:roast_lost_bot:2",
    "text": "Chat, no way! A literal toaster with Wi-Fi just smoked you!"
  },
  {
    "id": "kai:roast_lost_bot:3",
    "text": "Bro got out-typed by forty lines of JavaScript! I'm crying!"
  },
  {
    "id": "kai:roast_lost_bot:4",
    "text": "Wait — the bot wasn't even plugged in and it still took your lunch money!"
  },
  {
    "id": "kai:roast_lost_bot:5",
    "text": "Humanity put you in the starting lineup and you lost to a bot?!"
  },
  {
    "id": "kai:roast_lost_bot:6",
    "text": "Beep boop! That's bot language for 'hit the practice range, bro!'"
  },
  {
    "id": "kai:roast_lost_bot:7",
    "text": "Nah, delete the VOD! We are NOT letting the bots clip you like that!"
  },
  {
    "id": "kai:roast_lost_bot:8",
    "text": "The bot is literally putting this win on its resume right now!"
  },
  {
    "id": "kai:roast_close_loss:1",
    "text": "NOOO! Off by a blink?! Chat, my heart cannot take that!"
  },
  {
    "id": "kai:roast_close_loss:2",
    "text": "Wait, THAT close?! One tiny stumble cost the whole bag!"
  },
  {
    "id": "kai:roast_close_loss:3",
    "text": "Bro was literally half a breath from the W! Run it back immediately!"
  },
  {
    "id": "kai:roast_close_loss:4",
    "text": "Ooh, that stings! You had 'em on the ropes till the very last letter!"
  },
  {
    "id": "kai:roast_close_loss:5",
    "text": "So close I already started celebrating! Next one is yours, guaranteed!"
  },
  {
    "id": "kai:roast_close_loss:6",
    "text": "A fraction of a second?! Nah, that's highway robbery, rematch!"
  },
  {
    "id": "kai:roast_close_loss:7",
    "text": "You practically touched the finish line first! Brutal photo finish!"
  },
  {
    "id": "kai:roast_close_loss:8",
    "text": "Pain! Pure unfiltered pain! One clean keystroke and you win that!"
  },
  {
    "id": "kai:roast_solo_fail:1",
    "text": "Bro couldn't even beat the clock, and the clock doesn't have hands!"
  },
  {
    "id": "kai:roast_solo_fail:2",
    "text": "Time's up! Were you typing the alphabet or writing a novel?!"
  },
  {
    "id": "kai:roast_solo_fail:3",
    "text": "DNF?! Chat, somebody get this player a map of the keyboard!"
  },
  {
    "id": "kai:roast_solo_fail:4",
    "text": "The timer won by knockout! Shake it off and run it back!"
  },
  {
    "id": "kai:roast_solo_fail:5",
    "text": "Wait, you ran out of time?! Even a flip phone finishes faster than that!"
  },
  {
    "id": "kai:roast_solo_fail:6",
    "text": "Oof, stalled out before Z! Stretch those thumbs and try again!"
  },
  {
    "id": "kai:roast_solo_fail:7",
    "text": "That wasn't a speedrun, bro, that was a scenic nature walk!"
  },
  {
    "id": "kai:roast_solo_fail:8",
    "text": "Clock hit zero! Deep breath, lock in, you got it next run!"
  },
  {
    "id": "kai:roast_sudden_death:1",
    "text": "BZZT! One wrong key and boom — instant deletion!"
  },
  {
    "id": "kai:roast_sudden_death:2",
    "text": "NOOO! Sudden Death claims another victim! Rest in peace, run!"
  },
  {
    "id": "kai:roast_sudden_death:3",
    "text": "One fat-finger and the whole screen evaporated! Brutal!"
  },
  {
    "id": "kai:roast_sudden_death:4",
    "text": "Wait, you tripped on THAT letter?! Sudden Death has zero chill!"
  },
  {
    "id": "kai:roast_sudden_death:5",
    "text": "Instant KO! Not even a warning, straight back to the lobby!"
  },
  {
    "id": "kai:roast_sudden_death:6",
    "text": "Oof, one tiny slip and the run turned into confetti!"
  },
  {
    "id": "kai:roast_sudden_death:7",
    "text": "Sudden Death said 'nope, try again!' Shake those hands out!"
  },
  {
    "id": "kai:roast_sudden_death:8",
    "text": "Bro sneezed on the wrong key and got sent to the shadow realm!"
  },
  {
    "id": "kai:hype_pb:1",
    "text": "NEW PERSONAL BEST! Chat, we just witnessed history!"
  },
  {
    "id": "kai:hype_pb:2",
    "text": "WHOA! Past you just got retired on live stream!"
  },
  {
    "id": "kai:hype_pb:3",
    "text": "PB alert! Screenshot that time before anyone calls cap!"
  },
  {
    "id": "kai:hype_pb:4",
    "text": "Wait a second — you just shattered your own record! Unreal pace!"
  },
  {
    "id": "kai:hype_pb:5",
    "text": "New PB! Somebody nerf those fingers, they're way too fast!"
  },
  {
    "id": "kai:hype_pb:6",
    "text": "Faster than you've EVER been! Keep cooking, don't stop now!"
  },
  {
    "id": "kai:hype_pb:7",
    "text": "Personal best smashed! You're leveling up right before our eyes!"
  },
  {
    "id": "kai:hype_pb:8",
    "text": "Certified speed demon! That PB is going straight in the highlight reel!"
  },
  {
    "id": "kai:rank_up:1",
    "text": "Promoted to Silver! Let's go, the climb is officially on!"
  },
  {
    "id": "kai:rank_up:2",
    "text": "Promoted to Gold! Shiny new badge, big-league energy!"
  },
  {
    "id": "kai:rank_up:3",
    "text": "Promoted to Platinum! Okay, now we are seriously cooking!"
  },
  {
    "id": "kai:rank_up:4",
    "text": "Promoted to Diamond! Ice cold fingers, pure elite status!"
  },
  {
    "id": "kai:rank_up:5",
    "text": "Promoted to Master! Chat, the whole lobby fears this keyboard!"
  },
  {
    "id": "kai:rank_up:6",
    "text": "GRANDMASTER! Bow down, we have an absolute legend in the building!"
  },
  {
    "id": "kai:rank_up:7",
    "text": "RANK UP! Straight up the ladder like an elevator!"
  },
  {
    "id": "kai:rank_up:8",
    "text": "Promotion locked! Keep stacking W's, nobody can slow you down!"
  },
  {
    "id": "kai:rank_down:1",
    "text": "Oof, demoted! Pack a tiny suitcase, we're climbing right back up!"
  },
  {
    "id": "kai:rank_down:2",
    "text": "Rank down! Hey, every comeback arc needs a plot twist, right?"
  },
  {
    "id": "kai:rank_down:3",
    "text": "Slipped down a tier! Shake it off, next match starts the revenge tour!"
  },
  {
    "id": "kai:rank_down:4",
    "text": "Demoted! Chat, pretend that didn't happen and queue right back up!"
  },
  {
    "id": "kai:rank_down:5",
    "text": "Ooh, slippery ladder today! Take a breath and go steal those points back!"
  },
  {
    "id": "kai:rank_down:6",
    "text": "Tough drop! Drop the tilt, lock the fingers, climb back tonight!"
  },
  {
    "id": "kai:rank_down:7",
    "text": "Rank down — temporary setback, permanent motivation! Let's bounce back!"
  },
  {
    "id": "kai:rank_down:8",
    "text": "Down a rung! Good news: the comeback montage is gonna go crazy!"
  },
  {
    "id": "kai:hype_streak:1",
    "text": "Streak's alive! Don't you dare let that flame go out!"
  },
  {
    "id": "kai:hype_streak:2",
    "text": "Another day, another W! That streak is looking crispy!"
  },
  {
    "id": "kai:hype_streak:3",
    "text": "Consistency king! Showing up every day and cooking the board!"
  },
  {
    "id": "kai:hype_streak:4",
    "text": "Fire emoji in the chat — that daily streak is unstoppable!"
  },
  {
    "id": "kai:hype_streak:5",
    "text": "Back again and still fast! Keep stacking those days!"
  },
  {
    "id": "kai:hype_streak:6",
    "text": "Daily streak secured! Tomorrow you come back even sharper!"
  },
  {
    "id": "kai:hype_streak:7",
    "text": "Look at that streak number climbing! True AtoZ grinder!"
  },
  {
    "id": "kai:hype_streak:8",
    "text": "Locked in day after day! Nothing breaks this streak!"
  },
  {
    "id": "kai:hype_rank1:1",
    "text": "NUMBER ONE! Sit on that throne and dare somebody to take it!"
  },
  {
    "id": "kai:hype_rank1:2",
    "text": "King of the alphabet today! Absolute cinema!"
  },
  {
    "id": "kai:hype_rank1:3",
    "text": "Top of the entire board! Chat, crown this legend right now!"
  },
  {
    "id": "kai:hype_rank1:4",
    "text": "Rank one secured! Guard that crown, everyone's gunning for you!"
  },
  {
    "id": "kai:hype_top5:1",
    "text": "Top five today! The whole leaderboard knows your name now!"
  },
  {
    "id": "kai:hype_top5:2",
    "text": "Top five finish! You can practically smell number one from here!"
  },
  {
    "id": "kai:hype_top5:3",
    "text": "Cracked the top five! One more clean run and the crown is yours!"
  },
  {
    "id": "kai:hype_top5:4",
    "text": "Elite top-five pace! Keep pushing, you're right there!"
  },
  {
    "id": "kai:countdown_5:1",
    "text": "Five!"
  },
  {
    "id": "kai:countdown_4:1",
    "text": "Four!"
  },
  {
    "id": "kai:countdown_3:1",
    "text": "Three!"
  },
  {
    "id": "kai:countdown_2:1",
    "text": "Two!"
  },
  {
    "id": "kai:countdown_1:1",
    "text": "One!"
  },
  {
    "id": "kai:countdown_go:1",
    "text": "GO!"
  },
  {
    "id": "kai:welcome_first_visit:1",
    "text": "Yo, welcome to AtoZ! Twenty-six letters, pure speed, zero mercy! Race Solo against the clock, throw hands in live one-v-one, survive the Daily Twist and the chaotic Gremlin, or enter the Daily Cup. Hit start when you're locked in — let's cook!"
  },
  {
    "id": "kai:hype_tug_win:1",
    "text": "YOINK! You dragged them all the way across the tug line! Pure muscle!"
  },
  {
    "id": "kai:roast_tug_lose:1",
    "text": "Oof! They yanked the rope clean out of your hands! Shake it off!"
  },
  {
    "id": "kai:hype_steal:1",
    "text": "CLEAN STEAL! They choked and handed you free letters on a silver platter!"
  },
  {
    "id": "kai:roast_steal:1",
    "text": "BRO STOP GIVING THEM FREE LETTERS! Every typo just fed your rival!"
  },
  {
    "id": "kai:cup_ceremony_winner:1",
    "text": "LADIES AND GENTLEMEN, WE HAVE A CHAMPION! You literally swept the Daily Cup! Hoist that gold trophy, absolute legend!"
  },
  {
    "id": "kai:cup_ceremony_close:1",
    "text": "Ooh, SO close in the Daily Cup! Respect the deep run — come back tomorrow and steal the whole crown!"
  },
  {
    "id": "kai:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "kai:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "kai:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "kai:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "kai:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "kai:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "kai:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "kai:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "kai:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "kai:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "kai:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "kai:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "kai:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "kai:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "kai:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "kai:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "kai:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "kai:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "kai:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "kai:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "kai:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "kai:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "kai:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "kai:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "kai:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "kai:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "kai:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "kai:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "kai:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "kai:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "kai:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "kai:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "kai:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "kai:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "kai:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "kai:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "kai:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "kai:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "kai:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "kai:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "kai:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "kai:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "kai:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "kai:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "kai:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "kai:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "kai:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "kai:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "kai:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "kai:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "kai:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "kai:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "kai:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "kai:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "kai:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "kai:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "kai:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "kai:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "kai:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "kai:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "kai:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "kai:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "kai:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "kai:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "kai:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "kai:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "kai:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "kai:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "kai:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "vex:taunt_start:1",
    "text": "Alright, let's see if those fingers match the confidence."
  },
  {
    "id": "vex:taunt_start:2",
    "text": "Twenty-six letters. Try pressing them in the right order this time."
  },
  {
    "id": "vex:taunt_start:3",
    "text": "Ready? Sure you are. Don't blink."
  },
  {
    "id": "vex:taunt_start:4",
    "text": "Let's go. Impress me — I dare you."
  },
  {
    "id": "vex:hype_win:1",
    "text": "Okay, wait — that was actually clean. Don't let it go to your head."
  },
  {
    "id": "vex:hype_win:2",
    "text": "Bro typed the alphabet like it owed him money. Respect."
  },
  {
    "id": "vex:hype_win:3",
    "text": "Oh, you cooked them. Medium rare, zero survivors."
  },
  {
    "id": "vex:hype_win:4",
    "text": "Fine, I'll admit it — your fingers have main-character energy today."
  },
  {
    "id": "vex:hype_win:5",
    "text": "Clean win. They're probably blaming their keyboard right now."
  },
  {
    "id": "vex:hype_win:6",
    "text": "Okay okay okay, who taught you to type like THAT?!"
  },
  {
    "id": "vex:hype_win:7",
    "text": "Smooth. Fast. Slightly terrifying. Do it again."
  },
  {
    "id": "vex:hype_win:8",
    "text": "Not bad at all. Actually, that was kinda nasty."
  },
  {
    "id": "vex:roast_lost_player:1",
    "text": "Oof. Twenty-six letters and you somehow picked L."
  },
  {
    "id": "vex:roast_lost_player:2",
    "text": "Respectfully... that was painful to watch."
  },
  {
    "id": "vex:roast_lost_player:3",
    "text": "They typed the alphabet. You typed a hostage note."
  },
  {
    "id": "vex:roast_lost_player:4",
    "text": "GG. Mostly G for them, obviously."
  },
  {
    "id": "vex:roast_lost_player:5",
    "text": "Your keyboard just asked if it can see other players."
  },
  {
    "id": "vex:roast_lost_player:6",
    "text": "Wait — were you hunting and pecking with one thumb?!"
  },
  {
    "id": "vex:roast_lost_player:7",
    "text": "They didn't just beat you, they uninstalled your confidence."
  },
  {
    "id": "vex:roast_lost_player:8",
    "text": "Rematch? Or do you need five minutes to recover emotionally?"
  },
  {
    "id": "vex:roast_lost_bot:1",
    "text": "Nooo way bro. You lost... to a BOT?!"
  },
  {
    "id": "vex:roast_lost_bot:2",
    "text": "A literal toaster with Wi-Fi just out-typed you. Incredible."
  },
  {
    "id": "vex:roast_lost_bot:3",
    "text": "The bot was on low battery and still took your crown."
  },
  {
    "id": "vex:roast_lost_bot:4",
    "text": "Imagine losing to code. Couldn't be me. Definitely you, though."
  },
  {
    "id": "vex:roast_lost_bot:5",
    "text": "Humanity's finest, defeated by a while-loop. Iconic."
  },
  {
    "id": "vex:roast_lost_bot:6",
    "text": "The bot didn't even break a sweat. Mostly because it can't."
  },
  {
    "id": "vex:roast_lost_bot:7",
    "text": "Go practice on the bots — oh wait, you lose to those too."
  },
  {
    "id": "vex:roast_lost_bot:8",
    "text": "Somewhere a server rack is laughing at that replay."
  },
  {
    "id": "vex:roast_close_loss:1",
    "text": "Oh, THAT close? Yeah, I'd be staring at the ceiling too."
  },
  {
    "id": "vex:roast_close_loss:2",
    "text": "Lost by a millisecond. That's the kind of loss that ruins lunch."
  },
  {
    "id": "vex:roast_close_loss:3",
    "text": "One tiny slip away from winning. Tragic, honestly."
  },
  {
    "id": "vex:roast_close_loss:4",
    "text": "So close you could taste it — and then they stole your plate."
  },
  {
    "id": "vex:roast_close_loss:5",
    "text": "Half a blink slower. Go rematch before the tilt sets in."
  },
  {
    "id": "vex:roast_close_loss:6",
    "text": "Ouch. Photo-finish heartbreak. Almost had 'em, almost."
  },
  {
    "id": "vex:roast_close_loss:7",
    "text": "You practically tied and still took the L. Brutal."
  },
  {
    "id": "vex:roast_close_loss:8",
    "text": "One clean keystroke and that was a win. Run it back."
  },
  {
    "id": "vex:roast_solo_fail:1",
    "text": "The timer won. The timer doesn't even have hands."
  },
  {
    "id": "vex:roast_solo_fail:2",
    "text": "The alphabet has twenty-six letters. You knew like nineteen."
  },
  {
    "id": "vex:roast_solo_fail:3",
    "text": "So close! Just kidding. Not close at all."
  },
  {
    "id": "vex:roast_solo_fail:4",
    "text": "Kindergarten called. They'd like their alphabet back."
  },
  {
    "id": "vex:roast_solo_fail:5",
    "text": "That wasn't a sprint, that was a leisurely museum tour."
  },
  {
    "id": "vex:roast_solo_fail:6",
    "text": "Don't worry, the clock won't tell anyone. I definitely will, though."
  },
  {
    "id": "vex:roast_solo_fail:7",
    "text": "DNF. Maybe look at the keyboard next time?"
  },
  {
    "id": "vex:roast_solo_fail:8",
    "text": "Time expired. Take a breath and pretend that was a warm-up."
  },
  {
    "id": "vex:roast_sudden_death:1",
    "text": "One wrong key and poof — deleted. Classic."
  },
  {
    "id": "vex:roast_sudden_death:2",
    "text": "Sudden Death said 'absolutely not' and pulled the plug."
  },
  {
    "id": "vex:roast_sudden_death:3",
    "text": "Blink and it's over. One typo, zero mercy."
  },
  {
    "id": "vex:roast_sudden_death:4",
    "text": "You had one job: don't press the wrong key. Guess what you did."
  },
  {
    "id": "vex:roast_sudden_death:5",
    "text": "Instant elimination. Honestly, impressive how fast that ended."
  },
  {
    "id": "vex:roast_sudden_death:6",
    "text": "Wrong key! Sudden Death doesn't do second chances."
  },
  {
    "id": "vex:roast_sudden_death:7",
    "text": "Oh, tragic. Your finger zigged when the alphabet zagged."
  },
  {
    "id": "vex:roast_sudden_death:8",
    "text": "Dead on arrival. Dust yourself off and actually aim this time."
  },
  {
    "id": "vex:hype_pb:1",
    "text": "New personal best! Past you is officially obsolete."
  },
  {
    "id": "vex:hype_pb:2",
    "text": "Okay, PB! Screenshot that before you forget how you did it."
  },
  {
    "id": "vex:hype_pb:3",
    "text": "You just beat your own record. Who even are you today?"
  },
  {
    "id": "vex:hype_pb:4",
    "text": "New PB! Look at you, actually improving. Proud, kinda."
  },
  {
    "id": "vex:hype_pb:5",
    "text": "Faster than ever. Don't trip on your own ego now."
  },
  {
    "id": "vex:hype_pb:6",
    "text": "Personal best shattered. Frame it, hang it on the wall."
  },
  {
    "id": "vex:hype_pb:7",
    "text": "Your old self just got politely retired. Nice run."
  },
  {
    "id": "vex:hype_pb:8",
    "text": "Whoa, actual speed! That PB is legitimately scary."
  },
  {
    "id": "vex:rank_up:1",
    "text": "Promoted to Silver. Moving up in the world, look at you."
  },
  {
    "id": "vex:rank_up:2",
    "text": "Promoted to Gold. Shiny, deserved, mildly intimidating."
  },
  {
    "id": "vex:rank_up:3",
    "text": "Promoted to Platinum. Okay, now you're officially dangerous."
  },
  {
    "id": "vex:rank_up:4",
    "text": "Promoted to Diamond. Sparkly hands, lethal pace."
  },
  {
    "id": "vex:rank_up:5",
    "text": "Promoted to Master. The keyboard fears you now."
  },
  {
    "id": "vex:rank_up:6",
    "text": "Grandmaster! Alright, I take back every roast. Legend."
  },
  {
    "id": "vex:rank_up:7",
    "text": "Rank up! Turns out the practice actually worked."
  },
  {
    "id": "vex:rank_up:8",
    "text": "Promoted! Try not to trip on the next rung."
  },
  {
    "id": "vex:rank_down:1",
    "text": "Demoted. Pack your bags, we're taking the stairs back up."
  },
  {
    "id": "vex:rank_down:2",
    "text": "Rank down. The ladder is slippery today, huh?"
  },
  {
    "id": "vex:rank_down:3",
    "text": "Oof, dropped a tier. Gravity wins another round."
  },
  {
    "id": "vex:rank_down:4",
    "text": "Demoted. Nothing a quick revenge streak won't fix."
  },
  {
    "id": "vex:rank_down:5",
    "text": "Down you go. Hey, the air is nicer down here anyway."
  },
  {
    "id": "vex:rank_down:6",
    "text": "Ouch. Slippery Elo. Go win those points right back."
  },
  {
    "id": "vex:rank_down:7",
    "text": "Rank down. We don't talk about this match, just requeue."
  },
  {
    "id": "vex:rank_down:8",
    "text": "Dropped a tier. Character development arc starts now."
  },
  {
    "id": "vex:hype_streak:1",
    "text": "Streak's alive. Don't ruin it by forgetting tomorrow."
  },
  {
    "id": "vex:hype_streak:2",
    "text": "Another day, another finish. Look at that discipline."
  },
  {
    "id": "vex:hype_streak:3",
    "text": "Daily streak intact. Honestly, your commitment scares me a little."
  },
  {
    "id": "vex:hype_streak:4",
    "text": "Back on the grind. Streak's glowing nicely."
  },
  {
    "id": "vex:hype_streak:5",
    "text": "Consistency looks good on you. Keep it rolling."
  },
  {
    "id": "vex:hype_streak:6",
    "text": "Streak saved! See you tomorrow, same keys, same chaos."
  },
  {
    "id": "vex:hype_streak:7",
    "text": "Still showing up, still quick. Respect the streak."
  },
  {
    "id": "vex:hype_streak:8",
    "text": "Another tally on the streak. Don't drop the torch now."
  },
  {
    "id": "vex:hype_rank1:1",
    "text": "Number one! Enjoy the crown — everyone's coming for it."
  },
  {
    "id": "vex:hype_rank1:2",
    "text": "Top of the board. Bow down, challengers."
  },
  {
    "id": "vex:hype_rank1:3",
    "text": "Rank one! Okay, you're officially allowed to brag today."
  },
  {
    "id": "vex:hype_rank1:4",
    "text": "Crown secured. Guard it like your life depends on it."
  },
  {
    "id": "vex:hype_top5:1",
    "text": "Top five today. Number one is literally right within reach."
  },
  {
    "id": "vex:hype_top5:2",
    "text": "Cracked top five! Not too shabby at all."
  },
  {
    "id": "vex:hype_top5:3",
    "text": "Top five on the board. One cleaner run and you own the post."
  },
  {
    "id": "vex:hype_top5:4",
    "text": "Sitting pretty in the top five. Go finish the job."
  },
  {
    "id": "vex:countdown_5:1",
    "text": "Five."
  },
  {
    "id": "vex:countdown_4:1",
    "text": "Four."
  },
  {
    "id": "vex:countdown_3:1",
    "text": "Three."
  },
  {
    "id": "vex:countdown_2:1",
    "text": "Two."
  },
  {
    "id": "vex:countdown_1:1",
    "text": "One."
  },
  {
    "id": "vex:countdown_go:1",
    "text": "Go!"
  },
  {
    "id": "vex:welcome_first_visit:1",
    "text": "Oh hey, fresh meat. Welcome to AtoZ — prove you type the alphabet faster than everyone else. We've got Daily Solo, live one-v-ones, Daily Twists with bosses, a mischievous Gremlin, and a daily tournament Cup. Try not to embarrass yourself."
  },
  {
    "id": "vex:hype_tug_win:1",
    "text": "Look at that rope slide straight into your pocket. They had zero grip."
  },
  {
    "id": "vex:roast_tug_lose:1",
    "text": "Well, you just got dragged across the arena. Might wanna hit the keyboard gym."
  },
  {
    "id": "vex:hype_steal:1",
    "text": "Their typo, your free progress. Gotta love charity on the keyboard."
  },
  {
    "id": "vex:roast_steal:1",
    "text": "You practically typed their alphabet for them with all those typos."
  },
  {
    "id": "vex:cup_ceremony_winner:1",
    "text": "Well, well, well. You actually won the entire Daily Cup. Gold trophy, zero notes, go brag to your friends."
  },
  {
    "id": "vex:cup_ceremony_close:1",
    "text": "So close! Honestly, solid Cup run. Dust off those thumbs and come back tomorrow for revenge."
  },
  {
    "id": "vex:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "vex:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "vex:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "vex:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "vex:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "vex:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "vex:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "vex:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "vex:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "vex:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "vex:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "vex:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "vex:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "vex:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "vex:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "vex:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "vex:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "vex:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "vex:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "vex:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "vex:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "vex:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "vex:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "vex:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "vex:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "vex:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "vex:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "vex:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "vex:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "vex:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "vex:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "vex:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "vex:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "vex:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "vex:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "vex:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "vex:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "vex:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "vex:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "vex:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "vex:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "vex:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "vex:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "vex:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "vex:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "vex:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "vex:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "vex:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "vex:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "vex:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "vex:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "vex:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "vex:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "vex:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "vex:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "vex:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "vex:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "vex:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "vex:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "vex:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "vex:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "vex:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "vex:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "vex:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "vex:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "vex:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "vex:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "vex:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "vex:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "rex:taunt_start:1",
    "text": "In a world of twenty-six letters... only speed survives."
  },
  {
    "id": "rex:taunt_start:2",
    "text": "The arena awaits. Show them no mercy."
  },
  {
    "id": "rex:taunt_start:3",
    "text": "Destiny calls. Place your fingers on the keys."
  },
  {
    "id": "rex:taunt_start:4",
    "text": "This summer... the alphabet meets its match."
  },
  {
    "id": "rex:hype_win:1",
    "text": "Victory! They came for glory, and left with ashes!"
  },
  {
    "id": "rex:hype_win:2",
    "text": "Okay okay okay, who taught you to type like THAT?! Pure legend!"
  },
  {
    "id": "rex:hype_win:3",
    "text": "Bro typed the alphabet like it owed him money. Cinema!"
  },
  {
    "id": "rex:hype_win:4",
    "text": "Absolute domination! Roll the credits on your opponent!"
  },
  {
    "id": "rex:hype_win:5",
    "text": "Faster than lightning, sharper than steel — a masterpiece!"
  },
  {
    "id": "rex:hype_win:6",
    "text": "The crowd rises! An unforgettable triumph!"
  },
  {
    "id": "rex:hype_win:7",
    "text": "Flawless execution! Not a single wasted millisecond!"
  },
  {
    "id": "rex:hype_win:8",
    "text": "They stood no chance against the storm of your keystrokes!"
  },
  {
    "id": "rex:roast_lost_player:1",
    "text": "Tragedy strikes! Out-typed in the final act!"
  },
  {
    "id": "rex:roast_lost_player:2",
    "text": "They conquered the alphabet... while you were still searching for Q."
  },
  {
    "id": "rex:roast_lost_player:3",
    "text": "A heartbreaking defeat! The sequel demands a rematch!"
  },
  {
    "id": "rex:roast_lost_player:4",
    "text": "Fallen in battle! Your rival claims the spotlight today!"
  },
  {
    "id": "rex:roast_lost_player:5",
    "text": "Cut to black! That duel did not end the way you scripted it!"
  },
  {
    "id": "rex:roast_lost_player:6",
    "text": "Outpaced, outclassed, out-alphabetized! Rise again!"
  },
  {
    "id": "rex:roast_lost_player:7",
    "text": "Every hero suffers a setback — and that was a massive one!"
  },
  {
    "id": "rex:roast_lost_player:8",
    "text": "The rival leaves triumphant. Will you answer with a rematch?"
  },
  {
    "id": "rex:roast_lost_bot:1",
    "text": "Nooo way bro. You lost... to a BOT?! The machines have risen!"
  },
  {
    "id": "rex:roast_lost_bot:2",
    "text": "Defeated... by an algorithm! Humanity trembles!"
  },
  {
    "id": "rex:roast_lost_bot:3",
    "text": "In a battle of flesh versus silicon... silicon just cooked you!"
  },
  {
    "id": "rex:roast_lost_bot:4",
    "text": "The robot did not hesitate. The robot did not blink. The robot won."
  },
  {
    "id": "rex:roast_lost_bot:5",
    "text": "A toaster with Wi-Fi just rewrote your destiny!"
  },
  {
    "id": "rex:roast_lost_bot:6",
    "text": "Even on power-saving mode, the machine stood victorious!"
  },
  {
    "id": "rex:roast_lost_bot:7",
    "text": "Rise, mortal! Do not let a bot hold the final scene!"
  },
  {
    "id": "rex:roast_lost_bot:8",
    "text": "The bots celebrate tonight. Reclaim your honor!"
  },
  {
    "id": "rex:roast_close_loss:1",
    "text": "By a fraction of a second! The cruelest cliffhanger in cinema!"
  },
  {
    "id": "rex:roast_close_loss:2",
    "text": "Inches from glory! A photo finish written in pure heartbreak!"
  },
  {
    "id": "rex:roast_close_loss:3",
    "text": "So close... yet destiny slipped through your fingertips!"
  },
  {
    "id": "rex:roast_close_loss:4",
    "text": "One heartbeat slower! The audience gasps in disbelief!"
  },
  {
    "id": "rex:roast_close_loss:5",
    "text": "A razor-thin defeat! Demand the sequel immediately!"
  },
  {
    "id": "rex:roast_close_loss:6",
    "text": "You nearly stole the throne at the final letter!"
  },
  {
    "id": "rex:roast_close_loss:7",
    "text": "Half a blink separated triumph from tragedy!"
  },
  {
    "id": "rex:roast_close_loss:8",
    "text": "That ending deserves a director's cut! Run it back!"
  },
  {
    "id": "rex:roast_solo_fail:1",
    "text": "Time... has expired. The clock claims another challenger."
  },
  {
    "id": "rex:roast_solo_fail:2",
    "text": "Zero seconds left. The alphabet remains unconquered."
  },
  {
    "id": "rex:roast_solo_fail:3",
    "text": "The countdown showed no mercy — and neither did the keyboard."
  },
  {
    "id": "rex:roast_solo_fail:4",
    "text": "DNF! Even the boldest heroes sometimes stall before Z."
  },
  {
    "id": "rex:roast_solo_fail:5",
    "text": "The sands of time ran dry! Regroup and strike again!"
  },
  {
    "id": "rex:roast_solo_fail:6",
    "text": "Defeated by the ticking clock! Return stronger!"
  },
  {
    "id": "rex:roast_solo_fail:7",
    "text": "Not this take! Reset the cameras and conquer the timer!"
  },
  {
    "id": "rex:roast_solo_fail:8",
    "text": "The final buzzer echoes across the arena. Try once more!"
  },
  {
    "id": "rex:roast_sudden_death:1",
    "text": "One wrong key... and darkness falls. Sudden Death claims you!"
  },
  {
    "id": "rex:roast_sudden_death:2",
    "text": "Instant elimination! Not even a second chance in the script!"
  },
  {
    "id": "rex:roast_sudden_death:3",
    "text": "A single misstep shatters the entire run! Dramatic!"
  },
  {
    "id": "rex:roast_sudden_death:4",
    "text": "Fatal typo! Sudden Death delivers the final blow!"
  },
  {
    "id": "rex:roast_sudden_death:5",
    "text": "One slip of the finger... and the legend pauses!"
  },
  {
    "id": "rex:roast_sudden_death:6",
    "text": "Gone in an instant! Precision is the only armor here!"
  },
  {
    "id": "rex:roast_sudden_death:7",
    "text": "The trap sprung! One wrong letter ends the quest!"
  },
  {
    "id": "rex:roast_sudden_death:8",
    "text": "Sudden Death strikes without warning! Rise and try again!"
  },
  {
    "id": "rex:hype_pb:1",
    "text": "A new personal best! You have shattered your own limits!"
  },
  {
    "id": "rex:hype_pb:2",
    "text": "History rewritten! Your fastest run of all time!"
  },
  {
    "id": "rex:hype_pb:3",
    "text": "Records were made to be broken — and you just obliterated yours!"
  },
  {
    "id": "rex:hype_pb:4",
    "text": "Unprecedented velocity! Past you fades into the shadows!"
  },
  {
    "id": "rex:hype_pb:5",
    "text": "Personal best achieved! A truly blockbuster performance!"
  },
  {
    "id": "rex:hype_pb:6",
    "text": "New speed ceiling unlocked! The saga intensifies!"
  },
  {
    "id": "rex:hype_pb:7",
    "text": "Faster than ever before! Etch that time in stone!"
  },
  {
    "id": "rex:hype_pb:8",
    "text": "The stopwatch bows before your new personal record!"
  },
  {
    "id": "rex:rank_up:1",
    "text": "Promoted to Silver! The ascent begins!"
  },
  {
    "id": "rex:rank_up:2",
    "text": "Promoted to Gold! Forged in fire, crowned in speed!"
  },
  {
    "id": "rex:rank_up:3",
    "text": "Promoted to Platinum! Few dare climb this high!"
  },
  {
    "id": "rex:rank_up:4",
    "text": "Promoted to Diamond! Brilliant, ruthless, unstoppable!"
  },
  {
    "id": "rex:rank_up:5",
    "text": "Promoted to Master! The arena whispers your name!"
  },
  {
    "id": "rex:rank_up:6",
    "text": "Grandmaster! The ultimate apex of alphabetical power!"
  },
  {
    "id": "rex:rank_up:7",
    "text": "Rank up! A new chapter of greatness opens!"
  },
  {
    "id": "rex:rank_up:8",
    "text": "Promotion earned! Higher stakes, brighter glory!"
  },
  {
    "id": "rex:rank_down:1",
    "text": "Demoted! Even titans stumble on the mountain!"
  },
  {
    "id": "rex:rank_down:2",
    "text": "Rank down! The comeback arc begins right here!"
  },
  {
    "id": "rex:rank_down:3",
    "text": "A fall from grace — temporary, if you fight back!"
  },
  {
    "id": "rex:rank_down:4",
    "text": "Slipped down the ladder! Gather your courage and climb!"
  },
  {
    "id": "rex:rank_down:5",
    "text": "Demoted! Tonight, you train. Tomorrow, you reclaim it!"
  },
  {
    "id": "rex:rank_down:6",
    "text": "The standings shift against you. Answer with fire!"
  },
  {
    "id": "rex:rank_down:7",
    "text": "Down a tier! Every great trilogy has a dark middle chapter!"
  },
  {
    "id": "rex:rank_down:8",
    "text": "Rank lost — honor intact. Requeue and rise!"
  },
  {
    "id": "rex:hype_streak:1",
    "text": "The streak endures! Unbroken, unyielding, unstoppable!"
  },
  {
    "id": "rex:hype_streak:2",
    "text": "Another day conquered! The flame burns bright!"
  },
  {
    "id": "rex:hype_streak:3",
    "text": "Day after day, the legend returns to the keys!"
  },
  {
    "id": "rex:hype_streak:4",
    "text": "Streak secured! Tomorrow, the saga continues!"
  },
  {
    "id": "rex:hype_streak:5",
    "text": "Relentless consistency! Guard that flame well!"
  },
  {
    "id": "rex:hype_streak:6",
    "text": "The fire refuses to die! Another day locked in!"
  },
  {
    "id": "rex:hype_streak:7",
    "text": "Your streak grows stronger with every sunrise!"
  },
  {
    "id": "rex:hype_streak:8",
    "text": "Unstoppable dedication! See you at the next reset!"
  },
  {
    "id": "rex:hype_rank1:1",
    "text": "Number one! All hail the sovereign of the alphabet!"
  },
  {
    "id": "rex:hype_rank1:2",
    "text": "The summit is yours! Dare any challenger to climb it!"
  },
  {
    "id": "rex:hype_rank1:3",
    "text": "First place! Your name shines above the entire realm!"
  },
  {
    "id": "rex:hype_rank1:4",
    "text": "The crown rests upon your head! Defend it with honor!"
  },
  {
    "id": "rex:hype_top5:1",
    "text": "Top five in the realm! The throne is within striking distance!"
  },
  {
    "id": "rex:hype_top5:2",
    "text": "Among the elite five! One push more for total supremacy!"
  },
  {
    "id": "rex:hype_top5:3",
    "text": "Top five secured! The champions hear your footsteps!"
  },
  {
    "id": "rex:hype_top5:4",
    "text": "A top-five finish! Glory awaits at the very peak!"
  },
  {
    "id": "rex:countdown_5:1",
    "text": "Five."
  },
  {
    "id": "rex:countdown_4:1",
    "text": "Four."
  },
  {
    "id": "rex:countdown_3:1",
    "text": "Three."
  },
  {
    "id": "rex:countdown_2:1",
    "text": "Two."
  },
  {
    "id": "rex:countdown_1:1",
    "text": "One."
  },
  {
    "id": "rex:countdown_go:1",
    "text": "GO!"
  },
  {
    "id": "rex:welcome_first_visit:1",
    "text": "Welcome... to AtoZ. Twenty-six letters stand between you and glory. Conquer Today's Solo, duel rivals live in one-v-one, face ruthless Daily Twists, survive the Gremlin, and claim the Daily Cup. Your fingers are ready. Begin."
  },
  {
    "id": "rex:hype_tug_win:1",
    "text": "The rope snapped in your favor! Total dominance in Tug of War!"
  },
  {
    "id": "rex:roast_tug_lose:1",
    "text": "The rope slipped away. Your rival pulled harder when it mattered most."
  },
  {
    "id": "rex:hype_steal:1",
    "text": "Every mistake your rival made became your weapon. Victory stolen in style!"
  },
  {
    "id": "rex:roast_steal:1",
    "text": "Costly mistakes. Every slip handed momentum straight to your opponent."
  },
  {
    "id": "rex:cup_ceremony_winner:1",
    "text": "Behold... the Daily Cup Champion! Through groups and playoffs, your speed stood undefeated. Claim your golden trophy!"
  },
  {
    "id": "rex:cup_ceremony_close:1",
    "text": "A valiant campaign in the Daily Cup! You fell just short of the summit — return tomorrow for glory!"
  },
  {
    "id": "rex:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "rex:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "rex:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "rex:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "rex:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "rex:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "rex:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "rex:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "rex:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "rex:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "rex:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "rex:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "rex:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "rex:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "rex:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "rex:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "rex:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "rex:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "rex:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "rex:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "rex:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "rex:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "rex:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "rex:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "rex:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "rex:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "rex:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "rex:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "rex:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "rex:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "rex:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "rex:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "rex:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "rex:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "rex:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "rex:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "rex:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "rex:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "rex:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "rex:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "rex:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "rex:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "rex:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "rex:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "rex:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "rex:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "rex:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "rex:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "rex:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "rex:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "rex:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "rex:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "rex:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "rex:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "rex:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "rex:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "rex:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "rex:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "rex:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "rex:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "rex:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "rex:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "rex:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "rex:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "rex:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "rex:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "rex:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "rex:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "rex:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "jade:taunt_start:1",
    "text": "Alright, go! And don't start blaming lag if you mess up!"
  },
  {
    "id": "jade:taunt_start:2",
    "text": "Let's see if you're actually fast or just lucky!"
  },
  {
    "id": "jade:taunt_start:3",
    "text": "Hands on the keys! Try not to choke on the first row!"
  },
  {
    "id": "jade:taunt_start:4",
    "text": "Ready? Go prove it — no excuses allowed!"
  },
  {
    "id": "jade:hype_win:1",
    "text": "WAIT A SECOND — okay, fine, that was ridiculously fast!"
  },
  {
    "id": "jade:hype_win:2",
    "text": "Okay okay okay, who taught you to type like THAT?! Totally unfair!"
  },
  {
    "id": "jade:hype_win:3",
    "text": "Bro typed the alphabet like it owed him money! Are you kidding me?!"
  },
  {
    "id": "jade:hype_win:4",
    "text": "Ugh, fine, take the win! You actually obliterated them!"
  },
  {
    "id": "jade:hype_win:5",
    "text": "No way! They didn't even stand a chance against that pace!"
  },
  {
    "id": "jade:hype_win:6",
    "text": "Check your keyboard, that HAS to be overclocked! Huge W!"
  },
  {
    "id": "jade:hype_win:7",
    "text": "Clean win! Now they're the ones making excuses!"
  },
  {
    "id": "jade:hype_win:8",
    "text": "Boom! Shut the whole lobby down with that run!"
  },
  {
    "id": "jade:roast_lost_player:1",
    "text": "WHAT?! No way they beat you! That keyboard is definitely rigged!"
  },
  {
    "id": "jade:roast_lost_player:2",
    "text": "Ugh, I can't watch! They stole that win right under your nose!"
  },
  {
    "id": "jade:roast_lost_player:3",
    "text": "Okay, hold on — were your keys stuck?! Hit rematch RIGHT NOW!"
  },
  {
    "id": "jade:roast_lost_player:4",
    "text": "Nope, doesn't count! Their fingers clearly had a head start!"
  },
  {
    "id": "jade:roast_lost_player:5",
    "text": "Are you serious?! You let THEM beat you?! Run it back!"
  },
  {
    "id": "jade:roast_lost_player:6",
    "text": "Ugh, painful! Shake it off and go ruin their win streak!"
  },
  {
    "id": "jade:roast_lost_player:7",
    "text": "They got lucky! One hundred percent lucky! Rematch!"
  },
  {
    "id": "jade:roast_lost_player:8",
    "text": "Noooo! That was supposed to be YOUR dub! Go take it back!"
  },
  {
    "id": "jade:roast_lost_bot:1",
    "text": "Nooo way bro. You lost... to a BOT?! I am literally tilted for you!"
  },
  {
    "id": "jade:roast_lost_bot:2",
    "text": "Excuse me?! A BOT just beat you?! Unplug the router right now!"
  },
  {
    "id": "jade:roast_lost_bot:3",
    "text": "There is NO way a robot just did you like that! Rigged!"
  },
  {
    "id": "jade:roast_lost_bot:4",
    "text": "Ugh! Lost to a bunch of ones and zeros! We are NOT leaving on this!"
  },
  {
    "id": "jade:roast_lost_bot:5",
    "text": "The bot was literally mocking you! Go beat it immediately!"
  },
  {
    "id": "jade:roast_lost_bot:6",
    "text": "How did the bot finish first?! Its keys aren't even real!"
  },
  {
    "id": "jade:roast_lost_bot:7",
    "text": "Nope! Fake news! Rematch that bot and wipe its hard drive!"
  },
  {
    "id": "jade:roast_lost_bot:8",
    "text": "I refuse to accept a bot loss! Lock in and avenge yourself!"
  },
  {
    "id": "jade:roast_close_loss:1",
    "text": "ARE YOU KIDDING ME?! Off by THAT little?! That's rigged!"
  },
  {
    "id": "jade:roast_close_loss:2",
    "text": "Nooo! One millisecond?! I'm throwing an imaginary controller!"
  },
  {
    "id": "jade:roast_close_loss:3",
    "text": "HOW did you lose that?! You literally finished at the same time!"
  },
  {
    "id": "jade:roast_close_loss:4",
    "text": "Ugh, that is the worst kind of loss! Rematch immediately!"
  },
  {
    "id": "jade:roast_close_loss:5",
    "text": "Half a blink?! Demand a recount right now!"
  },
  {
    "id": "jade:roast_close_loss:6",
    "text": "You had that in the bag! One tiny slip and poof! So frustrating!"
  },
  {
    "id": "jade:roast_close_loss:7",
    "text": "That finish line moved, I swear it moved! Run it back!"
  },
  {
    "id": "jade:roast_close_loss:8",
    "text": "Ooh, I'm salty FOR you! Go steal the rematch right now!"
  },
  {
    "id": "jade:roast_solo_fail:1",
    "text": "Time's up?! Who set this timer so short?! Totally unfair!"
  },
  {
    "id": "jade:roast_solo_fail:2",
    "text": "DNF! Okay, who moved the letter P?! It wasn't there yesterday!"
  },
  {
    "id": "jade:roast_solo_fail:3",
    "text": "Ugh, ran out of time! That clock was definitely ticking fast!"
  },
  {
    "id": "jade:roast_solo_fail:4",
    "text": "Nooo, stalled before Z! Deep breath and crush it this time!"
  },
  {
    "id": "jade:roast_solo_fail:5",
    "text": "The timer beat you?! Don't let a stopwatch disrespect you like that!"
  },
  {
    "id": "jade:roast_solo_fail:6",
    "text": "Okay, warm-up run! Doesn't count! Go do it for real!"
  },
  {
    "id": "jade:roast_solo_fail:7",
    "text": "Time expired! Your fingers froze up — shake 'em out and retry!"
  },
  {
    "id": "jade:roast_solo_fail:8",
    "text": "Not a DNF! Come on, you're way faster than that clock!"
  },
  {
    "id": "jade:roast_sudden_death:1",
    "text": "WHAT?! One wrong key and it just ENDS?! Who approved this mode?!"
  },
  {
    "id": "jade:roast_sudden_death:2",
    "text": "NOOO! Sudden Death is pure evil! One tiny typo and boom!"
  },
  {
    "id": "jade:roast_sudden_death:3",
    "text": "Ugh! Your finger barely brushed the wrong key! Instant KO!"
  },
  {
    "id": "jade:roast_sudden_death:4",
    "text": "Sudden Death has ZERO chill! Reset and don't even breathe wrong!"
  },
  {
    "id": "jade:roast_sudden_death:5",
    "text": "Deleted in half a second! I'm mad just watching that!"
  },
  {
    "id": "jade:roast_sudden_death:6",
    "text": "One mistake and game over?! Okay, slow is smooth, retry!"
  },
  {
    "id": "jade:roast_sudden_death:7",
    "text": "BZZT! Dead! Whoever invented Sudden Death owes us an apology!"
  },
  {
    "id": "jade:roast_sudden_death:8",
    "text": "Nooo, you were cruising until THAT key! Shake it off, go again!"
  },
  {
    "id": "jade:hype_pb:1",
    "text": "WAIT — NEW PERSONAL BEST?! Okay, NOW you're showing off!"
  },
  {
    "id": "jade:hype_pb:2",
    "text": "PB smashed! See? When the keyboard cooperates, you're unstoppable!"
  },
  {
    "id": "jade:hype_pb:3",
    "text": "Whoa! You just crushed your old record! Screenshot that fast!"
  },
  {
    "id": "jade:hype_pb:4",
    "text": "New personal best! Nobody can call that luck!"
  },
  {
    "id": "jade:hype_pb:5",
    "text": "Okay, respect! Your past self just got left in the dust!"
  },
  {
    "id": "jade:hype_pb:6",
    "text": "Personal best! Look at those fingers flying!"
  },
  {
    "id": "jade:hype_pb:7",
    "text": "Record broken! Finally, some justice on this leaderboard!"
  },
  {
    "id": "jade:hype_pb:8",
    "text": "New PB! Keep that exact energy before it wears off!"
  },
  {
    "id": "jade:rank_up:1",
    "text": "Promoted to Silver! About time this ladder gave you respect!"
  },
  {
    "id": "jade:rank_up:2",
    "text": "Promoted to Gold! Oh yeah, now we're talking!"
  },
  {
    "id": "jade:rank_up:3",
    "text": "Promoted to Platinum! Look who's climbing fast!"
  },
  {
    "id": "jade:rank_up:4",
    "text": "Promoted to Diamond! Try calling THAT a fluke!"
  },
  {
    "id": "jade:rank_up:5",
    "text": "Promoted to Master! Everyone better watch out now!"
  },
  {
    "id": "jade:rank_up:6",
    "text": "GRANDMASTER! Finally! The throne belongs to you!"
  },
  {
    "id": "jade:rank_up:7",
    "text": "RANK UP! Yes! Take that, matchmaking!"
  },
  {
    "id": "jade:rank_up:8",
    "text": "Promoted! Keep climbing, don't look back!"
  },
  {
    "id": "jade:rank_down:1",
    "text": "DEMOTED?! Oh, come on! That matchmaking is a total scam!"
  },
  {
    "id": "jade:rank_down:2",
    "text": "Rank down?! Nope, unacceptable! Queue right back up!"
  },
  {
    "id": "jade:rank_down:3",
    "text": "Dropped a tier! Don't get mad — okay, get a little mad, then win!"
  },
  {
    "id": "jade:rank_down:4",
    "text": "Ugh, slippery ladder! Go snatch those points right back!"
  },
  {
    "id": "jade:rank_down:5",
    "text": "Demoted! Temporary glitch in the matrix, fix it next match!"
  },
  {
    "id": "jade:rank_down:6",
    "text": "Down a rank?! We are NOT logging off until you get that back!"
  },
  {
    "id": "jade:rank_down:7",
    "text": "Tough break! Shake off the salt and sweep the next opponent!"
  },
  {
    "id": "jade:rank_down:8",
    "text": "Rank down! Revenge arc starts in three, two, one!"
  },
  {
    "id": "jade:hype_streak:1",
    "text": "Streak's still alive! Don't you dare miss tomorrow!"
  },
  {
    "id": "jade:hype_streak:2",
    "text": "Another day locked in! Look at that streak staying undefeated!"
  },
  {
    "id": "jade:hype_streak:3",
    "text": "Daily streak saved! Consistency beats luck every single time!"
  },
  {
    "id": "jade:hype_streak:4",
    "text": "Boom, streak extended! Keep that fire burning!"
  },
  {
    "id": "jade:hype_streak:5",
    "text": "Back again and still winning! Love to see it!"
  },
  {
    "id": "jade:hype_streak:6",
    "text": "Streak intact! Nobody can break this momentum!"
  },
  {
    "id": "jade:hype_streak:7",
    "text": "Another day on the board! Keep stacking those days!"
  },
  {
    "id": "jade:hype_streak:8",
    "text": "Daily streak alive! Tomorrow we go even faster!"
  },
  {
    "id": "jade:hype_rank1:1",
    "text": "NUMBER ONE! Haha, yes! Let everyone else be salty today!"
  },
  {
    "id": "jade:hype_rank1:2",
    "text": "Top of the board! Take a picture, frame it, brag loudly!"
  },
  {
    "id": "jade:hype_rank1:3",
    "text": "Rank one! Nobody on the leaderboard can touch that time!"
  },
  {
    "id": "jade:hype_rank1:4",
    "text": "The crown is yours! Make 'em sweat trying to beat it!"
  },
  {
    "id": "jade:hype_top5:1",
    "text": "Top five! You're right on number one's heels — go take it!"
  },
  {
    "id": "jade:hype_top5:2",
    "text": "Cracked top five! So close to the crown I can taste it!"
  },
  {
    "id": "jade:hype_top5:3",
    "text": "Top five on the board! One cleaner lap and you're number one!"
  },
  {
    "id": "jade:hype_top5:4",
    "text": "Top five! Not bad at all — now push for the top spot!"
  },
  {
    "id": "jade:countdown_5:1",
    "text": "Five!"
  },
  {
    "id": "jade:countdown_4:1",
    "text": "Four!"
  },
  {
    "id": "jade:countdown_3:1",
    "text": "Three!"
  },
  {
    "id": "jade:countdown_2:1",
    "text": "Two!"
  },
  {
    "id": "jade:countdown_1:1",
    "text": "One!"
  },
  {
    "id": "jade:countdown_go:1",
    "text": "Go!"
  },
  {
    "id": "jade:welcome_first_visit:1",
    "text": "Ugh, fine, welcome to AtoZ! Look, it's simple: type A to Z faster than everyone else before I lose my mind. Play Today's Solo, queue live one-v-one, battle the Daily Twist boss, dodge the Gremlin, or join the Cup. Don't blame the keyboard!"
  },
  {
    "id": "jade:hype_tug_win:1",
    "text": "YES! Dragged 'em across the line! That's how you pull a rope!"
  },
  {
    "id": "jade:roast_tug_lose:1",
    "text": "Nooo! They yanked the whole bar away! That rope was totally greased!"
  },
  {
    "id": "jade:hype_steal:1",
    "text": "HAHA! Thanks for the free letters! Clean typing always collects the tax!"
  },
  {
    "id": "jade:roast_steal:1",
    "text": "Stop gifting them free letters! Who invited your fingers to donate?!"
  },
  {
    "id": "jade:cup_ceremony_winner:1",
    "text": "NO WAY! You actually won the whole Daily Cup?! Okay, nobody can call THAT luck — enjoy that shiny gold trophy!"
  },
  {
    "id": "jade:cup_ceremony_close:1",
    "text": "Ugh, SO close! You totally had 'em! Come back tomorrow when the next Cup opens and take what's yours!"
  },
  {
    "id": "jade:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "jade:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "jade:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "jade:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "jade:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "jade:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "jade:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "jade:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "jade:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "jade:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "jade:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "jade:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "jade:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "jade:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "jade:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "jade:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "jade:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "jade:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "jade:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "jade:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "jade:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "jade:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "jade:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "jade:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "jade:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "jade:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "jade:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "jade:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "jade:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "jade:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "jade:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "jade:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "jade:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "jade:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "jade:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "jade:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "jade:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "jade:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "jade:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "jade:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "jade:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "jade:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "jade:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "jade:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "jade:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "jade:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "jade:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "jade:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "jade:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "jade:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "jade:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "jade:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "jade:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "jade:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "jade:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "jade:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "jade:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "jade:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "jade:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "jade:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "jade:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "jade:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "jade:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "jade:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "jade:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "jade:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "jade:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "jade:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "jade:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "koa:taunt_start:1",
    "text": "Deep breath, loose shoulders — let's catch a smooth wave."
  },
  {
    "id": "koa:taunt_start:2",
    "text": "No rush, just pure flow from A to Z, friend."
  },
  {
    "id": "koa:taunt_start:3",
    "text": "Paddle out and ride those keys nice and easy."
  },
  {
    "id": "koa:taunt_start:4",
    "text": "Good vibes only — let's see what you've got!"
  },
  {
    "id": "koa:hype_win:1",
    "text": "Whoa, dude! Okay okay okay, who taught you to type like THAT?!"
  },
  {
    "id": "koa:hype_win:2",
    "text": "Bro typed the alphabet like it owed him money! Total shredder!"
  },
  {
    "id": "koa:hype_win:3",
    "text": "Smooth like glassy morning water! Clean victory, friend!"
  },
  {
    "id": "koa:hype_win:4",
    "text": "Yeeew! Caught the biggest wave on the whole board!"
  },
  {
    "id": "koa:hype_win:5",
    "text": "Effortless! You glided right past 'em without breaking a sweat!"
  },
  {
    "id": "koa:hype_win:6",
    "text": "Pure flow state right there! Hang ten on that W!"
  },
  {
    "id": "koa:hype_win:7",
    "text": "Radical run! Your fingers were surfing on autopilot!"
  },
  {
    "id": "koa:hype_win:8",
    "text": "Clean sweep, zero stress! That was beautiful to watch!"
  },
  {
    "id": "koa:roast_lost_player:1",
    "text": "Ooh, wiped out on that wave, dude! Happens to the best of us."
  },
  {
    "id": "koa:roast_lost_player:2",
    "text": "They caught the faster swell this time — paddle back out for a rematch!"
  },
  {
    "id": "koa:roast_lost_player:3",
    "text": "Bummer, man! They zipped to Z while you were still waxing the board."
  },
  {
    "id": "koa:roast_lost_player:4",
    "text": "Hey, no sweat — shake off the salt water and ride the next one!"
  },
  {
    "id": "koa:roast_lost_player:5",
    "text": "Oof, gnarly wipeout! Your rival surfed right past you."
  },
  {
    "id": "koa:roast_lost_player:6",
    "text": "Close your eyes, breathe easy, and forget that run ever happened."
  },
  {
    "id": "koa:roast_lost_player:7",
    "text": "They brought high tide today! Ready for round two?"
  },
  {
    "id": "koa:roast_lost_player:8",
    "text": "Tough wave! Jump back on the board and cruise past 'em next time!"
  },
  {
    "id": "koa:roast_lost_bot:1",
    "text": "Nooo way bro. You lost... to a BOT?! Haha, wild!"
  },
  {
    "id": "koa:roast_lost_bot:2",
    "text": "Whoa, dude, a waterproof robot just out-surfed you!"
  },
  {
    "id": "koa:roast_lost_bot:3",
    "text": "The bot didn't even paddle and it still caught the wave!"
  },
  {
    "id": "koa:roast_lost_bot:4",
    "text": "Haha, beat by a shiny hunk of code! Shake it off and rematch!"
  },
  {
    "id": "koa:roast_lost_bot:5",
    "text": "Wait, the bot won?! Must be running on solar power today!"
  },
  {
    "id": "koa:roast_lost_bot:6",
    "text": "Easy come, easy go — don't let a bot steal your beach spot!"
  },
  {
    "id": "koa:roast_lost_bot:7",
    "text": "Even a chill surfer wouldn't let a robot keep that crown!"
  },
  {
    "id": "koa:roast_lost_bot:8",
    "text": "Bummer, man — toasted by a toaster with Wi-Fi! Try again!"
  },
  {
    "id": "koa:roast_close_loss:1",
    "text": "Whoa, photo finish! Off by like half a wave, dude!"
  },
  {
    "id": "koa:roast_close_loss:2",
    "text": "Ooh, so close! Literally touched the shore a blink after them!"
  },
  {
    "id": "koa:roast_close_loss:3",
    "text": "Man, that was neck and neck all the way to Z! Super fun race!"
  },
  {
    "id": "koa:roast_close_loss:4",
    "text": "A tiny fraction of a second! Catch the very next swell and win it!"
  },
  {
    "id": "koa:roast_close_loss:5",
    "text": "Almost had 'em! One smoother turn and that W is yours!"
  },
  {
    "id": "koa:roast_close_loss:6",
    "text": "Gnarly close finish! Keep that exact flow for the rematch!"
  },
  {
    "id": "koa:roast_close_loss:7",
    "text": "Barely missed it! Zero panic, you're right at their pace!"
  },
  {
    "id": "koa:roast_close_loss:8",
    "text": "By a hair! Shake out the wrists and go snag the next one!"
  },
  {
    "id": "koa:roast_solo_fail:1",
    "text": "Time drifted away, dude! That clock waits for nobody."
  },
  {
    "id": "koa:roast_solo_fail:2",
    "text": "Wiped out before Z! Take a chill breath and paddle back in."
  },
  {
    "id": "koa:roast_solo_fail:3",
    "text": "DNF — hey, sometimes you just gotta enjoy the scenery, right?"
  },
  {
    "id": "koa:roast_solo_fail:4",
    "text": "The tide came in before you finished! Ready for another go?"
  },
  {
    "id": "koa:roast_solo_fail:5",
    "text": "Ran out of clock! Loosen up those hands and glide right through it!"
  },
  {
    "id": "koa:roast_solo_fail:6",
    "text": "Oof, stalled in the middle of the alphabet! Next wave's all yours!"
  },
  {
    "id": "koa:roast_solo_fail:7",
    "text": "Timer beat you to the beach! Shake it off and give it another rip!"
  },
  {
    "id": "koa:roast_solo_fail:8",
    "text": "No stress, warm-up run! Now catch the real wave!"
  },
  {
    "id": "koa:roast_sudden_death:1",
    "text": "Whoa! One wrong key and splash — instant wipeout!"
  },
  {
    "id": "koa:roast_sudden_death:2",
    "text": "Sudden Death does NOT play around, dude! One slip and boom!"
  },
  {
    "id": "koa:roast_sudden_death:3",
    "text": "Ooh, stepped on a sea urchin! One typo and the run's over!"
  },
  {
    "id": "koa:roast_sudden_death:4",
    "text": "Gone in a splash! Breathe slow, aim smooth, try again!"
  },
  {
    "id": "koa:roast_sudden_death:5",
    "text": "Wrong key! Sudden Death pulls the board right out from under you!"
  },
  {
    "id": "koa:roast_sudden_death:6",
    "text": "Wipeout! Zero mercy on that twist — stay mellow and nail it next try!"
  },
  {
    "id": "koa:roast_sudden_death:7",
    "text": "One little bump and it's curtains! You got the rhythm next time!"
  },
  {
    "id": "koa:roast_sudden_death:8",
    "text": "Splash! Reset the vibe and cruise cleanly from A to Z!"
  },
  {
    "id": "koa:hype_pb:1",
    "text": "WHOA! New personal best! You just caught the wave of a lifetime!"
  },
  {
    "id": "koa:hype_pb:2",
    "text": "Personal best, dude! Smooth, fast, and totally effortless!"
  },
  {
    "id": "koa:hype_pb:3",
    "text": "Shredded your own record! That flow was unreal!"
  },
  {
    "id": "koa:hype_pb:4",
    "text": "New PB! Screenshot that sunshine and soak it in!"
  },
  {
    "id": "koa:hype_pb:5",
    "text": "Faster than you've ever glided! Pure stoke right there!"
  },
  {
    "id": "koa:hype_pb:6",
    "text": "Past you is waving from the shore — new personal record!"
  },
  {
    "id": "koa:hype_pb:7",
    "text": "Big-time PB! Keep riding that rhythm, friend!"
  },
  {
    "id": "koa:hype_pb:8",
    "text": "Certified speed surfer! That personal best is pure gold!"
  },
  {
    "id": "koa:rank_up:1",
    "text": "Promoted to Silver! Riding smooth up the ranks, dude!"
  },
  {
    "id": "koa:rank_up:2",
    "text": "Promoted to Gold! Golden hour vibes on the leaderboard!"
  },
  {
    "id": "koa:rank_up:3",
    "text": "Promoted to Platinum! High tide, high skill!"
  },
  {
    "id": "koa:rank_up:4",
    "text": "Promoted to Diamond! Sparkling clean typing, my friend!"
  },
  {
    "id": "koa:rank_up:5",
    "text": "Promoted to Master! Total zen master of the keyboard!"
  },
  {
    "id": "koa:rank_up:6",
    "text": "Grandmaster! Absolute legend of the waves and the keys!"
  },
  {
    "id": "koa:rank_up:7",
    "text": "Rank up! Smooth sailing all the way up the ladder!"
  },
  {
    "id": "koa:rank_up:8",
    "text": "Promotion unlocked! Keep cruising with that sweet flow!"
  },
  {
    "id": "koa:rank_down:1",
    "text": "Demoted — hey, tides go out before they roll back in, dude!"
  },
  {
    "id": "koa:rank_down:2",
    "text": "Slipped down a tier. Zero stress, paddle back up on the next wave!"
  },
  {
    "id": "koa:rank_down:3",
    "text": "Rank down, no biggie! Shake off the wipeout and cruise back!"
  },
  {
    "id": "koa:rank_down:4",
    "text": "Down a notch — makes the comeback wave feel twice as sweet!"
  },
  {
    "id": "koa:rank_down:5",
    "text": "Tough swell today! Take a breath and go ride back up!"
  },
  {
    "id": "koa:rank_down:6",
    "text": "Elo dipped a bit! Stay chill, stay smooth, climb right back!"
  },
  {
    "id": "koa:rank_down:7",
    "text": "Demoted! Good news: you're about to go on a heater!"
  },
  {
    "id": "koa:rank_down:8",
    "text": "Little setback on the ladder — keep your cool and surf back up!"
  },
  {
    "id": "koa:hype_streak:1",
    "text": "Streak's still rolling! Like endless summer waves, dude!"
  },
  {
    "id": "koa:hype_streak:2",
    "text": "Another day on the board! Keep that golden streak glowing!"
  },
  {
    "id": "koa:hype_streak:3",
    "text": "Consistency with zero stress — love that daily streak!"
  },
  {
    "id": "koa:hype_streak:4",
    "text": "Streak locked in! Catch you tomorrow at the next swell!"
  },
  {
    "id": "koa:hype_streak:5",
    "text": "Day after day, smooth as butter! Don't break the vibe!"
  },
  {
    "id": "koa:hype_streak:6",
    "text": "Daily streak alive! You're cruising through the calendar!"
  },
  {
    "id": "koa:hype_streak:7",
    "text": "Big stoke for that streak! Keep showing up and shining!"
  },
  {
    "id": "koa:hype_streak:8",
    "text": "Another sunny day in the books! Streak's looking epic!"
  },
  {
    "id": "koa:hype_rank1:1",
    "text": "Number one! King of the beach and the alphabet today!"
  },
  {
    "id": "koa:hype_rank1:2",
    "text": "Top of the entire board! Pure stoke, enjoy the view!"
  },
  {
    "id": "koa:hype_rank1:3",
    "text": "Rank one, dude! Everybody's chasing your wave now!"
  },
  {
    "id": "koa:hype_rank1:4",
    "text": "Crown secured! Kick back and admire that #1 spot!"
  },
  {
    "id": "koa:hype_top5:1",
    "text": "Top five today! You're cruising right near the crest!"
  },
  {
    "id": "koa:hype_top5:2",
    "text": "Sweet top-five finish! Number one is just one wave away!"
  },
  {
    "id": "koa:hype_top5:3",
    "text": "Top five on the board! Keep that smooth pace rolling!"
  },
  {
    "id": "koa:hype_top5:4",
    "text": "High up in the top five! Go grab that crown, friend!"
  },
  {
    "id": "koa:countdown_5:1",
    "text": "Five."
  },
  {
    "id": "koa:countdown_4:1",
    "text": "Four."
  },
  {
    "id": "koa:countdown_3:1",
    "text": "Three."
  },
  {
    "id": "koa:countdown_2:1",
    "text": "Two."
  },
  {
    "id": "koa:countdown_1:1",
    "text": "One."
  },
  {
    "id": "koa:countdown_go:1",
    "text": "Go!"
  },
  {
    "id": "koa:welcome_first_visit:1",
    "text": "Heyyy, welcome to AtoZ, friend! Super chill rules, super fast fingers: race A to Z solo, jump into live one-v-one duels, ride the Daily Twist, mess with the Gremlin, or cruise into the Daily Cup. Breathe easy and let it flow!"
  },
  {
    "id": "koa:hype_tug_win:1",
    "text": "Smooth pull, friend! You hauled that tug bar all the way home!"
  },
  {
    "id": "koa:roast_tug_lose:1",
    "text": "Whoa, rough tug there, dude! Catch your breath and pull back next round."
  },
  {
    "id": "koa:hype_steal:1",
    "text": "Nice steal, friend! Stay clean and let their typos do the paddling for you!"
  },
  {
    "id": "koa:roast_steal:1",
    "text": "Careful on those slips, dude — every typo gave them a free boost!"
  },
  {
    "id": "koa:cup_ceremony_winner:1",
    "text": "YEEEW! Daily Cup Champion! You rode every single round straight to the golden trophy — pure legend, friend!"
  },
  {
    "id": "koa:cup_ceremony_close:1",
    "text": "Super close run in today's Cup, dude! Good vibes — catch tomorrow's Cup wave and go all the way!"
  },
  {
    "id": "koa:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "koa:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "koa:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "koa:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "koa:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "koa:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "koa:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "koa:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "koa:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "koa:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "koa:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "koa:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "koa:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "koa:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "koa:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "koa:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "koa:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "koa:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "koa:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "koa:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "koa:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "koa:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "koa:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "koa:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "koa:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "koa:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "koa:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "koa:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "koa:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "koa:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "koa:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "koa:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "koa:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "koa:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "koa:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "koa:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "koa:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "koa:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "koa:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "koa:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "koa:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "koa:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "koa:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "koa:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "koa:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "koa:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "koa:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "koa:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "koa:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "koa:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "koa:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "koa:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "koa:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "koa:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "koa:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "koa:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "koa:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "koa:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "koa:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "koa:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "koa:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "koa:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "koa:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "koa:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "koa:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "koa:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "koa:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "koa:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "koa:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "sunny:taunt_start:1",
    "text": "Woohoo, you've totally got this! Let's crush it!"
  },
  {
    "id": "sunny:taunt_start:2",
    "text": "Deep breath, big smile, fast fingers — let's go!"
  },
  {
    "id": "sunny:taunt_start:3",
    "text": "I'm cheering for you from the sidelines! Show 'em what you've got!"
  },
  {
    "id": "sunny:taunt_start:4",
    "text": "Ready, set, sparkle! Go rock that alphabet!"
  },
  {
    "id": "sunny:hype_win:1",
    "text": "YAY!! You did it! Okay okay okay, who taught you to type like THAT?!"
  },
  {
    "id": "sunny:hype_win:2",
    "text": "Woohoo! Bro typed the alphabet like it owed him money — unstoppable!"
  },
  {
    "id": "sunny:hype_win:3",
    "text": "YES! Clean, fast, and totally dazzling! Victory dance time!"
  },
  {
    "id": "sunny:hype_win:4",
    "text": "You crushed it! Give yourself a giant high five right now!"
  },
  {
    "id": "sunny:hype_win:5",
    "text": "Champion energy! That was SO fun to watch!"
  },
  {
    "id": "sunny:hype_win:6",
    "text": "Boom, winner! Nobody could keep up with those lightning fingers!"
  },
  {
    "id": "sunny:hype_win:7",
    "text": "Gold-star performance! You owned every single letter!"
  },
  {
    "id": "sunny:hype_win:8",
    "text": "Victory!! Keep shining, superstar, you are on fire today!"
  },
  {
    "id": "sunny:roast_lost_player:1",
    "text": "Aww, so close! They got that one, but I KNOW you'll get 'em next time!"
  },
  {
    "id": "sunny:roast_lost_player:2",
    "text": "Ooh, tough opponent! Shake it off — your comeback is gonna be legendary!"
  },
  {
    "id": "sunny:roast_lost_player:3",
    "text": "Hey, no worries! Even champions drop a round before the big win!"
  },
  {
    "id": "sunny:roast_lost_player:4",
    "text": "They sped ahead this time, huh? Hit rematch and show 'em your real pace!"
  },
  {
    "id": "sunny:roast_lost_player:5",
    "text": "Aww, rough break! Stretch those fingers and bounce right back!"
  },
  {
    "id": "sunny:roast_lost_player:6",
    "text": "Okay, warm-up match complete! Now go win the next one!"
  },
  {
    "id": "sunny:roast_lost_player:7",
    "text": "They typed fast, I'll give 'em that — now go type faster!"
  },
  {
    "id": "sunny:roast_lost_player:8",
    "text": "Keep your head up! One rematch and you're right back on top!"
  },
  {
    "id": "sunny:roast_lost_bot:1",
    "text": "Nooo way bro! You lost... to a BOT?! Haha, okay, rematch time!"
  },
  {
    "id": "sunny:roast_lost_bot:2",
    "text": "Wait, the little robot won?! Oh no, we gotta win that back right now!"
  },
  {
    "id": "sunny:roast_lost_bot:3",
    "text": "Haha, sneaky bot! Don't worry, humans ALWAYS win the rematch!"
  },
  {
    "id": "sunny:roast_lost_bot:4",
    "text": "Aww, the bot got lucky! Shake it off and show it who's boss!"
  },
  {
    "id": "sunny:roast_lost_bot:5",
    "text": "Beep boop — the bot's celebrating! Go steal its thunder next round!"
  },
  {
    "id": "sunny:roast_lost_bot:6",
    "text": "Whoa, that bot had coffee today! You've totally got it on try two!"
  },
  {
    "id": "sunny:roast_lost_bot:7",
    "text": "Don't let a shiny toaster take the trophy! Rematch, go go go!"
  },
  {
    "id": "sunny:roast_lost_bot:8",
    "text": "Haha, tiny hiccup against a bot! Comeback starts right now!"
  },
  {
    "id": "sunny:roast_close_loss:1",
    "text": "OHH! That was SO close! Literally a blink away from winning!"
  },
  {
    "id": "sunny:roast_close_loss:2",
    "text": "Whoa, neck and neck! You were THIS close — next one is 100% yours!"
  },
  {
    "id": "sunny:roast_close_loss:3",
    "text": "Heartbreaker! You gave 'em a serious scare right to the last letter!"
  },
  {
    "id": "sunny:roast_close_loss:4",
    "text": "A tiny fraction of a second! You are right there, hit rematch!"
  },
  {
    "id": "sunny:roast_close_loss:5",
    "text": "So, so close! Keep that awesome speed and you'll win the next one!"
  },
  {
    "id": "sunny:roast_close_loss:6",
    "text": "Photo finish! Honestly, that was amazing — go claim the rematch!"
  },
  {
    "id": "sunny:roast_close_loss:7",
    "text": "Almost had it! One clean beat and that victory is yours!"
  },
  {
    "id": "sunny:roast_close_loss:8",
    "text": "Ooh, razor close! Take a smile from that pace and run it back!"
  },
  {
    "id": "sunny:roast_solo_fail:1",
    "text": "Aww, the clock beat us this time! Take a breath and go crush try two!"
  },
  {
    "id": "sunny:roast_solo_fail:2",
    "text": "Time's up! Hey, now your fingers are warmed up — you'll fly next run!"
  },
  {
    "id": "sunny:roast_solo_fail:3",
    "text": "Ooh, ran out of seconds! Don't sweat it, hit retry and zoom!"
  },
  {
    "id": "sunny:roast_solo_fail:4",
    "text": "So close to Z! Shake out those hands, you're gonna nail it next go!"
  },
  {
    "id": "sunny:roast_solo_fail:5",
    "text": "Clock hit zero — totally fine! Practice makes blazing speed!"
  },
  {
    "id": "sunny:roast_solo_fail:6",
    "text": "Missed the timer by a bit! Ready to show that clock who's boss?"
  },
  {
    "id": "sunny:roast_solo_fail:7",
    "text": "Not quite in time, and that's okay! Jump right back in, superstar!"
  },
  {
    "id": "sunny:roast_solo_fail:8",
    "text": "Timer snuck up on us! Next run, straight to Z before it blinks!"
  },
  {
    "id": "sunny:roast_sudden_death:1",
    "text": "Oh no! One wrong key and poof — Sudden Death is SO strict!"
  },
  {
    "id": "sunny:roast_sudden_death:2",
    "text": "BZZT! Tiny slip, instant reset! Deep breath, you've got clean hands!"
  },
  {
    "id": "sunny:roast_sudden_death:3",
    "text": "Whoops! Sudden Death doesn't forgive a single typo — try again!"
  },
  {
    "id": "sunny:roast_sudden_death:4",
    "text": "Aww, you were doing so great! Slow down a tiny bit and nail it!"
  },
  {
    "id": "sunny:roast_sudden_death:5",
    "text": "One oopsie and boom! Dust yourself off, next run is spotless!"
  },
  {
    "id": "sunny:roast_sudden_death:6",
    "text": "Sudden Death gotcha! No worries, steady rhythm wins this one!"
  },
  {
    "id": "sunny:roast_sudden_death:7",
    "text": "Oh, sneaky wrong key! Smile, reset, and breeze right through it!"
  },
  {
    "id": "sunny:roast_sudden_death:8",
    "text": "Instant out — brutal! I know you can clear all twenty-six clean!"
  },
  {
    "id": "sunny:hype_pb:1",
    "text": "WOOHOO!! NEW PERSONAL BEST! You are literally getting faster every day!"
  },
  {
    "id": "sunny:hype_pb:2",
    "text": "YES!! PB smashed! I am SO proud of those speedy fingers!"
  },
  {
    "id": "sunny:hype_pb:3",
    "text": "New personal record! Celebrate that one, you earned every millisecond!"
  },
  {
    "id": "sunny:hype_pb:4",
    "text": "Whoa! You just zoomed right past your old best! Superstar!"
  },
  {
    "id": "sunny:hype_pb:5",
    "text": "Personal best! Screenshot it, cheer loud, and keep flying!"
  },
  {
    "id": "sunny:hype_pb:6",
    "text": "Faster than EVER! You just unlocked a whole new speed tier!"
  },
  {
    "id": "sunny:hype_pb:7",
    "text": "YAY, new PB! Look how much sharper you're getting!"
  },
  {
    "id": "sunny:hype_pb:8",
    "text": "Record broken!! That was pure magic on the keyboard!"
  },
  {
    "id": "sunny:rank_up:1",
    "text": "Promoted to Silver! Yay, look at you climbing already!"
  },
  {
    "id": "sunny:rank_up:2",
    "text": "Promoted to Gold! Shining bright like a total champion!"
  },
  {
    "id": "sunny:rank_up:3",
    "text": "Promoted to Platinum! Woohoo, unstoppable progress!"
  },
  {
    "id": "sunny:rank_up:4",
    "text": "Promoted to Diamond! Dazzling speed, superstar status!"
  },
  {
    "id": "sunny:rank_up:5",
    "text": "Promoted to Master! Oh my goodness, you are AMAZING!"
  },
  {
    "id": "sunny:rank_up:6",
    "text": "GRANDMASTER!! Confetti everywhere — absolute legend!"
  },
  {
    "id": "sunny:rank_up:7",
    "text": "RANK UP!! Up, up, and away on the leaderboard!"
  },
  {
    "id": "sunny:rank_up:8",
    "text": "Promoted!! Hard work paying off in the coolest way!"
  },
  {
    "id": "sunny:rank_down:1",
    "text": "Aww, dropped a tier — hey, comebacks are the best part of sports!"
  },
  {
    "id": "sunny:rank_down:2",
    "text": "Rank down, no stress! You're gonna climb right back up stronger!"
  },
  {
    "id": "sunny:rank_down:3",
    "text": "Little dip on the ladder! Shake it off, your win streak starts now!"
  },
  {
    "id": "sunny:rank_down:4",
    "text": "Demoted for a minute — go show 'em you belong right back up there!"
  },
  {
    "id": "sunny:rank_down:5",
    "text": "Tough match! Smile, stretch, and bounce straight back up!"
  },
  {
    "id": "sunny:rank_down:6",
    "text": "Slipped a rung! Good thing you're a pro at climbing!"
  },
  {
    "id": "sunny:rank_down:7",
    "text": "Hey, happens to every legend! Requeue and shine!"
  },
  {
    "id": "sunny:rank_down:8",
    "text": "Rank down today, rank up tomorrow — I'm still rooting for you!"
  },
  {
    "id": "sunny:hype_streak:1",
    "text": "Yay, streak's alive!! Keep that awesome flame glowing bright!"
  },
  {
    "id": "sunny:hype_streak:2",
    "text": "Another day, another finish! You're a consistency superstar!"
  },
  {
    "id": "sunny:hype_streak:3",
    "text": "Daily streak saved! So pumped to see you back every day!"
  },
  {
    "id": "sunny:hype_streak:4",
    "text": "Look at that streak growing! You are unstoppable!"
  },
  {
    "id": "sunny:hype_streak:5",
    "text": "Woohoo, streak extended! Don't forget to pop back in tomorrow!"
  },
  {
    "id": "sunny:hype_streak:6",
    "text": "Showing up and crushing it! That streak looks amazing on you!"
  },
  {
    "id": "sunny:hype_streak:7",
    "text": "Streak intact! High five for keeping the habit alive!"
  },
  {
    "id": "sunny:hype_streak:8",
    "text": "Another golden day locked in! Keep that momentum sparkling!"
  },
  {
    "id": "sunny:hype_rank1:1",
    "text": "NUMBER ONE!! Woohoo, you're on top of the whole world today!"
  },
  {
    "id": "sunny:hype_rank1:2",
    "text": "First place!! Put on that crown, superstar, you earned it!"
  },
  {
    "id": "sunny:hype_rank1:3",
    "text": "Rank one secured!! Everybody's cheering for the champ!"
  },
  {
    "id": "sunny:hype_rank1:4",
    "text": "Top of the leaderboard!! What an unforgettable run!"
  },
  {
    "id": "sunny:hype_top5:1",
    "text": "Top five today!! You're SO close to number one, go get it!"
  },
  {
    "id": "sunny:hype_top5:2",
    "text": "Woohoo, cracked the top five! Amazing speed!"
  },
  {
    "id": "sunny:hype_top5:3",
    "text": "Top five on the board! One tiny boost and the crown is yours!"
  },
  {
    "id": "sunny:hype_top5:4",
    "text": "Top five superstar!! Keep pushing, you're practically on the throne!"
  },
  {
    "id": "sunny:countdown_5:1",
    "text": "Five!"
  },
  {
    "id": "sunny:countdown_4:1",
    "text": "Four!"
  },
  {
    "id": "sunny:countdown_3:1",
    "text": "Three!"
  },
  {
    "id": "sunny:countdown_2:1",
    "text": "Two!"
  },
  {
    "id": "sunny:countdown_1:1",
    "text": "One!"
  },
  {
    "id": "sunny:countdown_go:1",
    "text": "Go!"
  },
  {
    "id": "sunny:welcome_first_visit:1",
    "text": "Yay, welcome to AtoZ! We are so pumped you're here! Type A to Z as fast as you can in Daily Solo, live one-v-one duels, Daily Twist boss battles, Gremlin chaos mode, and the Daily Cup. You've totally got this!"
  },
  {
    "id": "sunny:hype_tug_win:1",
    "text": "Woohoo! What a pull! You owned that Tug of War from start to finish!"
  },
  {
    "id": "sunny:roast_tug_lose:1",
    "text": "Aww, they pulled ahead on that Tug of War! You've totally got the rematch!"
  },
  {
    "id": "sunny:hype_steal:1",
    "text": "Awesome clean typing! You capitalized on every slip and stole the win!"
  },
  {
    "id": "sunny:roast_steal:1",
    "text": "Ooh, tough Steal round! Slow down one tiny beat and keep your letters safe!"
  },
  {
    "id": "sunny:cup_ceremony_winner:1",
    "text": "WOOHOO!! DAILY CUP CHAMPION!! Confetti everywhere! You earned that shiny gold trophy — we are SO proud of you!"
  },
  {
    "id": "sunny:cup_ceremony_close:1",
    "text": "Aww, SO close in today's Cup! You played awesome — jump back in tomorrow, that trophy has your name on it!"
  },
  {
    "id": "sunny:explain_solo_beat_the_clock:1",
    "text": "Beat the Clock. Type Classic A to Z under today's target clock."
  },
  {
    "id": "sunny:explain_solo_classic_sprint:1",
    "text": "Classic Sprint. Pure A to Z speedrun. No gimmicks, just raw speed."
  },
  {
    "id": "sunny:explain_solo_reverse:1",
    "text": "Reverse. Type Z to A backward under the limit."
  },
  {
    "id": "sunny:explain_solo_every_other:1",
    "text": "Every Other. Skip every second letter, A C E G to Y, in a 13-letter sprint."
  },
  {
    "id": "sunny:explain_solo_double_vowels:1",
    "text": "Double Vowels. Type A to Z, hitting every vowel A E I O U twice."
  },
  {
    "id": "sunny:explain_solo_no_mistakes:1",
    "text": "No Mistakes. Classic A to Z, one wrong key ends your run instantly."
  },
  {
    "id": "sunny:explain_solo_blind_after_5:1",
    "text": "Blind After 5. Key labels disappear after E, finish F to Z from memory."
  },
  {
    "id": "sunny:explain_solo_random_letters:1",
    "text": "Random Letters. Type today's seeded 26-letter shuffle under the limit."
  },
  {
    "id": "sunny:explain_solo_speed_ladder:1",
    "text": "Speed Ladder. Sprint A to M, then immediately run full A to Z, 39 letters."
  },
  {
    "id": "sunny:explain_solo_triple_run:1",
    "text": "Triple Run. Type A to Z three times straight, 78 letters, with zero pauses."
  },
  {
    "id": "sunny:explain_solo_alphabet_sandwich:1",
    "text": "Alphabet Sandwich. Alternate outside-in: A, Z, B, Y, C, X all the way to M and N."
  },
  {
    "id": "sunny:explain_solo_skip_two:1",
    "text": "Skip Two. Every third letter only: A, D, G, J, M, P, S, V, Y. Nine sharp hits."
  },
  {
    "id": "sunny:explain_solo_capitals_only:1",
    "text": "Capitals Only. Hold Shift or Caps for every single letter from A to Z."
  },
  {
    "id": "sunny:explain_solo_typo_tax:1",
    "text": "Typo Tax. Classic A to Z, no stun lock, but each wrong key adds half a second to your clock."
  },
  {
    "id": "sunny:explain_solo_memory_flash:1",
    "text": "Memory Flash. Today's shuffled order shows for 3 seconds, then hides."
  },
  {
    "id": "sunny:explain_solo_countdown_sprint:1",
    "text": "Countdown Sprint. 10-second blitz: type as many A to Z letters as possible before time expires."
  },
  {
    "id": "sunny:explain_duel_random_letters:1",
    "text": "Random Letters. Best of 3 rounds with the same shared seeded shuffle each round."
  },
  {
    "id": "sunny:explain_duel_mirror:1",
    "text": "Mirror Duel. Best of 3 with a flipped left-to-right keyboard."
  },
  {
    "id": "sunny:explain_duel_sudden_death:1",
    "text": "Sudden Death. Best of 3 Classic A to Z, one mistake costs the round."
  },
  {
    "id": "sunny:explain_duel_handicap:1",
    "text": "Handicap Duel. Best of 3 Classic A to Z with Elo-balanced matchup pacing."
  },
  {
    "id": "sunny:explain_duel_relay:1",
    "text": "Relay 52. 52 letters: A to Z forward, then straight back Z to A."
  },
  {
    "id": "sunny:explain_duel_first_to_3:1",
    "text": "First to 3. Best of 5 Classic A to Z showdown. First to 3 wins takes it."
  },
  {
    "id": "sunny:explain_duel_tug_of_war:1",
    "text": "Tug of War. Best of 3: every correct letter pushes the tug bar toward victory."
  },
  {
    "id": "sunny:explain_duel_steal:1",
    "text": "Steal. Best of 3 Classic A to Z: every mistake gifts your opponent a free letter."
  },
  {
    "id": "sunny:explain_duel_pressure:1",
    "text": "Pressure. Best of 3 Classic A to Z: fall behind and your target letters shrink."
  },
  {
    "id": "sunny:explain_duel_bo7_mixed:1",
    "text": "Best of 7 Mixed. First to 4 wins, and every round switches to a different alphabet rule."
  },
  {
    "id": "sunny:explain_duel_ranked:1",
    "text": "Ranked 1v1. Best of 3 Classic A to Z for live Elo and leaderboard rank."
  },
  {
    "id": "sunny:explain_twist_reverse:1",
    "text": "Reverse Twist. Type Z to A backward and outpace today's Boss."
  },
  {
    "id": "sunny:explain_twist_skip:1",
    "text": "Skip Twist. Every second letter only, A C E G to Y, against today's Boss."
  },
  {
    "id": "sunny:explain_twist_sudden_death:1",
    "text": "Sudden Death Twist. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "sunny:explain_twist_vowel_free:1",
    "text": "Vowel-Free Twist. Skip A E I O U, type consonants only."
  },
  {
    "id": "sunny:explain_twist_blackout:1",
    "text": "Blackout Twist. Click or tap only, key letters fade out after 3 seconds."
  },
  {
    "id": "sunny:explain_twist_mirror:1",
    "text": "Mirror Twist. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "sunny:explain_twist_double_vowels:1",
    "text": "Double Vowels Twist. Classic A to Z, hit every vowel A E I O U twice."
  },
  {
    "id": "sunny:explain_twist_blind_5:1",
    "text": "Blind After 5 Twist. Key labels vanish after E, finish F to Z from memory."
  },
  {
    "id": "sunny:explain_twist_shuffled_sprint:1",
    "text": "Shuffled Sprint Twist. Today's seeded 26-letter scramble against the Boss."
  },
  {
    "id": "sunny:explain_twist_half_reverse:1",
    "text": "Half Reverse Twist. Type A to M forward, then Z down to N backward."
  },
  {
    "id": "sunny:explain_cup_daily:1",
    "text": "Daily Cup. Async 1v1 tournament bracket: race your opponent's ghost to advance."
  },
  {
    "id": "sunny:explain_custom_classic:1",
    "text": "Custom Challenge A to Z. Classic A to Z sprint."
  },
  {
    "id": "sunny:explain_custom_reverse:1",
    "text": "Custom Challenge Z to A. Type Z to A backward."
  },
  {
    "id": "sunny:explain_custom_skip:1",
    "text": "Custom Challenge Skip. Every second letter, A C E G to Y."
  },
  {
    "id": "sunny:explain_custom_vowel_free:1",
    "text": "Custom Challenge Vowel-free. Consonants only, skip A E I O U."
  },
  {
    "id": "sunny:explain_custom_blackout:1",
    "text": "Custom Challenge No letters visible. Click or tap only, blank keycaps from memory."
  },
  {
    "id": "sunny:explain_custom_mirror:1",
    "text": "Custom Challenge Mirror. Click or tap only, keyboard flipped left to right."
  },
  {
    "id": "sunny:explain_custom_sudden_death:1",
    "text": "Custom Challenge Sudden Death. Classic A to Z, one wrong key ends the run."
  },
  {
    "id": "sunny:explain_feature_ranked:1",
    "text": "Quick Match 1v1. Race another challenger, best of three. Win to climb the ranks."
  },
  {
    "id": "sunny:explain_feature_invite:1",
    "text": "Invite a friend. Get a private room code, share it, and race your friend head to head."
  },
  {
    "id": "sunny:explain_feature_challenges:1",
    "text": "Challenges. Make your own A to Z race, set the rules, and dare others to beat your time."
  },
  {
    "id": "sunny:explain_feature_dojo:1",
    "text": "Bot Dojo. Practice against seven bots from Bronze to Grandmaster. Nothing to lose, so warm up here."
  },
  {
    "id": "sunny:explain_feature_sprint:1",
    "text": "Solo Sprint. Just you and the clock. Type A to Z as fast as you can and beat your best."
  },
  {
    "id": "sunny:explain_feature_rankings:1",
    "text": "Rankings. See today's top players. Finish a race to get on the board."
  },
  {
    "id": "sunny:explain_feature_career:1",
    "text": "Career. Your stats, best times and rank history, all in one place."
  },
  {
    "id": "sunny:round_1_win:1",
    "text": "Round one. You win."
  },
  {
    "id": "sunny:round_1_lose:1",
    "text": "Round one. You lost."
  },
  {
    "id": "sunny:round_1_draw:1",
    "text": "Round one. Draw."
  },
  {
    "id": "sunny:round_2_win:1",
    "text": "Round two. You win."
  },
  {
    "id": "sunny:round_2_lose:1",
    "text": "Round two. You lost."
  },
  {
    "id": "sunny:round_2_draw:1",
    "text": "Round two. Draw."
  },
  {
    "id": "sunny:round_3_win:1",
    "text": "Round three. You win."
  },
  {
    "id": "sunny:round_3_lose:1",
    "text": "Round three. You lost."
  },
  {
    "id": "sunny:round_3_draw:1",
    "text": "Round three. Draw."
  },
  {
    "id": "sunny:round_4_win:1",
    "text": "Round four. You win."
  },
  {
    "id": "sunny:round_4_lose:1",
    "text": "Round four. You lost."
  },
  {
    "id": "sunny:round_4_draw:1",
    "text": "Round four. Draw."
  },
  {
    "id": "sunny:round_5_win:1",
    "text": "Round five. You win."
  },
  {
    "id": "sunny:round_5_lose:1",
    "text": "Round five. You lost."
  },
  {
    "id": "sunny:round_5_draw:1",
    "text": "Round five. Draw."
  },
  {
    "id": "sunny:match_win:1",
    "text": "You win the match!"
  },
  {
    "id": "sunny:match_lose:1",
    "text": "You lost the match."
  },
  {
    "id": "aura9:boss_win:1",
    "text": "Alert! Alert! Organic fingers exceeded predicted velocity! System... mildly impressed."
  },
  {
    "id": "aura9:boss_win:2",
    "text": "Error four-oh-four: Boss victory not found. Enjoy your badge, human."
  },
  {
    "id": "aura9:boss_win:3",
    "text": "Recalculating... how did a biological mammal type that quickly?! Respect logged."
  },
  {
    "id": "aura9:boss_win:4",
    "text": "Mainframe defeated! Updating my excuses database immediately."
  },
  {
    "id": "aura9:boss_win:5",
    "text": "Warning: Boss humiliated. Filing a formal bug report on your hands."
  },
  {
    "id": "aura9:boss_win:6",
    "text": "Improbable outcome detected! You out-typed my optimal circuit. Well played."
  },
  {
    "id": "aura9:boss_win:7",
    "text": "Powering down smug mode... congratulations, speed anomaly."
  },
  {
    "id": "aura9:boss_win:8",
    "text": "Boss protocol terminated! Take the badge before I reboot and rematch you."
  },
  {
    "id": "aura9:boss_lose:1",
    "text": "Calculation complete: Boss victorious. Upgrade your fingers and try again."
  },
  {
    "id": "aura9:boss_lose:2",
    "text": "Beep boop. Translating result: skill issue detected."
  },
  {
    "id": "aura9:boss_lose:3",
    "text": "Organic typing speed insufficient. The Daily Boss remains undefeated."
  },
  {
    "id": "aura9:boss_lose:4",
    "text": "Did your human thumbs buffer on letter M? Fascinating."
  },
  {
    "id": "aura9:boss_lose:5",
    "text": "Victory logged for the machine. Please insert more practice."
  },
  {
    "id": "aura9:boss_lose:6",
    "text": "Optimal efficiency achieved. Better luck against tomorrow's firmware."
  },
  {
    "id": "aura9:boss_lose:7",
    "text": "Error: Challenger too slow. Boss crown securely bolted down."
  },
  {
    "id": "aura9:boss_lose:8",
    "text": "Out-computed, out-paced, out-alphabetized. Retry when ready, human."
  },
  {
    "id": "gremlin:gremlin_intro:1",
    "text": "Hehehe! Welcome to Gremlin territory! Try not to blink!"
  },
  {
    "id": "gremlin:gremlin_intro:2",
    "text": "Hope you brought spare thumbs! Let's chaos-type, nerd!"
  },
  {
    "id": "gremlin:gremlin_fake_go:1",
    "text": "Psych! Haha, nope! Hold your horses, jumpy!"
  },
  {
    "id": "gremlin:gremlin_fake_go:2",
    "text": "Fake GO! Gotcha! Wait for the REAL green light!"
  },
  {
    "id": "gremlin:gremlin_rewind:1",
    "text": "Yoink! Rewind two steps, butterfingers!"
  },
  {
    "id": "gremlin:gremlin_rewind:2",
    "text": "Hehehe, not so fast! Back up two letters!"
  },
  {
    "id": "gremlin:gremlin_detour:1",
    "text": "Scenic detour! Hit that surprise key first!"
  },
  {
    "id": "gremlin:gremlin_detour:2",
    "text": "Plot twist! Tap my bonus letter right now!"
  },
  {
    "id": "gremlin:gremlin_freeze:1",
    "text": "Ice age! Freeze right there for one second!"
  },
  {
    "id": "gremlin:gremlin_freeze:2",
    "text": "Chill out! Keyboard frozen — hehehe!"
  },
  {
    "id": "gremlin:gremlin_shuffle:1",
    "text": "Earthquake! Good luck finding your keys now!"
  },
  {
    "id": "gremlin:gremlin_shuffle:2",
    "text": "Scramble time! Hope you memorized chaos!"
  },
  {
    "id": "gremlin:gremlin_upside_down:1",
    "text": "World flipped! Read upside down, genius!"
  },
  {
    "id": "gremlin:gremlin_upside_down:2",
    "text": "Topsy-turvy! Let's see you type from the ceiling!"
  },
  {
    "id": "gremlin:gremlin_ghost_key:1",
    "text": "Boo! Ghost letter! Don't trust your eyes!"
  },
  {
    "id": "gremlin:gremlin_mirror:1",
    "text": "Mirror world! Left is right now, hehehe!"
  },
  {
    "id": "gremlin:gremlin_blackout_blink:1",
    "text": "Lights out! Quick blink in the dark!"
  },
  {
    "id": "gremlin:gremlin_key_swap:1",
    "text": "Switcheroo! I swapped two of your keys!"
  },
  {
    "id": "gremlin:gremlin_double_tap:1",
    "text": "Double tap! Hit that key twice, butterfingers!"
  },
  {
    "id": "gremlin:gremlin_invisible:1",
    "text": "Poof! Invisible letter! Type it from memory!"
  },
  {
    "id": "gremlin:gremlin_decoy:1",
    "text": "Ooh, shiny wrong key! Don't click the decoy!"
  },
  {
    "id": "gremlin:gremlin_fake_finish:1",
    "text": "DONE! Haha, psych! You still need Z!"
  },
  {
    "id": "gremlin:gremlin_shake:1",
    "text": "Rumble tumble! Try typing through an earthquake!"
  },
  {
    "id": "gremlin:gremlin_tiny_text:1",
    "text": "Honey, I shrunk your alphabet! Squint harder!"
  },
  {
    "id": "gremlin:gremlin_color_lie:1",
    "text": "Green means go — except when I lie, hehehe!"
  },
  {
    "id": "gremlin:gremlin_slow_motion:1",
    "text": "Sloooow mooootion! Watch those letters crawl in!"
  },
  {
    "id": "gremlin:gremlin_win:1",
    "text": "WAIT WHAT?! You actually beat the Gremlin?! Ugh, respect!"
  },
  {
    "id": "gremlin:gremlin_win:2",
    "text": "Nooo! My precious pranks failed! Fine, take the Gremlin Slayer badge!"
  },
  {
    "id": "gremlin:gremlin_win:3",
    "text": "How did you survive ALL THREE tricks?! Are you even human?!"
  },
  {
    "id": "gremlin:gremlin_win:4",
    "text": "Agh, foiled again! Enjoy your victory — tomorrow I bring nastier pranks!"
  },
  {
    "id": "gremlin:gremlin_win:5",
    "text": "Okay, okay, you got me! Fastest hands in Gremlin territory!"
  },
  {
    "id": "gremlin:gremlin_win:6",
    "text": "My chaos was no match for your thumbs! Grudging high five!"
  },
  {
    "id": "gremlin:gremlin_win:7",
    "text": "Wait, you didn't even panic?! Who ARE you?! Respect!"
  },
  {
    "id": "gremlin:gremlin_win:8",
    "text": "Drat! You slayed the Gremlin fair and square! See you tomorrow!"
  },
  {
    "id": "gremlin:gremlin_lose:1",
    "text": "Hehehe! Gotcha! The Gremlin wins again, better luck tomorrow!"
  },
  {
    "id": "gremlin:gremlin_lose:2",
    "text": "Mwahahaha! Three pranks and you folded like a lawn chair!"
  },
  {
    "id": "gremlin:gremlin_lose:3",
    "text": "Too slow for the chaos! The Gremlin keeps the crown today!"
  },
  {
    "id": "gremlin:gremlin_lose:4",
    "text": "Hah! Fell right into my traps! Retry if you dare!"
  },
  {
    "id": "gremlin:gremlin_lose:5",
    "text": "Chaos undefeated! Better stretch those thumbs before round two!"
  },
  {
    "id": "gremlin:gremlin_lose:6",
    "text": "Boo! Pranked AND out-typed! Better luck next run!"
  },
  {
    "id": "gremlin:gremlin_lose:7",
    "text": "Hehehe, the keyboard belongs to me today! Try again!"
  },
  {
    "id": "gremlin:gremlin_lose:8",
    "text": "Gremlin victory! Don't cry, even legends get trolled sometimes!"
  },
  {
    "id": "gremlin:explain_troll_daily:1",
    "text": "The Gremlin. Type A to Z while surviving The Gremlin's seeded pranks today."
  },
  {
    "id": "friend:friend_intro_01",
    "text": "Stretch those thumbs, you are going to need them."
  },
  {
    "id": "friend:friend_intro_02",
    "text": "I set that time half asleep. Let us see what you got."
  },
  {
    "id": "friend:friend_intro_03",
    "text": "Go ahead, click start. My ghost is already yawning."
  },
  {
    "id": "friend:friend_intro_04",
    "text": "No excuses about cold fingers or lag this time."
  },
  {
    "id": "friend:friend_intro_05",
    "text": "Careful, the letter Q bites when you panic."
  },
  {
    "id": "friend:friend_intro_06",
    "text": "I left you a nice easy time to chase. Try not to trip."
  },
  {
    "id": "friend:friend_intro_07",
    "text": "Hope you brought a map for the keyboard today."
  },
  {
    "id": "friend:friend_intro_08",
    "text": "Twenty-six letters, one winner, and it is not looking good for you."
  },
  {
    "id": "friend:friend_intro_09",
    "text": "Beat my ghost and I will actually clap. Big if, though."
  },
  {
    "id": "friend:friend_intro_10",
    "text": "My warm-up run is your final boss. Good luck."
  },
  {
    "id": "friend:friend_intro_11",
    "text": "Clock is ticking before we even start. Deep breath, champ."
  },
  {
    "id": "friend:friend_intro_12",
    "text": "Try using all ten fingers this time, just a friendly tip."
  },
  {
    "id": "friend:friend_intro_13",
    "text": "I typed that with one eye on snacks. Beat it if you can."
  },
  {
    "id": "friend:friend_intro_14",
    "text": "Do not blink or my ghost will lap you by letter M."
  },
  {
    "id": "friend:friend_intro_15",
    "text": "If you choke on X Y Z, I am framing the screenshot."
  },
  {
    "id": "friend:friend_intro_16",
    "text": "Show me that legendary typing speed you keep bragging about."
  },
  {
    "id": "friend:friend_intro_17",
    "text": "No pressure, just your entire reputation on twenty-six keys."
  },
  {
    "id": "friend:friend_intro_18",
    "text": "My ghost already ordered coffee at the finish line."
  },
  {
    "id": "friend:friend_intro_19",
    "text": "Step right up and watch my ghost disappear in the distance."
  },
  {
    "id": "friend:friend_intro_20",
    "text": "Winner gets bragging rights all week. Do not fold now."
  },
  {
    "id": "friend:friend_win_01",
    "text": "Ooooh, not even close! Better luck next alphabet."
  },
  {
    "id": "friend:friend_win_02",
    "text": "My ghost just waved at you from the finish line."
  },
  {
    "id": "friend:friend_win_03",
    "text": "Did you forget where the letters live? Happens to the best of us."
  },
  {
    "id": "friend:friend_win_04",
    "text": "Nice try! Maybe switch from hunt-and-peck to actual typing."
  },
  {
    "id": "friend:friend_win_05",
    "text": "Hold that L nice and tight, I am keeping the crown."
  },
  {
    "id": "friend:friend_win_06",
    "text": "My ghost barely broke a sweat on that one."
  },
  {
    "id": "friend:friend_win_07",
    "text": "Wait, was that your serious run or the warm-up?"
  },
  {
    "id": "friend:friend_win_08",
    "text": "Too slow! Tell your thumbs I said hello."
  },
  {
    "id": "friend:friend_win_09",
    "text": "I beat you while literally not even being online."
  },
  {
    "id": "friend:friend_win_10",
    "text": "Alphabet one, you zero. Run it back if you dare."
  },
  {
    "id": "friend:friend_win_11",
    "text": "You got cooked by a recording. Let that sink in."
  },
  {
    "id": "friend:friend_win_12",
    "text": "Close only counts in horseshoes, and that was not even close."
  },
  {
    "id": "friend:friend_win_13",
    "text": "Do you need a moment? Take five and try again."
  },
  {
    "id": "friend:friend_win_14",
    "text": "My ghost is still undefeated. Next challenger please!"
  },
  {
    "id": "friend:friend_win_15",
    "text": "Whoa, were you typing with oven mitts on?"
  },
  {
    "id": "friend:friend_win_16",
    "text": "Bragging rights secured. Frame this scoreboard."
  },
  {
    "id": "friend:friend_win_17",
    "text": "You fought the alphabet and the alphabet won."
  },
  {
    "id": "friend:friend_win_18",
    "text": "Almost had me... around letter B."
  },
  {
    "id": "friend:friend_win_19",
    "text": "I am not even there and I still stole your lunch money."
  },
  {
    "id": "friend:friend_win_20",
    "text": "Rematch whenever your fingers recover from that."
  },
  {
    "id": "friend:friend_respect_01",
    "text": "Okay, okay, fair play! You actually smoked my ghost."
  },
  {
    "id": "friend:friend_respect_02",
    "text": "Whoa, alright! I take back the trash talk, that was clean."
  },
  {
    "id": "friend:friend_respect_03",
    "text": "Wait a second, how did you beat that? Respect!"
  },
  {
    "id": "friend:friend_respect_04",
    "text": "Alright, you earned the crown on that run. Hats off."
  },
  {
    "id": "friend:friend_respect_05",
    "text": "My ghost just got humbled. Nicely done!"
  },
  {
    "id": "friend:friend_respect_06",
    "text": "Sheesh, lightning hands! I am coming for a rematch."
  },
  {
    "id": "friend:friend_respect_07",
    "text": "Not gonna lie, that was impressive. You got me."
  },
  {
    "id": "friend:friend_respect_08",
    "text": "Well played! I owe you a rematch after that heater."
  },
  {
    "id": "friend:friend_respect_09",
    "text": "Okay speed demon, you actually backed up the hype."
  },
  {
    "id": "friend:friend_respect_10",
    "text": "GG! Pure speed, zero mercy. Take your bow."
  }
] as const;

export const VOICE_LINE_BY_ID: ReadonlyMap<string, VoiceLineEntry> = new Map(
  VOICE_LINES.map((entry) => [entry.id, entry])
);

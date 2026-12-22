---
name: voiceover-director
description: Write an Arabic voice-over (تعليق صوتي) script the way a director coaches a narrator — full tashkeel, pause marks, emphasis, intonation arrows, per-scene mood and performance notes, pronunciation table, recording and export tips — then export a printable PDF. Use when asked for a voice-over / narration / تعليق صوتي script "مع التشكيل وتوجيهات الأداء", or "بحال مخرج كيوجهني", for a promo video, ad, explainer or presentation.
---

# Voice-over script, director style

Goal: the narrator can record alone and sound directed. Every line tells them **what to say, how, and why**.

## Inputs to gather first
- The video's scenes with timings (storyboard, scene list, or the video source). One script section per scene, same timings.
- Tone of the brand (institutional, warm, energetic…), audience, total duration.
- Language of the narration (usually MSA) and language of the directions (match the user: e.g. Moroccan Darija in Arabic script).

## Word budget
~130 words/minute (calm institutional). Per scene: seconds × 2.1 ≈ max words. If the text is too long, cut words, never speed up.

## Document structure (Markdown)
1. `# سكريبت التعليق الصوتي: نسخة المخرج` + project name · duration · credit line if the user has one.
2. `## قبل ما تبدا` — global brief:
   - **الشخصية**: one image of the voice ("مسؤول كيقدم مشروع كيفتخر بيه"), and what it is NOT (not a market ad, not news).
   - **السرعة**, **المسافة من الميكرو** (15–20 cm + pop filter, small furnished room), **الماء** (room temp, no coffee/milk), **التسخين** (read aloud + humming 30 s), **التسجيل** (each section separately, 2–3 takes, 2 s silence before/after).
   - **الرموز** legend: `/` short pause (½ s) · `//` long pause (1 s) · **bold** = light stress · ↗ rising · ↘ falling.
3. One block per scene:
   ```
   ### 🎬 المقطع N: <scene name> · m:ss–m:ss
   **الجو:** what is on screen / the emotion of the moment.
   **الأداء:** concrete direction — volume, pace, smile, attitude, where to breathe.

   > النص مشكول كاملاً / مع الوقفات // و**الضغط** على الكلمات المفتاحية. ↘

   🎯 *one director's note on the hardest point of this line.*
   ```
4. `## كلمات خاص تنتابه للنطق ديالها` — table: word with tashkeel | correct pronunciation hint (shadda, unusual vowel, foreign words like «إِكْسِل»).
5. `## من بعد التسجيل` — WAV 48kHz/24-bit, file names `VO_01.wav`…`VO_NN.wav`, voice peak −3 dB, music under at −18 to −22 dB, send files back for the edit.

## Writing rules
- **Full tashkeel on every narration word**, including case endings and tanween; double-check shadda (مِلَفّ، تَتَبُّع، لِكُلٍّ). Directions and notes stay without tashkeel.
- Pauses follow meaning: `/` between list items and clauses, `//` before the reveal or the key phrase. Each section has 1–3 **bold** words max.
- Arc across the video: calm opening → weight in the problem → slowest moment at the pivot question (↗) → energy rises with the solution → fastest pace on feature lists → heavier, slower on security/trust → proud, three-beat ending with 2 s of silence for the music.
- Directions are actionable ("بطّأ بزاف"، "ابتسامة باينة"، "خود النفس قبل…"), never vague ("قراها مزيان").
- Lists: each item a little higher than the previous, then drop calm after `…`.
- Keep narration consistent with the on-screen text (same terms, same order).

## Export
Save as `voiceover-director.md`, then render the PDF (Amiri for the narration quotes, Cairo for the rest, stressed words in red):
```bash
python3 <skill-dir>/scripts/render_pdf.py voiceover-director.md voiceover-director.pdf
```
Check one page as an image before sending (`pdftoppm -jpeg -r 50 -f 2 -l 2 file.pdf pg`). Send the PDF to the user; keep the .md as the editable source.

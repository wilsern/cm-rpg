# Android tablet UI and accessibility

## Layout

- Landscape, fullscreen PWA. Design for 10–12" tablets first (about 1280×800 CSS px); also check 1024×600 and a
  phone width for the Parent Panel.
- Touch targets at least 48 px (56 px on the island map); spacing between answer buttons so a 6-year-old does
  not hit the wrong one.
- Big readable text: answers 20 px or more, dialogue 17–21 px.

## Controls

- Tap-to-walk is the default; an optional joystick (Parent Panel). The Jump button is always shown; camera turn
  buttons only in 3D. Keyboard: arrows/WASD, Space = jump, Q/E = camera.
- Anything that needs precise timing must have a forgiving rule (the sky gap keeps the tapped stone as the target
  until Jump; a missed jump returns the hero safely).

## Language and speech

- Every string through `t(key, vars)`; keys in `zh.js`, `ms.js`, `en.js` (unit test checks all three match).
- Read-aloud uses Web Speech with `zh-CN`, `ms-MY`, `en-US` voices when present; always offer a 🔊 button and do
  not depend on speech being available.
- Never remove a language. New screens are checked in all three (Malay and English are longer: test for
  overflow).

## Child-friendly patterns

- One clear goal shown in the quest line; toast and read-aloud on new goals.
- Positive feedback first; errors explain the right answer.
- No dark patterns, no timers that punish without warning, no adverts.

## Safety in markup

Text from saves, the other tablet or the network: `esc()` or `textContent` only. Never put user- or peer-supplied
strings in `innerHTML`, attributes or URLs unescaped.

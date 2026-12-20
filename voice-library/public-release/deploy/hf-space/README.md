---
title: Kasa Adaka demo
emoji: 🎙️
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
license: mit
short_description: Search your voice notes in plain language. Try it with your own audio.
---

# Kasa Adaka: try it online

A live demo of [Kasa Adaka](https://github.com/mfquansah/kasa-adaka), a searchable library for voice memos.
It starts with fictional sample recordings. You can add a short clip of your own and see it transcribed, titled,
sorted and searchable.

- Each visitor gets a private copy of the samples. Uploads are deleted after an hour without activity, or straight away
  with "Delete my data now".
- Transcript text is sent to Anthropic's Claude to write titles, within a small daily budget. When the budget is
  used up, titles are plain.
- Free hardware is small and sleeps when unused, so the first visit can take a minute and a minute of audio can take a
  minute or more to process.

The real app runs on your own computer, with your audio staying there.

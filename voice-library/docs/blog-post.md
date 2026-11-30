# I wanted to search my voice memos the way I search my photos

*Building Kasa Adaka, an intelligent library for my thoughts, recordings and memories.*

Voice Memos is one of my favourite iPhone apps. I love it for its simplicity. It does exactly what it's supposed to do, and it does it well. But it leaves quite a lot on the table.

I have two little kids, and like many parents, I want to capture as many of their little moments as possible. We take plenty of pictures, but I also make audio recordings. Their first gurgling sounds, the funny noises they make in their sleep, the little songs they sing before bed.

I also use Voice Memos to record ideas, meetings, things I need to do, personal reflections and the occasional thought that comes to me while I'm out walking.

My usual workflow is simple: take out my phone, record something, and put it back in my pocket. I rarely remember to give the recording a meaningful title.

And that's where the problem starts.

Last week, I tried to find a recording I had made of my son at around 2 am, when he was only four months old. I knew the recording existed. I could remember the moment. But after scrolling through what felt like an endless list of recordings, I gave up.

Voice Memos often labels recordings by location. Unless you've taken the time to rename them, you're largely relying on those titles, dates and available transcripts to find what you're looking for. And if the recording contains no speech, it becomes even more difficult.

When Apple introduced natural-language search in its Photos app, I naturally expected something similar to come to Voice Memos.

But nothing quite like it came along.

So I decided to build something myself.

I call it Kasa Adaka, which loosely translates to "talk box" in Twi, a language spoken in Ghana. Even the greeting on the home screen is in Twi: *Maakye* in the morning, *Maaha* in the afternoon and *Maadwo* in the evening.

[Insert Kasa Adaka logo]

> **In short:** Kasa Adaka is a free, local-first library for my Voice Memos. It listens to each recording once, works out what's in it, and lets me find it later by describing it in my own words. The audio never leaves my Mac.

## Borrowing an idea from Apple Photos

What I find particularly interesting about searching photos is that I don't have to do any of the work beforehand.

I don't have to label a picture of a dog on the beach as "dog", "beach" or "holiday". I simply take the picture, and the system does the work of making it discoverable.

As I understand it, machine learning helps Apple identify the contents of photographs and build a searchable index alongside information such as location and date. By the time I search for something, much of that work has already been done.

I wondered whether I could apply the same principle to audio.

There are already some great tools in this space. Granola, for example, does a good job of taking away much of the mundane work involved in organizing meeting notes. But my problem wasn't just about making future recordings more useful. I had years of existing recordings that I wanted to rediscover.

Every audio recording contains information that could help us find it again. Some of that information already exists, like when it was recorded and how long it is. Some can be extracted, like the topics being discussed. And some has little to do with speech at all, like the sound of a baby laughing.

What if we could capture all of that information automatically and use it to build a searchable audio library?

That's essentially what Kasa Adaka does.

## The journey of a recording

It's easiest to follow one recording through the system. Take the one I'm still looking for: my son, 2 am, four months old.

[Insert journey diagram]

**1. It arrives.** Kasa Adaka reads the file straight from my Voice Memos library. It copies it and never changes the original. It checks the length first: anything over 45 minutes is skipped here, before it's copied, transcribed or sent anywhere. Then it takes a fingerprint of the audio itself, and if that fingerprint is already in the library, the recording is skipped. The date comes from inside the audio file, not from the file's name or the day I exported it.

**2. It's transcribed, on my Mac.** Whisper (the `faster-whisper` library, small model) turns the speech into text with timestamps. For a recording like this one there may be almost none: a few murmurs and a lot of gurgling. This is the slow step, about 90% of the total time.

**3. It's listened to.** A separate sound model, trained on Google's AudioSet, works through the audio in short windows and scores each one for things like laughing, crying and babbling. Each score is a confidence between 0 and 1, stored with its timestamp. Strong ones count as "heard". Weaker ones are kept and shown as "possibly".

**4. Claude reads the text, and only the text.** From the transcript, Claude writes a title and a short summary, adds a few tags and picks a collection. A recording with no speech at all never goes to Claude, because there's nothing to send. If several recordings fit nowhere, Claude can suggest a new collection, and I decide whether to accept it.

**5. It's indexed twice.** Once for exact words, using SQLite's full-text search, and once for meaning, using a local embedding model. That way I can search by something I remember saying, or by describing the moment.

That's the whole journey. It takes about two minutes, nearly all of it in step 2. When it finishes, the recording shows up with a title, a summary, a waveform with markers where the sound model heard something, and a transcript I can click through.

> **By the numbers so far:** 505 recordings found (I'd guessed 1,000) · 42 of 499 longer than 45 minutes, about 56 hours of audio · 25 recordings imported in about an hour · about 90% of that time spent transcribing.

## What I've built so far

Kasa Adaka is built in Python, using FastAPI and SQLite. It runs locally on my Mac, is accessible through my browser, and imports recordings directly from Apple Voice Memos. The only thing it costs me is Claude's API usage: for my 25-recording test it came to about 2,600 tokens in and 375 out per recording. [Add what that works out to at your Claude prices.]

The library automatically organizes recordings into collections such as Ideas, Family Memories, Work & Projects, and Personal Reflections. I can browse the whole library, filter by collection, date, duration or tag, and organize multiple recordings at once.

[Insert demo screenshot of the library]

The feature I was most excited to build, of course, was search. I wanted to be able to type things like:

* A recording of my baby laughing.
* My longest recording about work.
* That idea I had about Ghana's energy resources.

Searching is the same journey in reverse. If I type "my baby laughing at night", Claude works out what I mean: the topic, any dates, the sound. Both searches then run, one for exact words and one for meaning, and the results are ranked. Each one is labelled a clear match, a partial match or related, with a reason, because I didn't want every result presented with the same degree of confidence. If the recording has a laugh marker, one click takes me to it.

[Insert demo screenshot of search results]

Each recording has its own page, with the original audio, a summary, tags and a timestamped transcript that highlights the line being spoken. Clicking a line takes me directly to that point in the recording. I can also download recordings with meaningful filenames or share them through my email app.

It's slowly becoming the kind of audio library I wish I'd had all along.

[Insert demo screenshot of a recording page]

## Seeing the shape of my own habits

I'm a naturally analytical person, and I love data. So once the library held a few hundred recordings, I wanted to see what it looked like as a whole.

That's why I added an Insights page. At the top are a few headline numbers: how many recordings I have, how much time they add up to, and their average and longest length. Below those are simple charts: recordings by month, the time of day I tend to record, how long they are, and which sounds the app has heard.

What makes it more than a dashboard is that every bar is a doorway. Click a month and the library opens with exactly those recordings. Click the bar for 2 am and you get everything I recorded in the small hours. Click "baby laughing" and I'm back at the sounds I most want to hear again.

[What did it show you? Add one or two real observations: when you record most, how the pattern changed over the years, something you didn't expect.]

The page only ever shows counts and lengths, never titles or transcripts, so it's safe to screenshot. Honestly, it's become one of my favourite pages in the app.

[Insert demo screenshot of the Insights page]

## Building it with AI

Part of what made this project particularly enjoyable was the opportunity to bring together my product management experience, my technical background and AI.

I started, rather fittingly, with a voice recording of myself talking through the idea. From there, I broke the project into three broad areas: the user experience, the engine that powers it, and the development itself.

The design started on paper, because as much as I enjoy working with technology, I still love putting ideas down on paper. I took those sketches to ChatGPT to explore the architecture and develop some initial wireframes. I then used Claude Design to explore the visual experience and Claude Code to bring it to life.

[Insert original sketches and wireframes]

It's tempting to jump straight into building when you can go from an idea to a working prototype in an afternoon. But somewhere in that process, we risk losing the context behind what we've built. Why did we choose one approach over another? What did we intentionally leave out? So I kept a running log of decisions as I went: what we chose, what we rejected, and what I hadn't yet verified.

## Some decisions that shaped the product

### Privacy came first

Many of these recordings contain my children's voices. I wasn't particularly comfortable with the idea of sending all that audio to a cloud service.

So one of my earliest decisions was to process the audio locally. Transcription, sound recognition, embedding generation and the storage of recordings all happen on my Mac. Claude receives text to help understand and organize the recordings, but never the original audio. In the journey above, only step 4 leaves my Mac, and only as text.

It isn't an entirely offline or private system, since the transcripts themselves can contain personal information. But keeping the original audio on my own machine was an important starting point for me.

The trade-off, as I would later discover, was speed.

### Making it safe to press Import twice

This is step 1 of the journey, and it's the one that needed the most care.

Imagine importing hundreds of recordings, spending hours processing them, and then discovering that pressing Import again duplicates everything. Or worse, it overwrites the titles and categories you've spent time organizing.

I wanted the import to be idempotent: I wanted to be able to run it repeatedly without unintentionally changing what was already there. Instead of relying on filenames, the app generates a fingerprint from the audio and uses it to recognize recordings it has already processed.

That means I can:

* Run an import multiple times without creating duplicates.
* Stop an import halfway through and resume it later.
* Avoid transcribing the same recording or sending its transcript to Claude again.
* Preserve any changes I've made to existing recordings.

There is a limitation. If I trim an original recording in Voice Memos, the audio changes, and Kasa Adaka may treat it as a new recording. For now, I'd rather have that happen than have the app quietly overwrite something I've already organized.

### Not every recording belongs in my library

I originally estimated that I had close to 1,000 recordings. When I finally accessed my Voice Memos library, I discovered I had 505.

I also discovered that a disproportionate amount of audio came from relatively few recordings. Of the 499 recordings I analyzed, 42 were longer than 45 minutes, accounting for nearly 56 hours of audio. Most were long work meetings that I wasn't particularly interested in having in my personal library.

So rather than processing everything simply because I could, I introduced a configurable duration limit. By default, recordings longer than 45 minutes are skipped at the very start of the journey, before they are copied, transcribed or sent anywhere. It was a relatively small product decision, but one that could save hours of unnecessary processing.

### Making it difficult to lose things

Every recording's journey needs an ending, and given the personal nature of some of these recordings, I wanted to be particularly careful about deletion.

My initial approach was to allow recordings to be archived rather than deleted. Archiving is reversible. I subsequently introduced permanent deletion, with an explicit confirmation explaining what would be removed. The app also remembers which recordings I've deleted, so they don't quietly reappear the next time I run an import.

Most importantly, Kasa Adaka never modifies or deletes the original recordings in Apple Voice Memos.

## When the real world got involved

Building the initial prototype was surprisingly quick. Getting it to work reliably with my actual recordings was another matter.

I had assumed, for instance, that I could simply drag recordings from Voice Memos into the app. It turns out that macOS can hand the browser a promise of a file rather than the actual file when dragging recordings out of Voice Memos. Accessing the underlying library directly also required navigating macOS permissions and granting Full Disk Access.

Then there was the issue with dates, which is also a step 1 problem. The first 19 recordings I imported all had the wrong recording date. Rather than showing when they were originally made, they showed when I had exported them.

For a product built around rediscovering memories, that's a fairly significant problem. A recording of my child from two years ago shouldn't suddenly appear as something I recorded yesterday. Reading the original recording date from the audio metadata resolved it.

At another point, a dependency update broke transcription entirely, which we resolved by pinning the working version. Tests that passed on one machine also failed on another, which is how we uncovered the date issue.

These aren't particularly glamorous parts of building a product, but they're the parts I've found especially valuable. Getting a prototype to work is one thing. Getting it to behave reliably with real data, imperfect inputs and unexpected interruptions is something else entirely.

## Designing something I actually want to use

The design process was probably the most enjoyable part of this project.

I wanted Kasa Adaka to feel like a personal library rather than a productivity dashboard. Something calm and inviting. After all, some of the things stored in it are quite personal.

At one point, my feedback to Claude was simply:

"It looks like a Claude app, and I don't want that."

I shared examples of websites I liked and experimented with different colours, typography, layouts and levels of visual detail. Eventually, I settled on a soft ivory background with slate and charcoal accents, softer corners, and a prominent search box with a simple invitation:

*Find a thought, recording or memory…*

[Insert initial mockup and current design side by side]

I also learned something about working with AI design tools. When I shared screenshots of a logo I liked, Claude repeatedly guessed the wrong font. When I shared the actual HTML, it immediately identified the font as Sora, along with its exact size and colour. Describing a mockup from memory worked about as well as the screenshots did: poorly. Sharing the mockup itself fixed it in one pass.

A screenshot shows what something looks like. The source tells you what it actually is.

## Testing, and understanding what the AI is actually doing

One of the more interesting challenges has been identifying sounds that aren't speech.

The audio classification model doesn't tell me, definitively, that it has heard a baby laughing. It returns a confidence score between zero and one, and someone still has to decide what's a strong enough signal to surface a recording. Set the threshold too high and you miss a quiet giggle. Set it too low and you return a collection of unrelated sounds.

Right now, weaker matches are shown as "possibly" rather than as definite results, and I'm still refining where the line sits. [Check this against the real result once you've re-run the sound check.]

The project now has more than 260 automated tests, including tests that drive the application in a real browser, checking for errors and layout problems at different screen sizes. But one of the questions I found myself asking repeatedly was:

"Wait, what exactly are we testing right now?"

It's easy to see a long list of passing tests and assume everything works as intended. Understanding what those tests cover, and perhaps more importantly what they don't, is still our responsibility. The same applies to the AI itself: I need to understand where it's reliable, where it struggles, and how that affects the experience I'm building.

## My biggest challenge right now is speed

Processing audio locally has its benefits, but it isn't particularly fast.

My initial timed batch of 25 recordings took roughly an hour, averaging just over two minutes per recording. Rather than immediately trying to optimize everything, I put together a timing tool to understand where the application was spending its time. It turns out that about 90% was spent on transcription, step 2 of the journey. Titles, sound detection, summaries and indexing accounted for relatively little.

That gave me a much clearer idea of where to focus. I'm exploring two approaches.

The first is making transcription itself faster: alternative implementations, different decoding configurations, processing audio in chunks, and taking better advantage of my Mac's hardware.

The second is automatic synchronization. Rather than periodically importing hundreds of recordings, Kasa Adaka could quietly pick up each new recording as I make it. A couple of minutes in the background is considerably less noticeable than hours waiting for a large import. Of course, that doesn't make transcription faster. It just makes the wait less disruptive.

I've built the initial synchronization capability and tested it against a demo Voice Memos library. So far, it's detected new recordings, avoided duplicates and left the originals untouched. I haven't enabled it on my actual library yet, and I'd like to add the ability to pause long-running imports first.

## Where I'd like to take it

My immediate priority is evaluating how well search actually works. I want to put together a set of recordings for which I know the expected results, and use it to measure how often Kasa Adaka finds the right one, how relevant the other results are, and how accurately it identifies non-speech sounds.

The slightly amusing challenge is that I don't remember the contents of most of my recordings. Which, of course, is precisely why I started building this.

Beyond that, I'd like to bring the experience to my iPhone. Most of my recordings originate there, so having to return to my Mac to find them isn't ideal.

I'm also quite interested in the idea of a family audio library. Imagine being able to search through recordings of your children's first sounds, a grandparent telling a story, or a funny conversation from a family gathering. All the little things we capture, forget about, and occasionally wish we could experience again. That's a considerably bigger undertaking, especially when it comes to privacy and sharing, but it's something I'd love to explore.

I'd also like to make the project open source so that other people can experiment with it, improve it, or adapt it to their own needs.

## A small thought on building things

Kasa Adaka started with a fairly ordinary moment of frustration. I wanted to find something on my phone and couldn't.

A little curiosity, some product thinking, a lot of conversations with AI, and several rounds of building and testing later, I have something that is beginning to solve that problem. It's not perfect. There are still things to figure out, assumptions to revisit, and plenty of room for improvement.

But somewhere in my Voice Memos library is still that recording I made of my son at 2 am. I'd really like to find it.

And hopefully, the next time I want to hear it, I won't have to remember when or where I recorded it.

I'll just have to ask.

*For those interested in the technical implementation, architecture and product development process behind Kasa Adaka, I'll be sharing those on GitHub.*

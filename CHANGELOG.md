# Changelog

## 0.5.3

Notes, albums and ListenBrainz. Music kept on your disk shows up as albums, you can write a note on any song, and plays can go to ListenBrainz as well as Last.fm. Text over a busy wallpaper stays readable.

- **Albums for local music.** "On this computer" opens on an Albums grid, grouped by the album tag. Each album has its own page with Play and Shuffle, and the albums also appear in Library next to the ones you saved.
- **Add a whole music folder.** The first screen, an empty Library and the command palette now offer a folder, not only single files.
- **Notes on songs.** "Add a note" in a song's menu opens a small sheet beside the cover. Notes stay in your library on your computer and are never sent anywhere.
- **ListenBrainz.** Settings, Services has a ListenBrainz section. It works alone or together with Last.fm, and a service that is down never holds the other one back.
- **Profiles, first step.** A button in the top bar opens a "Who is listening?" picker where you name profiles and choose one. In this version every profile still shares one library; separate libraries come later.
- **Readable over a wallpaper.** Text that sits right on your wallpaper picks light or dark by what is behind it. If a picture is too busy for either, Fade and Blur start from a small minimum, shown on their sliders.
- **A clearer share link sheet.** It looks like the regular import sheet, with covers, a name for a new playlist, and picking a playlist no longer closes the window. An import can go into one of your own playlists, and the finished toast opens the report of what was not placed.
- **Clips and Scene.** The Scene tour can be skipped, Space in the clip studio pauses once, an exported clip keeps its own cover and text in the result, and dark scenes keep more detail in exports.
- **YouTube account playback.** Nuvo gives up on a slow account path after four seconds and plays the song the normal way, and it stops trying the account for five minutes after repeated failures. The sign-in sheet no longer returns after "Not now".
- **Smaller fixes.** The window can be narrower, so a portrait monitor works. Rich Presence also finds Canary, Vesktop, Equibop and Legcord. Settings blocks without a heading have less empty space. The shuffle card's Play button has its own style. The AppImage desktop entry passes the catalog validator.

**Updating from 0.5.2.** Your settings and library stay as they are. A database step adds notes and the ListenBrainz queue the first time you start.

Tell us what works and what breaks in [the chat](https://t.me/getnuvo_chat), on [Discord](https://discord.gg/rHz3dg9S9T) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

### По-русски

Заметки, альбомы и ListenBrainz. Музыка с диска показывается альбомами, к любой песне можно написать заметку, а прослушивания уходят в ListenBrainz наравне с Last.fm. Текст поверх пёстрых обоев остаётся читаемым.

- **Альбомы для своей музыки.** «На этом компьютере» открывается сеткой альбомов по тегу альбома. У каждого альбома своя страница с кнопками «Слушать» и «Перемешать», а в «Библиотеке» они лежат рядом с сохранёнными.
- **Папка целиком.** Первый экран, пустая «Библиотека» и командная палитра теперь предлагают папку, а не только отдельные файлы.
- **Заметки к песням.** «Добавить заметку» в меню песни открывает небольшое окно рядом с обложкой. Заметки лежат в вашей библиотеке на компьютере и никуда не отправляются.
- **ListenBrainz.** В «Настройки, Сервисы» появился раздел ListenBrainz. Он работает сам по себе или вместе с Last.fm, а сервис, который не отвечает, не задерживает другой.
- **Профили, первый шаг.** Кнопка в верхней панели открывает выбор «Кто слушает?»: профили можно назвать и выбрать. Пока все профили делят одну библиотеку, отдельные библиотеки появятся позже.
- **Текст читается поверх обоев.** Текст прямо на обоях выбирает светлый или тёмный цвет по тому, что за ним. Если картинка слишком пёстрая для обоих, у «Приглушения» и «Размытия» появляется небольшой минимум, он виден на ползунках.
- **Яснее окно ссылки для импорта.** Оно выглядит как обычное окно импорта: с обложками, именем для нового плейлиста, и выбор плейлиста больше не закрывает окно. Импорт можно отправить в один из ваших плейлистов, а итоговое уведомление открывает отчёт о том, что не нашлось.
- **Клипы и сцена.** Тур по сцене можно пропустить, пробел в студии клипов ставит на паузу один раз, у готового клипа в результате его собственные обложка и текст, а тёмные сцены в экспорте сохраняют больше деталей.
- **Воспроизведение через аккаунт YouTube.** Nuvo бросает медленный путь через аккаунт через четыре секунды и играет песню обычным способом, а после повторных сбоев не трогает аккаунт пять минут. Окно входа больше не возвращается после «Не сейчас».
- **Мелкие правки.** Окно можно сделать уже, так что портретный монитор подходит. Rich Presence находит Canary, Vesktop, Equibop и Legcord. У блоков настроек без заголовка меньше пустого места. У кнопки «Играть» на карточке перемешивания свой стиль. Файл AppImage проходит проверку каталога.

**Обновление с 0.5.2.** Настройки и библиотека остаются как были. При первом запуске база получит заметки и очередь для ListenBrainz.

## 0.5.2

A fennec and a pocket player. Nuvo has a new mark, and every theme has its own picture. A small window made of the cover keeps the song at hand, you can time lyrics word by word, and covers from more places show up in Scene.

- **A fennec for Nuvo.** The app icon, the tray and the marks inside the app are new. Each of the nine themes is an illustrated scene, in dark and light.
- **Pocket player.** A small window of the cover: the controls come with the pointer, and it turns to the lyrics or the queue. Open it from the player bar, the tray or with Ctrl+Shift+P. On GNOME with Wayland it stays above other windows with the Nuvo panel widget; without it, press Alt+Space on it and choose Always on Top.
- **Time words by hand.** Tap Space on every word while the song plays, check it, and save LRC or TTML. It is in the Lyrics menu of a song and in karaoke.
- **Scene gets an Engraving.** The cover as engraved lines that swell with the song: ink on paper in light themes, light on black in dark ones. That makes 14 ready scenes.
- **A clearer Notch.** Light from the cover, its own type and sharper motion. The buttons and the pages stay where they were.
- **Covers that went missing are back.** Songs from Recognize and some imports have their cover in Scene, behind karaoke and in the player bar.
- **A seek is kept.** Moving to another place right after a song starts no longer gets lost.

**Updating from 0.5.1.** Your settings stay as they are. An installed GNOME panel widget updates with Nuvo and works after the next login.

Tell us what works and what breaks in [the chat](https://t.me/getnuvo_chat), on [Discord](https://discord.gg/rHz3dg9S9T) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

### По-русски

Фенек и карманный плеер. У Nuvo новый знак, а у каждой темы своя картина. Маленькое окно из обложки держит песню под рукой, слова можно разметить вручную, а обложки из новых мест видны в сцене.

- **Фенек теперь знак Nuvo.** Новые иконка, трей и знаки внутри приложения. Каждая из девяти тем стала нарисованной сценой, тёмной и светлой.
- **Карманный плеер.** Маленькое окно из обложки: кнопки появляются под мышкой, и оно поворачивается текстом или очередью. Открывается с панели плеера, из трея и по Ctrl+Shift+P. В GNOME на Wayland он держится поверх окон с виджетом Nuvo на панели, а без него нажмите на нём Alt+Пробел и выберите «На переднем плане».
- **Разметка по словам.** Пробел на каждом слове, пока играет песня, затем проверка и сохранение в LRC или TTML. Это есть в меню песни, в разделе текста, и в караоке.
- **В сцене появилась «Гравюра».** Обложка в гравированных линиях, которые дышат песней: чернила на бумаге в светлых темах, свет на чёрном в тёмных. Готовых сцен теперь 14.
- **Нотч стал яснее.** Свет от обложки, свой шрифт и чёткое движение. Кнопки и страницы остались на местах.
- **Пропавшие обложки вернулись.** У песен из «Что играет» и части импортов обложка видна в сцене, за караоке и в панели плеера.
- **Перемотка не теряется.** Переход в другое место сразу после начала песни больше не пропадает.

**Обновление с 0.5.1.** Ваши настройки не меняются. Установленный виджет панели GNOME обновится вместе с Nuvo и заработает после следующего входа в систему.

### All changes

#### New

- The fennec mark: the app icon, the tray, the panel glyphs, the mix covers and the watermark of exported clips
- Nine themes drawn as scenes in dark and light, with flat drawings for small icons
- Pocket player: the cover, lyrics or queue, the size, on top of other windows where the desktop allows it, from the player bar, the tray, Ctrl+K and Ctrl+Shift+P
- The GNOME panel widget keeps the pocket player above other windows
- Lyrics timing by words or lines, with a check mode, half and three-quarter speed, and LRC and TTML files
- Time words by hand in the song menu and in karaoke
- Scene: Engraving, with the number of lines, the sound and the cover tint
- New section icons in Settings

#### Better

- Notch: light from the cover, its own type, no blur in motion, covers of local files
- The Home ring is full and even when new songs are few, and its ends no longer fold back
- One message when YouTube refuses several songs in a row, and playback waits instead of skipping through the list
- A song YouTube does not offer in your country says so

#### Fixed

- A seek right after a song starts was lost
- Covers from Recognize and some imports did not show in Scene, behind karaoke and in the player bar, and did not set the accent
- Playlist covers on the Notch's Add to playlist page did not always show
- Covers that are not square were squashed in Scene
- Scene text could fall back to a system font
- Listening history was out of order when plays were written late
- The menu entry of an AppImage kept the icons of the version that wrote it
- A Windows window and the tray had one picture scaled to every size

## 0.5.1

Artist pages and quicker search. Click any artist's name and land on a new artist page, see search answers while you type, and let the karaoke buttons step aside while a song plays. The Notch, the side navigation and your own Scene backgrounds are fixed and better too.

- **Artist names open the artist.** In search, song rows, the queue, the player and karaoke. The new artist page has an edge-to-edge photo, the latest release, popular songs, similar artists and what you played.
- **Search answers while you type.** Suggestions show up first and keep their place. Filter by songs, artists, albums or playlists right above the list. Tab switches in Ctrl+K.
- **Karaoke rests while a song plays.** The cover, the title and a short line stay; the pointer or any key brings the controls back. Settings, Lyrics, Karaoke controls: Fade or Always visible.
- **A new Notch.** Lyrics and up next are pages behind the cover, with dislike and add to playlist at hand. On Windows its buttons work again after it was hidden and shown.
- **Your own photo or video in Scene.** It plays in the live Scene now, not only in the studio, and stays after a restart.
- **A new side navigation.** A rail beside the page with search and your pins, Back and Forward, and names when you want them. Turn it on in Settings, Theme, Navigation, Side. The top bar looks as before.
- **Poster keeps its cover whole.** A seek back or the next song no longer turns it into a mosaic.

**Updating from 0.5.** Your settings stay as they are. Karaoke controls start on Fade.

Tell us what works and what breaks in [the chat](https://t.me/getnuvo_chat), on [Discord](https://discord.gg/rHz3dg9S9T) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

### По-русски

Страницы исполнителей и быстрый поиск. Нажмите на имя исполнителя и попадёте на его новую страницу, поиск отвечает, пока вы печатаете, а кнопки караоке уходят, пока играет песня. Нотч, боковая навигация и свои фоны сцены тоже исправлены и стали лучше.

- **Имя открывает исполнителя.** В поиске, списках песен, очереди, плеере и караоке. На новой странице фото во всю ширину, последний релиз, популярные песни, похожие исполнители и то, что вы слушали.
- **Поиск отвечает, пока вы печатаете.** Сначала появляются подсказки, и они остаются на своих местах. Фильтр по трекам, исполнителям, альбомам и плейлистам стоит прямо над списком. В Ctrl+K его переключает Tab.
- **Караоке отдыхает, пока играет песня.** Остаются обложка, название и короткая линия, а мышь или любая клавиша возвращает кнопки. Настройки, Текст песен, «Кнопки в караоке»: «Исчезают» или «Всегда видны».
- **Новый нотч.** Текст и «Далее» лежат страницами за обложкой, под рукой дизлайк и добавление в плейлист. На Windows кнопки снова работают после того, как нотч скрылся и появился.
- **Своё фото или видео в сцене.** Теперь оно играет и в самой сцене, а не только в студии, и остаётся после перезапуска.
- **Новая боковая навигация.** Панель рядом со страницей с поиском и закреплёнными, «Назад» и «Вперёд», названия по желанию. Включается в Настройках: Тема, Навигация, «Слева». Верхняя панель выглядит как раньше.
- **Обложка в «Постере» остаётся целой.** Перемотка назад или следующая песня больше не превращают её в мозаику.

**Обновление с 0.5.** Ваши настройки не меняются. Кнопки в караоке начинают с режима «Исчезают».

### All changes

#### New

- Artist page: an edge-to-edge photo, the latest release with Play, popular songs, albums, singles and similar artists, with a line about what you played
- Every credited artist is its own link in search, song rows, the queue, the player, karaoke, the Discover ring, Home, albums, Recognize, history and playlist suggestions
- Search filter: All, Songs, Artists, Albums, Playlists, in Ctrl+K and on the search page
- Artists among the results in Ctrl+K
- Karaoke controls: Fade or Always visible (Settings, Lyrics)
- In karaoke, click the cover to pause and scroll over it for volume
- Notch: lyrics and up next as pages behind the cover, Add to playlist, dislike; it follows the app language
- Side navigation: a rail with search, Forward next to Back, names on request
- Alt+Left and Alt+Right go back and forward

#### Better

- Search suggestions answer while you type and keep their place when the full results arrive
- The top result plays a song, and plays or opens an artist, an album or a playlist
- The artist page shows the name on the click and its songs after the first response
- The scroll position comes back both ways, also on a page that is still loading
- Karaoke: a calmer player and a larger cover; lyrics timing, the Scene switch and its editor sit at the bottom right
- White lyrics hold over any cover in karaoke
- Like and pause answer at once in the Notch
- Large photos behind a Scene are scaled to 4096 px

#### Fixed

- Notch buttons on Windows did nothing after the Notch was hidden and shown again
- Your own photo or video showed only in the Scene studio and was lost when the studio closed
- A Scene file that does not play, or is too big, says so and keeps the current background
- The Poster cover turned into a mosaic after a seek back or a song change
- A recommended song's player line leads to its artist too
- Songs that YouTube refused through its web client can play again

## 0.5.0

A ring of new songs on Home. Spin it with the wheel, a drag or the arrow keys, and the sky behind it takes the colours of the cover in the middle. This release also brings a Poster scene, Settings you can search, imports that open at once and every fix since 0.4.0.

- **A ring of new songs on Home.** About three in four come from New to you, the rest from your mixes, offline too. Click a side cover and it plays at once.
- **Scene gets a Poster look.** The cover printed in two flat tones with lyrics set like a poster, plus a second background drawn in characters. That makes 13 ready scenes.
- **Settings in 23 plain sections.** Search finds a setting by other words in English and Russian, such as EQ, tray or VPN, and Ctrl+K jumps straight to it.
- **Imports open at once.** The playlist opens while songs still match. Nuvo remembers earlier matches, so a second import of a 153-song playlist placed 147 songs within a second.
- **Fewer stalled starts.** A YouTube source that stays silent gets the next one started beside it, and one refused stream no longer asks you to change your VPN.
- **Find lyrics from the karaoke view.** The search forgives swapped fields and titles full of tags like "slowed" or "fyp", and a slowed or sped-up cut gets its timing stretched to fit.
- **Try a look before you keep it.** The first time you open lyrics, the whole view plays Scene or Karaoke. One switch tries the other, one button keeps it.
- **Your own files, dropped anywhere.** Drop songs or folders on the window, or add single files. The first Home is never empty: four genre shelves play at once.
- **Controls where you want them.** Settings, Theme, Navigation puts the sections in a rail on the left. Settings, Player moves play, previous and next to the left edge of the player.
- **Best visuals or best performance.** Home asks once, also after the update: switch and watch the sky change behind the ring. Best performance keeps the glass and every animation and only plays the sky and the Scene less smoothly. Settings, Motion keeps the choice.
- **An update offer at every launch.** Nuvo asks github.com for a new version at launch, and every 4 hours while Update automatically is on, and offers it in one small message. Later hides it until the next start. Turn off Check for updates at launch in Settings, Updates, and it asks only when you press Check now.

**Updating from 0.4.** Your settings stay as they are. New installs start with the Notch on Automatic and Auto gain off.

Tell us what works and what breaks in [the chat](https://t.me/getnuvo_chat), on [Discord](https://discord.gg/rHz3dg9S9T) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

### По-русски

Кольцо новых песен на главной. Крутите его колесом, мышью или стрелками, а небо за ним берёт цвета обложки в центре. Ещё в релизе сцена «Постер», настройки с поиском, импорт, который открывается сразу, и все исправления с 0.4.0.

- **Кольцо новых песен на главной.** Примерно три из четырёх из подборки «Новое для вас», остальные из ваших миксов, и без сети тоже. Клик по боковой обложке сразу включает песню.
- **Сцена «Постер».** Обложка, напечатанная в два плоских тона, текст свёрстан как афиша, а второй фон нарисован символами. Готовых сцен теперь 13.
- **Настройки в 23 понятных разделах.** Поиск находит настройку и по другим словам, на русском и английском: эквалайзер, трей, VPN. Ctrl+K сразу открывает нужную.
- **Импорт открывается сразу.** Плейлист открывается, пока песни ещё ищутся. Nuvo помнит прошлые совпадения: повторный импорт плейлиста на 153 песни расставил 147 из них за секунду.
- **Меньше зависших стартов.** Если источник YouTube молчит, рядом сразу запускается следующий, а один отказ в потоке больше не просит сменить VPN.
- **«Найти текст» прямо из караоке.** Поиск прощает перепутанные поля и названия с хвостами вроде «slowed» или «fyp», а у замедленной или ускоренной версии тайминг растягивается под неё.
- **Сначала попробуйте вид.** При первом открытии текста весь экран показывает сцену или караоке. Один переключатель пробует другой вид, одна кнопка оставляет выбранный.
- **Свои файлы - просто перетащите.** Бросьте песни или папки в окно или добавьте отдельные файлы. Первая главная никогда не пустая: четыре жанровые полки играют сразу.
- **Кнопки там, где удобно.** Настройки, Тема, Навигация ставит разделы в колонку слева. Настройки, Плеер переносит воспроизведение и переключение песен к левому краю плеера.
- **Лучшая картинка или производительность.** Главная спрашивает один раз, и после обновления тоже: переключайте и смотрите, как меняется небо за кольцом. Производительность оставляет стекло и все анимации и только делает небо и сцену менее плавными. Выбор хранится в Настройках, раздел «Анимация».
- **Обновление при каждом запуске.** Nuvo спрашивает github.com о новой версии при запуске и раз в 4 часа, пока включено «Обновляться автоматически», и предлагает её одним небольшим сообщением. «Позже» скрывает его до следующего запуска. Выключите «Проверять обновления при запуске» в Настройках, раздел «Обновления», и Nuvo будет спрашивать только по кнопке «Проверить».

**Обновление с 0.4.** Ваши настройки не меняются. В новых установках нотч включён в режиме «Автоматически», а автоусиление выключено.

### All changes

#### New

- Discover ring on Home: new songs under a sky from the cover
- Poster scene with a print background and poster lyrics; Print in characters
- Look choice previews Scene and Karaoke across the whole view
- Settings: 23 sections, search by other words in English and Russian, Ctrl+K jumps to a setting
- Navigation in a side rail: Settings, Theme, Navigation
- Player controls at the side: Settings, Player
- Update check on every launch, with an offer you can put off until the next start; Check for updates at launch turns it off (Settings, Updates)
- Find lyrics in the karaoke view and the track menu
- Lyrics model setting: Auto, Light (82 MB) or Full (264 MB)
- Add single music files, drop songs and folders anywhere on the window
- Spotify song links play, including spotify.link
- Look on this computer: Best visuals or Best performance, previewed on the live Home sky, asked once (upgraded profiles too) and kept in Settings, Motion
- Scene text colour (Auto, From cover or Custom) and text size (70 to 150 %) for every text style
- Host shells can read the current track, synced lyrics and up next over D-Bus, and play from up next (thanks @doctorsalamii)

#### Better

- Imports open the playlist at once and show the songs still matching
- Imports remember earlier matches and run twice as many searches at once
- The first Home shows one import line and four genre shelves that play at once
- Quick search finds SoundCloud songs and ranks like the search page
- Lyrics search forgives swapped fields and tagged upload titles
- Slowed and sped-up cuts get stretched lyric timing
- The next song starts caching after 3 s of play instead of 10 s
- Notch on Automatic by default: it shows while the window is hidden or minimized
- Auto gain off by default, and a limiter keeps EQ boosts from clipping in playback and clip export
- Tabs, filters, panels and the Scene editor share one motion
- The GNOME panel widget updates itself when Nuvo brings a newer one
- What's new shows the short notes in your language
- The Discover ring shows as soon as Home has a mix, offline too
- Slow starts fall through sooner: clients that need no warm-up go first, a silent YouTube client gets the next one started beside it, and SoundCloud refusals are known early
- Ctrl+K puts matching commands and settings above songs, so Enter runs them
- Queue rows rise one by one when the queue opens
- The Home sky moves all the time and eases into each song's colours, over the cover glow as in 0.4.0
- Covers glow clearly in light themes
- Library All shows songs from this computer
- Import progress shows in the toast at the bottom of the window
- Player panels open one at a time
- The karaoke switch, the edit pencil and the window buttons read over a Scene too
- Poster takes turns between narrow capitals and light italics phrase by phrase, with a large echo word behind most italic phrases
- Random per song can pick Poster for any song, also without word timing, and Poster is the second tile in the Scene studio
- Over a Scene, each karaoke control turns light or dark to read over the picture behind it
- Best performance keeps the glass and every animation; only the Home sky (10 fps) and the Scene (15 fps) move less smoothly

#### Fixed

- The Scene background no longer flashes between black and white
- A failed start says "No source could play it" instead of blaming your region
- The Library toolbar no longer covers its tabs in a narrow window
- Genre shelves on the first Home hold their place while they load
- One refused YouTube stream no longer shows the VPN message; a real block still does
- A playlist that is still importing opens from the Library and plays the songs already matched
- Skip messages and the stand-in hover follow the app language
- The karaoke view and Scene open over the Discover ring, not under it
- The karaoke view follows a seek made right after a line change
- Kinetic text stays inside its lyric box, and the look choice keeps its line above the prompt in every language
- The lyrics bar reads on light scenes
- The tour tip no longer covers New theme from this
- The Recognize sources fit one row in Russian
- Word by word no longer slides sideways when a line ends
- The Film effect adds black bars only when you raise its Letterbox slider
- Turning on offline mode over Home no longer shows the error screen
- The top bar stays visible after switching navigation back from the side
- Word by word stays inside the frame, also in Russian
- The lyrics bar keeps every label inside its frame, also in Russian at 1100 px
- A fresh install always starts the tour, even if Nuvo is closed right after confirming the recovery phrase

## 0.4.0

Songs you can watch now. Scene, Nuvo's own visual engine, draws each song to the beat while the words land as they are sung, and its clip studio turns any moment into a short video. This release also brings two editions, moving sound, lyrics that follow the version that plays, and every fix since 0.3.0.

- **Scene draws each song to the beat.** Open the lyrics view and pick Scene. Start from twelve ready scenes, or build your own from a background, up to three effects, a centrepiece and a text style.
- **A clip studio inside the player.** Pick a moment on the timeline and export MP4 in 9:16, 1:1 or 16:9, up to 4K at 60 fps. Your EQ, reverb and speed stay in the sound, and every frame carries a small "Made with Nuvo" mark.
- **Two editions, the same features.** Standard is the main download. Nuvo Encrypted keeps the library and the audio cache encrypted under a key in your system keyring.
- **Moving sound in 4D, 8D and 16D.** The music circles around your head on headphones, at three speeds. It sits in the Sound panel, on the Space tab.
- **Lyrics follow the version that plays.** A music video with a long intro no longer gets the album's timing, and Find lyrics in the lyrics editor searches by title and artist.
- **Notch placement.** Choose the screen, the side, the top edge, a gap and the stacking. On Hyprland and Sway the Notch sits below your bar.
- **Back goes back.** One press always plays the previous track.

**Updating from 0.3.** The update moves you to the Standard edition and converts your library on the first start: likes, playlists, lyrics and settings stay. To keep encryption, install the Nuvo Encrypted download instead.

Tell us what works and what breaks in [the chat](https://t.me/getnuvo_chat), on [Discord](https://discord.gg/rHz3dg9S9T) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

### По-русски

Песни, которые можно смотреть. Сцена, собственный визуальный движок Nuvo, рисует каждую песню в такт, а слова появляются, когда их поют. Студия сцены превращает любой момент в короткое видео. Ещё в релизе две версии, объёмный звук, текст под ту версию песни, что играет, и все исправления с 0.3.0.

- **Сцена рисует песню в такт.** Откройте текст песни и выберите «Сцена». Двенадцать готовых сцен или своя: фон, до трёх эффектов, центральный элемент и стиль текста.
- **Студия сцены прямо в плеере.** Выберите момент на таймлайне и сохраните MP4 в 9:16, 1:1 или 16:9, до 4K и 60 fps. Эквалайзер, реверб и скорость остаются в звуке, на каждом кадре небольшая метка «Made with Nuvo».
- **Две версии, функции одинаковые.** Стандартная версия - основная загрузка. Версия с шифрованием хранит библиотеку и кэш аудио зашифрованными, ключ лежит в системной связке ключей.
- **Объёмный звук 4D, 8D и 16D.** Музыка кружит вокруг головы в наушниках, на трёх скоростях. Он в панели звука, на вкладке «Объём».
- **Текст идёт за той версией, что играет.** Клип с длинным вступлением больше не получает тайминг альбома, а «Найти текст» в редакторе ищет по названию и исполнителю.
- **Место нотча.** Экран, сторона, верхний край, отступ и слой. В Hyprland и Sway нотч встаёт под вашу панель.
- **«Назад» значит назад.** Одно нажатие всегда включает предыдущий трек.

**Обновление с 0.3.** Обновление переводит на стандартную версию и при первом запуске переносит библиотеку: лайки, плейлисты, тексты и настройки остаются. Нужно шифрование - поставьте версию с шифрованием.

### All changes

#### New

- Scene, Nuvo's own visual engine: 12 ready scenes or your own
- Clip studio: MP4 up to 4K 60 fps, 9:16, 1:1 or 16:9, with your EQ and speed
- Standard and Encrypted editions, data converts on start
- Moving sound 4D, 8D, 16D, three speeds, Space tab
- Find lyrics by title and artist in the lyrics editor
- Notch placement: screen, side, top edge, gap, stacking
- Updates install on quit, plus Check for updates
- Right-click song menu on Home
- Telegram and Discord links in About
- Taskbar thumbnail buttons on Windows, NixOS support

#### Better

- Lyrics follow the cut that plays
- Back always goes to the previous track
- Home fills within seconds after the first picks, up to 15 picks
- The tour points at what it describes
- macOS: native window, Notch around the camera
- GNOME panel: larger controls
- Big local libraries import faster

#### Fixed

- SoundCloud starts at once
- Lyrics keep their place on pause
- A pause near the end no longer skips
- Hyprland fullscreen no longer turns on HDR
- Kaomoji no longer show as boxes
- Files with old-encoding names play
- Import never picks an instrumental
- Liked songs lists every song
- The Whisper model downloads once

## 0.3.1-beta.2

A beta with a reworked updater. Install on quit is checked by an automated test with the Linux AppImage and the Windows installer. Not checked yet: the Restart now button from start to finish, Windows arm64 and macOS.

- **Updates install when you quit Nuvo.** Before, a downloaded update installed only through the button in Settings, About. Restart now still installs at once.
- **Nuvo checks for updates on its own:** at start, every 4 hours and after waking from sleep. After a failed check it tries again at growing intervals, up to every 30 minutes.
- **Check for updates in Settings, About,** also with automatic updates off. The row shows whether Nuvo is up to date, downloading or ready.
- **The Windows portable .zip links to the release page** instead of installing a second copy.
- **The AppImage menu entry follows the new file** when an update renames it.

**Getting this beta.** Nuvo's updater offers only stable releases, so 0.3.1-beta.1 and older versions do not offer this beta: download it from the release page. Older versions keep their old updater and install a downloaded update only through the button in Settings, About.

Please report what works and what breaks in [the chat](https://t.me/getnuvo_chat) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

## 0.3.1-beta.1

A beta with fixes since 0.3.0. The macOS changes are checked in CI only and wait for a tester on a real Mac.

- **Recognize paces itself** to the service's limit, so a few recognitions in a row get an answer instead of failing as busy.
- **Import playlist stays in the Library toolbar,** next to Create playlist, after the first import.
- **Add lyrics shows progress** as it goes: the model download in percent, then the transcription phrase by phrase.
- **No white corner under the settings sheet** with a strong wallpaper blur or fade.
- **macOS: the native window frame,** with the traffic lights in the top bar and native full screen.
- **macOS: the Notch sits over the menu bar** and wraps the camera notch of a MacBook.
- **macOS: Discord status finds the desktop app.**

Please report what works and what breaks in [the chat](https://t.me/getnuvo_chat) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

## 0.3.0

The redesign release. Every screen of Nuvo is new, and everything merged since 0.2.10 and the 0.2.11 betas is in it.

- **A new interface.** A new top bar with search in it, Home, the search palette (Ctrl K), Library, album, artist and playlist pages, the queue, menus, dialogs, settings, toasts, the lock and crash screens and the welcome tour are all redrawn, with our own icon set. Settings are grouped into Player, Interface, Integrations and Application, each one scrolling page with a search on top.
- **Themes.** Nine themes with their own colours, Matcha and Blossom among them, an illustrated app icon for eight of them, and a soft cross-fade when you switch.
- **Wallpapers** work in the light theme too, and can be a photo, a GIF or a video. Video pauses when the window is hidden.
- **SoundCloud search.** Search SoundCloud directly, with YouTube and SoundCloud songs ranked in one list.
- **Imports.** Playlists from Soundiiz, TuneMyMusic, Google Takeout, XSPF and TXT files, and public Yandex Music playlists, albums and tracks by link. Imported songs are matched on YouTube and SoundCloud together.
- **Lyrics made on your computer.** Nuvo can time every word of synced lyrics, time plain lyrics, and write lyrics for songs that have none, with Whisper running locally.
- **Proxies.** Play, recognize and fetch through SOCKS5 proxies with a login, and check each service through the proxy with a plain hint on what to do.
- **Tools download by themselves.** yt-dlp, Deno and ffmpeg are fetched on every platform when needed.
- **Last.fm** shows the playing song as now playing.
- **Discord** shows the playing song by default.
- **Fixes.** The Notch sits at the top on KDE Plasma. Per-track loudness normalization works again. A YouTube stream that answers 403 gets a fresh link. SQLCipher is updated to 4.20 (RUSTSEC-2026-0502).

Linux and Windows are supported. macOS is supported, and we are looking for testers: please report what works and what breaks in [the chat](https://t.me/getnuvo_chat) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

## 0.2.11-beta.5

- **The song cover always shows in Discord,** and there is a Get Nuvo button on the card.
- **Larger GNOME panel controls** with a card tinted by the cover.
- **Notch buttons work on Windows.**
- **macOS builds are signed ad hoc** and open after Open Anyway in Privacy & Security.

## 0.2.11-beta.4

- **Move the window from the whole top band.** Drag anywhere along the top to move it, and double click to maximize. It works on Wayland too.

## 0.2.11-beta.3

- **The Notch stays out of your way.** It no longer takes the mouse outside its pill, and it is off until you turn it on.
- **Closing the window quits Nuvo,** unless you choose to keep it in the tray.
- **No console window on Windows.**
- **Security fixes.**

## 0.2.11-beta.2

- **No console window on Windows.** Nuvo no longer opens a black terminal next to the app.
- **Security fixes.** A slow-matching cover link pattern, incomplete tag stripping in lyrics translation, and an unchecked language lookup are fixed and covered by tests.
- **Code cleanup.** Fewer comments and dead code.

## 0.2.11-beta.1

A beta for testers: the first Windows and macOS builds of Nuvo, plus Linux and Chromebook.

- **Windows** x64 and arm64: installer and portable zip. **macOS** Apple silicon and Intel: dmg and zip. These builds have not been tried on real machines yet, and they are not signed.
- **Chromebook:** turn on Linux in ChromeOS settings, then install the Linux .deb for your processor.
- Fixes since 0.2.10: the key store builds on Windows, folder watching works on macOS, and file permissions are set only where the system supports them.

Please report what works and what breaks in [the chat](https://t.me/getnuvo_chat) or on [GitHub Issues](https://github.com/Ziuziuk-Denys/Nuvo/issues).

## 0.2.10

The first public release of Nuvo: a desktop music player that keeps your library encrypted on your own computer, with no account and no server of its own.

- **Library.** A local daemon keeps the library and the audio cache encrypted, behind a recovery phrase you write down once. Music folders are read with their tags and covers and watched for changes; songs you stream can be saved as files, and playlists exported.
- **Playback.** Gapless transitions, crossfade, a ten-band equalizer, loudness normalization, speed, pitch and reverb, a sleep timer and an A-B loop. One click on a song plays it in its list.
- **Lyrics.** Synced lyrics from LRCLIB, word-by-word karaoke, your own lyrics and timing offsets, and translation by a model running on your computer.
- **Discovery.** Mixes, radio and Home shelves worked out on your computer from what you play, with "Not interested" for a song, a version or an artist.
- **Imports and links.** Playlists from YouTube, SoundCloud, Spotify, Apple Music and Deezer links and from CSV, JSON and M3U files; pasted links and compact share links.
- **Desktop.** Nine themes, a colour editor, fonts, wallpapers and custom CSS with a safe mode; the Notch, a panel widget for GNOME, Plasma and Waybar, the tray, rebindable shortcuts, and English and Russian.
- **Statistics.** Listening history and yearly numbers, kept on your computer, with a switch that pauses them.

Linux (AppImage, deb, rpm) is supported. Windows and macOS builds are experimental and not signed yet.

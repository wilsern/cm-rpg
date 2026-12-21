// Optional room encounters. Each step offers three untimed choices and a hint.
const words = (en, ms, zh) => ({ en, ms, zh });
const step = (prompt, choices, answer, hint) => ({ prompt, choices, answer, hint });

export const W2_ROOM_MISSIONS = [
  {
    id: 'side-supplies', room: 'storage-cave', x: 125, y: 1410, minStage: 1, reward: [10, 6],
    task: words('Pack a ranger kit for the journey.', 'Sediakan bekalan renjer untuk perjalanan.', '为旅程准备巡守员的装备。'),
    steps: [
      step(words('It is dark inside the cave. What should go in your kit?', 'Gua ini gelap. Apakah yang patut dibawa?', '洞里很暗。你应该带什么？'),
        [words('Lantern','Tanglung','灯笼'), words('Bell','Loceng','铃铛'), words('Pillow','Bantal','枕头')], 0,
        words('Choose something that gives light.', 'Pilih sesuatu yang memberikan cahaya.', '选一件能照亮四周的东西。')),
      step(words('Both heroes need one flask. How many flasks do you pack?', 'Setiap wira perlukan satu botol. Berapa botol perlu dibawa?', '两位勇士各需要一个水壶。要带几个？'),
        [1, 3, 2], 2, words('Count one flask for each of the two heroes.', 'Kira satu botol untuk setiap wira.', '给两位勇士各数一个水壶。')),
      step(words('How can you take the supplies without leaving the cave messy?', 'Bagaimanakah kamu boleh mengambil bekalan dan menjaga kebersihan gua?', '怎样拿走补给，同时让山洞保持整洁？'),
        [words('Leave the boxes open','Biarkan kotak terbuka','让箱子开着'), words('Close the boxes','Tutup kotak','关好箱子'), words('Scatter the supplies','Sepahkan bekalan','把补给撒开')], 1,
        words('Leave the cave ready for the next ranger.', 'Sediakan gua untuk renjer yang seterusnya.', '让下一位巡守员也能方便地使用山洞。'))
    ]
  },
  {
    id: 'side-market', room: 'item-shop', x: 870, y: 1400, minStage: 2, reward: [18, 10],
    task: words('Help the fairy merchant pack a picnic basket.', 'Bantu peniaga pari-pari menyediakan bakul berkelah.', '帮精灵商人准备野餐篮。'),
    steps: [
      step(words('Put 3 red berries and 2 blue berries in the basket. How many berries are inside?', 'Masukkan 3 beri merah dan 2 beri biru. Berapakah jumlahnya?', '放入 3 颗红浆果和 2 颗蓝浆果。一共有几颗？'),
        [4, 5, 6], 1, words('Start at 3 and count two more.', 'Mula pada 3 dan kira dua lagi.', '从 3 开始，再数两个。')),
      step(words('Share 6 berries equally between two friends. How many does each get?', 'Bahagikan 6 beri sama rata kepada dua rakan. Berapa yang setiap rakan dapat?', '把 6 颗浆果平均分给两位朋友。每人几颗？'),
        [3, 2, 4], 0, words('Make two piles with the same number.', 'Buat dua kumpulan yang sama banyak.', '分成两份，每份一样多。')),
      step(words('One friend asks for water. Which item do you hand over?', 'Seorang rakan meminta air. Apakah yang kamu berikan?', '一位朋友想喝水。应该递给他什么？'),
        [words('A scarf','Selendang','围巾'), words('A basket','Bakul','篮子'), words('A full flask','Botol air penuh','装满水的水壶')], 2,
        words('Find the item they can drink from.', 'Pilih barang yang boleh digunakan untuk minum.', '找一件可以用来喝水的东西。'))
    ]
  },
  {
    id: 'side-spore-lab', room: 'mushroom-lab', x: 1090, y: 985, minStage: 2, reward: [24, 13],
    task: words('Sort the glowing spore samples for the mushroom keeper.', 'Asingkan sampel spora bercahaya untuk penjaga cendawan.', '帮蘑菇管理员整理发光的孢子样本。'),
    steps: [
      step(words('The jars go red, blue, red, blue. Which colour comes next?', 'Balang disusun merah, biru, merah, biru. Apakah warna seterusnya?', '瓶子的顺序是红、蓝、红、蓝。下一个是什么颜色？'),
        [words('Blue','Biru','蓝'), words('Yellow','Kuning','黄'), words('Red','Merah','红')], 2,
        words('Repeat the order of the first two colours.', 'Ulang susunan dua warna pertama.', '重复前两种颜色的顺序。')),
      step(words('There are 8 spores. The keeper uses 3. How many are left?', 'Ada 8 spora. Penjaga menggunakan 3. Berapa yang tinggal?', '有 8 个孢子。管理员用了 3 个。还剩几个？'),
        [5, 6, 4], 0, words('Count back three from 8.', 'Kira undur tiga daripada 8.', '从 8 往回数三个。')),
      step(words('Choose the jar that matches both clues. It is blue and holds 5 spores.', 'Pilih balang yang sepadan dengan kedua-dua petunjuk. Balang itu biru dan berisi 5 spora.', '选出符合两个线索的瓶子：蓝色，里面有 5 个孢子。'),
        [words('Red, 5 spores','Merah, 5 spora','红色，5 个孢子'), words('Blue, 5 spores','Biru, 5 spora','蓝色，5 个孢子'), words('Blue, 3 spores','Biru, 3 spora','蓝色，3 个孢子')], 1,
        words('Check the colour and the number together.', 'Semak warna dan bilangannya sekali.', '同时检查颜色和数量。'))
    ]
  },
  {
    id: 'side-pavilion', room: 'lakeside-pavilion', x: 1645, y: 695, minStage: 3, reward: [26, 14],
    task: words('Read the ripples to relight the pavilion lanterns.', 'Baca riak air untuk menyalakan semula tanglung astaka.', '读懂水波的线索，重新点亮湖畔亭的灯笼。'),
    steps: [
      step(words('Three small ripples meet one big ripple. How many ripples can you count?', 'Tiga riak kecil bertemu satu riak besar. Berapakah jumlah riak?', '三个小水波遇到一个大水波。一共有几个水波？'),
        [3, 4, 5], 1, words('Count the big ripple too.', 'Kira riak besar juga.', '别忘了数大水波。')),
      step(words('Listen to the order: quiet, loud, quiet, loud. What comes next?', 'Dengar susunannya: perlahan, kuat, perlahan, kuat. Apakah yang seterusnya?', '听顺序：轻、响、轻、响。接下来是什么？'),
        [words('Quiet','Perlahan','轻'), words('Loud','Kuat','响'), words('Two loud sounds','Dua bunyi kuat','两声响音')], 0,
        words('The sounds alternate.', 'Bunyi itu berselang-seli.', '两种声音轮流出现。')),
      step(words('Four lanterns are lit. Two more have just lit up. How many are shining now?', 'Empat tanglung menyala. Dua lagi baru dinyalakan. Berapakah jumlahnya?', '四盏灯笼亮着。又亮了两盏。现在亮了几盏？'),
        [7, 5, 6], 2, words('Add two to four.', 'Tambah dua kepada empat.', '在四的基础上再加二。'))
    ]
  },
  {
    id: 'side-energy-core', room: 'energy-core', x: 2390, y: 1045, minStage: 4, reward: [32, 16],
    task: words('Restore the crystal core by matching its power and shapes.', 'Pulihkan teras kristal dengan memadankan tenaga dan bentuknya.', '匹配能量与形状，修复水晶核心。'),
    steps: [
      step(words('The core needs 9 sparks. It already has 6. How many more does it need?', 'Teras perlukan 9 percikan. Sudah ada 6. Berapa lagi diperlukan?', '核心需要 9 道火花，已经有 6 道。还需要几道？'),
        [3, 2, 4], 0, words('Count from 6 up to 9.', 'Kira dari 6 hingga 9.', '从 6 数到 9。')),
      step(words('Which shape fits a slot with three straight sides?', 'Bentuk manakah yang muat dalam ruang dengan tiga sisi lurus?', '哪个形状能放进有三条直边的槽里？'),
        [words('Circle','Bulatan','圆形'), words('Square','Segi empat sama','正方形'), words('Triangle','Segi tiga','三角形')], 2,
        words('Count the sides of a triangle.', 'Kira sisi segi tiga.', '数一数三角形的边。')),
      step(words('Two crystals each send 4 sparks. How many sparks reach the core?', 'Dua kristal masing-masing menghantar 4 percikan. Berapa percikan sampai ke teras?', '两颗水晶各送出 4 道火花。核心收到几道？'),
        [6, 8, 9], 1, words('Add four and four.', 'Tambah empat dan empat.', '把两个四相加。'))
    ]
  },
  {
    id: 'side-canopy-dock', room: 'canopy-dock', x: 810, y: 520, minStage: 6, reward: [26, 13],
    task: words('Get the canopy crossing ready for the next travellers.', 'Sediakan lintasan kanopi untuk pengembara seterusnya.', '为接下来的旅人准备好树冠通道。'),
    steps: [
      step(words('For each of two posts you need one rope. How many ropes do you need?', 'Setiap satu daripada dua tiang perlukan satu tali. Berapa tali diperlukan?', '两个柱子各需要一根绳子。一共需要几根？'),
        [3, 1, 2], 2, words('Give one rope to each post.', 'Sediakan satu tali untuk setiap tiang.', '每个柱子分一根绳子。')),
      step(words('The marker order is leaf, moon, star. Which marker is in the middle?', 'Susunannya ialah daun, bulan, bintang. Penanda manakah di tengah?', '标记依次是树叶、月亮、星星。中间是哪一个？'),
        [words('Moon','Bulan','月亮'), words('Leaf','Daun','树叶'), words('Star','Bintang','星星')], 0,
        words('The middle marker comes after the leaf.', 'Penanda tengah datang selepas daun.', '中间的标记在树叶后面。')),
      step(words('A friend is still behind you. What should you do before leaving the dock?', 'Seorang rakan masih di belakang. Apakah yang patut dibuat sebelum meninggalkan dermaga?', '朋友还在后面。离开码头前应该怎么做？'),
        [words('Leave alone','Pergi sendirian','独自离开'), words('Wait for your friend','Tunggu rakan','等等朋友'), words('Hide the map','Sembunyikan peta','把地图藏起来')], 1,
        words('Make sure everyone is ready to cross.', 'Pastikan semua orang bersedia untuk menyeberang.', '确认大家都准备好过桥。'))
    ]
  },
  {
    id: 'side-sky-walk', room: 'sky-walk', x: 1085, y: 535, minStage: 6, reward: [34, 17],
    task: words('Read the stepping-stone signs to cross the sky path.', 'Baca tanda batu loncatan untuk melintasi laluan langit.', '读懂踏石上的标记，穿过天空小径。'),
    steps: [
      step(words('The stones are numbered 2, 4, 6, __. Which number is missing?', 'Batu bernombor 2, 4, 6, __. Nombor manakah yang hilang?', '踏石的号码是 2、4、6、__。缺少哪个数字？'),
        [7, 8, 10], 1, words('Add two each time.', 'Tambah dua setiap kali.', '每次加二。')),
      step(words('Take one step left, then one step right. Where are you now?', 'Ambil satu langkah ke kiri, kemudian satu langkah ke kanan. Di manakah kamu sekarang?', '先向左一步，再向右一步。现在你在哪里？'),
        [words('One step left','Selangkah ke kiri','左边一步'), words('One step right','Selangkah ke kanan','右边一步'), words('Back where you started','Kembali ke tempat mula','回到起点')], 2,
        words('The second step reverses the first.', 'Langkah kedua membalikkan langkah pertama.', '第二步和第一步方向相反。')),
      step(words('Choose the sign showing a star followed by a leaf.', 'Pilih tanda yang menunjukkan bintang diikuti daun.', '选择先是星星、然后是树叶的标记。'),
        ['★ → 🍃', '🍃 → ★', '★ → ☾'], 0, words('Look at the first and second symbols.', 'Lihat simbol pertama dan kedua.', '看看第一和第二个符号。'))
    ]
  },
  {
    id: 'side-sanctuary', room: 'spirit-sanctuary', x: 545, y: 256, minStage: 8, reward: [60, 28],
    task: words('The Heart Tree is safe. Help Elder Willow prepare the forest celebration.', 'Pokok Hati kini selamat. Bantu Tetua Willow menyediakan sambutan hutan.', '心之古树平安了。帮柳树长老准备森林庆典。'),
    steps: [
      step(words('How many Spirit Leaves did you bring back to the Heart Tree?', 'Berapa Helai Daun Roh telah kamu bawa pulang ke Pokok Hati?', '你为心之古树找回了几片灵叶？'),
        [3, 5, 4], 2, words('Remember the four places that held Spirit Leaves.', 'Ingat empat tempat yang menyimpan Daun Roh.', '想想藏着灵叶的四个地方。')),
      step(words('Elder Willow brings 5 lanterns and the fairy brings 5 more. How many can you hang?', 'Tetua Willow membawa 5 tanglung dan pari-pari membawa 5 lagi. Berapa yang boleh digantung?', '柳树长老带来 5 盏灯笼，精灵又带来 5 盏。可以挂几盏？'),
        [10, 9, 11], 0, words('Add five and five.', 'Tambah lima dan lima.', '把两个五相加。')),
      step(words('Which message should welcome new heroes to the restored forest?', 'Mesej manakah patut mengalu-alukan wira baharu ke hutan yang dipulihkan?', '哪句留言适合欢迎来到森林的新勇士？'),
        [words('Keep every lantern for yourself','Simpan semua tanglung sendiri','把所有灯笼留给自己'), words('Help each other along the way','Saling membantu sepanjang perjalanan','一路上互相帮助'), words('Leave your friends behind','Tinggalkan rakan kamu','丢下你的朋友')], 1,
        words('Think about how friends helped you on this adventure.', 'Fikirkan bagaimana rakan membantu kamu dalam pengembaraan ini.', '想想朋友们在冒险中是怎样帮助你的。'))
    ]
  }
];

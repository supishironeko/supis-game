/* Tebak Kata: tebak kata bahasa Indonesia dari warna dan lambang tiap huruf.
   Isi berkas: daftar kata, aturan ronde (bisa diuji di Node), lalu layar dan otak AI. */
(function () {
  'use strict';

  const { Supis } = window;

  /* Kata jawaban menurut golongannya. Golongan bisa dibeli sebagai petunjuk. */
  const GOLONGAN = {
    'Hewan': `kuda sapi ayam ikan ular lele rusa tuna unta kera kutu ulat paus gajah semut lalat bebek angsa domba tikus badak macan singa
      buaya siput cicak katak lebah udang panda koala zebra elang belut kerang kucing burung kerbau kancil jerapah kelinci
      beruang capung rayap nyamuk harimau komodo merpati merak bangau kadal lintah cacing kumbang kambing banteng musang tupai landak
      pinguin penyu walrus gurita kasuari kecoak`,
    'Makanan dan minuman': `nasi roti susu kopi soto sate tahu tempe gula kuah keju saus abon madu jamu sagu telur bubur sirup selai bakso rujak sayur garam
      cabai bumbu daging kerupuk rendang ketupat lontong lemper gudeg santan tepung mentega permen cokelat sambal acar puding biskuit
      pempek gulai kecap lemak ragi pepes donat asinan manisan minuman makanan sarapan camilan adonan pecel cuka serabi kuaci`,
    'Tumbuhan': `padi sawi apel daun akar biji buah duri jati jahe lada pala leci labu jeruk nanas salak pohon bunga bambu mawar tomat wortel
      jagung kurma bayam terung pisang mangga pepaya kelapa durian anggur melon manggis melati anggrek kentang kedelai rumput ranting
      batang kaktus teratai cengkih kunyit pandan serai lumut jamur pinus kacang kapas rotan nangka sirsak markisa delima bawang
      seledri selada kemangi kencur benih tunas getah kelopak`,
    'Bagian tubuh': `mata gigi kaki hati kuku dagu bahu pipi otak urat alis bulu jari muka lidah bibir leher perut darah kulit wajah siku lutut sendi
      rusuk kumis rambut hidung telinga tangan tulang jantung lambung ginjal telapak dahi kepala lengan janggut paru betis tumit
      pelipis tengkuk rahang gusi otot saraf kening jempol sayap ekor tanduk paruh`,
    'Benda': `meja sapu buku pena tali batu kayu kaca besi palu paku peta kado dadu bola tisu sofa oven guci obor uang koin kuas helm jala
      kail pipa pita emas kursi lampu pisau sisir sabun ember gelas wajan panci garpu kunci kipas jarum lilin korek kasur tikar piring
      sendok lemari payung cincin benang senter cermin bantal guling karpet kompor gayung kertas pensil gunting gergaji selimut kamera
      telepon boneka mainan kalung gelang permata mutiara berlian ransel koper dompet amplop majalah koran kamus lukisan patung
      lonceng kompas jangkar layar dayung cangkul sekop tangga karung kardus botol kaleng mangkuk cangkir teko termos nampan baskom
      handuk sikat spons obeng tang baut kabel baterai magnet roda mesin robot radio kelambu tongkat bendera medali piala mahkota
      pedang perisai panah busur meriam hadiah tiket paspor stempel kapur papan rantai`,
    'Rumah': `atap rumah pintu dapur kamar pagar tirai jendela dinding lantai tembok teras loteng plafon genting halaman garasi gudang keran
      sumur ubin tiang bilik serambi pondok gubuk`,
    'Pakaian': `topi baju kaus dasi syal kain saku jaket batik sarung celana kemeja sepatu sandal kebaya seragam sabuk gaun kancing mantel jubah
      rompi piyama kerah busana`,
    'Tempat': `kota desa toko bank laut aula kafe kios taman jalan pasar pulau kolam sawah hutan kebun danau bukit candi hotel sungai pantai
      gunung lembah masjid gereja istana sekolah kantor pabrik bengkel warung stasiun bandara museum penjara apotek klinik kampus
      asrama ladang gurun teluk selat benua negara stadion pura wihara dermaga rawa tebing jurang parit waduk trotoar kampung dusun
      bioskop kandang`,
    'Alam': `awan bumi asap debu lava arus suhu udara hujan angin salju petir kilat bulan embun kabut ombak pasir tanah gempa badai topan
      bintang pelangi mentari planet meteor cahaya guntur banjir lumpur lahar kawah cuaca iklim angkasa samudra gerhana langit kerikil
      karang mineral minyak galaksi komet satelit orbit gletser longsor`,
    'Waktu': `pagi sore hari usia abad lusa dini esok siang malam senja fajar tahun menit detik kapan besok pekan musim minggu kemarin nanti
      selalu sering jarang subuh kemarau liburan jadwal zaman tanggal`,
    'Sifat': `baik rapi kuat lucu baru lama kaya sepi asam asin muda jauh luas aman siap adil rata biru ungu besar kecil tipis tebal berat
      cepat murah mahal ramai sunyi indah manis pahit pedas gurih tawar panas sejuk basah kotor halus kasar keras lunak tajam jujur
      sabar rajin malas tinggi rendah dekat dalam penuh lebar dangkal miskin cantik tampan hangat dingin kering bersih lembut tumpul
      pintar cerdas berani ringan lambat sempit kosong terang gelap hijau merah hitam putih kuning jingga bulat lurus miring bengkok
      licin lentur rapuh kokoh mudah sulit susah benar salah unik langka megah mewah ramah sopan santun cermat teliti lincah gesit
      tangguh tekun mandiri hemat boros kreatif modern kuno segar layu matang mentah harum busuk bening keruh sehat subur padat
      longgar mungil raksasa rumit praktis penting populer rahasia nyata palsu`,
    'Perasaan': `ragu malu takut yakin sedih marah rindu cinta benci haus lapar lelah letih sakit bahagia senang gembira kecewa bangga sayang
      cemas gelisah bosan kagum heran kaget terharu kantuk kenyang tenang damai kesal dendam harapan percaya syukur ikhlas tulus gugup
      lega riang puas`,
    'Kegiatan': `beli jual main baca lari cuci tawa bawa buka beri sapa ikut naik cari makan minum tidur duduk jatuh nyanyi tulis masak senyum
      tangis mimpi kerja tutup ambil kirim lihat dengar peluk tanya jawab turun masuk keluar pergi datang pulang kembali lompat renang
      terbang potong angkat dorong tarik pukul tendang lempar tangkap simpan pinjam bayar hitung ukur belajar bekerja bermain berlari
      membaca menulis menari mencari membeli menjual memasak memberi membawa menjaga melihat menyapu mencuci melukis menanam berdiri
      berbagi bertemu berdoa tertawa menang kalah latihan ujian lomba rapat pesta mandi bangun panjat dekap rawat sebar tanam
      panen giling goreng rebus kupas bakar aduk jahit pasang lepas ikat gali siram jemur jaga antre tukar pilih susun gambar periksa
      undang tunggu tolong`,
    'Orang': `guru ayah adik bibi anak bayi raja ratu juri koki tamu tuan nenek kakek paman teman kakak sopir pilot hakim wasit atlet kasir
      lurah camat murid siswa warga kawan dokter petani polisi penari pelaut pemain tukang satpam bupati nelayan tentara perawat
      penulis pelukis menteri pelajar sahabat penyair pemandu penjual pembeli saudara sepupu masinis montir arsitek ilmuwan pesulap
      badut remaja dewasa manusia pekerja pelatih juara pramuka peserta`,
    'Seni dan hiburan': `lagu nada foto film gong drum puisi cerita gitar biola musik suling wayang gamelan rebana kendang piano lukis tarian komik novel
      dongeng pantun sulap sirkus konser melodi irama lirik karya ukiran topeng legenda teater lawak catur`,
    'Kendaraan': `kapal kereta sepeda mobil motor becak perahu pesawat sampan rakit gerobak roket traktor truk bemo delman bajaj
      `,
    'Ilmu dan pelajaran': `angka huruf kata kalimat bahasa sejarah biologi fisika kimia sains hukum ekonomi budaya agama ilmu rumus soal nilai persegi
      garis sudut titik jumlah kurang tambah bagi kali tugas rapor ijazah teori contoh jawaban judul catatan bacaan`,
    'Bilangan dan ukuran': `satu tiga empat lima enam tujuh delapan puluh ratus ribu juta meter liter gram lusin separuh pertama kedua ketiga banyak sedikit
      semua panjang ukuran jarak`,
    'Kehidupan sehari-hari': `kabar pesan surat berita janji alasan bantuan pilihan masalah rencana impian tujuan hasil usaha harga diskon belanja gaji modal
      untung rugi pajak utang izin aturan merdeka rukun mudik takbir ibadah salam maaf selamat acara kejutan tamasya kemah wisata
      sepak voli tenis senam karate silat panahan`,
  };

  /* Kata dasar lain yang boleh dipakai menebak, tapi tidak pernah jadi jawaban. Bentuk berimbuhannya disusun di bawah. */
  const TEBAKAN = `abai abang abdi abjad absah absen abses abstrak acak acung ada adab adat adegan adem adon adu aduh afiat agak agar agas agen agenda agung agustus ahad
    ahli aib air ajaib ajak ajang ajar ajeg ajek aju akad akal akan akhir akibat akrab akrilik aksara aksen akses aksi aktif aktor aktual akur alam alamat
    alang alarm alat album alhasil alih alinea alir aljabar alkohol almanak almari alot alpa alpukat alun alur alus amal amanah amara amarah amat ambang
    ambar ambing ambisi ambruk amis ampas ampela ampuh ampun amuk anai ancam ancang andai andal andil aneh aneka angan angker angket angkut angsur aniaya
    anjal anjing anjur anjuran antap antar antara antena anti antik antri anut anyam anyar apa apabila apalagi apik apit april apung arab arah arak arang
    arca area arena argo arif arloji armada aroma arsip artikel artis arung arwah asah asal asar asas asing asisten asli asma asmara aspal aspek asuh
    asyik atas atasan atau atlas atom atribut atur audio audit autis avokad awak awal awam awas awet ayak ayat ayo ayun azab azan babak babat babi babu
    badan bagai bagan bagasi bagian bagus bahan bahas bahaya bahkan bahwa baja bajak bajik bak bakal bakat bakau baki bakmi bakti baku bala balada balai
    balap balas balik balita balkon balok balon balsem balut ban bandar bandel banding bandit bandul banget bangir bangkai bangkit bangku bango bangsa
    bangsal banjar bantah bantai banting bantu bapak baper barak barang barat barel baris barisan barter basa basi basis basket basmi basuh bata batagor
    batal batas batin batok batuk bau baur bawah bawal bawel bayang bazar beban bebas becek beda bedah bedak bedil bedug begal begini begitu bejana bejat
    bekal bekam bekas beku bela belah belai belaka belang belas belia beliau beling belit beliung belok belukar belum bemper benak benam bendung bengong
    bensin bentang benteng bentuk bentur berai beranda berang beras berkah berkas berkat bersin bertih besan besuk beta betah betet betina beton betot
    betul biadab biak biang biar biara biasa biaya bibit bicara bidak bidan bidang bidik bijak bijih bikin bila bilang bilas bimbang bimbing bina binasa
    binatu bingkai bingung bintik bioma bisa bisik bising bisnis bisu bisul bius blangko blender blok blus bobok bobot bocah bocor bodi bodoh bogem bohlam
    bohong bokor boks bolak boleh bolong bolos bolu bon bonbon boncang bondong bongkar bongkok bonsai bonus bopeng bor borong botak botani boyong boyot
    brankas brokoli brosur bruto buai bual buana bubuk bubung budak bude budi bugar buih bujang bujuk bujur bukan buket bukti bulir bulog buluh bumbung
    bumper buncis buncit bundar bungkam bungkuk bungkus bungsu buntal bunting buntu buntut bunuh bunyi buram burger burik buritan buron bursa buru buruh
    buruk busa busi busung buta butik butir butuh buyar buyut cabang cabik cabut cacah cacar cacat caci cadang cadar cadas cadel cagar cair cairan cakap
    cakar cakep cakram cakup calo calon campak campur campus canda candu canggih cangkok cantel cantum cap capai capek cara carik carut cas cat catat
    catut cawan cawat cebol cebong cebur cecap cedera cegah cegat cekak cekam cekat cekatan cekcok cekik ceking cekung cela celah celaka celemek celeng
    celetuk celoteh celup cemara cemooh cempaka cendana cendol cengang cengar centang centil ceplok cepuk cerah cerai ceramah cerca cerek cerewet ceria
    cermai cerna ceroboh cerpen ceruk cetak cetar cetus cewek chip cicil cicit ciduk cihuy cikal cincang cindera cipta ciri cita citra coba coblos cocok
    codet colek colok combro comot condong congkak congor contek copet copot corak coret corona corong cowok cubit cucu cucur cucut cuil cukup cukur culas
    culik cuma cuman cumi cungkil cuplik curah curai curam curang curi curiga cuti dada dadak dadar daerah daftar dagang dahaga dahak dahan dahlia dahsyat
    dahulu dakwa dakwah dalang dalih dalil damar damba dampak damping damprat dan dana dandan dangdut danton dapat dara darat dari daring dasar data datar
    dataran datuk daur dawai dawet daya dayang debar debat debil debit debitur debur debus dedak dedaun degup dekan dekil dekor deli delik demam demi demo
    demon dempul denah denda dengan dengki dengkul dengkur dentang dentum depak depan depot derajat deras deret derita derma dersik desah desain desak
    desas desis detail detak deteksi dewa dewan dewi dia dialek dialog diam diare didih didik didikan digital diktat dikte dinamit dinamo dinas dinasti
    dipan diploma direksi diri disko diskusi distrik divisi doa dobrak dodol dokumen dolan dolar domain dominan domino doping dosa dosen dosis draf drama
    drone dua duafa duda duet duga dugaan duhai duit duka dukun dukung dungu dunia dupa dusta duta duyung eceran edan edar edisi editor edukasi efek
    efisien egois egrang ejaan ejek eksim eksis eksotis ekspor ekstra elak elastis elite elok elpiji emak emban embus emosi empal empang empas empedu
    emping empuk enak enau encer encok endap energi engah enggak enggan engkau engkol engsel entah entas enteng erang erat eropa erosi erti esa esai
    eskrim estafet estetik etalase etika etos fakir faksi fakta faktor faktur famili fana fantasi farmasi fasih fatal fatwa fauna favorit figur fiksi
    filter final firasat firaun firma flora fokus folder fondan fondasi formal formasi format forum fosil fragmen frasa fungsi gabah gabung gabus gadai
    gading gadis gado gaduh gaek gagah gagak gagal gagang gagap gagas gagasan gaib gairah gait galah galak galang galau gambang gambus gambut gamit
    gampang gamping ganas ganda gandeng gandum gang ganggu ganja ganjal ganjar ganjil gantang ganti gantung gapai gapit gapura garang garap garda gardan
    gardu gariang garing garuda garuk gas gasak gasebo gasing gatal gaul gaung gawang gawat gaya gebuk gede gegas geger gelagap gelagat gelak gelar
    gelatik gelato geledah geledek gelegar geleng geli gelitik gelora gemar gemas gembala gembok gembul gembung gembur gemetar gempal gempar gempita
    gempur gemuk gemuruh genang genap gencar gendang gendong gendut genggam gengsi genit genre gentar gentong gerabah gerah geraham gerak gerakan geram
    gerbang gerbong gerilya gerimis gerinda gerobok gersang gertak gerutu gesek geser getar getir getok getol giat gigih gigit gila gilas gilir giliran
    gincu giur giwang gizi glamor global goda godaan gogok gokar golek golok golong goncang gondok gores gorila gosip gosok gosong got goyah goyang grafik
    granat gratis greget grosir grup gua gubah gugat gugur gugus gulat gulir gulma gulung gumam gumoh gumpal guna guncang gundah gunduk gundul gurame
    guratan gurau guruh gusar gusti gusur habis habitat hadang hadap hadapan hadir hafal hajar hajat hak hakikat hakiki hal halal halang halau halo halte
    haluan hama hamba hambar hambat hamil hampa hampar hampir hamster hancur handai handal hangus hantam hantar hantu hanya hanyut hapus haram hardik
    harkat harpa hart harta haru harus hasrat hasut hebat hektar hela helai helat hendak hening hentak henti herbal heroik hewan hias hiasan hibah hibur
    hiburan hidang hidran hidup hikayat hikmah hilang hilir himbau himpit himpun hina hindar hingga hinggap hirup hisap hiu hobi hoki honor hormat horor
    hubung hujat hulu humas humor huni hunus huru hutang iba ibarat iblis ide ideal idola ijab ijo ikal iklan ikon ikrar ilalang iler ilham imam iman
    imbang imbas imbau impas impit impor imut inap incar inci indeks indera indigo indra induk infeksi info ingat ingin ingkar ingus ini injak injil
    inovasi insaf insan insang instan intai intan intel intens inti intim intip ipar iri irigasi iring iringan iris ironi isap iseng isi isolasi istri isu
    isya isyarat itik itu jabar jabat jabatan jagal jagat jago jagoan jaguar jahanam jahat jahil jaja jajan jajar jaksa jalar jalin jalinan jalur jam
    jamaah jamak jamban jambang jambore jambret jambu jambul jamin jaminan janda jangan janggal jangka jangkau janin jantan januari janur jaring jas jasa
    jasad jasmani jatah jawara jawi jaya jebak jebakan jeblok jeda jegal jejak jejaka jejer jelaga jelajah jelang jelas jelata jelek jeli jelita jelma
    jemput jemu jenaka jenazah jenggot jengkel jenguk jenis jenjang jentik jenuh jepang jepit jera jerami jerat jerawat jerit jernih jeroan jeruji jidat
    jihad jijik jika jilat jilid jimat jinak jinjing jins jiplak jitak jitu jiwa jodoh joget joki jomblo jompo jongkok jorok jotos jua jualan juang jubir
    judi juli juluk julukan jumat jumbo jumpa jungkit juni junior junjung juragan jurnal jurus jurusan justru kabin kabul kabur kacau kadang kader kafan
    kafir kaftan kagok kaidah kaisar kait kaji kajian kakao kakap kakas kaku kala kalang kalap kalau kalbu kaldu kalian kaliber kalsium kami kamis kamp
    kampak kamper kampiun kan kanal kanan kancah kancut kandas kandung kanguru kanker kano kanopi kantin kantong kanvas kapak kapital kapsul kapten karam
    karat karcis karena karet karib karier karies karma karsa karton kartu kartun karunia kas kasa kasat kasidah kasih kasihan kasino kasta kasus katalog
    katarak katun katup kaum kawat kawin kawul kayuh kebab kebal kebas kebat kecam kece kecipak kecoh kecuali kecup kecut kedai kedap kedasih kedip kedok
    kejam kejang kejar kejut kekal kekang kekar kekasih kelabu kelahi kelak kelakar kelam kelas kelewat kelip keliru keloid kelola kelop keluh keluhan
    kemas kemasan kemban kembang kembar kembung kemelut kemih kempes kemudi kena kenal kenalan kenan kenanga kenapa kencan kencang kendala kendali kendara
    kendi kendur kenop kental kentara kentut kepak kepal kepang kepepet kepik keping kepul kepung kerabat keramas keramat keramba keramik kerap kerat
    kerdil keren keripik keriput keris kernel kernet kerong kerucut keruk kerumun kerut kesan kesemek ketam ketan ketat ketel ketela ketiak ketik ketuk
    ketus khas khayal khianat khidmat khilaf khotbah khusus kiai kias kiasan kibar kibas kiblat kidal kidul kijang kikil kikir kikis kikuk kilang kilap
    kilau kilo kimono kincir kinetik kini kiper kira kiri kiriman kisah kisar kismis kisruh kita kitab klakson klan klasik klausa kliping klorin klub
    kluster knalpot koalisi kobar kobra kocak kocok kode kodok koil kokok kokpit kolak kolase kolega koleksi kolom kolonel kolong koloni komando komedi
    komit kompak kompres kondang kondisi kondor konflik kongsi konsep konsul kontak kontan konten kontes kontra kontrak kontras kontrol kopling kopra
    koprol korban koreksi koridor kornea kornet koroner korosi korset korupsi kosmos kostum kotak kotoran krayon kreasi kredit kremes krim krisis kristal
    kritik kriya kroket kronis kuala kuali kuasa kubah kubis kubu kubur kuburan kucur kudeta kuil kukuh kukus kulai kulak kuli kuliah kuliner kulkas
    kultur kumal kuman kumat kumpul kumuh kunang kuncup kunjung kuota kupang kuping kupon kupu kura kuras kurban kurir kursor kursus kurung kurus kusam
    kusen kusir kusta kusut kutang kutek kutip kutipan kutub kutuk kutukan kuyup kwetiau laba label labil labirin lacak laci ladam ladeni laga lagak lagi
    lagian lahan lahap lahir lain laju laki laknat lakon laksana laku lalai lalap laler lali lalu lamar lamaran lambai lamban lambang lamin lampau lampion
    lampir lamun lamunan lancang lancar lancip landai landas langgan langgar langkah langsat lanjut lansia lantang lantas lantik lantun lap lapang lapis
    lapisan lapor laporan laptop lapuk larang laras larik laris larut larutan larva laser laskar laso latah latar lateks laten latih latin laundri laung
    lautan lawan lawat layak layan layanan layang layat lazim lebam lebaran lebat lebih lebur leceh lecet lecut ledak ledakan ledek ledeng legam legit
    legong leka lekang lekas lekat lekuk lelaki lelang leluasa lelucon leluhur lema lemah lemas lembab lembaga lembap lembar lembing lembur lemon lempeng
    lempung lengah lengang lengkap lengket lensa lentera lentik lepra lepuh lerai lereng lesehan lesu lesung letak letus letusan levis lewat lezat liar
    libur licik lidi lift lihai lilit limas limbah limbung limpa limpah limun lindung linen linggis lingkar lintas linu lipan lipat lipatan lipstik liput
    liputan lirih lisan listrik liuk liur loak lobak lobi logam logat logika logis logo lokal lokasi loker loket lokus lolong lolos lombok loncat longok
    lori lorong los losmen lotek lotion lotre lotus loyal loyang loyo luang luap luar luasan lubang luber lubuk lucut ludah lugas lugu luhur luka luluh
    lulur lulus lulusan lumas lumat lumba lumbung lumpang lumpia lumpuh lunas luncur lungsur luntur lupa lupis luruh lusuh lutung luwes mabuk madani madya
    magang magis magma magrib maha mahir majikan maju maka makalah makam makar makian makmur makna maksud malah malang maling mampir mampu mana mandat
    mandek mandor manfaat mangkal mangkir mangkok mangsa manik manikam manja mantan mantap mantra manula mapan marak maraton maret marga marmer marmut
    masa masam masih masker massa massal masukan mati matras maut mawas mayat mayones mayor mebel media medis megap mekanik mekar melar melarat melek
    meleset memang menantu menara mendoan mendung mengapa mentok menu merana merang mercon merek mereka meriah merica mesiu mesjid meski mesra mesti
    meterai metode metro migrasi mikro mikroba milik militer mimbar mimik minat minder mini minim minimal minus mirah mirip misal misi misil mistar
    misteri mistik mitos mitra model modem modis moga mogok mohon molek momen momok monitor monoton montase monumen moral mosaik motel motif moto muai
    mual muara muat muatan muazin mubalig mubazir mudarat mudi mufakat mujur mukena mukim mula mulai mulas mulia mulus mulut mumi munajat muncul mundur
    munggah mungkin mungkir muntah murai mural murni murtad murung musafir musibah musisi muslim muslin musnah musuh mutan mutasi mutlak mutu nabati nabi
    nadi nadir nafas nafkah nafsu naga nah nahas nahkoda naif najis nakhoda nalar naluri nama namun nanah nanar napas napkin narasi narkoba nasab nasal
    nasib nasihat naskah natal natural naung nazar negatif nekat nenas neon neraca neraka nestapa netra netral ngarai ngengat ngeri niaga nias niat nihil
    nikah nikmat nila ningrat nisan niscaya nista niur nominal nomor nona nonton norma normal nota notaris notasi notula nuansa nuklir nur nusa nutrisi
    nyala nyaman nyana nyaring nyaris nyawa nyeri nyiur nyonya oasis obat objek obral obrol obrolan obyek ode ojek oktaf oktan oktober olah olahan oleh
    oles oli olok omel omelan omong omongan ompong omset omzet oncom onde ongkang ongkos ongol onta opak opera operasi opini oplah opname opor optik
    optimal optimis orang oranye orator orde oren organ organik orkes orok oseng otonom otoped oval ovarium pacar pacu pada padahal padam padan padang
    padu paduan paha pahala paham pahat pailit pajang pak pakaian pakan pakar pakde pakem paket pakis paksa paksaan paksi pakta palang palem palet paling
    palka palung pama pamer pameran pamit pamor panca pancar pancing pancung pancur pandai pandang pandemi panel panggil panggul pangkal pangkas pangkat
    pangku pangsa pangsit panik panitia panjar pantang pantas pantat pantau panti pantul papar paparan papas papaya paprika para paraf parah paralel
    parang paras parasit parasut parau pare parfum paria parkir parodi partai parut pasak pasal pasca pasien pasif pasrah pasta pasti pasuk pasukan patah
    patahan paten pati patin patok patokan patri patroli patuh patut paut pawai pawang payah payau payet pecah pecahan pecandu peci pecut peda pedal pedih
    peduli pegal pegang pegas pegawai pejabat pejal pekak pekat pekik pelan pelana pelat peledak pelepah pelik pelita pelopor peluang peluh peluit pelupa
    pelupuk peluru pemali pemuda pemudi penat pencak pencar pendam pendapa pendar pendek pening peniti penjuru pentas pentol pentung penyok peon pepatah
    perah perak peran perang perban perca percik percuma perdana perdu peredam pergola peri periang perigi perih perihal periode peritel perkara perkasa
    perlu permai pernah pernak pernik peron pers persen persis pertiwi perwira pesek pesisir pesona petak petaka petang petasan petik petinju petua petuah
    piagam pianika piatu pidana pidato pigura pihak pijak pijar pijat pikat piket pikir pikiran piknik pikul pikun pilar pilek pilin pilu pimpin pinang
    pincang pindah pinggan pinggir pinggul pingsan pinta pintal pintas pion pipih pirang pirus pisah pitam piutang plasma plastik platina pleno plester
    podium poin pojok pokok pola polemik poles polip polis polos polusi pompa pondasi poni popok pora porak pori poros porsi portal pos posisi positif
    posko poster postur potas potensi potret praktik pralon prangko prem preman presisi pria pribadi pribumi prima prinsip printer prisma produk profesi
    profil program prosa proses protes proton proyek puak puasa pucat pucuk pudar pugar puing puja pujian pukat pukis pukulan pula pulas pulih pulpen
    pulsa puluhan pulut puma pun punah punai puncak pundak pundi puntung punya pupuk purba purnama pusaka pusar pusara pusat pusing puspa pustaka putar
    putaran puti putik puting putra putri putus putusan puyeng puyuh qari quran raba rabat rabies rabu racik racun radang radar radiasi radius raga ragam
    rahim rahmat raih rajah rajam rajut raket raksa rakus rakyat ramadan ramal ramalan rambah rambat rambu rampas ramping rampok rampung ramu ramuan rana
    rancang rancu randu rangka rangkai rangkap rangkul rangkum ranjang ransum rantau ranum rapal rapih ras rasa rasi rasio rasul ratap ratapan raung raup
    raut rawan rawit raya rayu rayuan razia reaksi rebah rebung rebut reda redaksi redam redup regu reguler rehat rejeki reka rekam rekaman rekan rekat
    rekor rela relawan reli relief religi relung remah remang rematik rembuk remeh remis rempah remuk renda rendam renta rentan rentang renung renyah reog
    repot reptil resah resap resapan resep resi resik resmi respons resto retak retakan revisi rezeki ria riam rias riasan ribut rimba rimbun rimpang
    rinci rincian rindang ring ringkas ringkuk rintang rintih rintik rintis risalah risau riset risiko ritme ritual riuh riwayat robek roboh rohani rokok
    roman romansa rombak rombeng rompak rona ronda ronde rongga rongsok rontgen rontok rosario rotasi royal ruam ruang ruangan rubah rubrik ruh rujuk
    rujukan rumbai rumpun runcing runding runtuh runut rupa rupawan rupiah rusak rusuh rusun rute rutin saat sabana sabda sabit sabtu sadap sadar sadis
    saduran safari sah saham sahur sahut saing saingan saja sajak saji sajian sakral saksi sakti saldo salep salib salin salinan saling salto salur
    saluran sama samar sambar sambil sambung sambut sampah sampai sampel samping sampul samsak samurai sana sanak sandang sandar sandera sandi sandung
    sang sangat sanggah sanggar sanggul sanggup sangka sangkal sangkar sangkut sangrai sangsi sanksi santai santap sapaan sapih saran sarana sarang sarat
    sarden sari saring sarjana sasana sasar sasaran sastra satwa sauna sawan sawo saya sayat sebab sebal sebut sebutan sedan sedang sedap sedekah sedekap
    sedia sediaan sedot segala segan segel segera segi sehari sejajar sejak sejati sejuta seka sekali sekam sekap sekat sekian sekitar sekresi sekrup
    sekte sektor sekutu sela selagi selain selaku selam selama selang selaput selaras selasa selasar selatan seleksi selera selesai selesma selidik
    selinap selip selisih selokan seloroh seluruh semadi semai semak semar sembah sembako sembap sembuh semen semesta semi seminar semir sempat semu semur
    senak senapan sendat sendawa sendiri sendu sengaja sengat sengit seni seniman senin senjata sensor sentosa sentral sentuh sepadan separo sepat sepele
    seperti sepoi sepuh serah serak serang serap serasi serat serbet serbu serbuk sereal sergap seri serikat seriosa serius serta seru seruan serum
    seruput serutan sesaat sesak sesal sesama sesat sesi sesuai sesuap sesuatu setan setelan seteru setia setiap setir setop setor setoran setrika setrip
    setrum setuju siaga sianida siapa siar siaran siasat sibuk sidang sidik sifat signal sihir sikap sikut silam silang silau simak simbol simpang simpati
    simpel simpul sinar sinden sinema sinergi singgah singkap singkat singkir sini sinis sinyal siomai sipil sirene siri sirih sirip sirna sisa sisi sisik
    sisip sisipan sistem siswi situ situasi situs siul siulan siuman skala skandal skor skuter slogan soak sobat sobek soda sodok sogok sohor sok soket
    solar solder solek solusi sombong sonar songket sopak sorak sorban sorot sosial sosis sosok spageti spanduk spasi spesial spidol spiral spirit sponsor
    stabil stamina standar status stiker studi studio suam suami suap suara suasana suatu subsidi suci sudah sudi suguh suka sukar sukma sukses suku sukun
    sulam sultan suluh sulung sumbang sumbat sumber sumbing sumbu sumpah sumpit sunat sundul sungguh sungkan sungut suntik supaya super suplai surai suram
    surau surga suruh suruhan surut suster susul susunan susut sutra swasta syahdu syair syarat syok syuting tabah tabel tabir tablet tabrak tabu tabuh
    tabung tabur tadi tagih tagihan tahan tahanan tahap tahi tahta tajuk takar takaran takdir takhta takjub takluk taksi taktik takwa talang talas talenta
    tamak tamat tambak tambal tambang tambat tambur tampah tampak tampang tampar tampil tampuk tampung tanaman tancap tanda tandan tandas tanding tandu
    tandus tanggap tanggul tangkai tangki tangkis tango tani tanjak tanjung tank tanpa tantang tante tapa tapak tapal tapi tapir tapis taplak taraf tarif
    tarikan taring tart taruh taruhan taruna tarung tas tasbih tata tatap tatapan tatih tato taubat tauco tauge taut tautan tawan tawanan tawaran tawas
    tawon tawuran tayang tebak tebakan tebang tebar tebas tebu tebus teduh tegak tegang tegap tegar tegas tegel teguh teguk tegur teguran teh teka tekad
    tekan tekanan tekel teken teknik tekno tekor tekstil tekuk telaah teladan telaga telan telat teler telik teluh tembaga tembak tembang tembus tempa
    tempat tempel tempo tempuh tempur temu temuan tenaga tenda tengah tengger tengik tengok tenor tentang tentu tenun tenunan tepat tepi tepian tepis
    tepuk tepukan terap teratur terbit teriak terigu terik terjal terjang terka terkam terlalu termin ternak teror terpal tersier tertib terus tes tetanus
    tetap tetapi tetas tetes tetua tewas tiada tiap tiba tidak tikai tikam tikung tilang tim timah timang timba timbang timbul timbun timpa timpal timun
    timur tindak tindas tindih tinggal tingkah tingkap tingkat tinju tinta tipe tipu tipuan tipus tiram tirani tiris tiru tiruan titah titip titipan titis
    tiup tiupan tiwul tobat toga togel toilet tokoh tolak tolakan toleh toleran tolol tombak tombol tong tongkol tonjok tonjol tonton topang toples total
    totol tradisi traktir transit trauma tremor tribun trik trofi trombon trompet tropis tsunami tua tuah tuai tuak tuala tuang tuangan tuas tubuh tuding
    tudung tugu tuhan tuju tukik tular tuli tulip tulisan tumbang tumbuh tumis tumpah tumpang tumpas tumpeng tumpu tumpuan tumpuk tunai tunang tunduk
    tunggak tunggal tungku tunjang tunjuk tuntas tuntun tuntut turban turbin turis turunan turut tusuk tusukan tutupan tutur ubah ubahan uban ubi ubur
    ucap ucapan udik ujar ujaran uji ujung ukir ulah ulama ulang ulangan ulas ulasan ulet ulin ulkus ulung ulur uluran umat umbel umbi umbul umpama umpan
    umrah umum umur unggah unggas unggul unggun ungkap ungsi uni unit unjuk unsur untai untaian untuk upacara upah upaya urai uraian uranus urap urban
    urin urus urusan urut urutan usai usang usap usapan usik usir uskup usul usulan usung usus utama utara utas uterus utuh utus utusan uzur vaksin vakum
    valid valuta vanila variasi vega verba versi veteran video vihara vila viola viral virus visa visi visual visum vitamin vitrase vokal voltase volume
    vonis voucer wabah wacana wadah wafat wafel wafer wahai wahana wahyu waisak wajar wajib wajik wakaf wakil waktu walau wali wangi wanita waras waris
    warisan warna warta wartel waru wasiat wasir waspada watak wawasan wedang wesel wibawa wilayah wiski wisuda wuduk wujud yaitu yakni yakuza yang yatim
    yayasan yoga yogurt yoyo yunior yuridis zaitun zakat zalim zamrud zeni ziarah zigot zombi zona zuhur`;

  /* ---------- Kamus ---------- */

  const KATA = { 4: [], 5: [], 6: [], 7: [] }; // jawaban menurut panjangnya
  const GOLONGAN_KATA = new Map();
  for (const golongan of Object.keys(GOLONGAN)) {
    for (const kata of GOLONGAN[golongan].trim().split(/\s+/)) {
      KATA[kata.length].push(kata);
      GOLONGAN_KATA.set(kata, golongan);
    }
  }

  const VOKAL = 'aiueo';
  /** Awalan me- dan pe- meluluhkan huruf pertama kata dasar: tulis jadi menulis, sapu jadi menyapu. */
  function luluh(depan, k) {
    const h = k[0];
    if (h === 'p') return depan + 'm' + k.slice(1);
    if (h === 't') return depan + 'n' + k.slice(1);
    if (h === 'k') return depan + 'ng' + k.slice(1);
    if (h === 's') return depan + 'ny' + k.slice(1);
    if ('bf'.includes(h)) return depan + 'm' + k;
    if ('dcjz'.includes(h)) return depan + 'n' + k;
    if ('gh'.includes(h) || VOKAL.includes(h)) return depan + 'ng' + k;
    return depan + k;
  }

  const DITERIMA = new Set();
  (function susunKamus() {
    const dasar = new Set(TEBAKAN.trim().split(/\s+/));
    for (const kata of GOLONGAN_KATA.keys()) dasar.add(kata);
    const tambah = (k) => { if (k.length >= 4 && k.length <= 7) DITERIMA.add(k); };
    for (const k of dasar) {
      tambah(k);
      if (k.length > 6) continue;
      for (const akhir of ['an', 'kan', 'nya', 'ku', 'mu', 'lah']) tambah(k + akhir);
      if (!k.endsWith('i')) tambah(k + 'i');
      for (const awal of ['di', 'ter', 'ke', 'se']) tambah(awal + k);
      tambah((k[0] === 'r' ? 'be' : 'ber') + k);
      tambah(luluh('me', k));
      tambah(luluh('pe', k));
      if (k.length < 5) { tambah('ke' + k + 'an'); tambah('di' + k + 'i'); tambah('di' + k + 'kan'); tambah(luluh('me', k) + 'i'); }
    }
  })();

  /* ---------- Menilai tebakan ---------- */

  const TIDAK = 0, GESER = 1, BENAR = 2;

  /** Nilai tiap huruf: 2 tempatnya tepat, 1 ada di tempat lain, 0 tidak ada. Huruf ganda dihitung sebanyak yang memang ada. */
  function nilai(tebakan, jawaban) {
    const hasil = new Array(jawaban.length).fill(TIDAK), sisa = {};
    for (let i = 0; i < jawaban.length; i++) {
      if (tebakan[i] === jawaban[i]) hasil[i] = BENAR;
      else sisa[jawaban[i]] = (sisa[jawaban[i]] || 0) + 1;
    }
    for (let i = 0; i < jawaban.length; i++) {
      if (hasil[i] === TIDAK && sisa[tebakan[i]]) { hasil[i] = GESER; sisa[tebakan[i]]--; }
    }
    return hasil;
  }

  const cocok = (kata, baris) => baris.every((b) => nilai(b.kata, kata).join('') === b.nilai.join(''));

  /* ---------- Lima babak, lima puluh level ---------- */

  const BABAK = ['Kebun Huruf', 'Pasar Kata', 'Sungai Kabut', 'Candi Kunci', 'Menara Bintang'];

  /* [nama, tujuan, panjang huruf, banyak kata, aturan]
     awal: huruf pertama terbuka; rantai: kata berikutnya diawali huruf terakhir kata sebelumnya; tema: golongan sudah diberi tahu;
     waktu: detik per kata; kunci: petunjuk wajib dipakai lagi; kabut: baris lama tertutup kabut; coba: banyak baris; ganda: dua papan sekaligus */
  const LEVEL = [
    ['Tunas Pertama', 'Tebak 1 kata berisi 4 huruf. Huruf pertamanya sudah terbuka.', 4, 1, { awal: 1 }],
    ['Dua Helai Daun', 'Tebak 2 kata berisi 4 huruf. Huruf pertamanya terbuka.', 4, 2, { awal: 1 }],
    ['Benda di Sekitar', 'Tebak 2 nama benda berisi 4 huruf.', 4, 2, { tema: 'Benda' }],
    ['Sambung Ranting', 'Tebak 3 kata berantai. Kata berikutnya diawali huruf terakhir kata tadi.', 4, 3, { awal: 1, rantai: 1 }],
    ['Meja Makan', 'Tebak 2 nama makanan atau minuman berisi 4 huruf.', 4, 2, { tema: 'Makanan dan minuman' }],
    ['Embun Pagi', 'Tebak 2 kata berisi 4 huruf tanpa bantuan awal.', 4, 2, {}],
    ['Semut Cepat', 'Tebak 2 kata berisi 4 huruf, 90 detik untuk tiap kata.', 4, 2, { waktu: 90, awal: 1 }],
    ['Cermin Tubuh', 'Tebak 2 bagian tubuh berisi 4 huruf.', 4, 2, { tema: 'Bagian tubuh' }],
    ['Akar Terkunci', 'Tebak 2 kata berisi 4 huruf. Petunjuk yang sudah muncul wajib dipakai.', 4, 2, { kunci: 1, awal: 1 }],
    ['Kembar Kebun', 'BOS: tebak 2 kata berisi 4 huruf sekaligus dalam 8 kali coba.', 4, 1, { ganda: 1, coba: 8 }],

    ['Buka Lapak', 'Tebak 1 kata berisi 5 huruf.', 5, 1, {}],
    ['Lorong Pedagang', 'Tebak 2 kata berisi 5 huruf. Huruf pertamanya terbuka.', 5, 2, { awal: 1 }],
    ['Pasar Hewan', 'Tebak 2 nama hewan berisi 5 huruf.', 5, 2, { tema: 'Hewan' }],
    ['Tawar Cepat', 'Tebak 2 kata berisi 5 huruf, 100 detik untuk tiap kata.', 5, 2, { waktu: 100 }],
    ['Untaian Manik', 'Tebak 3 kata berantai berisi 5 huruf.', 5, 3, { awal: 1, rantai: 1 }],
    ['Kios Buah', 'Tebak 2 nama tumbuhan atau buah berisi 5 huruf.', 5, 2, { tema: 'Tumbuhan' }],
    ['Timbangan Pas', 'Tebak 2 kata berisi 5 huruf dalam 5 kali coba.', 5, 2, { coba: 5, awal: 1 }],
    ['Lampu Petromaks', 'Tebak 3 kata berisi 5 huruf tanpa bantuan awal.', 5, 3, {}],
    ['Jam Tutup', 'Tebak 3 kata berisi 5 huruf, 80 detik untuk tiap kata.', 5, 3, { waktu: 80, awal: 1 }],
    ['Dua Lapak', 'BOS: tebak 2 kata berisi 5 huruf sekaligus dalam 8 kali coba.', 5, 1, { ganda: 1, coba: 8 }],

    ['Kabut Turun', 'Tebak 1 kata berisi 5 huruf. Baris lama tertutup kabut, jadi ingat petunjuknya.', 5, 1, { kabut: 1 }],
    ['Dayung Pelan', 'Tebak 2 kata berisi 5 huruf di dalam kabut.', 5, 2, { kabut: 1, awal: 1 }],
    ['Alam Terbuka', 'Tebak 2 kata tentang alam berisi 5 huruf.', 5, 2, { tema: 'Alam' }],
    ['Arus Enam', 'Tebak 1 kata berisi 6 huruf.', 6, 1, {}],
    ['Jembatan Bambu', 'Tebak 2 kata berisi 6 huruf. Huruf pertamanya terbuka.', 6, 2, { awal: 1 }],
    ['Rakit Berantai', 'Tebak 3 kata berantai berisi 5 huruf di dalam kabut.', 5, 3, { awal: 1, rantai: 1, kabut: 1 }],
    ['Kabut Deras', 'Tebak 2 kata berisi 5 huruf di dalam kabut, 90 detik untuk tiap kata.', 5, 2, { kabut: 1, waktu: 90 }],
    ['Tepi Hutan', 'Tebak 2 nama tumbuhan berisi 6 huruf.', 6, 2, { tema: 'Tumbuhan' }],
    ['Muara Malam', 'Tebak 2 kata berisi 6 huruf di dalam kabut.', 6, 2, { kabut: 1, awal: 1 }],
    ['Sungai Bercabang', 'BOS: tebak 2 kata berisi 5 huruf sekaligus dalam 8 kali coba dan 4 menit.', 5, 1, { ganda: 1, coba: 8, waktu: 240 }],

    ['Gerbang Batu', 'Tebak 1 kata berisi 6 huruf. Petunjuk yang sudah muncul wajib dipakai.', 6, 1, { kunci: 1 }],
    ['Dua Gembok', 'Tebak 2 kata berisi 6 huruf dengan aturan gembok.', 6, 2, { kunci: 1, awal: 1 }],
    ['Relief Benda', 'Tebak 2 nama benda berisi 6 huruf.', 6, 2, { tema: 'Benda' }],
    ['Pasir Waktu', 'Tebak 2 kata berisi 6 huruf, 100 detik untuk tiap kata.', 6, 2, { waktu: 100 }],
    ['Tangga Candi', 'Tebak 3 kata berantai berisi 6 huruf.', 6, 3, { awal: 1, rantai: 1 }],
    ['Lorong Sempit', 'Tebak 2 kata berisi 6 huruf dalam 5 kali coba.', 6, 2, { coba: 5, awal: 1 }],
    ['Gembok Berkabut', 'Tebak 2 kata berisi 5 huruf dengan gembok dan kabut.', 5, 2, { kunci: 1, kabut: 1 }],
    ['Peta Tempat', 'Tebak 2 nama tempat berisi 6 huruf.', 6, 2, { tema: 'Tempat' }],
    ['Kunci Terakhir', 'Tebak 3 kata berisi 6 huruf dengan gembok, 100 detik untuk tiap kata.', 6, 3, { kunci: 1, waktu: 100, awal: 1 }],
    ['Penjaga Kembar', 'BOS: tebak 2 kata berisi 6 huruf sekaligus dalam 8 kali coba.', 6, 1, { ganda: 1, coba: 8 }],

    ['Anak Tangga', 'Tebak 1 kata berisi 7 huruf. Huruf pertamanya terbuka.', 7, 1, { awal: 1 }],
    ['Langit Tujuh', 'Tebak 2 kata berisi 7 huruf.', 7, 2, {}],
    ['Siapa Dia', 'Tebak 2 sebutan orang atau pekerjaan berisi 7 huruf.', 7, 2, { tema: 'Orang' }],
    ['Awan Tebal', 'Tebak 2 kata berisi 7 huruf di dalam kabut.', 7, 2, { kabut: 1, awal: 1 }],
    ['Rasi Bintang', 'Tebak 3 kata berantai berisi 7 huruf.', 7, 3, { awal: 1, rantai: 1 }],
    ['Jam Menara', 'Tebak 2 kata berisi 7 huruf, 90 detik untuk tiap kata.', 7, 2, { waktu: 90 }],
    ['Gembok Emas', 'Tebak 2 kata berisi 7 huruf dengan aturan gembok.', 7, 2, { kunci: 1 }],
    ['Lima Bintang', 'Tebak 2 kata berisi 7 huruf dalam 5 kali coba.', 7, 2, { coba: 5, awal: 1 }],
    ['Badai Puncak', 'Tebak 2 kata berisi 7 huruf dengan gembok dan kabut, 120 detik untuk tiap kata.', 7, 2, { kunci: 1, kabut: 1, waktu: 120 }],
    ['Raja Kata', 'BOS: tebak 2 kata berisi 7 huruf sekaligus dalam 8 kali coba dan 5 menit.', 7, 1, { ganda: 1, coba: 8, waktu: 300 }],
  ].map(([name, goal, huruf, kata, aturan], i) => Object.assign({ name, goal, huruf, kata, coba: 6, babak: Math.floor(i / 10), bos: (i + 1) % 10 === 0 }, aturan));

  const HARIAN = { name: 'Kata harian', goal: 'Satu kata 5 huruf, sama untuk semua orang hari ini.', huruf: 5, kata: 1, coba: 6, babak: 4, bos: false, harian: true };
  const JAM = 420; // detik paling lama untuk satu level

  /** Kata harian: maju satu langkah besar di daftar tiap hari, jadi tidak ada yang berulang sebelum semuanya terpakai. */
  function kataHarian(tanggal) {
    const hari = Math.floor(Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) / 86400000);
    const n = KATA[5].length;
    let langkah = 167;
    const fpb = (a, b) => (b ? fpb(b, a % b) : a);
    while (fpb(langkah, n) !== 1) langkah++;
    return KATA[5][(hari * langkah + 53) % n];
  }

  /* ---------- Aturan satu ronde ---------- */

  const BANTUAN = [
    { id: 'golongan', nama: 'Tema', harga: 40 },
    { id: 'buang', nama: 'Buang 3', harga: 60 },
    { id: 'huruf', nama: 'Huruf', harga: 120 },
    { id: 'baris', nama: 'Baris', harga: 150 },
  ];

  /** Satu ronde: kata, tebakan, skor, dan bantuan. Tidak menyentuh layar, jadi bisa diuji di Node. */
  function buatRonde(lv, { battle = false, harian = '', hindari = [] } = {}) {
    const r = {
      lv, battle, skor: 0, soal: 0, papan: [], baris: [], ketik: '', lewat: [], buka: {}, buang: new Set(), golongan: false,
      total: battle && lv.kata > 2 ? 2 : lv.kata, jam: lv.harian ? 0 : JAM, waktu: lv.waktu || 0, coba: lv.coba,
      tebakan: 0, bantuanMahal: 0, usai: null, sisa: [], riwayat: [],
    };
    const pengali = 1 + lv.babak * 0.1;
    const poin = (n) => { const p = Math.round(n * pengali); r.skor += p; return p; };

    // Undian kata diambil di awal ronde, jadi bantuan yang dibeli tidak mengubah kata berikutnya.
    const undian = Array.from({ length: r.total * 2 }, () => Math.random());
    function ambil() {
      const awal = lv.rantai && r.lewat.length ? r.lewat[r.lewat.length - 1].slice(-1) : '';
      const layak = (k) => !r.lewat.includes(k) && !r.papan.some((p) => p.jawab === k) && (!lv.tema || GOLONGAN_KATA.get(k) === lv.tema);
      let daftar = KATA[lv.huruf].filter((k) => layak(k) && (!awal || k[0] === awal));
      if (!daftar.length) daftar = KATA[lv.huruf].filter(layak);
      const segar = daftar.filter((k) => !hindari.includes(k));
      if (segar.length > 3) daftar = segar;
      return daftar[Math.floor(undian.shift() * daftar.length)];
    }

    function soalBaru() {
      r.papan = [];
      for (let i = 0; i < (lv.ganda ? 2 : 1); i++) r.papan.push({ jawab: harian || ambil(), di: -1 }); // di: baris saat terjawab
      r.baris = []; r.ketik = ''; r.buang = new Set(); r.golongan = Boolean(lv.tema);
      r.buka = r.papan.map((p) => (lv.awal ? { 0: p.jawab[0] } : {}));
      r.coba = lv.coba;
      r.waktu = lv.waktu || 0;
      r.lamaSoal = 0;
      hitungSisa();
    }

    const daftarTebak = () => (lv.tema ? KATA[lv.huruf].filter((k) => GOLONGAN_KATA.get(k) === lv.tema) : KATA[lv.huruf]);
    /** Kata yang masih cocok dengan semua petunjuk di papan i. */
    r.calon = (i) => {
      const lihat = r.baris.map((b) => ({ kata: b.kata, nilai: b.nilai[i] })).filter((b) => b.nilai);
      return daftarTebak().filter((k) => Object.keys(r.buka[i]).every((j) => k[j] === r.buka[i][j]) && cocok(k, lihat));
    };
    function hitungSisa() { r.sisa = r.papan.map((p, i) => (p.di >= 0 ? 1 : r.calon(i).length)); }

    /** Alasan tebakan ini belum bisa dipakai, atau teks kosong. Tebakan yang ditolak tidak menghabiskan kesempatan. */
    r.tolak = (kata) => {
      if (kata.length < lv.huruf) return 'Kurang ' + (lv.huruf - kata.length) + ' huruf';
      if (!DITERIMA.has(kata)) return 'Kata tidak ada di daftar';
      if (r.baris.some((b) => b.kata === kata)) return 'Sudah pernah ditebak';
      if (lv.kunci) {
        for (const b of r.baris) {
          const n = b.nilai[0], perlu = {};
          for (let i = 0; i < n.length; i++) {
            if (n[i] === BENAR && kata[i] !== b.kata[i]) return 'Huruf ke-' + (i + 1) + ' harus ' + b.kata[i].toUpperCase();
            if (n[i]) perlu[b.kata[i]] = (perlu[b.kata[i]] || 0) + 1;
          }
          for (const h of Object.keys(perlu)) if (kata.split(h).length - 1 < perlu[h]) return 'Huruf ' + h.toUpperCase() + ' wajib dipakai';
        }
      }
      return '';
    };

    /** Pakai satu tebakan. Mengembalikan apa yang berubah, untuk dirayakan layar. */
    r.tebak = (kata) => {
      const no = r.baris.length, dulu = r.sisa.slice();
      const baris = { kata, nilai: [], baru: [] };
      r.tebakan++;
      const hasil = { baris, hijau: 0, kuning: 0, poin: 0, terjawab: [], tajam: false, selesai: false, gagal: false };
      r.papan.forEach((p, i) => {
        if (p.di >= 0) { baris.nilai.push(null); return; }
        const n = nilai(kata, p.jawab);
        baris.nilai.push(n);
        p.hijau = p.hijau || new Set(); p.kenal = p.kenal || new Set();
        n.forEach((v, j) => {
          if (v === BENAR && !p.hijau.has(j)) { p.hijau.add(j); if (!r.buka[i][j]) { hasil.hijau++; hasil.poin += poin(25); } }
          if (v === GESER && !p.kenal.has(kata[j])) { hasil.kuning++; hasil.poin += poin(10); }
          if (v) p.kenal.add(kata[j]);
        });
        if (kata === p.jawab) {
          p.di = no;
          hasil.terjawab.push(i);
          const cepat = Math.max(0, 1 - r.lamaSoal / 150);
          hasil.poin += poin(140 + lv.huruf * 30 + (r.coba - no - 1) * 45 + 120 * cepat);
        }
      });
      r.baris.push(baris);
      r.ketik = '';
      hitungSisa();
      const a = dulu.reduce((x, y) => x + y, 0), b = r.sisa.reduce((x, y) => x + y, 0);
      if (!hasil.terjawab.length && a >= 12 && b <= a * 0.08) { hasil.tajam = true; hasil.poin += poin(30); }
      if (r.papan.every((p) => p.di >= 0)) {
        hasil.selesai = true;
        r.lewat.push(...r.papan.map((p) => p.jawab));
        catat(true);
        if (r.soal + 1 >= r.total) menang();
      } else if (r.baris.length >= r.coba) { hasil.gagal = true; catat(false); kalah('Kesempatan habis'); }
      return hasil;
    };

    const catat = (jadi) => r.riwayat.push({ jadi, baris: r.baris.map((b) => b.nilai), coba: r.coba, dipakai: r.baris.length });

    r.lanjut = () => { r.soal++; soalBaru(); };

    function menang() {
      const rata = r.riwayat.reduce((a, s) => a + s.dipakai, 0) / r.riwayat.length - (lv.ganda ? 2 : 0);
      const bintang = rata <= 4.34 && !r.bantuanMahal ? 3 : rata <= 5.34 && r.bantuanMahal < 2 ? 2 : 1;
      poin(100 + (bintang - 1) * 50);
      r.usai = { hasil: 'win', bintang };
    }
    function kalah(alasan) { r.usai = { hasil: 'lose', alasan }; }
    r.habisWaktu = () => { catat(false); kalah('Waktu habis'); };

    /** Bantuan yang bisa dibeli saat ini: teks kosong berarti boleh. */
    r.cekBantu = (id) => {
      const b = BANTUAN.find((x) => x.id === id);
      if (r.usai || r.papan.every((p) => p.di >= 0)) return 'Kata sudah terjawab';
      if (id === 'golongan' && r.golongan) return 'Tema sudah terbuka';
      if (id === 'baris' && r.coba > lv.coba) return 'Baris tambahan hanya sekali per kata';
      if (id === 'huruf' && !letakBuka()) return 'Hampir semua huruf sudah terbuka';
      if (id === 'buang' && !bisaBuang().length) return 'Tidak ada huruf untuk dibuang';
      if (r.skor < b.harga) return 'Butuh ' + b.harga + ' poin';
      return '';
    };
    /** Papan dan letak huruf yang bisa dibuka. Huruf terakhir yang tersisa tidak pernah dibuka. */
    function letakBuka() {
      for (let i = 0; i < r.papan.length; i++) {
        const p = r.papan[i];
        if (p.di >= 0) continue;
        const kosong = [];
        for (let j = 0; j < lv.huruf; j++) if (!(p.hijau && p.hijau.has(j)) && !r.buka[i][j]) kosong.push(j);
        if (kosong.length > 1) return { i, kosong };
      }
      return null;
    }
    function bisaBuang() {
      const pakai = new Set(r.baris.flatMap((b) => b.kata.split('')));
      return 'abcdefghijklmnopqrstuvwxyz'.split('').filter((h) => !pakai.has(h) && !r.buang.has(h) && !'qxvz'.includes(h) && r.papan.every((p) => !p.jawab.includes(h)));
    }
    r.bantu = (id) => {
      if (r.cekBantu(id)) return null;
      r.skor -= BANTUAN.find((x) => x.id === id).harga;
      let hasil = {};
      if (id === 'golongan') { r.golongan = true; hasil = { golongan: r.papan.filter((p) => p.di < 0).map((p) => GOLONGAN_KATA.get(p.jawab)) }; }
      if (id === 'baris') { r.coba++; r.bantuanMahal++; }
      if (id === 'huruf') {
        const { i, kosong } = letakBuka(), j = kosong[Math.floor(Math.random() * kosong.length)];
        r.buka[i][j] = r.papan[i].jawab[j];
        r.bantuanMahal++;
        hasil = { papan: i, letak: j };
        hitungSisa();
      }
      if (id === 'buang') {
        const daftar = bisaBuang(), umum = daftar.filter((h) => 'aiueonrstkmlpbdg'.includes(h));
        const asal = umum.length >= 3 ? umum : daftar;
        hasil.huruf = [];
        while (hasil.huruf.length < 3 && asal.length) hasil.huruf.push(asal.splice(Math.floor(Math.random() * asal.length), 1)[0]);
        hasil.huruf.forEach((h) => r.buang.add(h));
      }
      return hasil;
    };
    r.namaGolongan = () => r.papan.filter((p) => p.di < 0).map((p) => GOLONGAN_KATA.get(p.jawab)).join(' dan ');

    soalBaru();
    return r;
  }

  /** Warna tiap huruf di papan ketik: nilai terbaik yang pernah muncul. */
  function warnaKunci(r, sampai = r.baris.length) {
    const w = {};
    r.baris.slice(0, sampai).forEach((b) => b.nilai.forEach((n) => n && n.forEach((v, j) => { w[b.kata[j]] = Math.max(w[b.kata[j]] || 0, v); })));
    r.buang.forEach((h) => { if (!(h in w)) w[h] = TIDAK; });
    return w;
  }

  /** Teks untuk dibagikan: hanya kotak warna, tidak ada huruf jawabannya. */
  function teksBagikan(r, judul) {
    const kotak = ['\u2B1B', '\uD83D\uDFE8', '\uD83D\uDFE9'];
    const isi = r.riwayat.map((s) => s.baris.map((b) => b.map((n) => (n ? n.map((v) => kotak[v]).join('') : '\u2B1C'.repeat(r.lv.huruf))).join('  ')).join('\n'));
    const angka = r.riwayat.map((s) => (s.jadi ? s.dipakai : 'X') + '/' + s.coba).join(', ');
    return 'SUPIS GAME Tebak Kata\n' + judul + ': ' + angka + '\n\n' + isi.join('\n\n');
  }

  /** Tebakan AI hanya dari petunjuk yang tampak di layar. Tingkat mudah kadang lupa petunjuk lama. */
  function pikirkan(r, ai) {
    const i = r.papan.findIndex((p) => p.di < 0);
    if (i < 0) return '';
    const boleh = (k) => !r.tolak(k);
    let calon = r.calon(i).filter(boleh);
    const lupa = { easy: 0.7, medium: 0.25, hard: 0 }[ai.level] || 0;
    if (r.baris.length && ai.rand() < lupa) {
      const akhir = r.baris[r.baris.length - 1];
      const longgar = KATA[r.lv.huruf].filter((k) => boleh(k) && (!akhir.nilai[i] || cocok(k, [{ kata: akhir.kata, nilai: akhir.nilai[i] }])));
      if (longgar.length) calon = longgar;
    }
    if (!calon.length) calon = KATA[r.lv.huruf].filter(boleh);
    if (!calon.length) return '';
    const acak = () => calon[Math.floor(ai.rand() * calon.length)];
    if (ai.level !== 'hard' || calon.length < 4) return acak();
    // Tingkat sulit membandingkan beberapa calon dan memilih yang paling banyak memecah sisanya
    let terbaik = '', nilaiTerbaik = Infinity;
    for (let n = 0; n < 14; n++) {
      const k = acak(), pola = {};
      for (let m = 0; m < Math.min(70, calon.length); m++) { const p = nilai(k, calon[m]).join(''); pola[p] = (pola[p] || 0) + 1; }
      const s = Object.values(pola).reduce((a, x) => a + x * x, 0);
      if (s < nilaiTerbaik) { nilaiTerbaik = s; terbaik = k; }
    }
    return terbaik;
  }

  /* ---------- Antarmuka ---------- */

  const { sound, skins } = Supis;
  const TAU = Math.PI * 2;
  const HEMAT = Supis.reducedMotion;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  const halus = (t) => 1 - (1 - t) ** 3;
  const BALIK_JEDA = 0.12, BALIK_LAMA = 0.34; // ubin berbalik satu per satu

  let mode = 'level';
  const shell = Supis.mount({
    id: 'tebak-kata',
    campaign: LEVEL,
    hud: [{ id: 'score', label: 'Skor', value: 0 }, { id: 'time', label: 'Waktu', value: '-' }, { id: 'words', label: 'Kata', value: '-' }],
    pausable: true,
    confirmRestart: true,
    menuLabel: 'Menu',
    options: [{
      id: 'mode', label: 'Permainan', value: 'level',
      choices: [{ value: 'level', label: 'Petualangan' }, { value: 'harian', label: 'Kata harian' }],
    }],
    onOption: (id, nilaiBaru) => { mode = nilaiBaru; shell.root.dataset.mode = mode; siapkan(shell.level, false); },
    onStart: ({ reason, options, level }) => {
      mode = reason === 'battle' ? 'level' : options.mode;
      shell.root.dataset.mode = mode;
      mulai(level, reason === 'battle');
    },
    onReady: () => {
      mode = shell.options ? shell.options.mode : Supis.store.get('option:tebak-kata:mode', 'level');
      shell.root.dataset.mode = mode;
      siapkan(shell.level, false);
    },
  });
  const view = Supis.canvas(shell.stage, 480, 640, 'Papan tebak kata');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- Keadaan layar ---------- */

  let r = null, skin = null;
  let fase = 'diam'; // diam, main, balik, jawab, ganti, buka, usai
  let tahap = 0;
  let hasil = null; // hasil tebakan yang sedang dibalik
  let warna = {}, kunciTekan = {}, letup = [], goyang = 0;
  let serpih = [], teks = [], pesan = null, pengumuman = null, ucapan = null, suasana = 'biasa', lamaSuasana = 0;
  let skorTampil = 0, detik = 0, detikLama = -1, ubinBunyi = 0, pertama = false, cocokTampil = 0;

  /* ---------- Tata letak: satuan canvas sama dengan piksel layar ---------- */

  const L = { W: 480, H: 640, lebar: false };
  const penggaris = Supis.el('div', { class: 'tk-ukur', 'aria-hidden': 'true' });
  shell.root.append(penggaris);
  const cap = new Map();
  let latar = null, latarKunci = '';

  function ruang() {
    const arena = Supis.bot || shell.root.closest('.arena');
    const kotak = (arena ? shell.stage.parentElement : penggaris).getBoundingClientRect();
    return [Math.max(120, kotak.width), Math.max(120, kotak.height)];
  }

  const SUSUNAN = ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'];

  function tata() {
    if (!r) return;
    let [w, h] = ruang();
    const besar = Math.max(1, 330 / Math.min(w, h)); // layar sangat kecil digambar utuh lalu diperkecil
    w *= besar; h *= besar;
    L.lebar = w - h >= 108;
    const kolom = r.lv.huruf, papan = r.papan.length;
    if (L.lebar) {
      L.H = Math.round(Math.min(h, 780));
      L.W = Math.round(Math.min(w, L.H * 1.9));
      const kiri = Math.round(L.W * (papan > 1 ? (kolom > 6 ? 0.54 : 0.5) : L.W < L.H * 1.5 ? (L.W > 800 ? 0.48 : 0.38) : 0.45)), x = kiri + 12, lebar = L.W - x - 6;
      const kh = jepit(L.H * 0.115, 44, 62), hb = jepit(L.H * 0.1, 44, 56), ha = jepit(L.H * 0.14, 46, 78);
      L.papan = { x: 6, y: 6, w: kiri - 6, h: L.H - 12 };
      L.atas = { x, y: 6, w: lebar, h: ha };
      L.kunci = { x, y: L.H - 6 - kh * 3, w: lebar, h: kh };
      L.bantu = { x, y: L.kunci.y - hb - 10, w: lebar, h: hb };
      const sisa = L.bantu.y - (6 + ha) - 16;
      L.sela = { x, y: 6 + ha + 8, w: lebar, h: sisa };
    } else {
      L.W = Math.round(Math.min(w, h * 0.86, 620));
      L.H = Math.round(Math.min(h, L.W * 1.72));
      const kh = jepit(L.H * 0.085, 44, 58), hb = jepit(L.H * 0.082, 44, 52), ha = jepit(L.H * 0.09, r.lv.waktu ? 48 : 38, 62);
      L.atas = { x: 3, y: 3, w: L.W - 6, h: ha };
      L.kunci = { x: 3, y: L.H - 3 - kh * 3, w: L.W - 6, h: kh };
      L.bantu = { x: 3, y: L.kunci.y - hb - 6, w: L.W - 6, h: hb };
      L.papan = { x: 3, y: ha + 9, w: L.W - 6, h: L.bantu.y - ha - 15 };
      L.sela = null;
    }
    // Ukuran ubin; bila terlalu kecil, kata yang diketik ditulis besar di baki
    const baris = Math.max(r.coba, r.lv.coba);
    const pas = (tinggi) => {
      const lp = (L.papan.w - (papan - 1) * 8) / papan;
      return Math.min((lp - 14) / (kolom + (kolom - 1) * 0.07), (tinggi - 14) / (baris + (baris - 1) * 0.07), 66);
    };
    L.baki = null;
    L.s = pas(L.papan.h);
    if (L.s < 34) {
      if (L.sela && L.sela.h > 54) L.baki = { x: L.sela.x, y: L.sela.y + L.sela.h - 46, w: L.sela.w, h: 44 };
      else if (!L.lebar && pas(L.papan.h - 48) > L.s * 0.94) { // baki tidak boleh mengecilkan papan
        L.papan.h -= 48;
        L.s = pas(L.papan.h);
        L.baki = { x: 3, y: L.papan.y + L.papan.h + 4, w: L.W - 6, h: 42 };
      }
    }
    L.g = L.s * 0.07;
    const wp = kolom * L.s + (kolom - 1) * L.g, hp = baris * L.s + (baris - 1) * L.g;
    const sela = Math.max(8, Math.min(26, L.papan.w - papan * (wp + 14)));
    const total = papan * wp + (papan - 1) * (sela + 14);
    L.meja = r.papan.map((p, i) => ({ x: L.papan.x + (L.papan.w - total) / 2 + i * (wp + 14 + sela), y: L.papan.y + (L.papan.h - hp) / 2, w: wp, h: hp }));

    L.tombol = [];
    const lk = Math.min(L.kunci.w / 10, 74), x0 = L.kunci.x + (L.kunci.w - lk * 10) / 2;
    SUSUNAN.forEach((deret, b) => {
      let x = x0 + (b === 1 ? lk / 2 : 0);
      for (const ch of deret) {
        const lebar = '<>'.includes(ch) ? lk * 1.5 : lk;
        L.tombol.push({ ch, x, y: L.kunci.y + b * L.kunci.h, w: lebar, h: L.kunci.h });
        x += lebar;
      }
    });
    const lb = Math.min((L.bantu.w - 18) / 4, 150), xb = L.bantu.x + (L.bantu.w - lb * 4 - 18) / 2;
    L.bantuan = BANTUAN.map((b, i) => ({ id: b.id, b, x: xb + i * (lb + 6), y: L.bantu.y, w: lb, h: L.bantu.h }));

    if (view.w !== L.W || view.h !== L.H) view.setSize(L.W, L.H);
    latarKunci = '';
  }

  const letak = (i, b, j) => [L.meja[i].x + j * (L.s + L.g), L.meja[i].y + b * (L.s + L.g)];

  /* ---------- Gambar siap pakai ---------- */

  function siapPakai(kunci, w, h, gambar) {
    const skala = canvas.width / L.W, nama = skin.id + kunci + '@' + Math.round(w * 8) + 'x' + Math.round(h * 8) + '@' + canvas.width;
    let c = cap.get(nama);
    if (!c) {
      if (cap.size > 260) cap.clear();
      c = document.createElement('canvas');
      c.width = Math.max(4, Math.ceil(w * skala));
      c.height = Math.max(4, Math.ceil(h * skala));
      const g = c.getContext('2d');
      g.scale(c.width / w, c.height / h);
      gambar(g);
      cap.set(nama, c);
    }
    return c;
  }
  const gambarUbin = (keadaan, ch, s) => siapPakai('u' + keadaan + ch, s, s, (g) => skin.ubin(g, s, keadaan, ch));

  /** Ubin di x, y; tinggi 0..1 untuk gerak berbalik, besar untuk gerak meletup. */
  function pasangUbin(keadaan, ch, x, y, s, tinggi = 1, besar = 1) {
    const c = gambarUbin(keadaan, ch, s), w = s * besar, h = s * besar * tinggi;
    ctx.drawImage(c, x + (s - w) / 2, y + (s - h) / 2, w, Math.max(0.5, h));
  }

  function bulat(g, x, y, w, h, rad) {
    const q = Math.min(rad, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + q, y);
    g.arcTo(x + w, y, x + w, y + h, q);
    g.arcTo(x + w, y + h, x, y + h, q);
    g.arcTo(x, y + h, x, y, q);
    g.arcTo(x, y, x + w, y, q);
    g.closePath();
  }

  function tulisan(isi, x, y, u, warnaTeks, rata = 'left', tebal = 600, maks) {
    ctx.font = tebal + ' ' + u + 'px Lexend, sans-serif';
    ctx.textAlign = rata;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = warnaTeks;
    if (maks) {
      const w = ctx.measureText(isi).width;
      if (w > maks) ctx.font = tebal + ' ' + Math.max(9, (u * maks) / w).toFixed(1) + 'px Lexend, sans-serif';
      ctx.fillText(isi, x, y, maks);
    } else ctx.fillText(isi, x, y);
  }

  const acakTetap = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- Pemandangan lima babak ---------- */

  const PANEL = [
    { isi: 'rgba(20, 74, 50, 0.86)', tepi: '#ffe08a', aksen: '#ffe9a8' },
    { isi: 'rgba(112, 36, 24, 0.88)', tepi: '#ffd27a', aksen: '#ffe3a6' },
    { isi: 'rgba(16, 62, 78, 0.86)', tepi: '#a9ecf2', aksen: '#d6fbff' },
    { isi: 'rgba(62, 38, 26, 0.88)', tepi: '#f0b765', aksen: '#ffdca0' },
    { isi: 'rgba(30, 20, 74, 0.88)', tepi: '#ffd76a', aksen: '#ffe9a8' },
  ];

  function lukisLatar(g, W, H, babak) {
    if (skin.latar) { skin.latar(g, W, H); return; }
    const langit = (...w) => {
      const q = g.createLinearGradient(0, 0, 0, H);
      w.forEach((c, i) => q.addColorStop(i / (w.length - 1), c));
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    };
    const bukit = (y, t, warnaBukit, n, geser) => {
      g.fillStyle = warnaBukit;
      g.beginPath();
      g.moveTo(0, H);
      for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * W, H * y + Math.sin((i / 40) * n + geser) * H * t);
      g.lineTo(W, H);
      g.fill();
    };
    const lingkar = (x, y, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); };
    const cahaya = (x, y, rad, c) => {
      const q = g.createRadialGradient(x, y, 0, x, y, rad);
      q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    };
    const u = Math.min(W, H);
    if (babak === 0) { // kebun di pagi hari
      langit('#8fd8e8', '#dff5cf', '#b7e08d');
      cahaya(W * 0.8, H * 0.12, u * 0.6, 'rgba(255,244,190,0.95)');
      lingkar(W * 0.8, H * 0.12, u * 0.08, '#fff6c9');
      bukit(0.5, 0.05, '#8fce8c', 5, 1); bukit(0.62, 0.05, '#63b36b', 7, 3); bukit(0.78, 0.04, '#3f9152', 6, 0);
      for (let i = 0; i < 9; i++) { // pohon bulat
        const x = acakTetap(i) * W, y = H * (0.55 + acakTetap(i + 20) * 0.12), s = u * (0.05 + acakTetap(i + 40) * 0.05);
        g.fillStyle = '#7b5430'; g.fillRect(x - s * 0.12, y, s * 0.24, s * 1.3);
        lingkar(x, y, s, '#3f9a57'); lingkar(x - s * 0.3, y - s * 0.3, s * 0.55, '#6cc277');
      }
      for (let i = 0; i < 40; i++) { // bunga
        const x = acakTetap(i + 60) * W, y = H * (0.82 + acakTetap(i + 110) * 0.17), s = u * 0.008 + acakTetap(i) * u * 0.007;
        for (let k = 0; k < 5; k++) lingkar(x + Math.cos((k * TAU) / 5) * s, y + Math.sin((k * TAU) / 5) * s, s * 0.72, ['#ffffff', '#ffd1e3', '#ffe27a'][i % 3]);
        lingkar(x, y, s * 0.6, '#f0a020');
      }
    } else if (babak === 1) { // pasar sore dengan tenda dan lampion
      langit('#ffb35c', '#ffdf9e', '#e98f5a');
      cahaya(W * 0.5, H * 0.3, u * 0.8, 'rgba(255,246,200,0.8)');
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#c8794a', '#b5633d'][i % 2]; const x = (i / 6) * W, h = H * (0.24 + acakTetap(i) * 0.14); g.fillRect(x, H * 0.72 - h, W / 6 + 1, h); g.fillStyle = '#8c4428'; g.beginPath(); g.moveTo(x - 4, H * 0.72 - h); g.lineTo(x + W / 12, H * 0.72 - h - H * 0.06); g.lineTo(x + W / 6 + 4, H * 0.72 - h); g.fill(); }
      g.fillStyle = '#a35a34'; g.fillRect(0, H * 0.72, W, H * 0.28);
      const n = 4, w = W / n;
      for (let i = 0; i < n; i++) {
        const y = H * (0.6 + (i % 2) * 0.05);
        for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff3dc' : ['#d6402f', '#2f8f6b', '#e08a1c', '#3b6fb0'][i]; g.beginPath(); g.moveTo(i * w + w * 0.12 + k * w * 0.127, y - H * 0.07); g.lineTo(i * w + w * 0.12 + (k + 1) * w * 0.127, y - H * 0.07); g.lineTo(i * w + (k + 1) * w / 6, y); g.arc(i * w + (k + 0.5) * w / 6, y, w / 12, 0, Math.PI); g.lineTo(i * w + k * w / 6, y); g.fill(); }
        g.fillStyle = '#6e3a1e'; g.fillRect(i * w + w * 0.08, y, 3, H * 0.2); g.fillRect(i * w + w * 0.9, y, 3, H * 0.2);
        g.fillStyle = '#8a4b26'; g.fillRect(i * w + w * 0.05, y + H * 0.1, w * 0.9, H * 0.1);
        for (let k = 0; k < 9; k++) lingkar(i * w + w * (0.12 + k * 0.095), y + H * 0.095, w * 0.05, ['#e8452f', '#ffc53a', '#7dbb3e', '#f08a28'][(i + k) % 4]);
      }
      g.strokeStyle = 'rgba(90,40,16,0.7)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, H * 0.08); g.quadraticCurveTo(W / 2, H * 0.2, W, H * 0.08); g.stroke();
      for (let i = 1; i < 8; i++) { const t = i / 8, x = t * W, y = H * (0.08 + 0.24 * t * (1 - t)) + u * 0.03; cahaya(x, y, u * 0.09, 'rgba(255,214,120,0.75)'); lingkar(x, y, u * 0.022, i % 2 ? '#e8452f' : '#ffcf4a'); }
    } else if (babak === 2) { // sungai berkabut
      langit('#b9d8dc', '#8fbcc4', '#2f6f7c');
      cahaya(W * 0.3, H * 0.18, u * 0.6, 'rgba(255,255,240,0.8)');
      bukit(0.36, 0.06, 'rgba(96,140,150,0.6)', 5, 2); bukit(0.46, 0.05, 'rgba(66,116,124,0.75)', 8, 0.5);
      for (let i = 0; i < 16; i++) { const x = acakTetap(i + 7) * W, y = H * (0.5 + acakTetap(i + 31) * 0.08), s = u * (0.05 + acakTetap(i + 3) * 0.07); g.fillStyle = 'rgba(28,78,82,0.85)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - s * (1.9 - k * 0.5)); g.lineTo(x + s * (0.35 + k * 0.16), y - s * (0.9 - k * 0.45)); g.lineTo(x - s * (0.35 + k * 0.16), y - s * (0.9 - k * 0.45)); g.fill(); } }
      const q = g.createLinearGradient(0, H * 0.56, 0, H);
      q.addColorStop(0, '#6fb0ba'); q.addColorStop(1, '#174f5f');
      g.fillStyle = q; g.fillRect(0, H * 0.56, W, H * 0.44);
      g.strokeStyle = 'rgba(230,252,255,0.35)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const x = acakTetap(i + 70) * W, y = H * (0.6 + acakTetap(i + 170) * 0.38); g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * (0.04 + acakTetap(i) * 0.1), y); g.stroke(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(240,250,252,0.16)'; g.beginPath(); g.ellipse(acakTetap(i + 230) * W, H * (0.3 + acakTetap(i + 260) * 0.5), W * 0.3, H * 0.03, 0, 0, TAU); g.fill(); }
    } else if (babak === 3) { // candi saat matahari terbenam
      langit('#4a2348', '#c65a3c', '#f6b45a', '#8a4a26');
      cahaya(W * 0.5, H * 0.45, u * 0.75, 'rgba(255,224,140,0.9)');
      lingkar(W * 0.5, H * 0.42, u * 0.13, '#ffe6a0');
      const candi = (x, y, s, c, c2) => {
        for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? c : c2; const w = s * (1 - k * 0.15); g.fillRect(x - w / 2, y - s * (0.2 + k * 0.2), w, s * 0.21); }
        g.fillStyle = c; g.beginPath(); g.moveTo(x - s * 0.13, y - s * 1.2); g.quadraticCurveTo(x, y - s * 1.5, x, y - s * 1.8); g.quadraticCurveTo(x, y - s * 1.5, x + s * 0.13, y - s * 1.2); g.fill();
        g.fillStyle = 'rgba(20,6,4,0.75)'; g.beginPath(); g.moveTo(x - s * 0.12, y); g.lineTo(x - s * 0.12, y - s * 0.26); g.arc(x, y - s * 0.26, s * 0.12, Math.PI, 0); g.lineTo(x + s * 0.12, y); g.fill();
      };
      candi(W * 0.16, H * 0.72, u * 0.26, '#5a2c22', '#6b382a'); candi(W * 0.84, H * 0.72, u * 0.26, '#5a2c22', '#6b382a'); candi(W * 0.5, H * 0.76, u * 0.4, '#40201c', '#532a22');
      bukit(0.76, 0.015, '#2f1712', 9, 0);
      for (let i = 0; i < 16; i++) { g.fillStyle = '#3e2018'; g.fillRect((i / 16) * W + 2, H * 0.9 + (i % 2) * 6, W / 16 - 4, H * 0.1); }
    } else { // menara di langit berbintang
      langit('#0d0a33', '#3b2470', '#8a4a92', '#2a1650');
      for (let i = 0; i < 130; i++) { g.globalAlpha = 0.3 + acakTetap(i) * 0.7; lingkar(acakTetap(i + 300) * W, acakTetap(i + 500) * H * 0.75, 0.5 + acakTetap(i + 700) * 1.2, '#fffbe0'); }
      g.globalAlpha = 1;
      cahaya(W * 0.2, H * 0.16, u * 0.4, 'rgba(255,238,190,0.75)');
      lingkar(W * 0.2, H * 0.16, u * 0.075, '#fff3cf'); lingkar(W * 0.2 + u * 0.03, H * 0.16 - u * 0.015, u * 0.062, '#5a3a86');
      const mx = W * 0.8, ms = u * 0.16;
      g.fillStyle = '#1c1142'; g.fillRect(mx - ms / 2, H * 0.24, ms, H * 0.76);
      g.fillStyle = '#2a1a5c'; g.fillRect(mx - ms * 0.7, H * 0.24, ms * 1.4, ms * 0.3); g.fillRect(mx - ms * 0.62, H * 0.52, ms * 1.24, ms * 0.18);
      g.beginPath(); g.moveTo(mx - ms * 0.7, H * 0.24); g.lineTo(mx, H * 0.24 - ms * 1.4); g.lineTo(mx + ms * 0.7, H * 0.24); g.fill();
      for (let k = 0; k < 6; k++) { cahaya(mx, H * (0.34 + k * 0.1), ms * 0.5, 'rgba(255,206,100,0.55)'); g.fillStyle = '#ffd76a'; g.fillRect(mx - ms * 0.09, H * (0.34 + k * 0.1) - ms * 0.15, ms * 0.18, ms * 0.3); }
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(200,170,235,' + (0.1 + (i % 3) * 0.05) + ')'; g.beginPath(); g.ellipse(acakTetap(i + 830) * W, H * (0.84 + acakTetap(i + 860) * 0.14), W * 0.24, H * 0.045, 0, 0, TAU); g.fill(); }
    }
    // sedikit gelap di tepi, supaya papan di tengah menonjol
    const v = g.createRadialGradient(W / 2, H / 2, u * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,8,20,0.35)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }

  function siapLatar() {
    const kunci = [skin.id, r.lv.babak, L.W, L.H, canvas.width].join();
    if (kunci === latarKunci) return;
    latarKunci = kunci;
    latar = latar || document.createElement('canvas');
    latar.width = canvas.width;
    latar.height = canvas.height;
    const g = latar.getContext('2d');
    g.setTransform(canvas.width / L.W, 0, 0, canvas.height / L.H, 0, 0);
    lukisLatar(g, L.W, L.H, r.lv.babak);
  }

  /* ---------- Jalannya ronde ---------- */

  const hariIni = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const bacaHarian = () => Supis.store.get('tebak-kata:harian', { hari: '', rentetan: 0 });

  function siapkan(nomor, battle) {
    skin = skins.data('tebak-kata');
    const harian = mode === 'harian' && !battle;
    r = buatRonde(harian ? HARIAN : LEVEL[nomor - 1], { battle, harian: harian ? kataHarian(new Date()) : '', hindari: battle ? [] : Supis.store.get('tebak-kata:lewat', []) });
    fase = 'diam'; tahap = 0; hasil = null; warna = {}; letup = []; serpih = []; teks = []; pesan = null; pengumuman = null; ucapan = null;
    suasana = 'biasa'; lamaSuasana = 0; goyang = 0; skorTampil = 0; detik = 0; detikLama = -1; kunciTekan = {};
    pertama = harian && bacaHarian().hari !== hariIni();
    cocokTampil = r.sisa.reduce((a, b) => a + b, 0);
    tata();
    hud();
  }

  function aturanTeks() {
    const { lv } = r;
    if (lv.harian) return 'Kata yang sama untuk semua orang';
    if (lv.ganda) return 'Satu tebakan mengisi dua papan';
    if (lv.kunci && lv.kabut) return 'Gembok dan kabut';
    if (lv.kunci) return 'Petunjuk wajib dipakai lagi';
    if (lv.kabut) return 'Baris lama tertutup kabut';
    if (lv.rantai) return r.soal ? 'Awalnya huruf ' + r.papan[0].jawab[0].toUpperCase() : 'Tiap kata saling menyambung';
    if (lv.tema) return 'Tema: ' + lv.tema.toLowerCase();
    if (lv.waktu) return lv.waktu + ' detik untuk tiap kata';
    if (lv.coba < 6) return 'Hanya ' + lv.coba + ' kali coba';
    return lv.awal ? 'Huruf pertama sudah terbuka' : lv.huruf + ' huruf, ' + lv.coba + ' kali coba';
  }

  function mulai(nomor, battle) {
    siapkan(nomor, battle);
    fase = 'main';
    umumkan(r.lv.bos ? 'BOS: ' + r.lv.name : r.lv.name, aturanTeks());
    bicara(r.lv.bos ? 'Dua kata sekaligus. Tenang saja.' : r.lv.harian ? 'Kata baru tiap hari!' : 'Ayo tebak!', 2.6);
  }

  const umumkan = (isi, bawah) => { pengumuman = { isi, bawah, t: 0 }; };
  const bicara = (isi, lama = 2.4) => { ucapan = { isi, t: 0, lama }; };
  const rasakan = (apa, lama = 1.8) => { suasana = apa; lamaSuasana = lama; };
  const katakan = (isi) => { pesan = { isi, t: 0 }; };

  function hud() {
    shell.setHud('score', Math.round(skorTampil));
    shell.setHud('time', r.lv.harian ? Supis.formatTime(Math.floor(detik)) : Supis.formatTime(Math.max(0, Math.ceil(r.jam))));
    shell.setHud('words', r.soal + 1 + '/' + r.total);
  }

  const mengetik = () => fase === 'main' || (fase === 'balik' && hasil && !hasil.selesai && !hasil.gagal);

  function ketik(ch) {
    kunciTekan[ch] = 0.16;
    if (!mengetik()) return;
    if (ch === '<') {
      if (!r.ketik) return;
      r.ketik = r.ketik.slice(0, -1);
      sound.play('erase');
      return;
    }
    if (ch === '>') { kirim(); return; }
    if (r.ketik.length >= r.lv.huruf) return;
    letup[r.ketik.length] = 0.14;
    r.ketik += ch;
    sound.play('tap');
  }

  function kirim() {
    if (fase !== 'main') return;
    const salah = r.tolak(r.ketik);
    if (salah) {
      katakan(salah);
      goyang = 0.42;
      rasakan('cemas', 1);
      sound.play('error');
      return;
    }
    const lama = r.skor;
    hasil = r.tebak(r.ketik);
    hasil.naik = r.skor - lama;
    fase = 'balik';
    tahap = 0;
    ubinBunyi = -1;
    letup = [];
  }

  const PUJIAN = ['Ajaib!', 'Jenius!', 'Hebat!', 'Bagus!', 'Mantap!', 'Nyaris!', 'Selamat!', 'Lega!', 'Lega!'];

  /** Tinggi yang tidak menutupi baris ke-no: di bawahnya, atau di atasnya bila barisnya sudah dekat dasar. */
  function dekat(no) {
    const y = letak(0, no, 0)[1], jauh = Math.max(58, L.s * 1.4);
    return no < r.coba - 2 ? y + L.s + jauh * 0.8 : y - jauh;
  }

  function selesaiBalik() {
    warna = warnaKunci(r);
    const no = r.baris.length - 1, tengah = L.papan.x + L.papan.w / 2;
    if (hasil.poin) {
      const i = r.papan.findIndex((p, k) => hasil.baris.nilai[k]);
      const [, y] = letak(Math.max(0, i), no, 0);
      teks.push({ isi: '+' + hasil.poin, x: tengah, y: hasil.terjawab.length ? dekat(no) + L.s * 0.5 + 26 : y + L.s * 0.5, t: 0, u: 22, c: '#ffe27a' });
    }
    if (hasil.terjawab.length) {
      for (const i of hasil.terjawab) for (let j = 0; j < r.lv.huruf; j++) { const [x, y] = letak(i, no, j); percik(x + L.s / 2, y + L.s / 2, 7); }
      const p = PUJIAN[Math.min(PUJIAN.length - 1, no)];
      teks.push({ isi: hasil.selesai ? p : 'Satu lagi!', x: tengah, y: dekat(no), t: -0.1, u: Math.min(46, L.papan.w * 0.11), c: '#ffffff', besar: true });
      bicara(hasil.selesai ? 'Kamu menemukannya!' : 'Papan ini beres!');
      rasakan('senang', 2.4);
      sound.play(hasil.selesai ? 'powerup' : 'line');
    } else if (hasil.tajam) {
      teks.push({ isi: 'Tebakan tajam!', x: tengah, y: L.papan.y + L.papan.h * 0.4, t: 0, u: 24, c: '#aef7ff', besar: true });
      bicara('Tajam! Pilihannya tinggal sedikit.');
      rasakan('senang');
      sound.play('sparkle');
    } else if (!hasil.gagal) {
      const n = hasil.baris.nilai.find((x) => x) || [];
      const hijau = n.filter((v) => v === BENAR).length;
      if (r.coba - r.baris.length === 1) { bicara('Baris terakhir, hati-hati.'); rasakan('cemas'); }
      else if (hijau === r.lv.huruf - 1) { bicara('Tinggal satu huruf!'); rasakan('senang'); }
      else if (!n.some((v) => v)) { bicara('Semua huruf itu tidak ada.'); rasakan('cemas'); }
      else if (hijau >= 2) bicara(hijau + ' huruf sudah pas.');
    }
    if (hasil.selesai) { fase = 'jawab'; tahap = 0; } else if (hasil.gagal) bukaJawaban(); else fase = 'main';
  }

  function bukaJawaban() {
    fase = 'buka';
    tahap = 0;
    r.ketik = '';
    rasakan('sedih', 9);
    bicara('Lain kali pasti bisa.', 4);
    sound.play('fall');
  }

  function akhiri() {
    fase = 'usai';
    const kata = r.papan.map((p) => p.jawab.toUpperCase()), menang = r.usai.hasil === 'win';
    skorTampil = r.skor;
    hud();
    if (!r.battle && !r.lv.harian) {
      const lewat = Supis.store.get('tebak-kata:lewat', []).concat(r.lewat, r.papan.map((p) => p.jawab));
      Supis.store.set('tebak-kata:lewat', [...new Set(lewat.reverse())].slice(0, 160).reverse());
    }
    if (r.lv.harian) {
      const lama = bacaHarian();
      let rentetan = lama.rentetan || 0;
      if (pertama) {
        const kemarin = new Date();
        kemarin.setDate(kemarin.getDate() - 1);
        const k = kemarin.getFullYear() + '-' + (kemarin.getMonth() + 1) + '-' + kemarin.getDate();
        rentetan = menang ? (lama.hari === k && lama.jadi ? rentetan + 1 : 1) : 0;
        Supis.store.set('tebak-kata:harian', { hari: hariIni(), rentetan, jadi: menang });
      }
      shell.finish({
        result: menang ? 'draw' : 'over', // bukan 'win': kata harian tidak menuntaskan level petualangan
        title: menang ? 'Kata harian terjawab!' : r.usai.alasan,
        message: 'Kata hari ini ' + kata[0] + '. ' + (menang ? 'Tebakan ke-' + r.baris.length + (rentetan > 1 ? ', rentetan ' + rentetan + ' hari. ' : '. ') : '') + (pertama ? 'Kata baru datang besok.' : 'Ulangan tidak dicatat.'),
        score: r.skor, mode: 'harian', track: pertama,
      });
    } else {
      shell.finish({
        result: menang ? 'win' : 'lose',
        title: menang ? (r.total > 1 || r.lv.ganda ? 'Semua kata terjawab!' : 'Kata terjawab!') : r.usai.alasan,
        message: menang ? r.lewat.map((k) => k.toUpperCase()).join(', ') + '. ' + r.tebakan + ' tebakan.' : 'Jawabannya ' + kata.join(' dan ') + '.',
        score: r.skor, stars: r.usai.bintang,
      });
    }
    pasangBagikan();
  }

  /** Tombol Bagikan di kartu hasil: menyalin kotak warna tanpa jawaban. */
  function pasangBagikan() {
    const baris = shell.root.querySelector && shell.root.querySelector('.overlay:not([hidden]) .overlay-actions');
    if (!baris || r.battle) return;
    const d = new Date();
    const isi = teksBagikan(r, r.lv.harian ? 'Kata harian ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() : 'Level ' + shell.level);
    const label = Supis.el('span', {}, 'Bagikan');
    const tombol = Supis.el('button', { class: 'btn tk-bagikan', type: 'button' }, label);
    tombol.addEventListener('click', async () => {
      let jadi = true;
      try {
        await navigator.clipboard.writeText(isi);
      } catch (err) { // izin papan klip ditolak: pakai cara lama
        const kotak = Supis.el('textarea', { class: 'tk-salin' });
        kotak.value = isi;
        shell.root.append(kotak);
        kotak.select();
        jadi = document.execCommand('copy');
        kotak.remove();
      }
      label.textContent = jadi ? 'Tersalin' : 'Gagal menyalin';
      sound.play(jadi ? 'coin' : 'error');
    });
    baris.append(tombol);
  }

  function beliBantuan(id) {
    if (fase !== 'main') return;
    const alasan = r.cekBantu(id);
    if (alasan) { katakan(alasan); sound.play('error'); return; }
    const b = r.bantu(id), t = L.bantuan.find((x) => x.id === id);
    teks.push({ isi: '-' + t.b.harga, x: t.x + t.w / 2, y: t.y, t: 0, u: 17, c: '#ffb4a0' });
    sound.play('buy');
    if (id === 'golongan') { bicara('Temanya: ' + b.golongan.join(' dan ').toLowerCase() + '.', 4); katakan(b.golongan.join(' dan ')); }
    if (id === 'baris') { bicara('Satu baris tambahan.'); tata(); }
    if (id === 'huruf') {
      const [x, y] = letak(b.papan, r.baris.length, b.letak);
      percik(x + L.s / 2, y + L.s / 2, 14);
      bicara('Huruf ke-' + (b.letak + 1) + ' adalah ' + r.buka[b.papan][b.letak].toUpperCase() + '.', 3);
    }
    if (id === 'buang') {
      warna = warnaKunci(r);
      for (const h of b.huruf) { const k = L.tombol.find((x) => x.ch === h); percik(k.x + k.w / 2, k.y + k.h / 2, 8); }
      bicara(b.huruf.join(', ').toUpperCase() + ' tidak dipakai.', 3);
    }
  }

  // Hiasan memakai acak sendiri, supaya kata berikutnya sama bagi kedua pemain battle.
  const hias = Supis.randomFrom(20254);

  function percik(x, y, n) {
    if (HEMAT) return;
    for (let i = 0; i < n && serpih.length < 220; i++) {
      const a = hias() * TAU, v = 60 + hias() * 190;
      serpih.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, lama: 0.6 + hias() * 0.5, r: 2 + hias() * 3.2, c: skin.warna.percik[i % skin.warna.percik.length], p: hias() * TAU });
    }
  }

  function update(dt) {
    if (!r) return;
    for (const s of serpih) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 420 * dt; s.p += dt * 9; }
    serpih = serpih.filter((s) => s.t < s.lama);
    for (const t of teks) t.t += dt;
    teks = teks.filter((t) => t.t < 1.4);
    for (const k of Object.keys(kunciTekan)) if ((kunciTekan[k] -= dt) <= 0) delete kunciTekan[k];
    letup = letup.map((t) => Math.max(0, (t || 0) - dt));
    goyang = Math.max(0, goyang - dt);
    if (pesan && (pesan.t += dt) > 1.9) pesan = null;
    if (pengumuman && (pengumuman.t += dt) > 1.7) pengumuman = null;
    if (ucapan && (ucapan.t += dt) > ucapan.lama) ucapan = null;
    if (lamaSuasana > 0 && (lamaSuasana -= dt) <= 0) suasana = 'biasa';
    skorTampil += (r.skor - skorTampil) * Math.min(1, dt * 9);
    if (Math.abs(r.skor - skorTampil) < 1) skorTampil = r.skor;
    const cocokAsli = r.sisa.reduce((a, b) => a + b, 0);
    if (fase !== 'balik') cocokTampil += (cocokAsli - cocokTampil) * Math.min(1, dt * 7);
    if (Math.abs(cocokAsli - cocokTampil) < 0.6) cocokTampil = cocokAsli;
    if (fase === 'diam' || fase === 'usai') return;

    tahap += dt;
    if (fase === 'main') {
      r.lamaSoal += dt;
      detik += dt;
      if (!r.lv.harian) r.jam -= dt;
      if (r.lv.waktu) r.waktu -= dt;
      const kritis = r.lv.waktu ? Math.min(r.waktu, r.jam) : r.lv.harian ? 99 : r.jam;
      const d = Math.ceil(kritis);
      if (d !== detikLama) { detikLama = d; if (d <= 10 && d > 0) { sound.play('tap'); if (d === 10) { bicara('Waktu hampir habis!'); rasakan('cemas', 9); } } }
      if (kritis <= 0) { r.habisWaktu(); bukaJawaban(); }
    } else if (fase === 'balik') {
      const n = r.lv.huruf, j = Math.floor(tahap / BALIK_JEDA);
      if (j !== ubinBunyi && j < n) { ubinBunyi = j; sound.play('turn'); }
      if (tahap > (HEMAT ? 0.15 : (n - 1) * BALIK_JEDA + BALIK_LAMA + 0.05)) selesaiBalik();
    } else if (fase === 'jawab') {
      if (tahap > 1.7) { if (r.usai) akhiri(); else { fase = 'ganti'; tahap = 0; } }
    } else if (fase === 'ganti') {
      if (tahap > 0.26 && !r.ganti) { r.ganti = true; r.lanjut(); warna = {}; hasil = null; tata(); }
      if (tahap > 0.6) { r.ganti = false; fase = 'main'; umumkan('Kata ' + (r.soal + 1), aturanTeks()); }
    } else if (fase === 'buka' && tahap > 2.6) akhiri();
    hud();
  }

  /* ---------- Menggambar ---------- */

  /** Burung hantu pustakawan bertopi toga. Badannya setinggi s, berpusat di x, kakinya di y. */
  function burung(x, y, s, time) {
    const senang = suasana === 'senang', sedih = suasana === 'sedih', cemas = suasana === 'cemas';
    const loncat = HEMAT ? 0 : senang ? Math.abs(Math.sin(time * 9)) * s * 0.07 : Math.sin(time * 2) * s * 0.01;
    ctx.save();
    ctx.translate(x, y - loncat);
    ctx.scale(s / 100, s / 100);
    if (cemas && !HEMAT) ctx.translate(Math.sin(time * 40) * 0.8, 0);
    const bentuk = (c, f) => { ctx.fillStyle = c; ctx.beginPath(); f(); ctx.fill(); };
    const kepak = HEMAT ? 0 : senang ? Math.sin(time * 18) * 0.5 + 0.4 : 0;
    for (const a of [-1, 1]) { // sayap
      ctx.save();
      ctx.translate(a * 27, -46);
      ctx.rotate(a * -(0.12 + kepak));
      bentuk('#7a4a26', () => ctx.ellipse(a * 4, 15, 11, 25, a * -0.12, 0, TAU));
      ctx.restore();
    }
    bentuk('#f2a83b', () => { for (const a of [-13, 13]) { ctx.ellipse(a, -3, 8, 4, 0, 0, TAU); } });
    bentuk('#9a6236', () => ctx.ellipse(0, -39, 31, 37, 0, 0, TAU));
    bentuk('#f4dcb0', () => ctx.ellipse(0, -28, 21, 25, 0, 0, TAU));
    ctx.strokeStyle = '#c9985c'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let b = 0; b < 3; b++) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * 11 + (b % 2 ? 5 : 0), -32 + b * 9, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    bentuk('#9a6236', () => { ctx.moveTo(-30, -62); ctx.lineTo(-27, -84); ctx.lineTo(-8, -74); ctx.lineTo(8, -74); ctx.lineTo(27, -84); ctx.lineTo(30, -62); });
    for (const a of [-1, 1]) bentuk('#fff4d6', () => ctx.arc(a * 13, -59, 14.5, 0, TAU));
    const kedip = !HEMAT && !sedih && time % 3.7 < 0.12;
    const lihat = r && fase === 'main' ? jepit((r.ketik.length / r.lv.huruf - 0.5) * 8, -4, 4) : 0;
    for (const a of [-1, 1]) {
      if (kedip || senang) {
        ctx.strokeStyle = '#33200f'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(a * 13, senang ? -56 : -60, 7, senang ? Math.PI + 0.3 : 0.3, senang ? -0.3 : Math.PI - 0.3); ctx.stroke();
      } else {
        bentuk('#33200f', () => ctx.arc(a * 13 + lihat * 0.6, -59 + (sedih ? 3 : r && r.ketik ? -2 : 1), cemas ? 6 : 8, 0, TAU));
        bentuk('#ffffff', () => ctx.arc(a * 13 + lihat * 0.6 - 2.5, -62 + (sedih ? 3 : 0), 2.6, 0, TAU));
      }
      ctx.strokeStyle = '#e0a63f'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(a * 13, -59, 14.5, 0, TAU); ctx.stroke(); // kacamata
    }
    bentuk('#f2a83b', () => { ctx.moveTo(-5, -53); ctx.lineTo(5, -53); ctx.lineTo(0, -43); });
    // topi toga
    bentuk('#22314f', () => { ctx.moveTo(-17, -80); ctx.lineTo(17, -80); ctx.lineTo(15, -90); ctx.lineTo(-15, -90); });
    bentuk('#2f4470', () => { ctx.moveTo(0, -101); ctx.lineTo(31, -90); ctx.lineTo(0, -80); ctx.lineTo(-31, -90); });
    ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 2;
    const ayun = HEMAT ? 0 : Math.sin(time * 2.4) * 3;
    ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(24, -88); ctx.lineTo(25 + ayun, -76); ctx.stroke();
    bentuk('#ffd35c', () => ctx.arc(25 + ayun, -74, 3, 0, TAU));
    if (sedih) bentuk('#8fd8ff', () => { ctx.ellipse(18, -44 + ((time * 12) % 14), 2.4, 3.6, 0, 0, TAU); });
    ctx.restore();
  }

  function ikonAturan(apa, x, y, s, c) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 20, s / 20);
    ctx.strokeStyle = ctx.fillStyle = c;
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (apa === 'kunci') { ctx.arc(0, -3, 4.5, Math.PI, 0); ctx.stroke(); bulat(ctx, -7, -3, 14, 11, 2); ctx.fill(); }
    else if (apa === 'kabut') { for (const [a, b, d] of [[-8, 4, -5], [-5, 8, 0], [-8, 5, 5]]) { ctx.moveTo(a, d); ctx.lineTo(b, d); } ctx.stroke(); }
    else if (apa === 'waktu') { ctx.arc(0, 0, 7.5, 0, TAU); ctx.moveTo(0, -4); ctx.lineTo(0, 0); ctx.lineTo(3.4, 2); ctx.stroke(); }
    else if (apa === 'rantai') { ctx.ellipse(-4, 0, 5, 3.4, 0, 0, TAU); ctx.moveTo(9, 0); ctx.ellipse(4, 0, 5, 3.4, 0, 0, TAU); ctx.stroke(); }
    else { bulat(ctx, -8, -6, 7, 12, 1.5); ctx.stroke(); bulat(ctx, 1, -6, 7, 12, 1.5); ctx.stroke(); }
    ctx.restore();
  }

  function kotakPanel(k, p, rad = 12) {
    bulat(ctx, k.x, k.y, k.w, k.h, rad);
    ctx.fillStyle = p.isi;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = p.tepi;
    ctx.stroke();
  }

  function gambarAtas(time) {
    const k = L.atas, p = PANEL[r.lv.babak], { lv } = r;
    kotakPanel(k, p);
    const s = k.h * 0.92, besar = k.h > 54;
    if (!L.sela || L.sela.h < 90) burung(k.x + s * 0.5 + 2, k.y + k.h - 2, s, time);
    const x = !L.sela || L.sela.h < 90 ? k.x + s + 8 : k.x + 14, cy = k.y + k.h / 2 - (lv.waktu ? 4 : 0);
    // Banyak kata yang masih cocok: petunjuk seberapa dekat kita
    const angka = r.papan.length > 1 && fase !== 'balik' ? r.papan.map((q, i) => (q.di >= 0 ? '' : r.sisa[i])).filter(String).join('+') : String(Math.round(cocokTampil));
    const xr = k.x + k.w - 12;
    ctx.font = '700 ' + (besar ? 23 : 19) + 'px Lexend, sans-serif';
    const lebarAngka = Math.max(52, Math.min(96, ctx.measureText(angka || '1').width + 4));
    tulisan(angka || '1', xr, cy - 7, besar ? 23 : 19, p.aksen, 'right', 700, 96);
    tulisan('kata cocok', xr, cy + 12, 11, '#ffffff', 'right', 500);
    const maks = xr - Math.max(lebarAngka, 62) - x - 8;
    const aturan = maks < 125 ? [] : [lv.kunci && 'kunci', lv.kabut && 'kabut', lv.waktu && 'waktu', lv.rantai && 'rantai', lv.ganda && 'ganda'].filter(Boolean);
    if (ucapan && (!L.sela || L.sela.h < 90)) gambarUcapan(x - 2, k.y + 5, maks + 8, k.h - 10);
    else {
      const judul = lv.harian ? 'Kata harian' : r.total > 1 ? 'Kata ' + (r.soal + 1) + ' dari ' + r.total : lv.bos ? 'Dua kata' : lv.huruf + ' huruf';
      tulisan(judul, x, cy - 8, besar ? 17 : 15, '#ffffff', 'left', 700, maks - aturan.length * 20);
      const w = Math.min(ctx.measureText(judul).width, maks);
      aturan.forEach((a, i) => ikonAturan(a, x + w + 17 + i * 21, cy - 8, 16, p.tepi));
      const sub = r.golongan ? r.namaGolongan() || lv.tema || BABAK[lv.babak] : lv.kunci ? 'Petunjuk wajib dipakai' : BABAK[lv.babak];
      tulisan(sub, x, cy + 11, besar ? 13 : 12, p.aksen, 'left', 600, maks);
    }
    if (lv.waktu) {
      const f = jepit(r.waktu / lv.waktu, 0, 1), y = k.y + k.h - 6;
      bulat(ctx, k.x + 10, y, k.w - 20, 4, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
      if (f > 0.01) { bulat(ctx, k.x + 10, y, (k.w - 20) * f, 4, 2); ctx.fillStyle = f < 0.2 ? '#ff6a55' : f < 0.45 ? '#ffc53a' : '#7fe0a0'; ctx.fill(); }
    }
  }

  function gambarUcapan(x, y, w, h) {
    const a = Math.min(1, ucapan.t * 6, (ucapan.lama - ucapan.t) * 4);
    ctx.globalAlpha = Math.max(0, a);
    bulat(ctx, x, y, w, h, 10);
    ctx.fillStyle = '#fffaf0';
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 1, y + h * 0.5 - 6); ctx.lineTo(x - 7, y + h * 0.5 + 2); ctx.lineTo(x + 1, y + h * 0.5 + 6); ctx.fill();
    ctx.font = '600 13px Lexend, sans-serif';
    const kata = ucapan.isi.split(' '), baris = [''];
    for (const k of kata) { const b = (baris[baris.length - 1] + ' ' + k).trim(); if (ctx.measureText(b).width > w - 18 && baris[baris.length - 1]) baris.push(k); else baris[baris.length - 1] = b; }
    baris.slice(0, 3).forEach((b, i) => tulisan(b, x + 9, y + h / 2 + (i - (Math.min(3, baris.length) - 1) / 2) * 15.5, 13, '#33260f', 'left', 600, w - 16));
    ctx.globalAlpha = 1;
  }

  function gambarPapan(i, time) {
    const m = L.meja[i], p = r.papan[i], { lv } = r, w = skin.warna;
    const keluar = fase === 'ganti' ? (tahap < 0.26 ? 1 - tahap / 0.26 : Math.min(1, (tahap - 0.26) / 0.3)) : 1;
    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.scale(HEMAT ? 1 : keluar, 1);
    ctx.translate(-m.x - m.w / 2, -m.y - m.h / 2);
    ctx.save();
    ctx.shadowColor = 'rgba(10,8,20,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    bulat(ctx, m.x - 7, m.y - 7, m.w + 14, m.h + 14, 14);
    ctx.fillStyle = w.papan;
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.di >= 0 && fase !== 'balik' ? w[2][0] : w.tepiPapan;
    ctx.stroke();

    const kini = r.baris.length - 1, akhir = fase === 'jawab' || fase === 'buka' || fase === 'usai';
    for (let b = 0; b < r.coba; b++) {
      const isi = r.baris[b], n = isi && isi.nilai[i];
      const membalik = fase === 'balik' && b === kini;
      const aktif = (fase === 'main' || fase === 'balik') && b === r.baris.length && p.di < 0 && !(hasil && fase === 'balik' && (hasil.selesai || hasil.gagal));
      const geser = aktif && goyang > 0 && !HEMAT ? Math.sin(goyang * 60) * goyang * 16 : 0;
      if (aktif && fase === 'main') {
        ctx.globalAlpha = 0.5 + (HEMAT ? 0 : Math.sin(time * 4) * 0.2);
        bulat(ctx, m.x - 4, m.y + b * (L.s + L.g) - L.g * 0.9, m.w + 8, L.s + L.g * 1.8, 9);
        ctx.fillStyle = 'rgba(255,214,92,0.38)';
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (let j = 0; j < lv.huruf; j++) {
        const [x, y] = letak(i, b, j);
        if (n) {
          const ch = isi.kata[j].toUpperCase();
          if (membalik) {
            const f = HEMAT ? 1 : jepit((tahap - j * BALIK_JEDA) / BALIK_LAMA, 0, 1);
            pasangUbin(f < 0.5 ? 'isi' : n[j], ch, x, y, L.s, Math.abs(Math.cos(f * Math.PI)), 1 + Math.sin(f * Math.PI) * 0.08);
            continue;
          }
          if (lv.kabut && b < kini && !akhir) { pasangUbin('kabut', '', x, y, L.s); continue; }
          let naik = 0;
          if (p.di === b && fase === 'jawab' && !HEMAT) { const f = jepit((tahap - j * 0.08) / 0.5, 0, 1); naik = Math.sin(f * Math.PI) * L.s * 0.32; }
          pasangUbin(n[j], ch, x, y - naik, L.s);
          if (n[j] === BENAR && !HEMAT && L.s > 20) skin.kilau(ctx, x, y - naik, L.s, time, j + b);
        } else if (aktif) {
          const ch = r.ketik[j], tahu = r.buka[i][j];
          pasangUbin(ch ? 'isi' : tahu ? 'petunjuk' : 'kosong', (ch || tahu || '').toUpperCase(), x + geser, y, L.s, 1, 1 + (letup[j] || 0) * 0.9);
          if (!ch && j === r.ketik.length && fase === 'main' && (HEMAT || time % 1 < 0.55)) { ctx.fillStyle = w.tepiIsi; ctx.fillRect(x + L.s * 0.28, y + L.s * 0.8, L.s * 0.44, Math.max(2, L.s * 0.05)); }
        } else {
          ctx.globalAlpha = p.di >= 0 ? 0.3 : 0.75;
          pasangUbin('kosong', '', x, y, L.s);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();
  }

  function gambarBaki() {
    const k = L.baki, n = r.lv.huruf, s = Math.min(k.h - 4, (k.w - 20) / n - 4), x0 = k.x + (k.w - n * (s + 4) + 4) / 2;
    const geser = goyang > 0 && !HEMAT ? Math.sin(goyang * 60) * goyang * 16 : 0;
    for (let j = 0; j < n; j++) {
      const ch = r.ketik[j];
      pasangUbin(ch ? 'isi' : 'kosong', (ch || '').toUpperCase(), x0 + j * (s + 4) + geser, k.y + (k.h - s) / 2, s, 1, 1 + (letup[j] || 0) * 0.7);
    }
  }

  function gambarBantuan(t) {
    const p = PANEL[r.lv.babak], boleh = fase === 'main' && !r.cekBantu(t.id);
    ctx.globalAlpha = boleh ? 1 : 0.82;
    bulat(ctx, t.x, t.y + 2, t.w, t.h - 2, 11);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
    bulat(ctx, t.x, t.y, t.w, t.h - 3, 11);
    const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
    if (boleh) { g.addColorStop(0, '#ffe9a6'); g.addColorStop(1, '#eeb13c'); } else { g.addColorStop(0, '#d9d2c3'); g.addColorStop(1, '#a89f8c'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = boleh ? '#fffbe6' : p.tepi; ctx.stroke();
    const luas = t.w > 118, cx = luas ? t.x + 22 : t.x + 15, cy = t.y + t.h / 2 - 1.5, c = '#3a2206';
    ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 2.1; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    if (t.id === 'golongan') { ctx.moveTo(cx - 7, cy - 5); ctx.lineTo(cx, cy - 5); ctx.lineTo(cx + 8, cy + 2); ctx.lineTo(cx + 2, cy + 8); ctx.lineTo(cx - 7, cy + 1); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx - 3, cy - 1.5, 1.5, 0, TAU); ctx.fill(); }
    else if (t.id === 'buang') { ctx.moveTo(cx - 6, cy - 5); ctx.lineTo(cx + 6, cy - 5); ctx.moveTo(cx - 2, cy - 8); ctx.lineTo(cx + 2, cy - 8); ctx.moveTo(cx - 5, cy - 5); ctx.lineTo(cx - 4, cy + 7); ctx.lineTo(cx + 4, cy + 7); ctx.lineTo(cx + 5, cy - 5); ctx.stroke(); }
    else if (t.id === 'huruf') { ctx.ellipse(cx, cy, 8, 5.4, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, TAU); ctx.fill(); }
    else { ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6); ctx.stroke(); }
    const x = cx + (luas ? 16 : 12), maks = t.x + t.w - x - 5;
    if (t.w >= 62) tulisan(t.b.nama, x, cy - 7, luas ? 14 : 12, c, 'left', 700, maks);
    tulisan(t.b.harga + (luas ? ' poin' : ''), x, t.w < 62 ? cy : cy + 9, luas ? 12 : 12, c, 'left', 600, maks);
    ctx.globalAlpha = 1;
  }

  function gambarKunci() {
    const k0 = L.tombol[0], k1 = L.tombol[9];
    bulat(ctx, k0.x - 3, L.kunci.y - 2, k1.x + k1.w - k0.x + 6, L.kunci.h * 3 + 3, 14);
    ctx.fillStyle = 'rgba(18, 12, 28, 0.42)';
    ctx.fill();
    for (const k of L.tombol) {
      const n = k.ch in warna ? warna[k.ch] : -1, khusus = '<>'.includes(k.ch), w = k.w - 4, h = k.h - 5;
      const turun = kunciTekan[k.ch] ? 2 : 0;
      const siap = k.ch === '>' && mengetik() && r.ketik.length === r.lv.huruf;
      const c = siapPakai('k' + k.ch + n + siap, w, h, (g) => {
        skin.tombol(g, w, h, siap ? 2 : n, khusus ? '  ' : k.ch.toUpperCase());
        if (!khusus) return;
        const t = siap ? skin.warna[2][3] : skin.warna.teksTombol, x = w / 2, y = h * 0.47;
        g.strokeStyle = g.fillStyle = t; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        if (k.ch === '>') { g.moveTo(x + 9, y - 8); g.lineTo(x + 9, y + 2); g.lineTo(x - 7, y + 2); g.moveTo(x - 2, y - 4); g.lineTo(x - 8, y + 2); g.lineTo(x - 2, y + 8); g.stroke(); }
        else { g.moveTo(x - 12, y); g.lineTo(x - 5, y - 8); g.lineTo(x + 11, y - 8); g.lineTo(x + 11, y + 8); g.lineTo(x - 5, y + 8); g.closePath(); g.moveTo(x - 1, y - 3); g.lineTo(x + 5, y + 3); g.moveTo(x + 5, y - 3); g.lineTo(x - 1, y + 3); g.stroke(); }
      });
      ctx.drawImage(c, k.x + 2, k.y + 2 + turun, w, h);
    }
  }

  function hiasan(time) {
    if (HEMAT) return;
    const b = r.lv.babak;
    for (let i = 0; i < 12; i++) {
      const p = acakTetap(i + 40), x = (acakTetap(i) * L.W + time * (6 + p * 12) * (i % 2 ? 1 : -1) + L.W * 20) % L.W, y = (acakTetap(i + 9) * L.H + time * (b === 0 ? 14 : -9) * (0.5 + p) + L.H * 40) % L.H;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 1.6 + i);
      ctx.fillStyle = b === 0 ? '#ffffff' : ['#fff', '#ffd76a', '#eaffff', '#ffcf7a', '#fff3b0'][b];
      ctx.beginPath();
      if (b === 0) ctx.ellipse(x, y, 4, 2, time + i, 0, TAU); else ctx.arc(x, y, 1.2 + p * 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (b === 2 && !skin.latar) for (let i = 0; i < 4; i++) { // kabut bergerak
      const x = ((i * 0.31 * L.W + time * (9 + i * 4)) % (L.W * 1.6)) - L.W * 0.3, y = L.H * (0.2 + i * 0.2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, L.W * 0.32);
      g.addColorStop(0, 'rgba(240,250,252,0.26)'); g.addColorStop(1, 'rgba(240,250,252,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - L.W * 0.32, y - L.W * 0.32, L.W * 0.64, L.W * 0.64);
    }
  }

  function render(time) {
    if (!r || !skin) return;
    siapLatar();
    ctx.drawImage(latar, 0, 0, L.W, L.H);
    hiasan(time);
    gambarAtas(time);
    if (L.sela && L.sela.h >= 90) {
      const k = L.sela, tinggi = (L.baki ? k.h - 52 : k.h) - 4, s = Math.min(150, tinggi);
      burung(k.x + s * 0.55, k.y + tinggi, s, time);
      if (ucapan) gambarUcapan(k.x + s * 1.02 + 8, k.y + tinggi * 0.18, Math.min(230, k.w - s * 1.02 - 12), Math.min(64, tinggi * 0.6));
    }
    r.papan.forEach((p, i) => gambarPapan(i, time));
    if (L.baki) gambarBaki();
    L.bantuan.forEach(gambarBantuan);
    gambarKunci();

    if (fase === 'buka') { // jawaban dibuka dengan ubin besar
      const f = halus(Math.min(1, tahap / 0.35)), n = r.lv.huruf, papan = r.papan.filter((p) => p.di < 0);
      const s = Math.min(58, (L.papan.w - 40) / n - 4), tinggi = papan.length * (s + 8) + 52;
      const cx = L.papan.x + L.papan.w / 2, y0 = L.papan.y + (L.papan.h - tinggi) / 2, w = Math.max(210, n * (s + 4) + 30);
      ctx.globalAlpha = f;
      ctx.fillStyle = 'rgba(12,8,20,0.45)';
      ctx.fillRect(0, 0, L.W, L.H);
      kotakPanel({ x: cx - w / 2, y: y0, w, h: tinggi }, Object.assign({}, PANEL[r.lv.babak], { isi: 'rgba(24,18,34,0.95)' }), 16);
      tulisan('Jawabannya', cx, y0 + 22, 16, '#ffe9b8', 'center', 700);
      papan.forEach((p, k) => {
        for (let j = 0; j < n; j++) {
          const b = HEMAT ? 1 : jepit((tahap - 0.35 - k * 0.3 - j * 0.1) / BALIK_LAMA, 0, 1);
          pasangUbin(b < 0.5 ? 'kosong' : BENAR, b < 0.5 ? '' : p.jawab[j].toUpperCase(), cx - (n * (s + 4) - 4) / 2 + j * (s + 4), y0 + 40 + k * (s + 8), s, Math.abs(Math.cos(b * Math.PI)));
        }
      });
      ctx.globalAlpha = 1;
    }

    for (const s of serpih) {
      ctx.save();
      ctx.globalAlpha = 1 - s.t / s.lama;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.p);
      ctx.fillStyle = s.c;
      ctx.fillRect(-s.r, -s.r * 0.6, s.r * 2, s.r * 1.2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'round';
    for (const t of teks) {
      if (t.t < 0) continue;
      const a = Math.min(1, (1.4 - t.t) * 2.6), s = t.t < 0.16 ? 0.5 + (t.t / 0.16) * 0.65 : Math.max(1, 1.15 - (t.t - 0.16) * 1.4);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = (t.besar ? '400 ' : '700 ') + (t.u * s).toFixed(1) + 'px ' + (t.besar ? 'Bungee' : 'Lexend') + ', sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = t.besar ? 8 : 5;
      ctx.strokeStyle = 'rgba(24,14,34,0.88)';
      const y = t.y - (HEMAT ? 0 : t.t * 22);
      ctx.strokeText(t.isi, t.x, y);
      ctx.fillStyle = t.c;
      ctx.fillText(t.isi, t.x, y);
    }
    ctx.globalAlpha = 1;

    const pita = (isi, bawah, a, geser, y, tinggi) => {
      const k = L.papan, g = ctx.createLinearGradient(k.x, 0, k.x + k.w, 0);
      g.addColorStop(0, 'rgba(20,10,30,0)'); g.addColorStop(0.18, 'rgba(20,10,30,0.92)'); g.addColorStop(0.82, 'rgba(20,10,30,0.92)'); g.addColorStop(1, 'rgba(20,10,30,0)');
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = g;
      ctx.fillRect(k.x, y, k.w, tinggi);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(k.x + k.w * 0.16, y, k.w * 0.68, 2); ctx.fillRect(k.x + k.w * 0.16, y + tinggi - 2, k.w * 0.68, 2);
      const cx = k.x + k.w / 2;
      ctx.font = '400 ' + jepit(k.w * 0.062, 17, 27) + 'px Bungee, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9a8';
      ctx.fillText(isi, cx + geser, y + tinggi * 0.36, k.w * 0.9);
      tulisan(bawah, cx - geser, y + tinggi * 0.73, 14, '#ffffff', 'center', 600, k.w * 0.8);
      ctx.globalAlpha = 1;
    };
    if (pengumuman) {
      const t = pengumuman.t;
      pita(pengumuman.isi, pengumuman.bawah, Math.min(1, t * 6, (1.7 - t) * 4), HEMAT ? 0 : (1 - Math.min(1, t * 5)) ** 2 * -60, L.papan.y + L.papan.h / 2 - 38, 76);
    }
    if (pesan) {
      ctx.font = '700 15px Lexend, sans-serif';
      const a = Math.min(1, pesan.t * 8, (1.9 - pesan.t) * 4), w = Math.min(L.papan.w - 8, ctx.measureText(pesan.isi).width + 34), x = L.papan.x + (L.papan.w - w) / 2, y = L.papan.y + Math.max(4, L.papan.h * 0.06);
      ctx.globalAlpha = Math.max(0, a);
      bulat(ctx, x, y, w, 38, 19);
      ctx.fillStyle = 'rgba(28,18,40,0.96)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
      tulisan(pesan.isi, x + w / 2, y + 19.5, 15, '#fff6dd', 'center', 700, w - 24);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Masukan ---------- */

  const dalam = (k, p) => p.x >= k.x && p.x < k.x + k.w && p.y >= k.y && p.y < k.y + k.h;
  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !r) return;
    event.preventDefault();
    const p = view.toLogical(event);
    const k = L.tombol.find((t) => dalam(t, p));
    if (k) { ketik(k.ch); return; }
    const b = L.bantuan.find((t) => dalam(t, p));
    if (b) beliBantuan(b.id);
  });

  const sedangMenulis = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  shell.onKey((code) => {
    if (sedangMenulis()) return false;
    if (code === 'Enter' || code === 'NumpadEnter') ketik('>');
    else if (code === 'Backspace') ketik('<');
    else if (/^Key[A-Z]$/.test(code)) ketik(code[3].toLowerCase());
    else if (/^(Digit|Numpad)[1-4]$/.test(code)) beliBantuan(BANTUAN[Number(code.slice(-1)) - 1].id);
    else return false;
    return true;
  });
  // Huruf P dipakai mengetik, jadi tidak boleh sampai ke tombol jeda milik kerangka. Jeda lewat Esc atau tombolnya.
  document.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyP' || event.ctrlKey || event.metaKey || event.altKey || shell.state !== 'playing' || sedangMenulis()) return;
    event.preventDefault();
    event.stopPropagation();
    ketik('p');
  }, true);

  document.addEventListener('supis:skin', () => { skin = skins.data('tebak-kata'); cap.clear(); latarKunci = ''; });
  let ukuranLama = '';
  const pantau = new ResizeObserver(() => {
    const kini = ruang().map(Math.round).join();
    if (kini === ukuranLama) return;
    ukuranLama = kini;
    tata();
  });
  pantau.observe(penggaris);
  pantau.observe(shell.stage.parentElement);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => cap.clear());

  shell.loop(update, render);

  /* ---------- AI: menebak dari petunjuk yang tampak dan mengetik satu per satu ---------- */

  let otak = {};
  shell.bot((dt, ai) => {
    if (fase !== 'main') return;
    const saat = r.soal + ':' + r.baris.length + ':' + r.coba;
    if (otak.r !== r || otak.saat !== saat) {
      const lambat = { easy: 7.5, medium: 4.2, hard: 2 }[ai.level];
      otak = { r, saat, tunggu: lambat * (0.6 + ai.rand() * 0.8), kata: '' };
    }
    otak.tunggu -= dt;
    if (otak.tunggu > 0) return;
    if (!otak.kata) {
      if (ai.level !== 'easy' && r.baris.length === r.coba - 1 && Math.max(...r.sisa) > 2 && !r.cekBantu('baris')) { beliBantuan('baris'); return; }
      otak.kata = pikirkan(r, ai);
      otak.tunggu = 0.2;
      return;
    }
    const cepat = { easy: 0.34, medium: 0.2, hard: 0.11 }[ai.level];
    otak.tunggu = cepat * (0.7 + ai.rand() * 0.6);
    if (r.ketik && !otak.kata.startsWith(r.ketik)) ketik('<');
    else if (r.ketik.length < otak.kata.length) ketik(otak.kata[r.ketik.length]);
    else { ketik('>'); if (fase === 'main') otak.kata = ''; }
  });

  shell.ready();
})();

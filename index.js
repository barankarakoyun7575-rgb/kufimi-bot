let { Client, GatewayIntentBits, ActivityType, EmbedBuilder } = require('discord.js');
let axios = require('axios');

let client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// --- KANAL ID'LERİNİ BURAYA YAZ ---
let GIRIS_CIKIS_KANAL_ID = '1541845167462547516'; 
let ITIRAF_KANAL_ID = '1541843681726963893'; 
let SHIP_KANAL_ID = '1541843346870505542'; 

// Oyunun hafızada tutacağı bilgiler
let oyunAktifMi = false;
let aktifKanalId = null;
let sonHarf = '';
let kullanilanKelimeler = new Set();
let sonOynayanKisi = null;

// Çift mesaj gönderimini engellemek için son işlem yapılan üye ID ve zamanı hafızada tutuyoruz
let sonGirenUyeId = null;
let sonCikanUyeId = null;
let sonIslemZamani = 0;

client.once('ready', () => {
    console.log(`Kufi Bot ${client.user.tag} olarak giriş yaptı! 🧠`);
    client.user.setActivity('!bilgi | !ship @kullanıcı', { type: ActivityType.Playing });
});

// --- 1. GİRİŞ SİSTEMİ (ÇİFT GÖNDERİM KORUMALI) ---
client.on('guildMemberAdd', async member => {
    let simdi = Date.now();
    // Aynı kullanıcı üst üste 3 saniye içinde tetiklenirse ikincisini engelle
    if (member.id === sonGirenUyeId && (simdi - sonIslemZamani < 3000)) return;
    sonGirenUyeId = member.id;
    sonIslemZamani = simdi;

    let kanal = member.guild.channels.cache.get(GIRIS_CIKIS_KANAL_ID);
    if (!kanal) return;

    let avatar = member.user.displayAvatarURL({ dynamic: true, size: 512 });
    let uyeSayisi = member.guild.memberCount;

    let girisEmbed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle('🎉 Sunucuya Biri Katıldı!')
        .setDescription(`Aramıza hoş geldin ${member}! Seninle beraber **${uyeSayisi}** kişi olduk. Keyifli vakit geçirmen dileğiyle! 🚀`)
        .setThumbnail(avatar)
        .setFooter({ text: 'Kufi Sistem • Karşılama', iconURL: member.guild.iconURL() })
        .setTimestamp();

    kanal.send({ embeds: [girisEmbed] });
});

// --- 2. ÇIKIŞ SİSTEMİ (ÇİFT GÖNDERİM KORUMALI) ---
client.on('guildMemberRemove', async member => {
    let simdi = Date.now();
    if (member.id === sonCikanUyeId && (simdi - sonIslemZamani < 3000)) return;
    sonCikanUyeId = member.id;
    sonIslemZamani = simdi;

    let kanal = member.guild.channels.cache.get(GIRIS_CIKIS_KANAL_ID);
    if (!kanal) return;

    let avatar = member.user.displayAvatarURL({ dynamic: true, size: 512 });
    let uyeSayisi = member.guild.memberCount;

    let cikisEmbed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle('👋 Aramızdan Biri Ayrıldı')
        .setDescription(`**${member.user.tag}** sunucumuzdan ayrıldı. Sensiz **${uyeSayisi}** kişi kaldık. Güle güle! 😢`)
        .setThumbnail(avatar)
        .setFooter({ text: 'Kufi Sistem • Ayrılış', iconURL: member.guild.iconURL() })
        .setTimestamp();

    kanal.send({ embeds: [cikisEmbed] });
});

// --- 3. MESAJLARI DİNLEME ---
client.on('messageCreate', async message => {
    if (message.author.bot) return;

    // --- BİLGİ / YARDIM KOMUTU (TAMAMEN EMBED ŞEKLİNDE) ---
    if (message.content === '!bilgi') {
        let bilgiEmbed = new EmbedBuilder()
            .setColor(0x3498DB) // Mavi Şık Tasarım
            .setTitle('🤖 Kufi Bot • Bilgi ve Komut Menüsü')
            .setDescription('Sunucumuzda aktif olan tüm sistemler ve komutlar aşağıda listelenmiştir:')
            .addFields(
                { 
                    name: '💖 Ship (Aşk Ölçer) Sistemi', 
                    value: `• Sadece <#${SHIP_KANAL_ID}> kanalında **\`!ship @kullanıcı\`** yazarak uyumunuzu test edebilirsin!`, 
                    inline: false 
                },
                { 
                    name: '🧠 Kelime Türetme Oyunu', 
                    value: '• Oyun kanalında **`!kelime-başla`** yazarak oyunu başlatabilirsin.\n• Kelimeler TDK onaylı olmalıdır.\n• Kimse üst üste iki kere yazamaz ve \'Ğ\' harfi ile bitiren turu kazanır!', 
                    inline: false 
                },
                { 
                    name: '🤫 Anonim İtiraf Sistemi', 
                    value: '• İstediğin kanalda **`!itiraf [mesajın]`** yazarak tamamen gizli (anonim) bir şekilde itiraf gönderebilirsin.', 
                    inline: false 
                },
                { 
                    name: '🎉 Karşılama Sistemi', 
                    value: '• Yeni gelen üyeleri ve ayrılanları belirlenen kanalda şık kartlarla otomatik olarak duyurur.', 
                    inline: false 
                }
            )
            .setFooter({ text: 'Kufi Bot Bilgi Sistemi', iconURL: message.guild.iconURL() })
            .setTimestamp();

        return message.reply({ embeds: [bilgiEmbed] });
    }

    // --- SHIP (AŞK ÖLÇER) SİSTEMİ (SADECE SHIP KANALINDA) ---
    if (message.content.startsWith('!ship')) {
        if (message.channel.id !== SHIP_KANAL_ID) {
            message.delete().catch(() => {});
            let uyari = await message.channel.send(`${message.author}, ⚠️ Bu komut sadece <#${SHIP_KANAL_ID}> kanalında kullanılabilir!`);
            setTimeout(() => uyari.delete().catch(() => {}), 4000);
            return;
        }

        let hedefKisi = message.mentions.users.first();
        if (!hedefKisi) {
            return message.reply("❌ Lütfen uyumunu ölçmek istediğin kişiyi etiketle! Örnek: `!ship @kullanici`");
        }

        if (hedefKisi.id === message.author.id) {
            return message.reply("😅 Kendinle olan uyumunu mu merak ediyorsun? Tabii ki %100 ama başkalarıyla denemelisin!");
        }

        let uyumYuzdesi = Math.floor(Math.random() * 101);
        let alevSayisi = Math.round(uyumYuzdesi / 20); 
        let alevler = '🔥'.repeat(alevSayisi) + '⬜'.repeat(5 - alevSayisi);

        let yorum = "";
        if (uyumYuzdesi >= 85) yorum = "💖 _Mükemmel Çift! Birlikte harikasınız!_";
        else if (uyumYuzdesi >= 60) yorum = "❤️ _Aranızda güzel bir elektrik var!_";
        else if (uyumYuzdesi >= 30) yorum = "⚡ _Biraz daha zamana ihtiyacınız var gibi._";
        else if (uyumYuzdesi >= 10) yorum = "❄️ _İşiniz biraz zor gözüküyor..._";
        else if (uyumYuzdesi === 0) yorum = "💀 _Felaket! Kesinlikle yan yana gelmeyin!_";
        else yorum = "💫 _Fena sayılmaz!_";

        let shipEmbed = new EmbedBuilder()
            .setColor(0xFF3366) 
            .setTitle(`💖 ${message.author.username} × ${hedefKisi.username}`)
            .setDescription(`**Uyum: %${uyumYuzdesi}**\n\n${yorum}\n\n${alevler}`)
            .setThumbnail(hedefKisi.displayAvatarURL({ dynamic: true, size: 512 }))
            .setImage('https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=1000&auto=format&fit=crop') 
            .setFooter({ text: `Soran: ${message.author.username} • .ship @kullanıcı ile kendin de dene!`, iconURL: message.author.displayAvatarURL({ dynamic: true }) })
            .setTimestamp();

        return message.reply({ embeds: [shipEmbed] });
    }

    // --- İTİRAF SİSTEMİ (GİZLİ) ---
    if (message.content.startsWith('!itiraf')) {
        let itirafMetni = message.content.slice(7).trim(); 

        if (!itirafMetni) {
            message.delete().catch(() => {});
            return;
        }

        let itirafKanali = message.guild.channels.cache.get(ITIRAF_KANAL_ID);
        if (!itirafKanali) {
            message.delete().catch(() => {});
            return;
        }

        message.delete().catch(() => {});

        let itirafEmbed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('🤫 Yeni Bir İtiraf Var!')
            .setDescription(`> *"${itirafMetni}"*`)
            .setFooter({ text: 'Kufi Anonim İtiraf Sistemi', iconURL: message.guild.iconURL() })
            .setTimestamp();

        await itirafKanali.send({ embeds: [itirafEmbed] });
        return;
    }

    // --- OYUNU BAŞLATMA ---
    if (message.content === '!kelime-başla') {
        oyunAktifMi = true;
        aktifKanalId = message.channel.id;
        kullanilanKelimeler.clear(); 
        sonHarf = '';
        sonOynayanKisi = null;
        
        return message.reply("🎉 **Kelime Türetme Oyunu Başladı!**\nKurallar:\n1. Gerçek Türkçe kelimeler kullanılmalı (TDK onaylı).\n2. Kimse üst üste 2 kez yazamaz.\n3. Kullanılan kelime tekrar kullanılamaz.\n\nİlk kelimeyi rastgele biri yazabilir, başarılar!");
    }

    // --- OYUNU BİTİRME ---
    if (message.content === '!kelime-bitir') {
        if (!oyunAktifMi) return message.reply("Şu an zaten aktif bir oyun yok.");
        oyunAktifMi = false;
        return message.reply("🛑 Kelime oyunu bitirildi! Tekrar oynamak için `!kelime-başla` yazabilirsiniz.");
    }

    // --- KELİME OYUNU MEKANİĞİ ---
    if (oyunAktifMi && message.channel.id === aktifKanalId && !message.content.startsWith('!')) {
        let kelime = message.content.trim().toLocaleLowerCase('tr-TR');

        if (kelime.split(' ').length > 1) return;

        if (sonOynayanKisi === message.author.id) {
            message.delete().catch(() => {});
            let uyari = await message.channel.send(`${message.author}, üst üste iki kere kelime yazamazsın! Başka birinin yazmasını bekle.`);
            setTimeout(() => uyari.delete().catch(() => {}), 3000);
            return;
        }

        if (sonHarf && !kelime.startsWith(sonHarf)) {
            message.delete().catch(() => {});
            let uyari = await message.channel.send(`${message.author}, kelimen **'${sonHarf.toUpperCase()}'** harfi ile başlamalı!`);
            setTimeout(() => uyari.delete().catch(() => {}), 3000);
            return;
        }

        if (kullanilanKelimeler.has(kelime)) {
            message.delete().catch(() => {});
            let uyari = await message.channel.send(`${message.author}, **${kelime}** kelimesi daha önce kullanıldı! Yeni bir kelime bul.`);
            setTimeout(() => uyari.delete().catch(() => {}), 3000);
            return;
        }

        try {
            let response = await axios.get(`https://sozluk.gov.tr/gts?ara=${encodeURI(kelime)}`);
            
            if (response.data.error) {
                message.delete().catch(() => {}); 
                let uyari = await message.channel.send(`${message.author}, **${kelime}** TDK sözlüğünde bulunamadı! Lütfen geçerli bir kelime yaz.`);
                setTimeout(() => uyari.delete().catch(() => {}), 4000);
                return;
            }

            kullanilanKelimeler.add(kelime);
            sonHarf = kelime.slice(-1); 
            sonOynayanKisi = message.author.id;
            
            message.react('✅');

            if (sonHarf === 'ğ') {
                kullanilanKelimeler.clear();
                sonHarf = '';
                sonOynayanKisi = null;
                return message.channel.send(`🏆 **MÜKEMMEL HAMLE!**\n${message.author}, **${kelime}** kelimesini bularak herkesi köşeye sıkıştırdı. Türkçede 'ğ' harfi ile başlayan kelime olmadığı için turu kazandın!\n\nOyun sıfırlandı, yeni bir kelime ile hemen başlayabilirsiniz.`);
            }

        } catch (error) {
            console.error(error);
            message.channel.send("TDK sistemine bağlanırken bir hata oluştu, lütfen kelimeyi tekrar yazın.");
        }
    }
});

client.login('SENIN_BOT_TOKENIN_BURAYA');
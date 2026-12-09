---
title: "Ajan Harness Tasarımı: İki Uçtan Sıkıştırmak"
date: 2026-03-09
description: "Daha iyi modeller makul eylemleri daha yüksek olasılıkla üretir; daha iyi harness'lar düzeltici eylemleri daha etkili biçimde tetikler. Bu yazı harness tarafı hakkında."
image: /assets/images/posts/agent-harness-design/cover-tr.png
banner: /assets/images/posts/agent-harness-design/band.png
banner_dark: /assets/images/posts/agent-harness-design/band-dark.png
tags: [harness, ajanlar, yapay zekâ, llm]
---

Yetenekli ajanlar inşa etmek iki uçtan oynanan bir oyundur: daha iyi modeller makul eylemleri daha yüksek olasılıkla üretir; daha iyi harness'lar düzeltici eylemleri daha etkili biçimde tetikler. Bu yazı harness tarafı hakkında: iyi bir harness tasarlamanın ne anlama geldiği ve bunun pratikte neye benzediği.

## Ajan Harness'ları İçin Bir Zihinsel Model

Bir harness'ın ne yaptığını anlamak için önce bir LLM'in ne yaptığını net olarak ortaya koymak gerekir. Bunu üç fikir çerçeveler:

1. LLM, akıl yürütme token'ları ve eylemler (araç çağrıları, yapılandırılmış yanıtlar, serbest metin) üreten olasılıksal bir üreteçtir; bu eylemler sonunda dış dünyadan "geri bildirim" alır (araçların dönüş değerleri, hatalar, kullanıcı yanıtları, ödüller).
2. Bu geri bildirim pek çok biçimde gelir: basit LLM hatalarından kaynaklanan sözdizimi hataları, bir hesaplama zincirindeki yeni ve önceki sonuçlar arasındaki tutarsızlıklar, belirli sonuçlara ulaşmanın ödülleri.
3. Harness, tüm geri bildirim yollarını kontrol eden ve bu geri bildirimi LLM'in olasılıksal üretimini istenen gidişatlara (trajectory) yönlendirecek biçimde düzenleyen bir FSM'dir ([sonlu durum makinesi](https://en.wikipedia.org/wiki/Finite-state_machine)).

Harness istenmeyen gidişatları, temeldeki LLM'in onları üretme eğiliminden daha etkili biçimde caydırabiliyorsa, ajan anlamlı bir ilerleme kaydeder. Sıkıştırma budur: harness'taki her iyileştirme, model kalitesinden bağımsız olarak yetenek kazandırır ve ikisinin etkisi birbirini katlar.[^swe-agent]

Harness tasarımcısının elinde dört kaldıraç vardır:

- **FSM tasarımı**: hangi durumların var olduğu, geçişleri neyin tetiklediği ve LLM'in her durumda ne gördüğü.
- **Şema tasarımı**: güvenilir sinyal çıkarmak için LLM yanıtlarının nasıl yapılandırıldığı ve kısıtlandığı.
- **Hataları yüzeye çıkarma**: hataların nasıl tespit edildiği, biçimlendirildiği ve toparlanmayı yönlendirmek için geri beslendiği.
- **Ödül tasarımı** (uygulanabildiği yerlerde): uzun vadeli davranışı şekillendirmek için sonuçların nasıl puanlandığı.

Yazının geri kalanı bunları sırayla ele alıyor.

## FSM Tasarımı

FSM, harness'ın iskeletidir; ajanın hangi durumlarda bulunabileceğini, her durumda hangi bilginin erişilebilir olduğunu ve ajanın durumlar arasında nasıl geçiş yaptığını belirler. Pratikte iyi sonuç veren iki tasarım kararı öne çıkıyor:
1. Ajanın çalışma belleği her düşünme adımında bağlama (context) yazılmalıdır. Bu, her LLM çağrısını şekillendiren pasif bir geri bildirimdir ve kalitesi kolayca küçümsenir.
2. Hatadan toparlanma, ana döngü içinde satır içi bir adım olmak yerine birinci sınıf, iyi düşünülmüş bir FSM durumu olmalıdır. Bu ayrım toparlanma mantığını temiz ve bağımsız olarak geliştirilebilir tutar, ayrıca istisnai durumları LLM'i etkili biçimde yönlendirecek şekilde sınıflandırmayı kolaylaştırır.

<figure class="diagram"><div class="scroll">{% include figures/harness-fsm.tr.svg %}</div>
<figcaption>FSM olarak bir harness. Durum adları keyfidir, örnek olsun diye seçilmiştir. Hatalar satır içinde geri dönmez: ayrı bir toparlanma durumundan geçerler; bu durum hatayı ya LLM'e geri besler ya da süreci durdurur.</figcaption></figure>

### Durumun Bağlama Yazılması

Geri bildirim yalnızca hata mesajları üzerinden değil, LLM'in kendi çalışma belleğine bakışı üzerinden de akar. Her düşünme adımında harness, ajanın durumunu (notlar, saklanan nesneler (bunlara aşağıda geleceğiz), üretilen çıktılar, ...) bağlam penceresine yazar. Bu durumun nasıl yapılandırıldığı, sıralandığı ya da sıkıştırıldığı, LLM'in bir sonraki eylemini doğrudan etkiler.

Bu, gözden kaçması kolay bir geri bildirim tasarımı kararıdır. En önemli bilgiyi uzun bir metin yığınının derinlerine gömen[^lost] ya da bölümler arasında tutarsız biçimlendirme kullanan bir durum gösterimi, LLM'in kendi çalışmasına doğru şekilde başvurma yeteneğini zayıflatır. Buna karşılık iyi yapılandırılmış bir durum gösterimi (net bölüm sınırları, tutarlı gösterimler, yakın zamanı koruyan çıkarma/sıkıştırma politikaları) LLM'i sürekli olarak yönlendiren pasif bir geri bildirim işlevi görür. Bu, her düşünme adımının arka planında sessizce çalışan FSM tasarımı kaldıracıdır.

### Birinci Sınıf Bir FSM Durumu Olarak Hatadan Toparlanma

Doğrulama ya da yürütme başarısız olduğunda en basit tepki, hatayı konuşmaya ekleyip modeli yeniden istemlemektir. Bu işe yarar, ancak iki ayrı kaygıyı birbirine karıştırır: ana ajan döngüsü (düşün, eyle, gözlemle)[^react] ve toparlanma mantığı (başarısızlığa nasıl yanıt verileceğine karar vermek). Toparlanma mantığı karmaşıklaştıkça, satır içi ele alma hem anlaşılması hem de genişletilmesi zor bir hâl alır: farklı hata türleri farklı yanıtlar gerektirir; bazı hatalar kullanıcıya iletilmeli, bazıları ise ajanın zarifçe vazgeçmesine yol açmalıdır.

Daha temiz bir tasarım, hatadan toparlanmayı ayrı bir FSM durumuna yükseltir. Bir hata oluştuğunda FSM toparlanma durumuna geçer; bu durum hatayı biçimlendirir, toparlanmaya özgü mantığı uygular (yeniden dene, kullanıcıya ilet ya da vazgeç) ve uygun bir sonraki duruma geri geçer. Ana düşünme döngüsü temiz kalır ve toparlanma stratejileri bağımsız olarak geliştirilebilir. Pratikte önemli olan hata türlerinin her biri (araç hataları, LLM retleri, bağımlılık hataları, kurtarılamaz durumlar) ana döngünün ortasındaki gelişigüzel dallanmalar yerine iyi tanımlanmış bir yola sahip olur.

Ayrı bir toparlanma durumu, döngüleri tespit etmek için de doğal yerdir. Saf bir yeniden deneme politikasının tipik başarısızlığı, ajanın aynı bozuk çağrıyı tekrar tekrar yapıp her seferinde aynı hatayı almasıdır. Her hata türü için ayrı bir hata bütçesi tutmak ve aynı hatanın tekrarlanmasını yeniden denemek yerine strateji değiştirmek ya da kullanıcıya iletmek için bir sinyal olarak ele almak, toparlanmayı kör bir döngü olmaktan çıkarıp bir karara dönüştürür.

## Şema Tasarımı

Şema tasarımı, harness tasarımcısının davranışsal beklentileri ifade etmek için kullandığı birincil araçtır. İyi tasarlanmış bir şema, herhangi bir doğrulama kodu çalışmadan önce bütün hata sınıflarını ortadan kaldırır, LLM'e doğru soyutlamaları sunar ve LLM'in yapısal olarak ihlal edemeyeceği sözleşmeleri kodlar. İki yönü üzerinde durmaya değer: nesne dönüştürme hatalarını ortadan kaldırmak için yorumlayıcı belleğini birinci sınıf bir şema kavramı hâline getirmek ve çok durumlu davranışsal sözleşmeleri kesin biçimde uygulamak için şema kısıtlarını kullanmak.

### Yorumlayıcı: Ajanın Doğal Ortamı

Yorumlayıcı belleğini ajanın doğal ortamı yapmanın eşit derecede önemli iki faydası vardır.[^python]

Birincisi *nesne dönüştürme* hatalarını ortadan kaldırmaktır. Araç fonksiyonları argümanlarını JSON olarak (string'ler, sayılar, iç içe nesneler) alır; harness bunları fonksiyonu çağırmadan önce gerçek Python nesnelerine dönüştürmek, ardından dönüş değerini LLM için yeniden JSON'a serileştirmek zorundadır. Her gidiş-dönüş bir hata fırsatıdır: yanlış tür, LLM'in yanlış belirttiği iç içe bir yapı, LLM'in beklediğinden farklı serileştirilen bir değer. Çözüm, saklanan her nesneye bir string anahtar atamak ve araç argümanlarının doğrudan bu anahtarlara başvurmasına izin vermektir: LLM Python nesnelerini serileştirilmiş hâllerine hiç dokunmadan, sembolik [tutamaçlar (handle)](https://en.wikipedia.org/wiki/Handle_(computing)) aracılığıyla işler. Bu *yapılandırılmış işaretçi* (structured pointer) deseni, karmaşıklık yelpazesinde ham JSON argümanları ile tam kod üretimi arasında durur: LLM kod yazmaz, ama yalnızca bir fonksiyonu çağırmak için her şeyi serileştirmek zorunda da kalmaz.

```python
# Araçlar sıradan Python fonksiyonlarıdır; tür ipuçları JSON şemasına dönüşür.
def load_table(path: str) -> DataFrame: ...
def summarize(table: DataFrame, by: str) -> DataFrame: ...

# Saklama anahtarları olmadan LLM tabloyu JSON olarak yazmak zorundadır:
{"name": "summarize",
 "arguments": {"by": "region",
               "table": [{"region": "EMEA", "q3": 1204331}, ...]}}

# Saklama anahtarlarıyla sonuçlar yorumlayıcı belleğinde kalır,
# LLM ise yalnızca tutamaçları iletir:
{"name": "load_table",
 "arguments": {"path": "sales/q3.parquet", "save_as": "sales"}}
{"name": "summarize",
 "arguments": {"by": "region", "substitutions": {"table": "sales"}}}

# Hatalı bir tutamaç, hiçbir araç çalışmadan yakalanır:
# Storage key 'sales' not found for parameter 'table' in tool 'summarize'
```

İkinci fayda, serileştirilemeyen nesneleri birinci sınıf değerler olarak kullanılabilir kılmasıdır. Pek çok kullanışlı Python nesnesi (dataframe'ler, model ağırlıkları, veritabanı imleçleri, derlenmiş graflar) JSON üzerinden gidip gelemez. Yorumlayıcı belleği doğal ortam olduğunda LLM bu nesneleri alabilir, saklayabilir, araçlar arasında aktarabilir ve serbestçe birleştirebilir; sınır yalnızca araçların kendilerinin yapabildikleridir. Bu, harness'ın her şeyi JSON uyumlu bir gösterime düzleştirmesine gerek kalmadan ajanın üstlenebileceği görevlerin yelpazesini önemli ölçüde genişletir.

Her iki fayda da uzun vadeli görevlerde katlanarak artar: dönüştürme hataları ve gösterim sınırlamaları her adımda birikir, dolayısıyla her iki sınıfı da erkenden ortadan kaldırmak ajanı rotasında tutar. Bunun temiz biçimde çalışmasını sağlamak bir şema tasarımı problemidir; harness, LLM'in saklama referanslarının varlığını ve nasıl kullanılacağını bilmesi için bunları araç şemasında açıkça sunmalıdır.

[^python]: Bu yazı Python tabanlı ajanlara odaklanıyor, ancak desen genel olarak geçerlidir.

### Davranışsal Sözleşme Olarak Şema

Şema tasarımı mekanik bir adım değildir; harness tasarımcısının davranışsal beklentileri ifade etmek için kullandığı birincil araçtır. Fazla serbest bir şema doğruluk yükünü sonraki doğrulama katmanlarına devreder; kesin bir şema ise herhangi bir doğrulama kodu çalışmadan önce hata sınıflarını ortadan kaldırır.

Buradaki temel ilke, şema durumlarının geleneksel olarak değil *yapısal* olarak birbirinden ayrı olması gerektiğidir. Bir alanın birden fazla anlamlı durumu olduğunda ilk içgüdü genellikle tek bir türü aşırı yüklemektir; örneğin "değer yok" anlamında boş bir string'i işaretçi değer ([sentinel](https://en.wikipedia.org/wiki/Sentinel_value)) olarak kullanmak. Ancak bu, ayrımı şemanın kendisinde kodlamak yerine LLM'i bir geleneği öğrenmeye ve ona uymaya zorlar. Daha iyi bir tasarım her duruma kendi yapısal biçimini verir;[^tagged] böylece şema, özel doğrulama kodu olmadan ihlalleri reddedebilir ve LLM niyetini kesin biçimde ifade edebilir.

Şemanın ifade gücü ile model uyumluluğu çoğu zaman birbiriyle çelişir. Daha ifade gücü yüksek şemalar (ayrık türler, değer başına açıklamalar, zengin kısıtlar) LLM'e daha iyi rehberlik sağlar, ancak sağlayıcılar arasında aynı şekilde desteklenmeyebilir ([`oneOf`](https://json-schema.org/understanding-json-schema/reference/combining) buna iyi bir örnektir). Daha basit, düz şemalar daha taşınabilirdir, ama belirsizliği giderme yükünü LLM'in eğitimine kaydırır. Doğru denge, hedeflediğiniz modellere ve kesinliği başka yerlerde ne kadar kodlayabildiğinize bağlıdır.

Son olarak, bir ajan harness'ının birden fazla şema yüzeyi vardır: LLM'in yapılandırılmış akıl yürütme yanıtı (hangi eylemi yapmayı amaçladığı) ve araç çağrısı argümanları, ayrı doğrulama kaygıları olan ayrı kanallardır. Bunları tek bir problem olarak ele almak, her iki tür hatayı da aynı şekilde ele alan bir toparlanma mantığına yol açar. Bu bir hatadır, çünkü bozuk bir akıl yürütme yanıtı ile hatalı bir araç argümanı, farklı yanıtlar gerektiren temelde farklı hata türleridir.

## Hataları Yüzeye Çıkarma

Hataları yüzeye çıkarmak, harness'ın aktif yönlendirme işinin büyük kısmını yaptığı yerdir. Amaç hataları olabildiğince erken yakalamak ve bunu, bir şeylerin ters gittiğini bildirmekle kalmayıp LLM'i bir düzeltmeye yönlendirecek kadar hedefli mesajlarla yapmaktır. Buna üç ayrı strateji katkıda bulunur: kod yürütmenin doğal hata çıktısından yararlanmak, herhangi bir araç çalışmadan önce doğrulamayı birden fazla aşamaya katmanlamak ve sessiz hatalara yol açmadan önce geçersiz yürütme sıralamalarını önlemek için araç zamanlama/bağımlılık kısıtlarını uygulamak.

### Kod Üretimi

İster doğasındaki öngörülebilir yapıdan, ister eğitim verisinin bolluğundan, ister başka temel bir nedenden olsun, LLM'ler kod üretmede *çok iyidir*.[^codeact] Harness tasarımı açısından daha önemlisi, kod çalıştırmak başarısızlık durumunda neredeyse her zaman somut, üzerinde işlem yapılabilir hatalar üretir; bir sözdizimi hatası bile LLM'e neyin nerede yanlış gittiğini tam olarak söyler. Bu da kod yürütmeyi eldeki en etkili hata yüzeye çıkarma stratejilerinden biri yapar.

Aslında ayrık araç çağrıları yerine kodu seçmek, hataları yüzeye çıkarma kadar bir *eylem uzayı* kararıdır da: LLM'in tek bir adımda neyi ifade edebileceğini ve kaç araca ihtiyaç duyduğunu değiştirir. Ama harness tasarımcısı için en büyük getirisi hata tarafındadır.

Çerçeveler kod üretimi yaklaşımlarını benimsedikçe araç çeşitliliğinde bir azalma (ama yok olma değil) görmeye başladık bile ([Vercel'in bu konudaki blog yazısı](https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools), [Anthropic'in programatik araç çağırma özelliği](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling)).

### Katmanlı Doğrulama

Şema kısıtları ilk savunma hattıdır, ancak her şeyi yakalayamazlar; özellikle yapısal olarak doğru ama bağlamsal olarak yanlış olan anlamsal hataları. Basit bir örnek, henüz var olmayan bir anahtara başvuran bir araç argümanıdır. İyi tasarlanmış bir harness doğrulamayı katmanlar hâlinde ekler; her katman farklı bir hata sınıfını mümkün olan en erken anda yakalar:

1. **Şema denetimi**: yapısal olarak geçersiz yanıtlar, herhangi bir işlemden önce hemen reddedilmelidir.
2. **Ayrıştırma anı kontrolleri**: tek tek şemaya uygun ama birbiriyle çelişen değerler (şemanın ifade edemediği alanlar arası kısıtlar) yanıt bir bütün olarak ayrıştırılırken yakalanır.
3. **Yürütme öncesi doğrulama**: herhangi bir araç çalışmadan önce harness, argümanların mevcut yürütme bağlamıyla tutarlı olup olmadığını kontrol eder; örneğin saklama anahtarlarının var olup olmadığı ya da önceki bir çağrı tarafından oluşturulup oluşturulmayacağı, zorunlu parametrelerin mevcut olup olmadığı, bağımlılıkların döngüsüz olup olmadığı.
4. **Tür dönüştürme ve argüman doğrulama**: araç argümanları JSON'dan beklenen Python türlerine dönüştürülür; uyumsuzluklar yakalanır ve raporlanır.

Giderek artan biçimde bir de sıfırıncı katman var: kısıtlı çözümleme ([constrained decoding](https://arxiv.org/abs/2307.09702)). Bir sağlayıcının katı yapılandırılmış çıktı modu üretim sırasında geçersiz token'ları maskelediğinde şema ihlalleri hiç oluşamaz ve ilk katman bir kontrol olmaktan çıkıp bir garantiye dönüşür. Önceki bölümdeki ifade gücü gerilimi de en çok burada hissedilir: katı modlar JSON Schema'nın yalnızca bir alt kümesini destekler[^strict] ve `oneOf` gibi yapılar çoğu zaman bu alt kümenin dışında kalır.

Hataları erken yakalamak önemlidir, çünkü araç çağrıları pahalı olabilir ya da yan etkileri olabilir: yürütme öncesi doğrulamada yakalanan bir hata, bir ya da daha fazla aracı çalıştırıp yarı yolda başarısız olmanın önüne geçer. Daha da önemlisi, her katman tam hedefli bir hata mesajı üretebilir: *"'result' saklama anahtarı bulunamadı"* mesajı, *"araç çağrısı başarısız oldu"* mesajından çok daha düzelticidir. Harness, pahalı bir şey olmadan önce LLM'i geçerli bir gidişata geri yönlendirmek için birden fazla fırsat elde eder.

### Araç Zamanlama ve Eşzamanlılık

LLM'ler çoğu zaman tek bir turda bir dizi araç çağrısını art arda gönderir. Bu çağrılar birbirinden bağımsızsa, onları eşzamanlı çalıştırmak döngü süresini önemli ölçüde kısaltır; bağımlılıkları varsa harness onları doğru şekilde sıraya koymalı ya da geçersiz sıralamaları tespit etmelidir. Fonksiyonel programlama burada kullanışlı bir bakış açısı sunar: her araç [saf](https://en.wikipedia.org/wiki/Pure_function) olup olmadığını (yan etkisi yok, sonucu yalnızca girdilerine bağlı) ve paylaşılan duruma yazıp yazmadığını beyan ederse, harness geçerli bir yürütme sırasını otomatik olarak belirleyebilir.[^topo] LLM'in belirsiz bir sıralama istediği durumlarda (örneğin aralarında bağımlılık olmadan aynı saklama anahtarına yazan iki araç[^waw]) harness, sessizce yanlış bir sonuç üretmek yerine kesin ve düzeltici bir hata üretebilir.

<figure class="diagram"><div class="scroll">{% include figures/tool-dependencies.tr.svg %}</div>
<figcaption>Aynı turdaki üç araç çağrısı (adlar örnek olsun diye seçilmiştir). 1. ve 2. çağrıların ortak saklama anahtarı yoktur, bu yüzden paralel çalışırlar; 3. çağrı iki anahtarı da okur, bu yüzden ikisini de bekler.</figcaption></figure>

Bu, zamanlama katmanına uygulanan hataları yüzeye çıkarma kaldıracıdır: harness, araçların anlamını, bir sınıf LLM hatasını ileride sessiz hatalara yol açmadan yakalayacak kadar iyi anlar.

## Ödül Tasarımı

Ödül tasarımı (uzun vadeli davranışı şekillendirmek için sonuçların nasıl puanlandığı) dördüncü kaldıraçtır. En belirgin olduğu yer [pekiştirmeli öğrenme](https://en.wikipedia.org/wiki/Reinforcement_learning) ortamlarıdır; orada harness neyin ilerleme sayıldığını tanımlamalı ve bunu eğitim sürecinin üzerinde işlem yapabileceği bir sinyal olarak kodlamalıdır. Ama eğitimle sınırlı değildir: doğrulayıcılar, test takımları ve LLM hakemleri sonuçları çıkarım (inference) sırasında da puanlar; harness bu puanları aday denemeler arasında seçim yapmak ya da kendi kendini düzeltmeyi tetiklemek için kullanabilir. Konunun kapsamlı bir incelemesi ayrı bir yazıyı hak ediyor ve bu yazının kapsamı dışında; yukarıdaki üç kaldıraç her durumda geçerlidir.

## Peki Bu Bizi Nereye Getiriyor?

Dört kaldıracın etkisi birbirini katlar. Daha kesin bir şema, doğrulama çalışmadan önce hata oranını düşürür; katmanlı doğrulama şemanın kaçırdığını yakalar; ayrı bir toparlanma durumu doğrulamanın kaçırdığını ele alır; iyi bir durum gösterimi de LLM'in yönünü baştan sona korur. Her iyileştirme model kalitesinden bağımsızdır ve hepsi birlikte model iyileştirmelerinin etkisini katlar.

Yine de harness'taki her kazanım kalıcı değildir. Acı ders ([bitter lesson](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)) burada da geçerli: belirli bir model zayıflığını telafi eden iskele (örneğin yeni bir modelin nadiren yanlış yaptığı çıktıların ağır biçimde doğrulanması) modeller geliştikçe gereksizleşme eğilimindedir. Kalıcı olan kaldıraçlar, ajanın hatalarını yamamak yerine *ortamını* şekillendirenlerdir: hangi durumu gördüğü, eylemlerinin nasıl tiplendirildiği ve zamanlandığı, hataların nereye yönlendirildiği.

Kod üretimine doğru mevcut eğilim, bu açıdan bakıldığında, hangi kaldıraçların en çok önemli olduğuna dair bir kaymadır: kod yürütme o kadar yüksek kaliteli hata geri bildirimi üretir ki daha zayıf şema ve doğrulama tasarımını kısmen telafi eder. Ama diğer kaldıraçları ortadan kaldırmaz; LLM ister araç çağırsın ister kod yazsın, durum gösterimi, FSM yapısı ve zamanlama önemini korur.

Sıkıştırmanın her iki ucunda da gelişmeye bolca yer var: modeller daha da yetenekli olmaya devam edecek, harness tasarımı ise açık problemleri olan, hâlâ görece genç bir "disiplin". İkisi birlikte ilerledikçe ajanlar daha geniş kapsamlı, daha uzun soluklu[^metr] ve daha büyük sonuçları olan görevleri üstlenebilecek ve gerçek dünyada orantılı olarak daha büyük bir etki yaratabilecek.

[^swe-agent]: SWE-agent bunun temiz bir gösterimi: model sabit tutulup yalnızca ajan-bilgisayar arayüzü (komutları, geri bildirim biçimi ve korkulukları) yeniden tasarlandığında yazılım mühendisliği görevlerindeki sonuçlar belirgin biçimde iyileşti. Yang vd., [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793), NeurIPS 2024.
[^lost]: Modeller, uzun bir bağlamın ortasındaki bilgiyi başındaki ya da sonundaki bilgiye göre ölçülebilir biçimde daha kötü kullanır. Liu vd., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172), TACL 2024.
[^react]: Akıl yürütme ile eylemi iç içe geçiren bu yaklaşımı yaygınlaştıran çalışma: Yao vd., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629), ICLR 2023.
[^tagged]: Tür sistemi diliyle bir [etiketli birleşim (tagged union)](https://en.wikipedia.org/wiki/Tagged_union), yani toplam türü (sum type). Aynı ilke çoğu zaman "geçersiz durumları temsil edilemez kıl" diye özetlenir: Yaron Minsky, [Effective ML](https://blog.janestreet.com/effective-ml/).
[^codeact]: Wang vd., [Executable Code Actions Elicit Better LLM Agents](https://arxiv.org/abs/2402.01030), ICML 2024: ajanların çalıştırılabilir Python ile eylemde bulunması, JSON ya da metin biçimindeki araç çağrılarından daha iyi sonuç veriyor.
[^strict]: Örneğin OpenAI, katı modunun desteklediği JSON Schema alt kümesini [structured outputs rehberinde](https://developers.openai.com/api/docs/guides/structured-outputs) belgeliyor.
[^topo]: Bağımlılıklar beyan edildiğinde çağrı grafının herhangi bir [topolojik sıralaması](https://en.wikipedia.org/wiki/Topological_sorting) geçerlidir; aralarında yol olmayan çağrılar eşzamanlı çalışabilir.
[^waw]: İşlemci tasarımcıları bunu yazmadan-sonra-yazma (write-after-write) [tehlikesi](https://en.wikipedia.org/wiki/Hazard_(computer_architecture)) olarak bilir.
[^metr]: METR bunu doğrudan ölçüyor: öncü ajanların tamamlayabildiği yazılım görevlerinin uzunluğu (insanların bu görevlere harcadığı süreyle ölçüldüğünde) üstel olarak artıyor. Kwa vd., [Measuring AI Ability to Complete Long Software Tasks](https://arxiv.org/abs/2503.14499), 2025.

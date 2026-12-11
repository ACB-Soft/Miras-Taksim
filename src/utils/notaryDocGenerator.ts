import { Heir, Parcel, SubUsageArea, TaksimScenario } from '../types';
import { formatCurrency, formatArea } from './fractionEngine';

/**
 * Generates Conditional Limited Notary Power of Attorney Draft
 * STRICT RULE: No use of the word "resmi" anywhere!
 */
export interface PoaExtraOptions {
  vekilTc?: string;
  vekaletTarihi?: string;
  vekaletNoterlik?: string;
}

export function generateConditionalNotaryPowerOfAttorney(
  heir: Heir,
  assignedParcels: Parcel[],
  vekilName: string = '[VEKİL TAYİN EDİLEN MİRASÇI ADI SOYADI / AVUKAT]',
  options?: PoaExtraOptions
): string {
  const vekilTcStr = options?.vekilTc?.trim() || '...........................';
  const dateStr = options?.vekaletTarihi?.trim() || '...... / ...... / 202...';
  const notaryHeader = options?.vekaletNoterlik?.trim()
    ? `T.C. ${options.vekaletNoterlik.trim().toLocaleUpperCase('tr-TR')} NOTERLİĞİ'NE`
    : "T.C. NOTERLİĞİ'NE";

  const parcelRows = assignedParcels.map(
    (p, idx) => {
      const loc = [p.il, p.ilce, p.mahalle].filter(Boolean).join('/');
      const locStr = loc ? ` (Konum: ${loc})` : '';
      const paftaStr = p.pafta ? `, Pafta: ${p.pafta}` : '';
      return `  ${idx + 1}. Ada: ${p.ada}, Parsel: ${p.parselNo}${paftaStr}${locStr}, Mevkii: ${p.mevkii || '-'}, Alan: ${formatArea(p.alanM2)}, Nitelik: ${p.nitelik}, Taksim Değeri: ${formatCurrency(p.toplamDegerTL)}`;
    }
  ).join('\n');

  return `
${notaryHeader}
(ŞARTA VE LİSTEYE BAĞLI ÖZEL YETKİLİ VEKÂLETNAME TASLAĞI)

MÜVEKKİL (VEREN)     : ${heir.adSoyad}
T.C. KİMLİK NO        : ${heir.tcKimlik || '...........................'}
ADRES                 : ${heir.adres || '............................................................................................'}
VERASET HİSSE ORANI   : ${heir.hisseOrani}

VEKİL (TAYİN EDİLEN)  : ${vekilName}
T.C. KİMLİK NO        : ${vekilTcStr}

VEKÂLETİN KONUSU VE ÖZEL SINIRLANDIRMA HÜKMÜ:
Müvekkili olduğum muris terekesine dahil taşınmazların mirasçılar arasında rızai olarak taksimi, müstakil tapuya tescili ve ifraz işlemlerinde beni temsil etmek üzere;

ÖZEL ŞART VE SINIRLILIK KAYDI (MÜTEMMİM CÜZ HÜKMÜ):
İşbu vekâletname genel bir vekâletname OLMAYIP, münhasıran aşağıda dökümü yapılan ve işbu vekâletnamenin ayrılmaz eki ve mütemmim cüzü sayılan taşınmazlar ile sınırlıdır.
Vekil;
1. Müvekkil adına yalnızca aşağıda ada, parsel ve nitelikleri açıkça yazılı taşınmazları müvekkil mülkiyetine tescil ettirmeye ve hisse devirlerini almaya yetkilidir.
2. İşbu vekâletnamede açıkça sayılmayan, ek listede yer almayan tereke dahilindeki veya müvekkilin şahsi mülkiyetindeki BAŞKA HİÇBİR TAŞINMAZI üçüncü şahıslara satmaya, devretmeye, ipotek tesis etmeye, ferağ vermeye, bağışlamaya veya tasarrufta bulunmaya KESİNLİKLE YETKİLİ DEĞİLDİR.
3. Taşınmazların taksimi sonucu doğacak nakit ivaz (denkleştirme bedeli) ödemelerini müvekkil adına açılmış banka hesabına yatırtmaya yetkili olup, kendi şahsına tahsilat yapamaz.

MÜTEMMİM CÜZ EK LİSTE (YETKİ VERİLEN TAŞINMAZLAR):
${
  parcelRows ||
  '  (Bu malike taşınmaz tahsis edilmemiştir. Müvekkil tereke taşınmazlarından mülkiyet edinmeyecek olup, vekil müvekkil adına doğan nakit ivaz denkleştirme bedellerini müvekkil hesabına tahsil etmeye ve tescil/ferağ feragatlerini imzalamaya yetkilidir.)'
}

Yukarıda kayıtlı şart ve sınırlamalar dairesinde, ilgili Tapu Müdürlükleri, Kadastro Müdürlükleri ve Noterlikler nezdinde taksim sözleşmelerini imzalamaya, hak ediş ve ivaz bedellerini tesellüme mezun ve yetkili kılınmıştır.

TARİH : ${dateStr}

MÜVEKKİL ADI SOYADI / İMZA:
${heir.adSoyad}
${heir.sadeceNakitIstiyor ? '(SADECE NAKİT İVAZ ALACAKLISI / TAŞINMAZ TALEP ETMEYEN MALİK)' : ''}
`.trim();
}

/**
 * Generates the Final Partition Accord Protocol between all heirs
 * STRICT RULE: No use of the word "resmi" anywhere!
 */
export function generateTaksimAccordProtocol(
  projectName: string,
  heirs: Heir[],
  parcels: Parcel[],
  scenario: TaksimScenario
): string {
  const currentDate = new Date().toLocaleDateString('tr-TR');

  // Parties list
  const partyList = heirs
    .map(
      (h, idx) =>
        `${idx + 1}. ${h.adSoyad} (T.C.: ${h.tcKimlik || '....................'}, Hisse: ${h.hisseOrani}, Hak Edilen: ${formatCurrency(h.hakEdilenTL || 0)})`
    )
    .join('\n');

  // Allocation matrix
  const allocationRows = scenario.balances
    .map((b) => {
      const pList = b.aldigiParselAdlari.length > 0 ? b.aldigiParselAdlari.join(', ') : 'Taşınmaz almadı (Nakit ivaz bedeli ödenecektir)';
      const diffStr =
        b.durum === 'borclu'
          ? `+${formatCurrency(b.netFarkTL)} (İVAZ BORÇLUSU - ÖDEYECEK)`
          : b.durum === 'alacakli'
          ? `-${formatCurrency(Math.abs(b.netFarkTL))} (İVAZ ALACAKLISI - TAHSİL EDECEK)`
          : '0,00 TL (TAM DENK)';

      return `
Mirasçı: ${b.heirName} (Hisse: ${b.hisseOrani})
- Hak Ediş Tutarı          : ${formatCurrency(b.hakEdilenTL)}
- İsabet Eden Taşınmazlar  : ${pList}
- Taşınmaz Değerleri Topl. : ${formatCurrency(b.aldigiParsellerDegeriTL)}
- Denkleştirme (İvaz) Durumu: ${diffStr}
--------------------------------------------------------------------------------`;
    })
    .join('\n');

  // Equalization items table
  const ivazRows =
    scenario.equalizationItems.length > 0
      ? scenario.equalizationItems
          .map(
            (item, idx) =>
              `${idx + 1}. [BORÇLU] ${item.debtorName} ---> [ALACAKLI] ${item.creditorName} : ${formatCurrency(item.amountTL)}`
          )
          .join('\n')
      : 'Herhangi bir nakit denkleştirme ödemesi gerekmemektedir (Tam denklik).';

  const cashOnlyHeirs = scenario.balances.filter(
    (b) => b.sadeceNakitIstiyor || (b.aldigiParsellerDegeriTL === 0 && b.hakEdilenTL > 0)
  );

  const cashOnlyClause =
    cashOnlyHeirs.length > 0
      ? `\n4. TAŞINMAZ MÜLKİYETİ ALMAYAN VE TAMAMEN NAKİT İVAZ TALEP EDEN MİRASÇILARIN BEYANI:
Mirasçılardan ${cashOnlyHeirs.map((h) => `${h.heirName} (Hak Ediş: ${formatCurrency(h.hakEdilenTL)})`).join(', ')}, kendi serbest irade ve tercihleri doğrultusunda tereke dahilindeki hiçbir taşınmazdan müstakil veya hisseli mülkiyet edinmeyeceklerini; veraset hisselerine tekabül eden toplam hak edişlerini yukarıdaki tabloda tespit edilen nakit ivaz alacakları kapsamında diğer paydaşlardan nakden ve defaten tahsil edeceklerini, bu bedellerin banka hesaplarına intikal etmesi şartıyla tüm taşınmazlar üzerindeki miras ve mülkiyet haklarından gayrikabili rücu feragat ettiklerini kabul ve beyan etmişlerdir.\n`
      : '';

  return `
MİRAS TAKSİMİ NİHAİ ÖN MUTABAKAT ZAPTI VE PAYLAŞIM PROTOKOLÜ

PROJE VE TEREKE ADI : ${projectName || 'Miras Taksim Projesi'}
DÜZENLENME TARİHİ   : ${currentDate}
UYGULANAN YÖNTEM    : ${scenario.name}

1. TARAFLAR (MİRASÇILAR / HİSSEDARLAR):
Aşağıda kimlik ve veraset pay bilgileri yer alan taraflar, muristen intikal eden taşınmazların rızai taksimi hususunda tam bir mutabakat ve irade birliği ile işbu protokolü tanzim ve imza etmişlerdir:
${partyList}

2. TAKSİME KONU TAŞINMAZLARIN PAYLAŞIM VE İSABET CETVELİ:
Tarafların ortak kararı ve uzman matematiksel optimizasyon ilkeleri doğrultusunda, toplam ${parcels.length} adet taşınmazın paydaşlar arasındaki müstakil mülkiyet tevzi cetveli aşağıda tespit edilmiştir:
${allocationRows}

3. NAKİT İVAZ (DENKLEŞTİRME BEDELİ) VE ÖDEME TAKVİMİ:
Taşınmazların değerleri ile paydaşların veraset hisseleri arasındaki farklar, Türk Medeni Kanunu'nun ilgili hükümleri dairesinde nakden denkleştirilecek (ivazlaşma) olup, taraflar aşağıdaki ödeme planını gayrikabili rücu kabul, beyan ve taahhüt ederler:

${ivazRows}

Ödeme Şartı: Yukarıda adı geçen borçlu hissedarlar, ilgili ivaz tutarlarını tapuda taksim ve ferağ işlemlerinin yapılacağı tarihten en geç 3 (üç) iş günü öncesine kadar alacaklı hissedarların bildireceği banka IBAN numaralarına defaten ve eksiksiz olarak ödeyeceklerdir.
${cashOnlyClause}
5. FERAĞ VE TAPU TESCİL TAAHHÜDÜ:
Taraflar, yukarıda kendilerine isabet ettiği belirlenen taşınmazlar haricinde kalan diğer taşınmazlardaki tüm miras ve mülkiyet haklarından feragat ettiklerini, ilgili Tapu Müdürlüğü huzurunda diğer paydaşlar lehine ferağ takrirlerini tereddütsüz vereceklerini kabul ve taahhüt ederler.

6. UYUŞMAZLIKLARIN ÇÖZÜMÜ:
İşbu ön mutabakat zaptı, noter huzurunda düzenlenecek nihai taksim sözleşmesinin esasını teşkil eder. Taraflar, iyi niyet ve ailevi tesanüt kuralları çerçevesinde hareket etmeyi taahhüt ederler.

İşbu protokol tüm paydaşlarca okunup anlaşılarak hür iradeleriyle imza altına alınmıştır.

İMZALAR (TÜM MİRASÇILAR):
${heirs.map((h) => `\n[ ......................................... ]\n${h.adSoyad}\nT.C.: ${h.tcKimlik || '....................'}\n`).join('')}
`.trim();
}

/**
 * Generates the In-Parcel Fiili Taksim & Usage Agreement with sketch coordinates
 * STRICT RULE: No use of the word "resmi" anywhere!
 */
export function generateFiiliTaksimSozlesmesi(
  parcel: Parcel,
  subUsageAreas: SubUsageArea[],
  heirs: Heir[],
  customDate?: string
): string {
  const currentDate = customDate?.trim() || '...... / ...... / 20....';

  const subAreaRows = subUsageAreas.map((sub, idx) => {
    const heir = heirs.find((h) => h.id === sub.assignedHeirId);
    const heirName = heir ? heir.adSoyad : (sub.assignedHeirName || 'Tahsis Yapılmadı');
    const tcNo = heir?.tcKimlik || '...........................';
    const coordSummary = sub.coordinates
      .slice(0, 4)
      .map(([lat, lng]) => `(${lat.toFixed(6)}, ${lng.toFixed(6)})`)
      .join(' - ');

    return `
${idx + 1}. KULLANIM BÖLÜMÜ: ${sub.name}
   - Yüzölçümü             : ${formatArea(sub.alanM2)}
   - Tahsis Edilen Malik   : ${heirName} (T.C.: ${tcNo})
   - Sınır Koordinat Özeti : ${coordSummary}
   - Özel Notlar/Açıklama  : ${sub.notes || 'Tarımsal/Kullanım tasarrufu'}
--------------------------------------------------------------------------------`;
  }).join('\n');

  return `
TAŞINMAZ FİİLİ KULLANIM VE RIZAI TAKSİM SÖZLEŞMESİ
(KULLANIM SINIRLARI KROKİSİ VE KOORDİNAT CETVELİ EKİ İLE BİRLİKTE)

ANA TAŞINMAZ BİLGİLERİ:
- İl / İlçe / Mahalle : ${parcel.il || '-' } / ${parcel.ilce || '-'} / ${parcel.mahalle || '-'}
- Ada / Parsel / Pafta : ${parcel.ada} / ${parcel.parselNo} / ${parcel.pafta || '-'}
- Mevkii              : ${parcel.mevkii || '-'}
- Toplam Yüzölçümü   : ${formatArea(parcel.alanM2)}
- Taşınmazın Niteliği: ${parcel.nitelik}
- Düzenlenme Tarihi  : ${currentDate}

1. SÖZLEŞMENİN AMACI:
Yukarıda tapu kaydı yazılı taşınmaz üzerinde müşterek veya iştirak halinde malik bulunan aşağıda imzası olan hissedarlar, taşınmazın müstakil ifrazı tapu kütüğünde tescil edilinceye kadar, taşınmaz üzerindeki fiili kullanım, tasarruf, ekim, dikim ve yararlanma sınırlarını tam bir rıza ile belirlemek üzere işbu sözleşmeyi tanzim etmişlerdir.

2. FİİLİ KULLANIM VE TAHSİS CETVELİ (MÜTEMMİM CÜZ KULLANIM KROKİSİ):
Taşınmaz ekli krokide A, B, C... harfleriyle işaretlenen ve koordinat sınırları belirlenen alt kullanım bölümlerine ayrılmış olup, her hissedarın münhasıran kullanacağı alan aşağıda tevsik edilmiştir:

${subAreaRows || '  (Bu parsel için henüz alt kullanım alanı tanımlanmamıştır)'}

3. MÜDAHALENİN MEN'İ VE KARŞILIKLI TAAHHÜT:
Hissedarlardan hiçbiri, diğer bir hissedara işbu sözleşmeyle tahsis edilmiş bulunan kullanım bölümüne haksız müdahalede bulunamaz, diğer hissedarın tasarrufunu engelleyemez. Her hissedar kendisine tahsis edilen alandan doğan gelir, ürün ve semerelerden tek başına tasarruf etme hakkına sahiptir.

4. NOTER ONAYI VE HUKUKİ NİTELİK:
İşbu sözleşme ve ekindeki koordinatlı kullanım krokisi, hissedarlarca notere tasdik ettirilerek bağlayıcı kılınacak; ileride yapılacak her türlü tapu, kamulaştırma ve ifraz işleminde esas kabul edilecektir.

TARAFLAR / HİSSEDARLAR (İMZALAR):
${heirs.filter(h => subUsageAreas.some(s => s.assignedHeirId === h.id)).map(h => `\n[ ......................................... ]\n${h.adSoyad}\nT.C.: ${h.tcKimlik || '....................'}\n`).join('')}
`.trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates Word-compatible (.doc) HTML for Conditional Notary Power of Attorney
 * STRICT RULE: No use of the word "resmi" anywhere!
 */
export function generateConditionalPoaWordDoc(
  heir: Heir,
  assignedParcels: Parcel[],
  vekilName: string = '[VEKİL TAYİN EDİLEN MİRASÇI ADI SOYADI / AVUKAT]',
  options?: PoaExtraOptions
): string {
  const vekilTcStr = options?.vekilTc?.trim() || '...........................';
  const dateStr = options?.vekaletTarihi?.trim() || '...... / ...... / 202...';
  const notaryHeader = options?.vekaletNoterlik?.trim()
    ? `T.C. ${options.vekaletNoterlik.trim().toLocaleUpperCase('tr-TR')} NOTERLİĞİ'NE`
    : "T.C. NOTERLİĞİ'NE";
  const parcelRowsHtml = assignedParcels.length
    ? assignedParcels
        .map((p, idx) => {
          const loc = [p.il, p.ilce, p.mahalle].filter(Boolean).join(' / ') || '-';
          return `
            <tr>
              <td style="text-align:center;">${idx + 1}</td>
              <td><strong>Ada ${escapeHtml(p.ada)} / Parsel ${escapeHtml(p.parselNo)}</strong>${p.pafta ? ` (Pafta: ${escapeHtml(p.pafta)})` : ''}</td>
              <td>${escapeHtml(loc)}${p.mevkii ? ` · ${escapeHtml(p.mevkii)}` : ''}</td>
              <td>${escapeHtml(p.nitelik || '-')}</td>
              <td style="text-align:right;">${escapeHtml(formatArea(p.alanM2))}</td>
              <td style="text-align:right;"><strong>${escapeHtml(formatCurrency(p.toplamDegerTL))}</strong></td>
            </tr>
          `;
        })
        .join('')
    : `<tr><td colspan="6" style="text-align:center;font-style:italic;">Bu malike taşınmaz tahsis edilmemiştir. Vekil müvekkil adına doğan nakit ivaz bedellerini tahsile ve tescil/ferağ feragatlerini imzalamaya yetkilidir.</td></tr>`;

  return `\ufeff<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Şarta Bağlı Özel Yetkili Vekaletname - ${escapeHtml(heir.adSoyad)}</title>
  <style>
    body { font-family: 'Times New Roman', Georgia, serif; font-size: 11pt; line-height: 1.5; color: #111827; margin: 20mm; }
    h1 { font-size: 14pt; text-align: center; margin-bottom: 4px; }
    h2 { font-size: 10.5pt; text-align: center; font-weight: normal; color: #374151; margin-top: 0; margin-bottom: 16px; border-bottom: 1.5px solid #111827; padding-bottom: 8px; }
    h3 { font-size: 11pt; margin-top: 14px; margin-bottom: 6px; border-bottom: 1px solid #d1d5db; padding-bottom: 2px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; font-size: 9.5pt; }
    th, td { border: 1px solid #9ca3af; padding: 5px 6px; vertical-align: top; text-align: left; }
    th { background-color: #f3f4f6; font-weight: bold; }
  </style>
</head>
<body>
  <h1>${escapeHtml(notaryHeader)}</h1>
  <h2>ŞARTA VE LİSTEYE BAĞLI ÖZEL YETKİLİ VEKÂLETNAME TASLAĞI</h2>

  <table>
    <tbody>
      <tr><th style="width:28%;">MÜVEKKİL (VEREN)</th><td><strong>${escapeHtml(heir.adSoyad)}</strong></td></tr>
      <tr><th>T.C. KİMLİK NO</th><td>${escapeHtml(heir.tcKimlik || '...........................')}</td></tr>
      <tr><th>ADRES</th><td>${escapeHtml(heir.adres || '............................................................................................')}</td></tr>
      <tr><th>VERASET HİSSE ORANI</th><td>${escapeHtml(heir.hisseOrani)}</td></tr>
      <tr><th>VEKİL (TAYİN EDİLEN)</th><td>${escapeHtml(vekilName)} (T.C.: ${escapeHtml(vekilTcStr)})</td></tr>
    </tbody>
  </table>

  <h3>VEKÂLETİN KONUSU VE ÖZEL SINIRLANDIRMA HÜKMÜ</h3>
  <p>Müvekkili olduğum muris terekesine dahil taşınmazların mirasçılar arasında rızai olarak taksimi, müstakil tapuya tescili ve ifraz işlemlerinde beni temsil etmek üzere;</p>

  <h3>ÖZEL ŞART VE SINIRLILIK KAYDI (MÜTEMMİM CÜZ HÜKMÜ)</h3>
  <p>İşbu vekâletname genel bir vekâletname OLMAYIP, münhasıran aşağıda dökümü yapılan ve işbu vekâletnamenin ayrılmaz eki ve mütemmim cüzü sayılan taşınmazlar ile sınırlıdır. Vekil;</p>
  <p>1. Müvekkil adına yalnızca aşağıda ada, parsel ve nitelikleri açıkça yazılı taşınmazları müvekkil mülkiyetine tescil ettirmeye ve hisse devirlerini almaya yetkilidir.</p>
  <p>2. İşbu vekâletnamede açıkça sayılmayan, ek listede yer almayan tereke dahilindeki veya müvekkilin şahsi mülkiyetindeki BAŞKA HİÇBİR TAŞINMAZI üçüncü şahıslara satmaya, devretmeye, ipotek tesis etmeye, ferağ vermeye, bağışlamaya veya tasarrufta bulunmaya KESİNLİKLE YETKİLİ DEĞİLDİR.</p>
  <p>3. Taşınmazların taksimi sonucu doğacak nakit ivaz (denkleştirme bedeli) ödemelerini müvekkil adına açılmış banka hesabına yatırtmaya yetkili olup, kendi şahsına tahsilat yapamaz.</p>

  <h3>MÜTEMMİM CÜZ EK LİSTE (YETKİ VERİLEN TAŞINMAZLAR)</h3>
  <table>
    <thead>
      <tr>
        <th style="width:6%; text-align:center;">No</th>
        <th style="width:24%;">Ada / Parsel</th>
        <th style="width:26%;">Konum / Mevkii</th>
        <th style="width:14%;">Nitelik</th>
        <th style="width:14%; text-align:right;">Alan</th>
        <th style="width:16%; text-align:right;">Taksim Değeri</th>
      </tr>
    </thead>
    <tbody>${parcelRowsHtml}</tbody>
  </table>

  <p>Yukarıda kayıtlı şart ve sınırlamalar dairesinde, ilgili Tapu Müdürlükleri, Kadastro Müdürlükleri ve Noterlikler nezdinde taksim sözleşmelerini imzalamaya, hak ediş ve ivaz bedellerini tesellüme mezun ve yetkili kılınmıştır.</p>

  <p style="margin-top:20px;"><strong>TARİH:</strong> ${escapeHtml(dateStr)}</p>
  <p style="margin-top:18px;">
    <strong>MÜVEKKİL ADI SOYADI / İMZA:</strong><br/>
    ${escapeHtml(heir.adSoyad)}${heir.sadeceNakitIstiyor ? ' <em>(SADECE NAKİT İVAZ ALACAKLISI / TAŞINMAZ TALEP ETMEYEN MALİK)</em>' : ''}<br/><br/>
    .......................................................
  </p>
</body>
</html>`;
}

/**
 * Generates Word-compatible (.doc) HTML for In-Parcel Fiili Taksim Agreement
 * STRICT RULE: No use of the word "resmi" anywhere!
 */
export function generateFiiliTaksimWordDoc(
  parcel: Parcel,
  subUsageAreas: SubUsageArea[],
  heirs: Heir[],
  customDate?: string
): string {
  const currentDate = customDate?.trim() || '...... / ...... / 20....';

  const rowsHtml = subUsageAreas
    .map((sub, idx) => {
      const heir = heirs.find((h) => h.id === sub.assignedHeirId);
      const heirName = heir ? heir.adSoyad : sub.assignedHeirName || 'Tahsis Yapılmadı';
      const tcNo = heir?.tcKimlik || '...........................';
      const coordSummary = sub.coordinates
        .slice(0, 4)
        .map(([lat, lng]) => `(${lat.toFixed(6)}, ${lng.toFixed(6)})`)
        .join(' - ');

      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${escapeHtml(sub.name)}</strong></td>
          <td style="text-align:right;">${escapeHtml(formatArea(sub.alanM2))}</td>
          <td><strong>${escapeHtml(heirName)}</strong><br/>T.C.: ${escapeHtml(tcNo)}</td>
          <td style="font-size:8.5pt;">${escapeHtml(coordSummary || '-')}</td>
          <td>${escapeHtml(sub.notes || 'Tarımsal/Kullanım tasarrufu')}</td>
        </tr>
      `;
    })
    .join('');

  const assignedHeirs = heirs.filter((h) =>
    subUsageAreas.some((s) => s.assignedHeirId === h.id)
  );
  const sigRows = assignedHeirs
    .map(
      (h) => `
      <div style="display:inline-block; width:46%; border:1px solid #9ca3af; padding:10px; margin:6px 1%; vertical-align:top;">
        <strong>${escapeHtml(h.adSoyad)}</strong><br/>
        T.C.: ${escapeHtml(h.tcKimlik || '....................')}<br/><br/>
        İmza: ........................................
      </div>`
    )
    .join('');

  return `\ufeff<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Fiili Kullanım ve Rızai Taksim Sözleşmesi - Ada ${escapeHtml(parcel.ada)} Parsel ${escapeHtml(parcel.parselNo)}</title>
  <style>
    body { font-family: 'Times New Roman', Georgia, serif; font-size: 11pt; line-height: 1.5; color: #111827; margin: 20mm; }
    h1 { font-size: 14pt; text-align: center; margin-bottom: 4px; }
    h2 { font-size: 10pt; text-align: center; font-weight: normal; color: #374151; margin-top: 0; margin-bottom: 16px; border-bottom: 1.5px solid #111827; padding-bottom: 8px; }
    h3 { font-size: 11pt; margin-top: 14px; margin-bottom: 6px; border-bottom: 1px solid #d1d5db; padding-bottom: 2px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; font-size: 9.5pt; }
    th, td { border: 1px solid #9ca3af; padding: 5px 6px; vertical-align: top; text-align: left; }
    th { background-color: #f3f4f6; font-weight: bold; }
  </style>
</head>
<body>
  <h1>TAŞINMAZ FİİLİ KULLANIM VE RIZAI TAKSİM SÖZLEŞMESİ</h1>
  <h2>KULLANIM SINIRLARI KROKİSİ VE KOORDİNAT CETVELİ EKİ İLE BİRLİKTE</h2>

  <table>
    <tbody>
      <tr><th style="width:28%;">İL / İLÇE / MAHALLE</th><td>${escapeHtml(parcel.il || '-')} / ${escapeHtml(parcel.ilce || '-')} / ${escapeHtml(parcel.mahalle || '-')}</td></tr>
      <tr><th>ADA / PARSEL / PAFTA</th><td><strong>Ada ${escapeHtml(parcel.ada)} / Parsel ${escapeHtml(parcel.parselNo)}</strong> / Pafta ${escapeHtml(parcel.pafta || '-')}</td></tr>
      <tr><th>MEVKİİ / NİTELİK</th><td>${escapeHtml(parcel.mevkii || '-')} · ${escapeHtml(parcel.nitelik || '-')}</td></tr>
      <tr><th>TOPLAM YÜZÖLÇÜMÜ</th><td>${escapeHtml(formatArea(parcel.alanM2))}</td></tr>
      <tr><th>DÜZENLENME TARİHİ</th><td>${escapeHtml(currentDate)}</td></tr>
    </tbody>
  </table>

  <h3>1. SÖZLEŞMENİN AMACI</h3>
  <p>Yukarıda tapu kaydı yazılı taşınmaz üzerinde müşterek veya iştirak halinde malik bulunan aşağıda imzası olan hissedarlar, taşınmazın müstakil ifrazı tapu kütüğünde tescil edilinceye kadar, taşınmaz üzerindeki fiili kullanım, tasarruf, ekim, dikim ve yararlanma sınırlarını tam bir rıza ile belirlemek üzere işbu sözleşmeyi tanzim etmişlerdir.</p>

  <h3>2. FİİLİ KULLANIM VE TAHSİS CETVELİ</h3>
  <table>
    <thead>
      <tr>
        <th style="width:6%; text-align:center;">No</th>
        <th style="width:18%;">Kullanım Bölümü</th>
        <th style="width:12%; text-align:right;">Alan</th>
        <th style="width:22%;">Tahsis Edilen Malik</th>
        <th style="width:24%;">Sınır Koordinat Özeti</th>
        <th style="width:18%;">Not</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <h3>3. MÜDAHALENİN MEN'İ VE KARŞILIKLI TAAHHÜT</h3>
  <p>Hissedarlardan hiçbiri, diğer bir hissedara işbu sözleşmeyle tahsis edilmiş bulunan kullanım bölümüne haksız müdahalede bulunamaz, diğer hissedarın tasarrufunu engelleyemez. Her hissedar kendisine tahsis edilen alandan doğan gelir, ürün ve semerelerden tek başına tasarruf etme hakkına sahiptir.</p>

  <h3>4. NOTER ONAYI VE HUKUKİ NİTELİK</h3>
  <p>İşbu sözleşme ve ekindeki koordinatlı kullanım krokisi, hissedarlarca notere tasdik ettirilerek bağlayıcı kılınacak; ileride yapılacak her türlü tapu, kamulaştırma ve ifraz işleminde esas kabul edilecektir.</p>

  <h3>TARAFLAR / HİSSEDARLAR (İMZALAR)</h3>
  <div>${sigRows || '<p>Henüz hissedar tahsisi yapılmamıştır.</p>'}</div>
</body>
</html>`;
}

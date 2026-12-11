import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ContractViewModel,
  estimateContractPageCount,
  numberToTurkishWords,
} from '../utils/partitionContractGenerator';

interface PaginatedContractPreviewProps {
  vm: ContractViewModel;
  onPageCountChange?: (count: number) => void;
}

const MAX_PAGE_CONTENT_HEIGHT = 860;

export const PaginatedContractPreview: React.FC<PaginatedContractPreviewProps> = ({
  vm,
  onPageCountChange,
}) => {
  const measureRef = useRef<HTMLDivElement>(null);

  const signaturePairs = useMemo(() => {
    const pairs: Array<
      Array<ContractViewModel['parties'][number]>
    > = [];
    for (let i = 0; i < vm.parties.length; i += 2) {
      pairs.push(vm.parties.slice(i, i + 2));
    }
    return pairs;
  }, [vm.parties]);

  const orderedBlockKeys = useMemo(() => {
    const keys: string[] = ['header', 'm1_intro'];
    vm.parties.forEach((_, idx) => keys.push(`m1_row_${idx}`));
    keys.push('m2', 'm3_intro');
    vm.parcelAllocations.forEach((_, idx) => keys.push(`m3_1_row_${idx}`));
    keys.push('m3_2_intro');
    vm.equalizationRows.forEach((_, idx) => keys.push(`m3_2_row_${idx}`));
    if (vm.cashOnlyHeirs.length > 0) keys.push('m3_3');
    if (vm.ozelNot) keys.push('m3_4');
    keys.push('m4', 'm5', 'm6', 'm7', 'm8');
    signaturePairs.forEach((_, idx) => keys.push(`sig_row_${idx}`));
    keys.push('notary_seal');
    return keys;
  }, [
    vm.parties,
    vm.parcelAllocations,
    vm.equalizationRows,
    vm.cashOnlyHeirs.length,
    vm.ozelNot,
    signaturePairs,
  ]);

  const [pages, setPages] = useState<string[][]>(() => [orderedBlockKeys]);
  const [measuredKeySig, setMeasuredKeySig] = useState<string>('');
  const fallbackEstimate = useMemo(() => estimateContractPageCount(vm), [vm]);
  const totalPages = Math.max(1, pages.length || fallbackEstimate);
  const totalPagesWords = numberToTurkishWords(totalPages);

  useEffect(() => {
    onPageCountChange?.(totalPages);
  }, [totalPages, onPageCountChange]);

  useLayoutEffect(() => {
    const container = measureRef.current;
    if (!container) return;

    const getH = (key: string): number => {
      const el = container.querySelector<HTMLElement>(`[data-measure-key="${key}"]`);
      if (!el) return 0;
      return Math.ceil(el.getBoundingClientRect().height);
    };

    const theadM1H = getH('thead_m1');
    const theadM31H = getH('thead_m3_1');
    const theadM32H = getH('thead_m3_2');

    // Group atomic sequence units so section titles never orphan without their first row
    const units: Array<{ keys: string[]; height: number; tableType?: 'm1' | 'm3_1' | 'm3_2' }> = [];
    let i = 0;
    while (i < orderedBlockKeys.length) {
      const k = orderedBlockKeys[i];
      if (k === 'm1_intro' && orderedBlockKeys[i + 1] === 'm1_row_0') {
        units.push({
          keys: ['m1_intro', 'm1_row_0'],
          height: getH('m1_intro') + theadM1H + getH('m1_row_0') + 14,
          tableType: 'm1',
        });
        i += 2;
      } else if (k === 'm3_intro' && orderedBlockKeys[i + 1] === 'm3_1_row_0') {
        units.push({
          keys: ['m3_intro', 'm3_1_row_0'],
          height: getH('m3_intro') + theadM31H + getH('m3_1_row_0') + 14,
          tableType: 'm3_1',
        });
        i += 2;
      } else if (k === 'm3_2_intro' && orderedBlockKeys[i + 1] === 'm3_2_row_0') {
        units.push({
          keys: ['m3_2_intro', 'm3_2_row_0'],
          height: getH('m3_2_intro') + theadM32H + getH('m3_2_row_0') + 14,
          tableType: 'm3_2',
        });
        i += 2;
      } else if (k === 'm8' && orderedBlockKeys[i + 1] === 'sig_row_0') {
        const combinedH = getH('m8') + getH('sig_row_0') + 14;
        if (combinedH <= MAX_PAGE_CONTENT_HEIGHT) {
          units.push({
            keys: ['m8', 'sig_row_0'],
            height: combinedH,
          });
          i += 2;
        } else {
          units.push({ keys: [k], height: getH(k) + 10 });
          i += 1;
        }
      } else if (k.startsWith('m1_row_')) {
        units.push({ keys: [k], height: getH(k), tableType: 'm1' });
        i += 1;
      } else if (k.startsWith('m3_1_row_')) {
        units.push({ keys: [k], height: getH(k), tableType: 'm3_1' });
        i += 1;
      } else if (k.startsWith('m3_2_row_')) {
        units.push({ keys: [k], height: getH(k), tableType: 'm3_2' });
        i += 1;
      } else {
        units.push({ keys: [k], height: getH(k) + 12 });
        i += 1;
      }
    }

    const builtPages: string[][] = [];
    let currentKeys: string[] = [];
    let currentHeight = 0;
    const activeTablesOnPage = new Set<string>();

    for (const unit of units) {
      let extraHeaderH = 0;
      if (
        unit.tableType &&
        !activeTablesOnPage.has(unit.tableType) &&
        !unit.keys.some((k) => k.endsWith('_intro'))
      ) {
        extraHeaderH =
          unit.tableType === 'm1'
            ? theadM1H + 8
            : unit.tableType === 'm3_1'
            ? theadM31H + 8
            : theadM32H + 8;
      }

      if (
        currentKeys.length > 0 &&
        currentHeight + unit.height + extraHeaderH > MAX_PAGE_CONTENT_HEIGHT
      ) {
        builtPages.push(currentKeys);
        currentKeys = [];
        currentHeight = 0;
        activeTablesOnPage.clear();

        if (unit.tableType && !unit.keys.some((k) => k.endsWith('_intro'))) {
          extraHeaderH =
            unit.tableType === 'm1'
              ? theadM1H + 8
              : unit.tableType === 'm3_1'
              ? theadM31H + 8
              : theadM32H + 8;
        } else {
          extraHeaderH = 0;
        }
      }

      currentKeys.push(...unit.keys);
      currentHeight += unit.height + extraHeaderH;
      if (unit.tableType) activeTablesOnPage.add(unit.tableType);
    }

    if (currentKeys.length > 0) {
      builtPages.push(currentKeys);
    }

    if (builtPages.length === 0) {
      builtPages.push(orderedBlockKeys);
    }

    const sig = builtPages.map((p) => p.join(',')).join('|');
    if (sig !== measuredKeySig) {
      setMeasuredKeySig(sig);
      setPages(builtPages);
    }
  }, [orderedBlockKeys, vm, totalPages, measuredKeySig]);

  const renderM1Thead = () => (
    <thead>
      <tr className="bg-slate-50">
        <th className="border border-slate-400 py-1.5 px-2 text-center font-normal">No</th>
        <th className="border border-slate-400 py-1.5 px-2 font-normal">Adı Soyadı / Temsil</th>
        <th className="border border-slate-400 py-1.5 px-2 font-mono font-normal">T.C. No</th>
        <th className="border border-slate-400 py-1.5 px-2 font-normal">Tebligat Adresi</th>
        <th className="border border-slate-400 py-1.5 px-2 text-center font-mono font-normal">Pay</th>
        <th className="border border-slate-400 py-1.5 px-2 text-right font-mono font-normal">Hak Ediş</th>
      </tr>
    </thead>
  );

  const renderM1Row = (idx: number) => {
    const p = vm.parties[idx];
    if (!p) return null;
    return (
      <tr key={p.id}>
        <td className="border border-slate-400 py-1.5 px-2 text-center font-mono tabular-nums">
          {p.index}
        </td>
        <td className="border border-slate-400 py-1.5 px-2">
          <div>{p.adSoyad}</div>
          <div className="text-slate-600">{p.temsilOzet}</div>
        </td>
        <td className="border border-slate-400 py-1.5 px-2 font-mono tabular-nums">
          {p.tcKimlik}
        </td>
        <td className="border border-slate-400 py-1.5 px-2">{p.adres}</td>
        <td className="border border-slate-400 py-1.5 px-2 text-center font-mono tabular-nums">
          {p.hisseOrani}
        </td>
        <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
          {p.hakEdilenStr}
        </td>
      </tr>
    );
  };

  const renderM31Thead = () => (
    <thead>
      <tr className="bg-slate-50">
        <th className="border border-slate-400 py-1 px-1 text-center font-normal">No</th>
        <th className="border border-slate-400 py-1 px-1 font-normal break-words">İl</th>
        <th className="border border-slate-400 py-1 px-1 font-normal break-words">İlçe</th>
        <th className="border border-slate-400 py-1 px-1 font-normal break-words">Mahalle</th>
        <th className="border border-slate-400 py-1 px-1 text-center font-mono font-normal break-words">Ada</th>
        <th className="border border-slate-400 py-1 px-1 text-center font-mono font-normal break-words">Parsel</th>
        <th className="border border-slate-400 py-1 px-1 font-normal break-words">Nitelik</th>
        <th className="border border-slate-400 py-1 px-1 text-right font-mono font-normal break-words">Alan</th>
        <th className="border border-slate-400 py-1 px-1 text-right font-mono font-normal break-words">Birim Fiyat</th>
        <th className="border border-slate-400 py-1 px-1 text-right font-mono font-normal break-words">Taksim Değeri</th>
        <th className="border border-slate-400 py-1 px-1 font-normal break-words">Tescil ve İktisap Eden(ler)</th>
      </tr>
    </thead>
  );

  const renderM31Row = (idx: number) => {
    const pa = vm.parcelAllocations[idx];
    if (!pa) return null;
    return (
      <tr key={pa.parcelId}>
        <td className="border border-slate-400 py-1 px-1 text-center font-mono tabular-nums">
          {idx + 1}
        </td>
        <td className="border border-slate-400 py-1 px-1 break-words">{pa.il}</td>
        <td className="border border-slate-400 py-1 px-1 break-words">{pa.ilce}</td>
        <td className="border border-slate-400 py-1 px-1 break-words">{pa.mahalle}</td>
        <td className="border border-slate-400 py-1 px-1 text-center font-mono tabular-nums">
          {pa.ada}
        </td>
        <td className="border border-slate-400 py-1 px-1 text-center font-mono tabular-nums">
          {pa.parsel}
        </td>
        <td className="border border-slate-400 py-1 px-1 break-words">{pa.nitelik}</td>
        <td className="border border-slate-400 py-1 px-1 text-right font-mono tabular-nums">
          {pa.alanStr}
        </td>
        <td className="border border-slate-400 py-1 px-1 text-right font-mono tabular-nums">
          {pa.birimFiyatStr}
        </td>
        <td className="border border-slate-400 py-1 px-1 text-right font-mono tabular-nums">
          {pa.degerStr}
        </td>
        <td className="border border-slate-400 py-1 px-1 break-words">
          {pa.tapuSekli} — {pa.aliciOzet}
        </td>
      </tr>
    );
  };

  const renderM32Thead = () => (
    <thead>
      <tr className="bg-slate-50">
        <th className="border border-slate-400 py-1.5 px-2 text-center font-normal">Sıra</th>
        <th className="border border-slate-400 py-1.5 px-2 font-normal">Ödeyecek Borçlu Mirasçı</th>
        <th className="border border-slate-400 py-1.5 px-2 font-normal">Tahsil Edecek Alacaklı Mirasçı</th>
        <th className="border border-slate-400 py-1.5 px-2 text-right font-mono font-normal">Denkleştirme Tutarı</th>
      </tr>
    </thead>
  );

  const renderM32Row = (idx: number) => {
    const row = vm.equalizationRows[idx];
    if (!row) return null;
    return (
      <tr key={row.index}>
        <td className="border border-slate-400 py-1.5 px-2 text-center font-mono tabular-nums">
          {row.index}
        </td>
        <td className="border border-slate-400 py-1.5 px-2">{row.debtorName}</td>
        <td className="border border-slate-400 py-1.5 px-2">
          <div>{row.creditorName}</div>
          {row.creditorIban && (
            <div className="font-mono text-slate-600">IBAN: {row.creditorIban}</div>
          )}
        </td>
        <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
          {row.amountStr}
        </td>
      </tr>
    );
  };

  const renderStandaloneBlock = (key: string) => {
    switch (key) {
      case 'header':
        return (
          <header className="text-center border-b border-slate-400 pb-3 space-y-1">
            <h2 className="uppercase tracking-wide text-slate-900 font-normal">
              {vm.title}
            </h2>
            <p className="text-slate-700 font-normal">{vm.subtitle}</p>
          </header>
        );
      case 'm1_intro':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ
            </h3>
            <p className="text-justify">
              1.1. Mirasbırakan (Muris): {vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri {vm.sonYerlesimStr} olan muris {vm.murisAdSoyad}
              {vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen {vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:
            </p>
            <p className="text-justify">
              1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):
            </p>
          </div>
        );
      case 'm2':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI
            </h3>
            <p className="text-justify">
              2.1. İşbu sözleşmenin konusu; muris {vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.
            </p>
            <p className="text-justify">2.2. Kapsam: {vm.kapsamClause}</p>
          </div>
        );
      case 'm3_intro':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI
            </h3>
            <p className="text-justify">
              Terekeye dahil taşınmazların toplam taksim değeri {vm.totalPortfolioStr}, taraflar arasında hesaplanan toplam nakit denkleştirme (ivaz) tutarı {vm.totalIvazStr} olarak tespit edilmiştir.
            </p>
            <p className="text-justify">
              3.1. Taşınmazların Özgülenme (Tahsis) Planı: Taraflar, aşağıda il, ilçe, mahalle, ada, parsel, yüzölçümü, birim fiyat ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:
            </p>
          </div>
        );
      case 'm3_2_intro':
        return (
          <div className="space-y-2">
            <p className="text-justify">
              3.2. Nakit Denkleştirme (İvaz) Ödeme Planı: Değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, {vm.ivazOdemeVadesiStr} alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:
            </p>
            {vm.equalizationRows.length === 0 && (
              <p className="text-justify text-slate-700">
                Taşınmaz değerleri miras paylarına denk geldiğinden herhangi bir nakit denkleştirme (ivaz) ödemesi gerekmemektedir.
              </p>
            )}
          </div>
        );
      case 'm3_3':
        return (
          <p className="text-justify">
            3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar: Mirasçılardan{' '}
            {vm.cashOnlyHeirs.map((c) => `${c.adSoyad} (${c.hakEdilenStr})`).join(', ')}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip hak edişlerinin tamamını yukarıda gösterilen nakit ivaz bedeli kapsamında tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.
          </p>
        );
      case 'm3_4':
        return (
          <p className="text-justify">
            3.4. Özel Şartlar ve Tarafların Ek Mutabakatı: {vm.ozelNot}
          </p>
        );
      case 'm4':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ, TAPU TESCİLİ VE İFA YÜKÜMLÜLÜĞÜ
            </h3>
            <p className="text-justify">
              4.1. İşbu noter onaylı sözleşmenin tüm mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Tapu Sicil Tüzüğü’nün 20/b maddesi gereğince sözleşme, iktisap eden mirasçı(lar) adına ilgili Tapu Müdürlüklerinde doğrudan tescil talebine esas teşkil eder; gerekli görülmesi halinde tüm taraflar tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini kabul ve taahhüt ederler.
            </p>
            <p className="text-justify">
              4.2. Taraflar, sözleşmede kendilerine tahsis edilmeyen taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını taahhüt eder. Mirasçılardan birinin sözleşme gereğince tapu devir veya tescil yükümlülüğünü yerine getirmekten kaçınması halinde, diğer mirasçı(lar) işbu noter onaylı sözleşmeye dayanarak Tapu İptali ve Tescil Davası açma ve cebri icra yoluyla tescil talep etme hakkına sahiptir.
            </p>
          </div>
        );
      case 'm5':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 5: ÖZGÜR İRADE, DEĞER KABULÜ, SAKLI PAY VE İBRA BEYANI
            </h3>
            <p className="text-justify">
              Taraflar, taksime konu taşınmazların rayiç değerlerini ve yüzölçümlerini bilerek ve inceleyerek işbu paylaşım planına serbest iradeleriyle rıza gösterdiklerini; sözleşmenin kurulmasında herhangi bir hata, hile, korkutma (irade fesadı) veya aşırı yararlanma (gabin) bulunmadığını, saklı pay kurallarına ve mirasta denkleştirme esaslarına aykırılık iddiasında bulunmayacaklarını kabul ederler.{' '}
              {vm.isTamTereke
                ? 'Taraflar, işbu sözleşmede kararlaştırılan taşınmaz tahsisleri ve ivaz ödemelerinin eksiksiz ifa edilmesi kaydıyla muris terekesi yönünden birbirlerini gayrikabili rücu ibra ettiklerini beyan ederler.'
                : 'Taraflar, işbu sözleşme kapsamındaki taşınmazların değerlemesi ve paylaşımı yönünden birbirlerini ibra ettiklerini; sözleşme kapsamı dışında kalan sair tereke varlıkları üzerindeki miras haklarının ise saklı olduğunu kabul ederler.'}
            </p>
          </div>
        );
      case 'm6':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 6: ZİLYETLİK TESLİMİ, VERGİ, TAPU HARÇLARI VE NOTER GİDERLERİ
            </h3>
            <p className="text-justify">
              6.1. Zilyetlik ve Kullanım Teslimi: {vm.teslimClause}
            </p>
            <p className="text-justify">
              6.2. Vergi ve Masraflar: Veraset ve İntikal Vergisi yönünden murisin terekesine ilişkin yasal yükümlülükler miras payları oranında yerine getirilir. {vm.masrafClause}
            </p>
          </div>
        );
      case 'm7':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 7: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME
            </h3>
            <p className="text-justify">
              Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli mahkemeler ile murisin son yerleşim yeri ({vm.sonYerlesimStr}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.
            </p>
          </div>
        );
      case 'm8':
        return (
          <div className="space-y-2">
            <h3 className="uppercase tracking-wide border-b border-slate-400 pb-1 font-normal">
              MADDE 8: NOTER ONAYI, YÜRÜRLÜK VE İMZA BLOĞU
            </h3>
            <p className="text-justify">8.1. {vm.sozlesmeSekliClause}</p>
            <p className="text-justify">
              8.2. Her sayfası taraflarca paraflanıp alt kısımları sayfa numarası ile sıralanan, toplam {totalPages} ({totalPagesWords}) sayfadan ve 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra {vm.duzenlemeTarihiStr} tarihinde {vm.duzenlemeYeriStr} mahallinde, {vm.noterlikStr} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.
            </p>
          </div>
        );
      case 'notary_seal':
        return (
          <div className="border border-slate-400 break-inside-avoid">
            <div className="bg-slate-50 px-3 py-1.5 text-center border-b border-slate-400">
              NOTERLİK ONAY VE İMZA TASDİK ŞERHİ
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-400">
              <div className="p-3 space-y-1">
                <div>Düzenleyen Noterlik: {vm.noterlikStr}</div>
                <div>Yevmiye No / Tarih: ..................... / {vm.duzenlemeTarihiStr}</div>
              </div>
              <div className="p-3 min-h-[68px]">Noter İmza ve Mührü:</div>
            </div>
          </div>
        );
      default:
        if (key.startsWith('sig_row_')) {
          const pairIdx = Number(key.replace('sig_row_', ''));
          const pair = signaturePairs[pairIdx] || [];
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pair.map((p) => (
                <div
                  key={p.id}
                  className="p-3 border border-slate-400 space-y-2 break-inside-avoid"
                >
                  <div>
                    <div>
                      MİRASÇI {p.index}: {p.adSoyad}
                    </div>
                    <div className="text-slate-600">{p.temsilOzet}</div>
                    <div className="font-mono tabular-nums text-slate-600">
                      T.C.: {p.tcKimlik} · Pay: {p.hisseOrani}
                    </div>
                  </div>
                  <div className="pt-2 text-slate-600">
                    İmza: ..............................................
                  </div>
                </div>
              ))}
            </div>
          );
        }
        return null;
    }
  };

  const renderPageItems = (keys: string[]) => {
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < keys.length) {
      const k = keys[i];

      if (k.startsWith('m1_row_')) {
        const rows: number[] = [];
        while (i < keys.length && keys[i].startsWith('m1_row_')) {
          rows.push(Number(keys[i].replace('m1_row_', '')));
          i++;
        }
        nodes.push(
          <div key={`tbl_m1_${rows[0]}`} className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-400">
              {renderM1Thead()}
              <tbody>{rows.map((rIdx) => renderM1Row(rIdx))}</tbody>
            </table>
          </div>
        );
      } else if (k.startsWith('m3_1_row_')) {
        const rows: number[] = [];
        while (i < keys.length && keys[i].startsWith('m3_1_row_')) {
          rows.push(Number(keys[i].replace('m3_1_row_', '')));
          i++;
        }
        nodes.push(
          <div key={`tbl_m31_${rows[0]}`} className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-400">
              {renderM31Thead()}
              <tbody>{rows.map((rIdx) => renderM31Row(rIdx))}</tbody>
            </table>
          </div>
        );
      } else if (k.startsWith('m3_2_row_')) {
        const rows: number[] = [];
        while (i < keys.length && keys[i].startsWith('m3_2_row_')) {
          rows.push(Number(keys[i].replace('m3_2_row_', '')));
          i++;
        }
        nodes.push(
          <div key={`tbl_m32_${rows[0]}`} className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-400">
              {renderM32Thead()}
              <tbody>{rows.map((rIdx) => renderM32Row(rIdx))}</tbody>
            </table>
          </div>
        );
      } else {
        nodes.push(<div key={k}>{renderStandaloneBlock(k)}</div>);
        i++;
      }
    }

    return nodes;
  };

  return (
    <div className="space-y-6">
      {/* Offscreen fixed-width A4 measurement container */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="no-print text-[12px] leading-[1.6] font-normal text-slate-900"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: '704px',
          visibility: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <div data-measure-key="thead_m1">
          <table className="w-full border-collapse">{renderM1Thead()}</table>
        </div>
        <div data-measure-key="thead_m3_1">
          <table className="w-full border-collapse">{renderM31Thead()}</table>
        </div>
        <div data-measure-key="thead_m3_2">
          <table className="w-full border-collapse">{renderM32Thead()}</table>
        </div>

        {orderedBlockKeys.map((k) => {
          if (k.startsWith('m1_row_')) {
            const idx = Number(k.replace('m1_row_', ''));
            return (
              <table key={k} data-measure-key={k} className="w-full border-collapse">
                <tbody>{renderM1Row(idx)}</tbody>
              </table>
            );
          }
          if (k.startsWith('m3_1_row_')) {
            const idx = Number(k.replace('m3_1_row_', ''));
            return (
              <table key={k} data-measure-key={k} className="w-full border-collapse">
                <tbody>{renderM31Row(idx)}</tbody>
              </table>
            );
          }
          if (k.startsWith('m3_2_row_')) {
            const idx = Number(k.replace('m3_2_row_', ''));
            return (
              <table key={k} data-measure-key={k} className="w-full border-collapse">
                <tbody>{renderM32Row(idx)}</tbody>
              </table>
            );
          }
          return (
            <div key={k} data-measure-key={k}>
              {renderStandaloneBlock(k)}
            </div>
          );
        })}
      </div>

      {/* Rendered A4 Contract Pages */}
      {pages.map((pageKeys, pageIdx) => (
        <article
          key={`page_${pageIdx}`}
          className="a4-contract-page bg-white text-slate-900 border border-slate-300 p-7 sm:p-10 min-h-[1040px] max-w-[794px] mx-auto flex flex-col justify-between text-[12px] leading-[1.6] font-normal"
        >
          <div className="space-y-3">{renderPageItems(pageKeys)}</div>

          <footer className="mt-6 pt-2 border-t border-slate-300 text-center text-[12px] text-slate-700 font-normal">
            Sayfa {pageIdx + 1} / {totalPages}
          </footer>
        </article>
      ))}
    </div>
  );
};

import {
  Heir,
  Parcel,
  PartitionContractConfig,
  ProjectState,
  TaksimScenario,
} from '../types';
import { formatArea, formatCurrency } from './fractionEngine';

export interface ParcelAllocationDetail {
  parcelId: string;
  adaParsel: string;
  konum: string;
  nitelik: string;
  alanStr: string;
  degerStr: string;
  tapuSekli: 'Müstakil' | 'Paylı / Müşterek' | 'Tahsis Edilmedi';
  aliciOzet: string;
}

export interface ContractMissingItem {
  id: string;
  label: string;
  section: 'muris' | 'parties' | 'terms';
  inputId?: string;
}

export interface ContractViewModel {
  title: string;
  subtitle: string;
  murisAdSoyad: string;
  murisKimlikDetay: string;
  vefatTarihiStr: string;
  sonYerlesimStr: string;
  verasetBilgisiStr: string;
  duzenlemeTarihiStr: string;
  duzenlemeYeriStr: string;
  sozlesmeSekliLabel: string;
  sozlesmeSekliClause: string;
  masrafClause: string;
  parties: Array<{
    index: number;
    id: string;
    adSoyad: string;
    tcKimlik: string;
    adres: string;
    hisseOrani: string;
    hakEdilenStr: string;
    aldigiDegerStr: string;
    durumOzet: string;
  }>;
  parcelAllocations: ParcelAllocationDetail[];
  equalizationRows: Array<{
    index: number;
    debtorName: string;
    creditorName: string;
    amountStr: string;
  }>;
  totalPortfolioStr: string;
  totalIvazStr: string;
  cashOnlyHeirs: Array<{
    adSoyad: string;
    hakEdilenStr: string;
  }>;
  ozelNot?: string;
  tumMirascilarOnayi: boolean;
  hasActiveScenario: boolean;
}

export function toDateInputValue(val?: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const trMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (trMatch) {
    const [, d, m, y] = trMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return '';
}

export function formatDateFromInput(val: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${d}.${m}.${y}`;
  }
  return trimmed;
}

export function formatContractDateDisplay(
  val: string | undefined,
  fallback: string = '.... / .... / 20....'
): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback;
  return formatDateFromInput(trimmed);
}

export function createDefaultContractConfig(
  project: ProjectState
): PartitionContractConfig {
  const existing = project.contractConfig;

  return {
    murisAdSoyad:
      existing?.murisAdSoyad ??
      (project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
        ? project.rootOwnerName
        : ''),
    murisTcKimlik: existing?.murisTcKimlik ?? '',
    murisAnneBabaAdi: existing?.murisAnneBabaAdi ?? '',
    murisDogumTarihi: existing?.murisDogumTarihi ?? '',
    vefatTarihi: existing?.vefatTarihi ?? '',
    sonYerlesimYeri: existing?.sonYerlesimYeri ?? '',
    verasetMakami: existing?.verasetMakami ?? '',
    verasetBelgeNo: existing?.verasetBelgeNo ?? '',
    verasetTarihi: existing?.verasetTarihi ?? '',
    duzenlemeTarihi: existing?.duzenlemeTarihi ?? '',
    duzenlemeYeri: existing?.duzenlemeYeri ?? '',
    masrafPaylasimSekli: existing?.masrafPaylasimSekli ?? 'hisse_orani',
    sozlesmeSekli: existing?.sozlesmeSekli ?? 'adi_yazili',
    tumMirascilarOnayi: existing?.tumMirascilarOnayi ?? false,
    ozelNot: existing?.ozelNot ?? '',
    vekilAdSoyad: existing?.vekilAdSoyad ?? '',
    vekilTcKimlik: existing?.vekilTcKimlik ?? '',
    vekaletTarihi: existing?.vekaletTarihi ?? '',
    vekaletNoterlik: existing?.vekaletNoterlik ?? '',
    fiiliTaksimTarihi: existing?.fiiliTaksimTarihi ?? '',
  };
}

export function getContractMissingItems(
  project: ProjectState,
  config: PartitionContractConfig
): {
  items: ContractMissingItem[];
  completedCount: number;
  totalChecks: number;
} {
  const items: ContractMissingItem[] = [];
  const rootName =
    project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
      ? project.rootOwnerName
      : '';
  const hasMurisName = Boolean(config.murisAdSoyad?.trim() || rootName.trim());

  let totalChecks = 8;
  let completedCount = 0;

  if (hasMurisName) completedCount++;
  else items.push({ id: 'murisAdSoyad', label: 'Muris Adı Soyadı', section: 'muris', inputId: 'contract-muris-name' });

  if (config.vefatTarihi?.trim()) completedCount++;
  else items.push({ id: 'vefatTarihi', label: 'Muris Vefat Tarihi', section: 'muris', inputId: 'contract-vefat-date' });

  if (config.sonYerlesimYeri?.trim()) completedCount++;
  else items.push({ id: 'sonYerlesimYeri', label: 'Muris Son Yerleşim Yeri', section: 'muris', inputId: 'contract-son-yerlesim' });

  if (config.verasetMakami?.trim()) completedCount++;
  else items.push({ id: 'verasetMakami', label: 'Veraset Makamı', section: 'muris', inputId: 'contract-veraset-makam' });

  if (config.verasetBelgeNo?.trim() && config.verasetTarihi?.trim()) completedCount++;
  else items.push({ id: 'verasetBelge', label: 'Veraset Belge No & Tarihi', section: 'muris', inputId: 'contract-veraset-no' });

  if (config.duzenlemeYeri?.trim()) completedCount++;
  else items.push({ id: 'duzenlemeYeri', label: 'Sözleşme Düzenleme Yeri', section: 'terms', inputId: 'contract-duzenleme-yeri' });

  if (config.duzenlemeTarihi?.trim()) completedCount++;
  else items.push({ id: 'duzenlemeTarihi', label: 'Sözleşme Düzenleme Tarihi', section: 'terms', inputId: 'contract-duzenleme-tarihi' });

  if (config.tumMirascilarOnayi) completedCount++;
  else items.push({ id: 'tumMirascilarOnayi', label: 'TMK md. 676 Mirasçı Teyidi', section: 'parties', inputId: 'contract-tmk-onay' });

  if (project.heirs.length > 0) {
    totalChecks += 2;
    const missingTc = project.heirs.filter((h) => !h.tcKimlik?.trim()).length;
    const missingAddr = project.heirs.filter((h) => !h.adres?.trim()).length;

    if (missingTc === 0) completedCount++;
    else items.push({ id: 'heirsTc', label: `${missingTc} Mirasçı T.C. Kimlik No`, section: 'parties' });

    if (missingAddr === 0) completedCount++;
    else items.push({ id: 'heirsAddr', label: `${missingAddr} Mirasçı Tebligat Adresi`, section: 'parties' });
  }

  return { items, completedCount, totalChecks };
}

function getActiveScenario(project: ProjectState): TaksimScenario | undefined {
  return project.selectedScenarioMode === 'pure_independent'
    ? project.scenarios.pure_independent
    : project.scenarios.sibling_consolidation;
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildContractData(
  project: ProjectState,
  config: PartitionContractConfig
): ContractViewModel {
  const scenario = getActiveScenario(project);
  const { parcels, heirs, branches } = project;

  const usableRootOwner =
    project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
      ? project.rootOwnerName
      : '';
  const murisAdSoyad = config.murisAdSoyad.trim() || usableRootOwner || '...............................';
  const murisTc = config.murisTcKimlik?.trim();
  const anneBaba = config.murisAnneBabaAdi?.trim();
  const dogum = formatContractDateDisplay(config.murisDogumTarihi, '');
  const kimlikParts = [
    murisTc ? `T.C.: ${murisTc}` : '',
    anneBaba ? `Anne/Baba: ${anneBaba}` : '',
    dogum ? `Doğum: ${dogum}` : '',
  ].filter(Boolean);

  const vefatTarihiStr = formatContractDateDisplay(config.vefatTarihi);
  const sonYerlesimStr = config.sonYerlesimYeri?.trim() || '...............................';
  const verasetMakami = config.verasetMakami?.trim() || '...............................';
  const verasetNo = config.verasetBelgeNo?.trim() || '...............';
  const verasetTarih = formatContractDateDisplay(config.verasetTarihi);
  const verasetBilgisiStr = `${verasetMakami} tarihli (${verasetTarih}) ve ${verasetNo} sayılı Mirasçılık Belgesi (Veraset İlamı)`;

  const duzenlemeTarihiStr = formatContractDateDisplay(config.duzenlemeTarihi);
  const duzenlemeYeriStr = config.duzenlemeYeri?.trim() || '...............................';

  const sozlesmeSekliLabel =
    config.sozlesmeSekli === 'noter_onayli'
      ? 'Noter Onaylı Yazılı Miras Taksim Sözleşmesi'
      : 'Adi Yazılı Miras Taksim Sözleşmesi (TMK md. 676)';

  const sozlesmeSekliClause =
    config.sozlesmeSekli === 'noter_onayli'
      ? 'İşbu sözleşme 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca yazılı şekilde düzenlenmiş olup, tapu tescil işlemlerinin güvenle yürütülmesi amacıyla tüm mirasçıların imzalarının noter huzurunda onaylanması kararlaştırılmıştır.'
      : 'İşbu sözleşme 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca adi yazılı şekil şartına uygun olarak tüm mirasçıların serbest iradeleriyle imza altına alınmıştır.';

  let masrafClause =
    'İşbu sözleşmenin uygulanmasından, tapu devir ve tescil işlemlerinden doğacak tüm harç, vergi, döner sermaye ve noter giderleri mirasçılar tarafından veraset ilamındaki miras payları oranında karşılanacaktır.';
  if (config.masrafPaylasimSekli === 'esit') {
    masrafClause =
      'İşbu sözleşmenin uygulanmasından, tapu devir ve tescil işlemlerinden doğacak tüm harç, vergi, döner sermaye ve noter giderleri tüm mirasçılar arasında eşit olarak karşılanacaktır.';
  } else if (config.masrafPaylasimSekli === 'alan_odeyecek') {
    masrafClause =
      'Her bir taşınmazın tapu devir ve tescil işlemlerine ilişkin harç, vergi ve döner sermaye masrafları münhasıran ilgili taşınmazı iktisap eden mirasçı veya müşterek paydaşlar tarafından karşılanacaktır.';
  }

  const totalPortfolioTL = parcels.reduce(
    (sum, p) => sum + (Number(p.toplamDegerTL) || 0),
    0
  );

  const parties = heirs.map((heir: Heir, idx: number) => {
    const balance = scenario?.balances.find((b) => b.heirId === heir.id);
    const hakEdilenVal = balance?.hakEdilenTL ?? heir.hakEdilenTL ?? 0;
    const aldigiVal = balance?.aldigiParsellerDegeriTL ?? 0;

    let durumOzet = 'Hesaplanmadı';
    if (balance) {
      if (balance.durum === 'borclu') {
        durumOzet = `+${formatCurrency(balance.netFarkTL)} İvaz Ödeyecek`;
      } else if (balance.durum === 'alacakli') {
        durumOzet = `-${formatCurrency(Math.abs(balance.netFarkTL))} İvaz Tahsil Edecek`;
      } else {
        durumOzet = 'Tam Denk (0,00 TL)';
      }
    }

    return {
      index: idx + 1,
      id: heir.id,
      adSoyad: heir.adSoyad,
      tcKimlik: heir.tcKimlik?.trim() || '...........................',
      adres: heir.adres?.trim() || '........................................................',
      hisseOrani: heir.hisseOrani,
      hakEdilenStr: formatCurrency(hakEdilenVal),
      aldigiDegerStr: formatCurrency(aldigiVal),
      durumOzet,
    };
  });

  const parcelAllocations: ParcelAllocationDetail[] = parcels.map((p: Parcel) => {
    const loc = [p.il, p.ilce, p.mahalle].filter(Boolean).join(' / ') || p.mevkii || '-';
    let tapuSekli: 'Müstakil' | 'Paylı / Müşterek' | 'Tahsis Edilmedi' = 'Tahsis Edilmedi';
    let aliciOzet = 'Henüz tahsis edilmedi';

    if (scenario) {
      const jointIds = scenario.jointParcels?.[p.id];
      if (jointIds && jointIds.length > 1) {
        tapuSekli = 'Paylı / Müşterek';
        const jointNames = heirs
          .filter((h) => jointIds.includes(h.id))
          .map((h) => `${h.adSoyad} (${h.kolIciPayOrani || h.hisseOrani})`);
        const branchId = scenario.branchAssignments?.[p.id];
        const branch = branches.find((b) => b.id === branchId);
        aliciOzet = branch
          ? `${branch.adSoyad} Ortaklığı: ${jointNames.join(', ')}`
          : jointNames.join(', ');
      } else {
        const owner = heirs.find((h) => scenario.assignments[h.id]?.includes(p.id));
        if (owner) {
          tapuSekli = 'Müstakil';
          aliciOzet = `${owner.adSoyad} (Tam Mülkiyet)`;
        }
      }
    }

    return {
      parcelId: p.id,
      adaParsel: `Ada ${p.ada} / Parsel ${p.parselNo}`,
      konum: loc,
      nitelik: p.nitelik || 'Taşınmaz',
      alanStr: formatArea(p.alanM2),
      degerStr: formatCurrency(p.toplamDegerTL),
      tapuSekli,
      aliciOzet,
    };
  });

  const equalizationRows = (scenario?.equalizationItems || []).map((item, idx) => ({
    index: idx + 1,
    debtorName: item.debtorName,
    creditorName: item.creditorName,
    amountStr: formatCurrency(item.amountTL),
  }));

  const cashOnlyHeirs = (scenario?.balances || [])
    .filter((b) => b.sadeceNakitIstiyor || (b.aldigiParsellerDegeriTL === 0 && b.hakEdilenTL > 0))
    .map((b) => ({
      adSoyad: b.heirName,
      hakEdilenStr: formatCurrency(b.hakEdilenTL),
    }));

  return {
    title: 'MİRAS TAKSİM SÖZLEŞMESİ',
    subtitle: '(4721 Sayılı Türk Medeni Kanunu md. 676 Uyarınca Rızai Paylaşma Sözleşmesi)',
    murisAdSoyad,
    murisKimlikDetay: kimlikParts.join(' · '),
    vefatTarihiStr,
    sonYerlesimStr,
    verasetBilgisiStr,
    duzenlemeTarihiStr,
    duzenlemeYeriStr,
    sozlesmeSekliLabel,
    sozlesmeSekliClause,
    masrafClause,
    parties,
    parcelAllocations,
    equalizationRows,
    totalPortfolioStr: formatCurrency(totalPortfolioTL),
    totalIvazStr: formatCurrency(scenario?.totalIvazAmountTL || 0),
    cashOnlyHeirs,
    ozelNot: config.ozelNot?.trim() || undefined,
    tumMirascilarOnayi: config.tumMirascilarOnayi,
    hasActiveScenario: Boolean(scenario),
  };
}

export function generateTmk676ContractText(
  project: ProjectState,
  config: PartitionContractConfig
): string {
  const vm = buildContractData(project, config);

  const partyLines = vm.parties
    .map(
      (p) =>
        `${p.index}. ${p.adSoyad}\n` +
        `   T.C. Kimlik No : ${p.tcKimlik} | Miras Payı: ${p.hisseOrani} | Hak Edişi: ${p.hakEdilenStr}\n` +
        `   Tebligat Adresi: ${p.adres}`
    )
    .join('\n');

  const parcelLines =
    vm.parcelAllocations.length > 0
      ? vm.parcelAllocations
          .map(
            (pa, idx) =>
              `${idx + 1}. ${pa.adaParsel} (${pa.konum}) - Nitelik: ${pa.nitelik}, Alan: ${pa.alanStr}, Değer: ${pa.degerStr}\n` +
              `   Tescil Biçimi: ${pa.tapuSekli} | İktisap Eden Malik(ler): ${pa.aliciOzet}`
          )
          .join('\n')
      : '  (Taşınmaz paylaşım bilgisi bulunamadı.)';

  const ivazLines =
    vm.equalizationRows.length > 0
      ? vm.equalizationRows
          .map(
            (r) =>
              `${r.index}. [BORÇLU] ${r.debtorName} ---> [ALACAKLI] ${r.creditorName} : ${r.amountStr}`
          )
          .join('\n')
      : '  Taşınmaz değerleri paylara denk geldiğinden nakit denkleştirme (ivaz) ödemesi doğmamıştır.';

  const cashOnlySection =
    vm.cashOnlyHeirs.length > 0
      ? `\n3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar:\n` +
        `Mirasçılardan ${vm.cashOnlyHeirs
          .map((c) => `${c.adSoyad} (Hak Edişi: ${c.hakEdilenStr})`)
          .join(', ')}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip, veraset paylarına tekabül eden hak edişlerini yukarıda gösterilen nakit ivaz bedeli olarak diğer paydaşlardan tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.\n`
      : '';

  const extraNoteSection = vm.ozelNot
    ? `\n3.4. Özel Şartlar ve Tarafların Ek Mutabakatı:\n${vm.ozelNot}\n`
    : '';

  const signatureGrid = vm.parties
    .map(
      (p) =>
        `MİRASÇI ${p.index}: ${p.adSoyad}\nT.C. Kimlik No: ${p.tcKimlik}\nİmza: [ .............................. ]\n`
    )
    .join('\n');

  return `
${vm.title}
${vm.subtitle}

DÜZENLEME ŞEKLİ : ${vm.sozlesmeSekliLabel}
DÜZENLEME YERİ   : ${vm.duzenlemeYeriStr}
DÜZENLEME TARİHİ : ${vm.duzenlemeTarihiStr}

MADDE 1: TARAFLAR VE MİRASBIRAKAN (MURİS)
1.1. Mirasbırakan (Muris):
${vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri ${vm.sonYerlesimStr} olan muris ${vm.murisAdSoyad}${vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen ${vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik ve tebligat bilgileriyle taraf olarak yer almaktadır:

1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı):
${partyLines}

MADDE 2: SÖZLEŞMENİN KONUSU VE HUKUKİ DAYANAĞI
İşbu sözleşmenin konusu; muris ${vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.

MADDE 3: TAŞINMAZ MALLARIN PAYLAŞIM VE NAKİT İVAZ (DENKLEŞTİRME) ESASLARI
Toplam Tereke Taşınmaz Değeri: ${vm.totalPortfolioStr} | Toplam Nakit İvaz Tutarı: ${vm.totalIvazStr}

3.1. Taşınmazların Paylaşım Planı:
${parcelLines}

3.2. Nakit Denkleştirme (İvaz) Ödeme Tablosu:
Taraflar arasındaki taşınmaz değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, tapu devir ve tescil işlemlerinden en geç 3 (üç) iş günü önce alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:
${ivazLines}
${cashOnlySection}${extraNoteSection}
MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ VE TAPU TESCİL TAAHHÜDÜ
İşbu sözleşmenin bütün mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Taraflar, sözleşmede kendilerine tahsis edilmeyen diğer taşınmazlar yönünden tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini, tescil işlemlerinin önünü açacaklarını ve işbu sözleşmeye konu taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını gayrikabili rücu kabul ve taahhüt ederler.

MADDE 5: TAPU HARÇLARI, VERGİ VE MASRAFLAR
${vm.masrafClause}

MADDE 6: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME
Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli Sulh Hukuk Mahkemesi ile murisin son yerleşim yeri (${vm.sonYerlesimStr}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.

MADDE 7: SÖZLEŞME ŞEKLİ, YÜRÜRLÜK VE İMZALAR
${vm.sozlesmeSekliClause}

Toplam 7 (yedi) maddeden ibaret işbu Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${vm.duzenlemeTarihiStr} tarihinde ${vm.duzenlemeYeriStr} mahallinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.

İMZA BLOĞU (TÜM MİRASÇILAR):
${signatureGrid}
`.trim();
}

export function generateTmk676ContractWordDoc(
  project: ProjectState,
  config: PartitionContractConfig
): string {
  const vm = buildContractData(project, config);

  const partyRowsHtml = vm.parties
    .map(
      (p) => `
      <tr>
        <td style="text-align:center;">${p.index}</td>
        <td><strong>${escapeHtml(p.adSoyad)}</strong></td>
        <td style="font-family:Consolas,monospace;">${escapeHtml(p.tcKimlik)}</td>
        <td>${escapeHtml(p.adres)}</td>
        <td style="text-align:center;font-family:Consolas,monospace;"><strong>${escapeHtml(p.hisseOrani)}</strong></td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(p.hakEdilenStr)}</td>
      </tr>`
    )
    .join('');

  const parcelRowsHtml =
    vm.parcelAllocations.length > 0
      ? vm.parcelAllocations
          .map(
            (pa, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td><strong>${escapeHtml(pa.adaParsel)}</strong><br/><span style="font-size:9pt;color:#475569;">${escapeHtml(pa.konum)}</span></td>
        <td>${escapeHtml(pa.nitelik)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.alanStr)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.degerStr)}</td>
        <td><strong>${escapeHtml(pa.tapuSekli)}</strong><br/><span style="font-size:9pt;">${escapeHtml(pa.aliciOzet)}</span></td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#64748b;">Taşınmaz paylaşım kaydı bulunamadı.</td></tr>`;

  const ivazHtml =
    vm.equalizationRows.length > 0
      ? `
      <table>
        <thead>
          <tr>
            <th style="width:40px;text-align:center;">Sıra</th>
            <th>Ödeyecek Borçlu Mirasçı</th>
            <th>Tahsil Edecek Alacaklı Mirasçı</th>
            <th style="text-align:right;">Denkleştirme Tutarı</th>
          </tr>
        </thead>
        <tbody>
          ${vm.equalizationRows
            .map(
              (r) => `
            <tr>
              <td style="text-align:center;">${r.index}</td>
              <td>${escapeHtml(r.debtorName)}</td>
              <td>${escapeHtml(r.creditorName)}</td>
              <td style="text-align:right;font-family:Consolas,monospace;"><strong>${escapeHtml(r.amountStr)}</strong></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`
      : `<p>Taşınmaz değerleri miras paylarına denk geldiğinden herhangi bir nakit denkleştirme (ivaz) ödemesi gerekmemektedir.</p>`;

  const cashOnlyHtml =
    vm.cashOnlyHeirs.length > 0
      ? `<p><strong>3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar:</strong> Mirasçılardan ${escapeHtml(
          vm.cashOnlyHeirs.map((c) => `${c.adSoyad} (${c.hakEdilenStr})`).join(', ')
        )}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip hak edişlerinin tamamını yukarıda belirtilen nakit ivaz kapsamında tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.</p>`
      : '';

  const specialNoteHtml = vm.ozelNot
    ? `<p><strong>3.4. Özel Şartlar ve Tarafların Ek Mutabakatı:</strong> ${escapeHtml(vm.ozelNot)}</p>`
    : '';

  const signatureRowsHtml: string[] = [];
  for (let i = 0; i < vm.parties.length; i += 2) {
    const p1 = vm.parties[i];
    const p2 = vm.parties[i + 1];
    signatureRowsHtml.push(`
      <tr>
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #cbd5e1;">
          <p style="margin:0 0 4px 0;"><strong>MİRASÇI ${p1.index}: ${escapeHtml(p1.adSoyad)}</strong></p>
          <p style="margin:0 0 18px 0;font-size:9.5pt;color:#475569;">T.C. Kimlik No: ${escapeHtml(p1.tcKimlik)} · Pay: ${escapeHtml(p1.hisseOrani)}</p>
          <p style="margin:0;font-size:9.5pt;">İmza: ..............................................</p>
        </td>
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #cbd5e1;">
          ${
            p2
              ? `<p style="margin:0 0 4px 0;"><strong>MİRASÇI ${p2.index}: ${escapeHtml(p2.adSoyad)}</strong></p>
                 <p style="margin:0 0 18px 0;font-size:9.5pt;color:#475569;">T.C. Kimlik No: ${escapeHtml(p2.tcKimlik)} · Pay: ${escapeHtml(p2.hisseOrani)}</p>
                 <p style="margin:0;font-size:9.5pt;">İmza: ..............................................</p>`
              : '&nbsp;'
          }
        </td>
      </tr>
    `);
  }

  return `\ufeff<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="tr">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(vm.title)}</title>
<style>
  @page { size: A4; margin: 2cm 1.8cm; }
  body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; line-height: 1.5; color: #0f172a; }
  h1 { text-align: center; font-size: 15pt; margin: 0 0 4px 0; letter-spacing: 0.4px; }
  .subtitle { text-align: center; font-size: 9.5pt; color: #475569; margin: 0 0 14px 0; }
  .meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10pt; }
  .meta td { padding: 4px 8px; border: 1px solid #cbd5e1; }
  h2 { font-size: 11.5pt; margin: 16px 0 6px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  p { margin: 6px 0; text-align: justify; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; font-size: 9.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background-color: #f1f5f9; font-weight: bold; }
</style>
</head>
<body>
  <h1>${escapeHtml(vm.title)}</h1>
  <div class="subtitle">${escapeHtml(vm.subtitle)}</div>

  <table class="meta">
    <tr>
      <td style="width:30%;"><strong>Düzenleme Şekli</strong></td>
      <td>${escapeHtml(vm.sozlesmeSekliLabel)}</td>
    </tr>
    <tr>
      <td><strong>Düzenleme Yeri ve Tarihi</strong></td>
      <td>${escapeHtml(vm.duzenlemeYeriStr)} — ${escapeHtml(vm.duzenlemeTarihiStr)}</td>
    </tr>
    <tr>
      <td><strong>Toplam Tereke / İvaz</strong></td>
      <td>Taşınmaz Değeri: ${escapeHtml(vm.totalPortfolioStr)} · Toplam İvaz: ${escapeHtml(vm.totalIvazStr)}</td>
    </tr>
  </table>

  <h2>MADDE 1: TARAFLAR VE MİRASBIRAKAN (MURİS)</h2>
  <p><strong>1.1. Mirasbırakan (Muris):</strong> ${escapeHtml(vm.vefatTarihiStr)} tarihinde vefat eden, son yerleşim yeri ${escapeHtml(vm.sonYerlesimStr)} olan muris <strong>${escapeHtml(vm.murisAdSoyad)}</strong>${vm.murisKimlikDetay ? ` (${escapeHtml(vm.murisKimlikDetay)})` : ''} hakkında tanzim edilen ${escapeHtml(vm.verasetBilgisiStr)} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik ve tebligat bilgileriyle taraf olarak yer almaktadır:</p>
  <p><strong>1.2. Taraf Mirasçılar:</strong></p>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        <th>Adı Soyadı</th>
        <th>T.C. Kimlik No</th>
        <th>Tebligat Adresi</th>
        <th style="text-align:center;">Pay</th>
        <th style="text-align:right;">Hak Edişi</th>
      </tr>
    </thead>
    <tbody>
      ${partyRowsHtml}
    </tbody>
  </table>

  <h2>MADDE 2: SÖZLEŞMENİN KONUSU VE HUKUKİ DAYANAĞI</h2>
  <p>İşbu sözleşmenin konusu; muris ${escapeHtml(vm.murisAdSoyad)}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.</p>

  <h2>MADDE 3: TAŞINMAZ MALLARIN PAYLAŞIM VE NAKİT İVAZ (DENKLEŞTİRME) ESASLARI</h2>
  <p><strong>3.1. Taşınmazların Paylaşım Planı:</strong></p>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">Sıra</th>
        <th>Ada / Parsel &amp; Konum</th>
        <th>Nitelik</th>
        <th style="text-align:right;">Alan</th>
        <th style="text-align:right;">Taksim Değeri</th>
        <th>Tescil Biçimi ve İktisap Eden(ler)</th>
      </tr>
    </thead>
    <tbody>
      ${parcelRowsHtml}
    </tbody>
  </table>
  <p><strong>3.2. Nakit Denkleştirme (İvaz) Ödeme Planı:</strong> Değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, tapu devir işlemlerinden en geç 3 (üç) iş günü önce alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:</p>
  ${ivazHtml}
  ${cashOnlyHtml}
  ${specialNoteHtml}

  <h2>MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ VE TAPU TESCİL TAAHHÜDÜ</h2>
  <p>İşbu sözleşmenin bütün mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Taraflar, sözleşmede kendilerine tahsis edilmeyen diğer taşınmazlar yönünden tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini, tescil işlemlerinin önünü açacaklarını ve işbu sözleşmeye konu taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını gayrikabili rücu kabul ve taahhüt ederler.</p>

  <h2>MADDE 5: TAPU HARÇLARI, VERGİ VE MASRAFLAR</h2>
  <p>${escapeHtml(vm.masrafClause)}</p>

  <h2>MADDE 6: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME</h2>
  <p>Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli Sulh Hukuk Mahkemesi ile murisin son yerleşim yeri (${escapeHtml(vm.sonYerlesimStr)}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.</p>

  <h2>MADDE 7: SÖZLEŞME ŞEKLİ, YÜRÜRLÜK VE İMZALAR</h2>
  <p>${escapeHtml(vm.sozlesmeSekliClause)}</p>
  <p>Toplam 7 (yedi) maddeden ibaret işbu Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${escapeHtml(vm.duzenlemeTarihiStr)} tarihinde ${escapeHtml(vm.duzenlemeYeriStr)} mahallinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.</p>

  <table style="margin-top:16px;">
    <tbody>
      ${signatureRowsHtml.join('')}
    </tbody>
  </table>
</body>
</html>`;
}
